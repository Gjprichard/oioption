#!/usr/bin/env python3

import argparse
import json
import re
import shutil
import sqlite3
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Iterable

import psycopg2
from psycopg2.extras import Json, execute_values


DEFAULT_TABLES = [
    "option_data",
    "signal_event",
    "net_position_result",
    "portfolio_snapshots",
    "strategy_signals",
    "vix_data",
    "vix_signal_history",
    "eagle_decision_analysis",
    "reflexivity_analysis",
    "news_articles",
    "signals",
    "intelligent_signals",
    "net_positions",
    "option_positions",
]

SAFE_NAME_RE = re.compile(r"^[a-z_][a-z0-9_]*$")


@dataclass
class ColumnInfo:
    name: str
    data_type: str
    udt_name: str


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Migrate SQLite core tables into PostgreSQL.")
    parser.add_argument("--sqlite-path", required=True, help="Path to source SQLite database")
    parser.add_argument("--postgres-url", required=True, help="Target PostgreSQL SQLAlchemy/driver URL")
    parser.add_argument("--batch-size", type=int, default=10_000, help="Rows per batch")
    parser.add_argument(
        "--tables",
        default=",".join(DEFAULT_TABLES),
        help="Comma-separated table list to migrate",
    )
    parser.add_argument(
        "--backup-dir",
        default="/project/data/migration_backups",
        help="Directory for SQLite backup and migration logs",
    )
    return parser.parse_args()


def ensure_safe_name(name: str) -> str:
    if not SAFE_NAME_RE.match(name):
        raise ValueError(f"Unsafe identifier: {name}")
    return name


def parse_pg_url(url: str) -> str:
    if url.startswith("postgresql+psycopg2://"):
        return "postgresql://" + url.split("://", 1)[1]
    return url


def backup_sqlite(sqlite_path: Path, backup_dir: Path) -> Path:
    backup_dir.mkdir(parents=True, exist_ok=True)
    stamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    target = backup_dir / f"{sqlite_path.stem}_pre_pg_migration_{stamp}{sqlite_path.suffix}"
    shutil.copy2(sqlite_path, target)
    return target


def sqlite_table_columns(conn: sqlite3.Connection, table: str) -> list[str]:
    rows = conn.execute(f"PRAGMA table_info('{ensure_safe_name(table)}')").fetchall()
    return [row[1] for row in rows]


def pg_table_columns(cur, table: str) -> list[ColumnInfo]:
    safe = ensure_safe_name(table)
    cur.execute(
        """
        SELECT column_name, data_type, udt_name
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = %s
        ORDER BY ordinal_position
        """,
        (safe,),
    )
    return [ColumnInfo(*row) for row in cur.fetchall()]


def table_exists_sqlite(conn: sqlite3.Connection, table: str) -> bool:
    row = conn.execute(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name=?",
        (ensure_safe_name(table),),
    ).fetchone()
    return row is not None


def count_sqlite(conn: sqlite3.Connection, table: str) -> int:
    return int(
        conn.execute(f"SELECT COUNT(*) FROM {ensure_safe_name(table)}").fetchone()[0]
    )


def count_pg(cur, table: str) -> int:
    cur.execute(f"SELECT COUNT(*) FROM {ensure_safe_name(table)}")
    return int(cur.fetchone()[0])


def normalize_value(value, column: ColumnInfo):
    if value is None:
        return None

    data_type = column.data_type.lower()
    udt_name = column.udt_name.lower()

    if data_type == "boolean":
        if isinstance(value, bool):
            return value
        if isinstance(value, (int, float)):
            return bool(value)
        if isinstance(value, str):
            return value.strip().lower() in {"1", "true", "t", "yes", "y"}

    if "timestamp" in data_type or data_type == "date":
        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return None
            if raw.endswith("Z"):
                raw = raw[:-1] + "+00:00"
            try:
                return datetime.fromisoformat(raw)
            except ValueError:
                return value

    if udt_name in {"json", "jsonb"}:
        if isinstance(value, (dict, list)):
            return Json(value)
        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return Json(None)
            try:
                return Json(json.loads(raw))
            except json.JSONDecodeError:
                return Json(raw)

    return value


def ordered_query(table: str, columns: Iterable[str]) -> str:
    safe_table = ensure_safe_name(table)
    safe_cols = ", ".join(ensure_safe_name(col) for col in columns)
    order_candidates = ["id", "timestamp", "trigger_time", "analyzed_time", "created_at"]
    order_by = next((col for col in order_candidates if col in columns), None)
    if order_by:
        return f"SELECT {safe_cols} FROM {safe_table} ORDER BY {ensure_safe_name(order_by)}"
    return f"SELECT {safe_cols} FROM {safe_table}"


def reset_sequence(cur, table: str, columns: list[str]) -> None:
    safe_table = ensure_safe_name(table)
    if "id" not in columns:
        return
    cur.execute(
        f"""
        SELECT setval(
            pg_get_serial_sequence('{safe_table}', 'id'),
            COALESCE((SELECT MAX(id) FROM {safe_table}), 1),
            true
        )
        """
    )


def migrate_table(
    sqlite_conn: sqlite3.Connection,
    pg_conn,
    table: str,
    batch_size: int,
) -> dict:
    safe_table = ensure_safe_name(table)

    if not table_exists_sqlite(sqlite_conn, safe_table):
        return {"table": safe_table, "status": "skipped", "reason": "missing in sqlite"}

    with pg_conn.cursor() as cur:
        pg_cols = pg_table_columns(cur, safe_table)
        if not pg_cols:
            return {"table": safe_table, "status": "skipped", "reason": "missing in postgres"}

        sqlite_cols = sqlite_table_columns(sqlite_conn, safe_table)
        pg_col_map = {col.name: col for col in pg_cols}
        common_cols = [col for col in sqlite_cols if col in pg_col_map]
        if not common_cols:
            return {"table": safe_table, "status": "skipped", "reason": "no shared columns"}

        source_count = count_sqlite(sqlite_conn, safe_table)
        cur.execute(f"TRUNCATE TABLE {safe_table} RESTART IDENTITY CASCADE")

        if source_count == 0:
            pg_conn.commit()
            return {"table": safe_table, "status": "ok", "source_count": 0, "target_count": 0}

        select_sql = ordered_query(safe_table, common_cols)
        sqlite_cur = sqlite_conn.cursor()
        sqlite_cur.execute(select_sql)

        insert_sql = (
            f"INSERT INTO {safe_table} ({', '.join(common_cols)}) VALUES %s"
        )

        migrated = 0
        while True:
            rows = sqlite_cur.fetchmany(batch_size)
            if not rows:
                break
            batch = [
                tuple(
                    normalize_value(row[idx], pg_col_map[col_name])
                    for idx, col_name in enumerate(common_cols)
                )
                for row in rows
            ]
            execute_values(cur, insert_sql, batch, page_size=min(batch_size, 1000))
            migrated += len(batch)

        reset_sequence(cur, safe_table, common_cols)
        pg_conn.commit()
        target_count = count_pg(cur, safe_table)
        return {
            "table": safe_table,
            "status": "ok",
            "source_count": source_count,
            "target_count": target_count,
            "migrated": migrated,
        }


def main() -> int:
    args = parse_args()
    sqlite_path = Path(args.sqlite_path).resolve()
    backup_dir = Path(args.backup_dir).resolve()
    tables = [t.strip() for t in args.tables.split(",") if t.strip()]

    if not sqlite_path.exists():
        raise SystemExit(f"SQLite database not found: {sqlite_path}")

    backup_path = backup_sqlite(sqlite_path, backup_dir)
    print(f"[backup] sqlite backup created: {backup_path}")

    sqlite_conn = sqlite3.connect(str(sqlite_path))
    sqlite_conn.row_factory = sqlite3.Row
    pg_conn = psycopg2.connect(parse_pg_url(args.postgres_url))

    summary = []
    try:
        for table in tables:
            result = migrate_table(sqlite_conn, pg_conn, table, args.batch_size)
            summary.append(result)
            print(json.dumps(result, ensure_ascii=False))
    finally:
        sqlite_conn.close()
        pg_conn.close()

    summary_path = backup_dir / f"migration_summary_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.json"
    summary_path.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[summary] {summary_path}")

    failed = [row for row in summary if row.get("status") not in {"ok", "skipped"}]
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
