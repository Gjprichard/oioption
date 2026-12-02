"""
数据库连接管理
"""
from __future__ import annotations

from pathlib import Path
from shutil import copy2

from sqlalchemy import inspect, text
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from app.config import settings


def _sqlite_db_path() -> Path | None:
    """返回 SQLite 文件路径；非 SQLite 配置时返回 None。"""
    database_url = str(settings.DATABASE_URL)
    if not database_url.startswith("sqlite"):
        return None

    database = make_url(database_url).database
    if not database:
        return None

    return Path(database)


def _ensure_sqlite_database_file():
    """在容器切换到 /data 持久化目录后，自动迁移旧版 landing.db。"""
    db_path = _sqlite_db_path()
    if db_path is None or db_path.exists():
        return

    db_path.parent.mkdir(parents=True, exist_ok=True)

    for candidate in (Path("/app/landing.db"), Path(__file__).resolve().parents[2] / "landing.db"):
        if candidate == db_path or not candidate.exists():
            continue
        copy2(candidate, db_path)
        print(f"ℹ️ 已迁移旧版 SQLite 数据库: {candidate} -> {db_path}")
        return


_ensure_sqlite_database_file()


# 创建异步引擎
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,
    future=True
)

# 创建异步会话工厂
async_session_maker = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False
)


class Base(DeclarativeBase):
    """基础模型类"""
    pass


async def get_db():
    """获取数据库会话"""
    async with async_session_maker() as session:
        try:
            yield session
        finally:
            await session.close()


async def init_db():
    """初始化数据库"""
    _ensure_sqlite_database_file()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await ensure_sqlite_compatibility(conn)
        await ensure_payment_security_compatibility(conn)
        await ensure_outreach_delivery_compatibility(conn)
        await ensure_onchain_whale_compatibility(conn)
        await backfill_outreach_delivery_attempts(conn)


async def close_db():
    """关闭数据库连接"""
    await engine.dispose()


async def ensure_sqlite_compatibility(conn):
    """补齐历史 SQLite 库缺失但模型已依赖的列。"""
    if not str(settings.DATABASE_URL).startswith("sqlite"):
        return

    tables_result = await conn.execute(text("SELECT name FROM sqlite_master WHERE type='table'"))
    sqlite_tables = {row[0] for row in tables_result.fetchall()}

    pragma = await conn.execute(text("PRAGMA table_info(licenses)"))
    license_columns = {row[1] for row in pragma.fetchall()}

    if "order_id" not in license_columns:
        await conn.execute(text("ALTER TABLE licenses ADD COLUMN order_id INTEGER"))

    pragma = await conn.execute(text("PRAGMA table_info(users)"))
    user_columns = {row[1] for row in pragma.fetchall()}

    if "feature_denylist_json" not in user_columns:
        await conn.execute(text("ALTER TABLE users ADD COLUMN feature_denylist_json TEXT NOT NULL DEFAULT '[]'"))

    pragma = await conn.execute(text("PRAGMA table_info(orders)"))
    order_columns = {row[1] for row in pragma.fetchall()}

    order_compat_columns = {
        "settled_amount_usd": "ALTER TABLE orders ADD COLUMN settled_amount_usd NUMERIC(12, 4)",
        "refund_reason": "ALTER TABLE orders ADD COLUMN refund_reason TEXT",
        "refund_reference": "ALTER TABLE orders ADD COLUMN refund_reference VARCHAR(255)",
        "refund_destination": "ALTER TABLE orders ADD COLUMN refund_destination VARCHAR(255)",
        "refund_processed_at": "ALTER TABLE orders ADD COLUMN refund_processed_at DATETIME",
        "refund_processed_by": "ALTER TABLE orders ADD COLUMN refund_processed_by VARCHAR(255)",
        "client_ip": "ALTER TABLE orders ADD COLUMN client_ip VARCHAR(64)",
        "user_agent": "ALTER TABLE orders ADD COLUMN user_agent VARCHAR(255)",
        "referer": "ALTER TABLE orders ADD COLUMN referer VARCHAR(500)",
        "risk_score": "ALTER TABLE orders ADD COLUMN risk_score INTEGER NOT NULL DEFAULT 0",
        "risk_flags_json": "ALTER TABLE orders ADD COLUMN risk_flags_json TEXT NOT NULL DEFAULT '[]'",
        "email_verified_at": "ALTER TABLE orders ADD COLUMN email_verified_at DATETIME",
        "email_verification_id": "ALTER TABLE orders ADD COLUMN email_verification_id INTEGER",
    }

    for column_name, ddl in order_compat_columns.items():
        if column_name not in order_columns:
            await conn.execute(text(ddl))

    if "payment_email_verifications" in sqlite_tables:
        await conn.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS ix_payment_email_verifications_order_token_hash "
                "ON payment_email_verifications(order_token_hash)"
            )
        )
        await conn.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_payment_email_verifications_email_sent_at "
                "ON payment_email_verifications(email, sent_at)"
            )
        )
        await conn.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_payment_email_verifications_ip_sent_at "
                "ON payment_email_verifications(client_ip, sent_at)"
            )
        )

    if "payment_captcha_challenges" in sqlite_tables:
        await conn.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS ix_payment_captcha_challenges_captcha_id "
                "ON payment_captcha_challenges(captcha_id)"
            )
        )
        await conn.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_payment_captcha_challenges_ip_created_at "
                "ON payment_captcha_challenges(client_ip, created_at)"
            )
        )
        await conn.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_payment_captcha_challenges_expires_at "
                "ON payment_captcha_challenges(expires_at)"
            )
        )

    outreach_compat_columns: dict[str, dict[str, str]] = {
        "outreach_settings": {
            "global_hourly_cap": "ALTER TABLE outreach_settings ADD COLUMN global_hourly_cap INTEGER NOT NULL DEFAULT 45",
            "per_campaign_hourly_cap": "ALTER TABLE outreach_settings ADD COLUMN per_campaign_hourly_cap INTEGER NOT NULL DEFAULT 25",
        },
        "outreach_recipients": {
            "lead_type": "ALTER TABLE outreach_recipients ADD COLUMN lead_type VARCHAR(32) NOT NULL DEFAULT 'institution'",
            "job_title": "ALTER TABLE outreach_recipients ADD COLUMN job_title VARCHAR(160)",
            "social_url": "ALTER TABLE outreach_recipients ADD COLUMN social_url VARCHAR(500)",
            "focus_score": "ALTER TABLE outreach_recipients ADD COLUMN focus_score INTEGER NOT NULL DEFAULT 0",
            "segment": "ALTER TABLE outreach_recipients ADD COLUMN segment VARCHAR(32) NOT NULL DEFAULT 'other'",
            "persona": "ALTER TABLE outreach_recipients ADD COLUMN persona VARCHAR(32) NOT NULL DEFAULT 'trader_desk'",
            "warmth": "ALTER TABLE outreach_recipients ADD COLUMN warmth VARCHAR(20) NOT NULL DEFAULT 'cold'",
            "priority_tier": "ALTER TABLE outreach_recipients ADD COLUMN priority_tier VARCHAR(8) NOT NULL DEFAULT 'B'",
            "crm_stage": "ALTER TABLE outreach_recipients ADD COLUMN crm_stage VARCHAR(32) NOT NULL DEFAULT 'new'",
            "last_replied_at": "ALTER TABLE outreach_recipients ADD COLUMN last_replied_at DATETIME",
        },
        "outreach_templates": {
            "plain_text_template": "ALTER TABLE outreach_templates ADD COLUMN plain_text_template TEXT",
            "template_kind": "ALTER TABLE outreach_templates ADD COLUMN template_kind VARCHAR(32) NOT NULL DEFAULT 'cold_intro'",
            "target_persona": "ALTER TABLE outreach_templates ADD COLUMN target_persona VARCHAR(32) NOT NULL DEFAULT 'all'",
            "target_warmth": "ALTER TABLE outreach_templates ADD COLUMN target_warmth VARCHAR(20) NOT NULL DEFAULT 'all'",
        },
        "outreach_campaigns": {
            "code": "ALTER TABLE outreach_campaigns ADD COLUMN code VARCHAR(64)",
            "campaign_type": "ALTER TABLE outreach_campaigns ADD COLUMN campaign_type VARCHAR(32) NOT NULL DEFAULT 'cold_outreach'",
            "sequence_group": "ALTER TABLE outreach_campaigns ADD COLUMN sequence_group VARCHAR(64)",
            "sequence_step": "ALTER TABLE outreach_campaigns ADD COLUMN sequence_step INTEGER NOT NULL DEFAULT 1",
            "min_days_since_previous_step": "ALTER TABLE outreach_campaigns ADD COLUMN min_days_since_previous_step INTEGER NOT NULL DEFAULT 0",
            "target_segment": "ALTER TABLE outreach_campaigns ADD COLUMN target_segment VARCHAR(500) NOT NULL DEFAULT 'all'",
            "target_persona": "ALTER TABLE outreach_campaigns ADD COLUMN target_persona VARCHAR(32) NOT NULL DEFAULT 'all'",
            "target_warmth": "ALTER TABLE outreach_campaigns ADD COLUMN target_warmth VARCHAR(20) NOT NULL DEFAULT 'all'",
            "required_crm_stages_json": "ALTER TABLE outreach_campaigns ADD COLUMN required_crm_stages_json TEXT NOT NULL DEFAULT '[]'",
            "block_if_replied": "ALTER TABLE outreach_campaigns ADD COLUMN block_if_replied BOOLEAN NOT NULL DEFAULT 1",
            "daily_cap": "ALTER TABLE outreach_campaigns ADD COLUMN daily_cap INTEGER NOT NULL DEFAULT 20",
        },
        "outreach_deliveries": {
            "rendered_text": "ALTER TABLE outreach_deliveries ADD COLUMN rendered_text TEXT",
            "sequence_group": "ALTER TABLE outreach_deliveries ADD COLUMN sequence_group VARCHAR(64)",
            "sequence_step": "ALTER TABLE outreach_deliveries ADD COLUMN sequence_step INTEGER NOT NULL DEFAULT 1",
            "delivery_source": "ALTER TABLE outreach_deliveries ADD COLUMN delivery_source VARCHAR(20) NOT NULL DEFAULT 'automatic'",
            "triggered_by_email": "ALTER TABLE outreach_deliveries ADD COLUMN triggered_by_email VARCHAR(255)",
        },
    }

    for table_name, columns in outreach_compat_columns.items():
        if table_name not in sqlite_tables:
            continue
        pragma = await conn.execute(text(f"PRAGMA table_info({table_name})"))
        existing_columns = {row[1] for row in pragma.fetchall()}
        for column_name, ddl in columns.items():
            if column_name not in existing_columns:
                await conn.execute(text(ddl))


async def ensure_payment_security_compatibility(conn):
    """为既有非 SQLite 库补齐支付安全字段和索引。"""
    if str(settings.DATABASE_URL).startswith("sqlite"):
        return

    def _load_schema(sync_conn):
        inspector = inspect(sync_conn)
        tables = set(inspector.get_table_names())
        columns: dict[str, set[str]] = {}
        for table_name in ("orders", "payment_email_verifications", "payment_captcha_challenges"):
            if table_name in tables:
                columns[table_name] = {item["name"] for item in inspector.get_columns(table_name)}
        return tables, columns, sync_conn.dialect.name

    tables, columns, dialect_name = await conn.run_sync(_load_schema)
    if dialect_name != "postgresql":
        return

    if "orders" in tables:
        order_columns = columns.get("orders", set())
        order_compat_columns = {
            "client_ip": "ALTER TABLE orders ADD COLUMN client_ip VARCHAR(64)",
            "user_agent": "ALTER TABLE orders ADD COLUMN user_agent VARCHAR(255)",
            "referer": "ALTER TABLE orders ADD COLUMN referer VARCHAR(500)",
            "risk_score": "ALTER TABLE orders ADD COLUMN risk_score INTEGER NOT NULL DEFAULT 0",
            "risk_flags_json": "ALTER TABLE orders ADD COLUMN risk_flags_json TEXT NOT NULL DEFAULT '[]'",
            "email_verified_at": "ALTER TABLE orders ADD COLUMN email_verified_at TIMESTAMP",
            "email_verification_id": "ALTER TABLE orders ADD COLUMN email_verification_id INTEGER",
        }
        for column_name, ddl in order_compat_columns.items():
            if column_name not in order_columns:
                await conn.execute(text(ddl))

    if "payment_email_verifications" in tables:
        await conn.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS ix_payment_email_verifications_order_token_hash "
                "ON payment_email_verifications(order_token_hash)"
            )
        )
        await conn.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_payment_email_verifications_email_sent_at "
                "ON payment_email_verifications(email, sent_at)"
            )
        )
        await conn.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_payment_email_verifications_ip_sent_at "
                "ON payment_email_verifications(client_ip, sent_at)"
            )
        )

    if "payment_captcha_challenges" in tables:
        await conn.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS ix_payment_captcha_challenges_captcha_id "
                "ON payment_captcha_challenges(captcha_id)"
            )
        )
        await conn.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_payment_captcha_challenges_ip_created_at "
                "ON payment_captcha_challenges(client_ip, created_at)"
            )
        )
        await conn.execute(
            text(
                "CREATE INDEX IF NOT EXISTS ix_payment_captcha_challenges_expires_at "
                "ON payment_captcha_challenges(expires_at)"
            )
        )


async def ensure_onchain_whale_compatibility(conn):
    """补齐链上大户每日快照表索引，保证重复导入幂等且查询走热路径。"""
    if str(settings.DATABASE_URL).startswith("sqlite"):
        tables_result = await conn.execute(text("SELECT name FROM sqlite_master WHERE type='table'"))
        sqlite_tables = {row[0] for row in tables_result.fetchall()}
        if "onchain_whale_daily_snapshots" in sqlite_tables:
            await conn.execute(
                text(
                    "CREATE UNIQUE INDEX IF NOT EXISTS uq_whale_snapshot_date_asset_rank "
                    "ON onchain_whale_daily_snapshots(snapshot_date, asset, rank)"
                )
            )
            await conn.execute(
                text(
                    "CREATE UNIQUE INDEX IF NOT EXISTS uq_whale_snapshot_date_asset_address "
                    "ON onchain_whale_daily_snapshots(snapshot_date, asset, address)"
                )
            )
            await conn.execute(
                text(
                    "CREATE INDEX IF NOT EXISTS ix_whale_snapshot_asset_date_rank "
                    "ON onchain_whale_daily_snapshots(asset, snapshot_date, rank)"
                )
            )
            await conn.execute(
                text(
                    "CREATE INDEX IF NOT EXISTS ix_whale_snapshot_asset_address "
                    "ON onchain_whale_daily_snapshots(asset, address)"
                )
            )
        if "onchain_whale_snapshot_runs" in sqlite_tables:
            await conn.execute(
                text(
                    "CREATE INDEX IF NOT EXISTS ix_whale_snapshot_runs_asset_date "
                    "ON onchain_whale_snapshot_runs(asset, snapshot_date)"
                )
            )
            await conn.execute(
                text(
                    "CREATE INDEX IF NOT EXISTS ix_whale_snapshot_runs_task_status "
                    "ON onchain_whale_snapshot_runs(task_name, status)"
                )
            )
        return

    def _ensure(sync_conn):
        inspector = inspect(sync_conn)
        tables = set(inspector.get_table_names())
        index_names = {
            table: {index["name"] for index in inspector.get_indexes(table)}
            for table in ("onchain_whale_daily_snapshots", "onchain_whale_snapshot_runs")
            if table in tables
        }
        with sync_conn.begin_nested():
            if "onchain_whale_daily_snapshots" in tables:
                existing = index_names.get("onchain_whale_daily_snapshots", set())
                if "ix_whale_snapshot_asset_date_rank" not in existing:
                    sync_conn.execute(
                        text(
                            "CREATE INDEX ix_whale_snapshot_asset_date_rank "
                            "ON onchain_whale_daily_snapshots(asset, snapshot_date, rank)"
                        )
                    )
                if "ix_whale_snapshot_asset_address" not in existing:
                    sync_conn.execute(
                        text(
                            "CREATE INDEX ix_whale_snapshot_asset_address "
                            "ON onchain_whale_daily_snapshots(asset, address)"
                        )
                    )
            if "onchain_whale_snapshot_runs" in tables:
                existing = index_names.get("onchain_whale_snapshot_runs", set())
                if "ix_whale_snapshot_runs_asset_date" not in existing:
                    sync_conn.execute(
                        text(
                            "CREATE INDEX ix_whale_snapshot_runs_asset_date "
                            "ON onchain_whale_snapshot_runs(asset, snapshot_date)"
                        )
                    )
                if "ix_whale_snapshot_runs_task_status" not in existing:
                    sync_conn.execute(
                        text(
                            "CREATE INDEX ix_whale_snapshot_runs_task_status "
                            "ON onchain_whale_snapshot_runs(task_name, status)"
                        )
                    )

    await conn.run_sync(_ensure)


async def ensure_outreach_delivery_compatibility(conn):
    """为非 SQLite 库补齐 outreach 运行所需列。"""
    def _load_schema(sync_conn):
        inspector = inspect(sync_conn)
        tables = set(inspector.get_table_names())
        columns: dict[str, set[str]] = {}
        column_info: dict[str, dict[str, object]] = {}
        for table_name in ("outreach_settings", "outreach_recipients", "outreach_deliveries", "outreach_campaigns"):
            if table_name in tables:
                table_columns = inspector.get_columns(table_name)
                columns[table_name] = {item["name"] for item in table_columns}
                column_info[table_name] = {item["name"]: item for item in table_columns}
        dialect_name = sync_conn.dialect.name
        return tables, columns, column_info, dialect_name

    tables, columns, column_info, dialect_name = await conn.run_sync(_load_schema)
    recipient_compat_columns = {
        "lead_type": "ALTER TABLE outreach_recipients ADD COLUMN lead_type VARCHAR(32) NOT NULL DEFAULT 'institution'",
        "job_title": "ALTER TABLE outreach_recipients ADD COLUMN job_title VARCHAR(160)",
        "social_url": "ALTER TABLE outreach_recipients ADD COLUMN social_url VARCHAR(500)",
        "focus_score": "ALTER TABLE outreach_recipients ADD COLUMN focus_score INTEGER NOT NULL DEFAULT 0",
    }
    if "outreach_recipients" in tables:
        existing_columns = columns.get("outreach_recipients", set())
        for column_name, ddl in recipient_compat_columns.items():
            if column_name not in existing_columns:
                await conn.execute(text(ddl))

    settings_compat_columns = {
        "global_hourly_cap": "ALTER TABLE outreach_settings ADD COLUMN global_hourly_cap INTEGER NOT NULL DEFAULT 45",
        "per_campaign_hourly_cap": "ALTER TABLE outreach_settings ADD COLUMN per_campaign_hourly_cap INTEGER NOT NULL DEFAULT 25",
    }
    if "outreach_settings" in tables:
        existing_columns = columns.get("outreach_settings", set())
        for column_name, ddl in settings_compat_columns.items():
            if column_name not in existing_columns:
                await conn.execute(text(ddl))

    if "outreach_campaigns" in tables and dialect_name == "postgresql":
        target_segment_column = column_info.get("outreach_campaigns", {}).get("target_segment", {})
        target_segment_type = str(target_segment_column.get("type", "")).upper()
        if "VARCHAR(32)" in target_segment_type or "CHARACTER VARYING(32)" in target_segment_type:
            await conn.execute(text("ALTER TABLE outreach_campaigns ALTER COLUMN target_segment TYPE VARCHAR(500)"))

    if "outreach_deliveries" not in tables:
        return

    delivery_compat_columns = {
        "rendered_text": "ALTER TABLE outreach_deliveries ADD COLUMN rendered_text TEXT",
        "sequence_group": "ALTER TABLE outreach_deliveries ADD COLUMN sequence_group VARCHAR(64)",
        "sequence_step": "ALTER TABLE outreach_deliveries ADD COLUMN sequence_step INTEGER NOT NULL DEFAULT 1",
        "delivery_source": "ALTER TABLE outreach_deliveries ADD COLUMN delivery_source VARCHAR(20) NOT NULL DEFAULT 'automatic'",
        "triggered_by_email": "ALTER TABLE outreach_deliveries ADD COLUMN triggered_by_email VARCHAR(255)",
    }
    existing_columns = columns.get("outreach_deliveries", set())
    for column_name, ddl in delivery_compat_columns.items():
        if column_name not in existing_columns:
            await conn.execute(text(ddl))


async def backfill_outreach_delivery_attempts(conn):
    """为历史 delivery 补一条最早可恢复的 attempt 记录。"""
    await conn.execute(
        text(
            """
            INSERT INTO outreach_delivery_attempts (
                delivery_id,
                template_id,
                attempted_at,
                status,
                delivery_source,
                triggered_by_email,
                rendered_subject,
                rendered_text,
                rendered_html,
                error_message,
                sent_at,
                created_at
            )
            SELECT
                d.id,
                d.template_id,
                COALESCE(d.sent_at, d.scheduled_for, d.created_at),
                d.status,
                COALESCE(d.delivery_source, 'automatic'),
                d.triggered_by_email,
                d.rendered_subject,
                d.rendered_text,
                d.rendered_html,
                d.error_message,
                d.sent_at,
                COALESCE(d.sent_at, d.scheduled_for, d.created_at)
            FROM outreach_deliveries d
            WHERE d.status IN ('sent', 'mocked', 'failed')
              AND NOT EXISTS (
                  SELECT 1
                  FROM outreach_delivery_attempts a
                  WHERE a.delivery_id = d.id
              )
            """
        )
    )


async def ping_db():
    """用于健康检查的数据库连通性探测。"""
    async with engine.connect() as conn:
        await conn.execute(text("SELECT 1"))
