from __future__ import annotations

import json
import math
import os
import hashlib
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import Iterable, Optional
from uuid import uuid4

from sqlalchemy import delete, desc, func, select

from app.config import settings
from app.database.connection import async_session_maker
from app.database.models import OnchainWhaleDailySnapshot, OnchainWhaleSnapshotRun
from app.market.utils import isoformat_z, utcnow
from app.onchain_whale.schemas import (
    WhaleAssetRadar,
    WhaleCoverage,
    WhaleEvidence,
    WhaleMethodology,
    WhalePublicResponse,
    WhaleRankSnapshot,
    WhaleSnapshotAddress,
    WhaleStoragePolicy,
    WhaleTopMover,
)


ASSET_KEYS: tuple[tuple[str, str], ...] = (("bitcoin", "BTC"), ("ethereum", "ETH"))
EXCHANGE_CLASSES = {"exchange_hot_wallet", "exchange_deposit", "exchange_cold_wallet", "exchange_inflow_pressure"}
CUSTODY_CLASSES = {"custody", "self_transfer_likely", "wallet_reorganization", "custody_migration"}
MAX_FLOW_EDGES_PER_ADDRESS = 20
MAX_PUBLIC_MOVERS_PER_ASSET = 2_000


@dataclass(frozen=True)
class CleanupReport:
    deleted_files: int
    released_bytes: int
    retained_files: int


def _parse_decimal(value: object) -> Decimal:
    if isinstance(value, Decimal):
        return value
    if value is None:
        return Decimal("0")
    try:
        return Decimal(str(value))
    except (InvalidOperation, ValueError):
        return Decimal("0")


def _to_float(value: Decimal | None) -> Optional[float]:
    if value is None:
        return None
    if not value.is_finite():
        return None
    return float(value)


def _clamp_int(value: float, low: int = 0, high: int = 100) -> int:
    return max(low, min(high, int(round(value))))


def _display_address(address: str) -> str:
    value = (address or "").strip()
    if len(value) <= 16:
        return value
    return f"{value[:8]}...{value[-6:]}"


def _parse_dt(raw: str | None) -> datetime:
    if not raw:
        return utcnow()
    value = raw.replace("Z", "+00:00")
    try:
        parsed = datetime.fromisoformat(value)
    except ValueError:
        return utcnow()
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


class OnchainWhaleRadarService:
    """Public radar backed by daily landing DB snapshots and short-lived cache files."""

    def __init__(
        self,
        cache_dir: str | Path | None = None,
        *,
        index_snapshot_dir: str | Path | None = None,
        cache_retention_hours: int | None = None,
        daily_retention_days: int | None = None,
        database_redline_mb: int | None = None,
    ) -> None:
        self.cache_dir = Path(cache_dir or settings.ONCHAIN_WHALE_CACHE_DIR)
        self.index_snapshot_dir = Path(index_snapshot_dir or settings.ONCHAIN_WHALE_INDEX_SNAPSHOT_DIR)
        self.cache_retention_hours = int(cache_retention_hours or settings.ONCHAIN_WHALE_CACHE_RETENTION_HOURS)
        self.daily_retention_days = int(daily_retention_days or settings.ONCHAIN_WHALE_DAILY_RETENTION_DAYS)
        self.database_redline_mb = int(database_redline_mb or settings.ONCHAIN_WHALE_DATABASE_REDLINE_MB)

    @property
    def latest_public_path(self) -> Path:
        return self.cache_dir / "latest_public.json"

    def snapshot_path(self, chain: str, asset: str, name: str) -> Path:
        return self.cache_dir / "snapshots" / chain / asset / f"{name}.json"

    def run_path(self, run_id: str) -> Path:
        return self.cache_dir / "runs" / f"{run_id}.json"

    def index_snapshot_path(self, chain: str, asset: str) -> Path:
        return self.index_snapshot_dir / chain / asset / "latest.json"

    def daily_snapshot_path(self, snapshot_date: date, chain: str, asset: str, rank_limit: int) -> Path:
        return (
            self.cache_dir
            / "daily"
            / snapshot_date.isoformat()
            / chain
            / asset
            / f"top_{rank_limit}.json"
        )

    def ensure_dirs(self) -> None:
        (self.cache_dir / "snapshots").mkdir(parents=True, exist_ok=True)
        (self.cache_dir / "runs").mkdir(parents=True, exist_ok=True)
        (self.cache_dir / "daily").mkdir(parents=True, exist_ok=True)

    async def get_public_payload(self, *, allow_refresh: bool = True) -> WhalePublicResponse:
        try:
            if self.latest_public_path.exists():
                payload = WhalePublicResponse.model_validate_json(self.latest_public_path.read_text())
                modified = datetime.fromtimestamp(self.latest_public_path.stat().st_mtime, tz=timezone.utc)
                expired = utcnow() - modified > timedelta(seconds=payload.cache_ttl_seconds)
                if not expired and (payload.btc.available or payload.eth.available or not allow_refresh):
                    return payload
                if not allow_refresh:
                    return payload.model_copy(update={"stale": True})
        except Exception:
            # Fail closed into an unavailable research view instead of surfacing cache corruption.
            pass
        if allow_refresh:
            return await self.refresh_public_cache()
        return self._empty_payload(stale=True, warning="onchain_whale_cache_unavailable")

    async def publish_snapshot(self, snapshot: WhaleRankSnapshot, *, target: str = "current") -> None:
        if target not in {"current", "prev_hour", "yesterday_anchor"}:
            raise ValueError(f"Unsupported snapshot target: {target}")
        self._validate_daily_snapshot(snapshot)
        snapshot = self._sanitize_snapshot(snapshot)
        path = self.snapshot_path(snapshot.chain, snapshot.asset, target)
        self._write_json_atomic(path, snapshot.model_dump(mode="json", by_alias=True))

    async def refresh_current_snapshots_from_index(self) -> dict[str, object]:
        """Import Top N snapshots produced by a self-built indexer into Layer C."""
        self.ensure_dirs()
        run_id = f"whale-index-import-{utcnow().strftime('%Y%m%dT%H%M%S')}-{uuid4().hex[:8]}"
        started_at = utcnow()
        imported: list[str] = []
        skipped: list[str] = []
        status = "success"
        error_message: str | None = None

        try:
            for chain, asset in ASSET_KEYS:
                path = self.index_snapshot_path(chain, asset)
                if not path.exists():
                    skipped.append(f"{chain}:{asset}:index_snapshot_missing")
                    continue
                snapshot = WhaleRankSnapshot.model_validate_json(path.read_text())
                if snapshot.chain != chain or snapshot.asset != asset:
                    raise ValueError(f"Index snapshot identity mismatch for {chain}:{asset}")
                self._validate_daily_snapshot(snapshot)
                snapshot = self._sanitize_snapshot(snapshot)
                await self.publish_snapshot(snapshot, target="current")
                imported.append(f"{chain}:{asset}")
            output = {"imported": imported, "skipped": skipped}
            return output
        except Exception as exc:
            status = "failed"
            error_message = str(exc)
            raise
        finally:
            self._write_run(
                run_id=run_id,
                task_name="marketing_whale_index_snapshot_import",
                started_at=started_at,
                status=status,
                output={"imported": imported, "skipped": skipped},
                error_message=error_message,
            )

    async def publish_daily_snapshot(
        self,
        *,
        snapshot_date: date | None = None,
        promote_to_yesterday_anchor: bool = True,
    ) -> dict[str, object]:
        """Publish daily Top N snapshots from current cache without writing raw chain data."""
        self.ensure_dirs()
        run_id = f"whale-daily-{utcnow().strftime('%Y%m%dT%H%M%S')}-{uuid4().hex[:8]}"
        started_at = utcnow()
        target_date = snapshot_date or utcnow().date()
        written: list[str] = []
        skipped: list[str] = []
        status = "success"
        error_message: str | None = None

        try:
            index_import = await self.refresh_current_snapshots_from_index()
            for chain, asset in ASSET_KEYS:
                current = self._load_snapshot(chain, asset, "current")
                if current is None:
                    skipped.append(f"{chain}:{asset}:current_missing")
                    continue
                self._validate_daily_snapshot(current)
                daily_path = self.daily_snapshot_path(target_date, chain, asset, current.rank_limit)
                self._write_json_atomic(daily_path, current.model_dump(mode="json", by_alias=True))
                written.append(str(daily_path))
                if promote_to_yesterday_anchor:
                    await self.publish_snapshot(current, target="yesterday_anchor")
            output = {
                "snapshot_date": target_date.isoformat(),
                "written": written,
                "skipped": skipped,
                "index_import": index_import,
                "promoted_to_yesterday_anchor": promote_to_yesterday_anchor,
            }
            return output
        except Exception as exc:
            status = "failed"
            error_message = str(exc)
            raise
        finally:
            self._write_run(
                run_id=run_id,
                task_name="marketing_whale_rank_snapshot_daily",
                started_at=started_at,
                status=status,
                output={
                    "snapshot_date": target_date.isoformat(),
                    "written": written,
                    "skipped": skipped,
                    "promoted_to_yesterday_anchor": promote_to_yesterday_anchor,
                },
                error_message=error_message,
            )

    async def refresh_public_cache(self) -> WhalePublicResponse:
        self.ensure_dirs()
        run_id = f"whale-{utcnow().strftime('%Y%m%dT%H%M%S')}-{uuid4().hex[:8]}"
        started_at = utcnow()
        output: dict[str, object] = {}
        status = "success"
        error_message: str | None = None

        try:
            warnings: list[str] = []
            db_error: str | None = None
            try:
                db_snapshots = await self.load_latest_database_snapshot_pairs()
            except Exception as exc:
                # Public research should degrade to the latest vetted file/index cache if
                # the landing DB is temporarily unavailable. The error is still recorded
                # in the run ledger so production can alert on the degraded source.
                db_snapshots = {}
                db_error = str(exc)
                warnings.append("database_daily_snapshot_unavailable")

            index_import: dict[str, object] | None = None
            snapshot_pairs: dict[tuple[str, str], tuple[WhaleRankSnapshot | None, WhaleRankSnapshot | None]] = {}
            for chain, asset in ASSET_KEYS:
                current, yesterday = db_snapshots.get((chain, asset), (None, None))
                if current is None:
                    current = self._load_snapshot(chain, asset, "current")
                    yesterday = self._load_snapshot(chain, asset, "yesterday_anchor")
                snapshot_pairs[(chain, asset)] = (current, yesterday)

            if any(current is None for current, _yesterday in snapshot_pairs.values()):
                index_import = await self.refresh_current_snapshots_from_index()
                for chain, asset in ASSET_KEYS:
                    current, yesterday = snapshot_pairs[(chain, asset)]
                    if current is None:
                        snapshot_pairs[(chain, asset)] = (
                            self._load_snapshot(chain, asset, "current"),
                            self._load_snapshot(chain, asset, "yesterday_anchor"),
                        )

            assets = {}
            for chain, asset in ASSET_KEYS:
                current, yesterday = snapshot_pairs[(chain, asset)]
                assets[asset] = self._build_asset_radar(chain=chain, asset=asset, current=current, yesterday=yesterday)
                warnings.extend(assets[asset].warnings)

            payload = WhalePublicResponse(
                asOf=isoformat_z(utcnow()),
                stale=False,
                cacheTtlSeconds=min(self.cache_retention_hours * 3600, 3600),
                sourceMode="direct_chain_index_cache",
                delayHours=1,
                btc=assets["BTC"],
                eth=assets["ETH"],
                methodology=WhaleMethodology(),
                storagePolicy=self._storage_policy(),
                warnings=warnings,
            )
            self._write_json_atomic(self.latest_public_path, payload.model_dump(mode="json", by_alias=True))
            await self.rotate_current_snapshots()
            output = {
                "btc_available": payload.btc.available,
                "eth_available": payload.eth.available,
                "warnings": warnings,
                "source": "database_daily_snapshot" if db_snapshots else "file_index_snapshot",
                "database_error": db_error,
                "index_import": index_import,
            }
            return payload
        except Exception as exc:
            status = "failed"
            error_message = str(exc)
            stale = await self.get_public_payload(allow_refresh=False)
            return stale.model_copy(update={"stale": True})
        finally:
            self._write_run(
                run_id=run_id,
                task_name="marketing_whale_flow_radar_refresh_hourly",
                started_at=started_at,
                status=status,
                output=output,
                error_message=error_message,
            )

    async def import_snapshot_to_database(
        self,
        snapshot: WhaleRankSnapshot,
        *,
        snapshot_date: date | None = None,
        run_id: str | None = None,
    ) -> dict[str, object]:
        """Idempotently store one daily Top N snapshot in the landing database."""
        self._validate_daily_snapshot(snapshot)
        snapshot = self._sanitize_snapshot(snapshot)
        target_date = snapshot_date or _parse_dt(snapshot.snapshot_time).date()
        run_id = run_id or f"whale-db-import-{utcnow().strftime('%Y%m%dT%H%M%S')}-{uuid4().hex[:8]}"
        started_at = utcnow()
        source_hash = self._snapshot_hash(snapshot)
        rows_imported = 0
        status = "success"
        error_message: str | None = None
        output: dict[str, object] = {}

        try:
            async with async_session_maker() as session:
                async with session.begin():
                    await session.execute(
                        delete(OnchainWhaleDailySnapshot).where(
                            OnchainWhaleDailySnapshot.snapshot_date == target_date.isoformat(),
                            OnchainWhaleDailySnapshot.asset == snapshot.asset,
                        )
                    )
                    for row in snapshot.addresses:
                        evidence = dict(row.evidence or {})
                        source_url = evidence.get("sourceUrl")
                        flow_edges_payload = [
                            edge.model_dump(mode="json", by_alias=True) for edge in row.flow_edges[:MAX_FLOW_EDGES_PER_ADDRESS]
                        ]
                        record = OnchainWhaleDailySnapshot(
                            snapshot_date=target_date.isoformat(),
                            snapshot_time=snapshot.snapshot_time,
                            chain=snapshot.chain,
                            asset=snapshot.asset,
                            rank=row.rank,
                            rank_limit=snapshot.rank_limit,
                            address=row.address,
                            balance=row.balance,
                            balance_usd=_parse_decimal(row.balance_usd) if row.balance_usd is not None else None,
                            label=row.label or "unknown",
                            label_confidence=_parse_decimal(row.label_confidence),
                            destination_class=row.destination_class,
                            flow_confidence=_parse_decimal(row.flow_confidence) if row.flow_confidence is not None else None,
                            flow_edges_json=json.dumps(flow_edges_payload, ensure_ascii=False, separators=(",", ":"), sort_keys=True),
                            evidence_json=json.dumps(evidence, ensure_ascii=False, separators=(",", ":"), sort_keys=True),
                            source_mode=snapshot.source_mode,
                            source_url=str(source_url) if source_url else None,
                            raw_hash=self._row_hash(snapshot, row),
                        )
                        session.add(record)
                        rows_imported += 1

                    output = {
                        "snapshot_date": target_date.isoformat(),
                        "chain": snapshot.chain,
                        "asset": snapshot.asset,
                        "rank_limit": snapshot.rank_limit,
                        "rows_imported": rows_imported,
                        "source_mode": snapshot.source_mode,
                        "source_hash": source_hash,
                    }
                    session.add(
                        OnchainWhaleSnapshotRun(
                            run_id=run_id,
                            task_name="marketing_whale_daily_snapshot_database_import",
                            snapshot_date=target_date.isoformat(),
                            chain=snapshot.chain,
                            asset=snapshot.asset,
                            rank_limit=snapshot.rank_limit,
                            source_mode=snapshot.source_mode,
                            source_hash=source_hash,
                            rows_imported=rows_imported,
                            status=status,
                            output_json=json.dumps(output, ensure_ascii=False, separators=(",", ":"), sort_keys=True),
                            error_message=None,
                            started_at=started_at.replace(tzinfo=None),
                            finished_at=utcnow().replace(tzinfo=None),
                        )
                    )
            return output
        except Exception as exc:
            status = "failed"
            error_message = str(exc)
            try:
                async with async_session_maker() as session:
                    async with session.begin():
                        session.add(
                            OnchainWhaleSnapshotRun(
                                run_id=run_id,
                                task_name="marketing_whale_daily_snapshot_database_import",
                                snapshot_date=target_date.isoformat(),
                                chain=snapshot.chain,
                                asset=snapshot.asset,
                                rank_limit=snapshot.rank_limit,
                                source_mode=snapshot.source_mode,
                                source_hash=source_hash,
                                rows_imported=rows_imported,
                                status=status,
                                output_json=json.dumps(output, ensure_ascii=False, separators=(",", ":"), sort_keys=True),
                                error_message=error_message,
                                started_at=started_at.replace(tzinfo=None),
                                finished_at=utcnow().replace(tzinfo=None),
                            )
                        )
            except Exception:
                pass
            raise

    async def import_index_snapshots_to_database(self, *, snapshot_date: date | None = None) -> dict[str, object]:
        imported = []
        skipped = []
        for chain, asset in ASSET_KEYS:
            path = self.index_snapshot_path(chain, asset)
            if not path.exists():
                skipped.append(f"{chain}:{asset}:index_snapshot_missing")
                continue
            snapshot = WhaleRankSnapshot.model_validate_json(path.read_text())
            if snapshot.chain != chain or snapshot.asset != asset:
                raise ValueError(f"Index snapshot identity mismatch for {chain}:{asset}")
            imported.append(await self.import_snapshot_to_database(snapshot, snapshot_date=snapshot_date))
        return {"imported": imported, "skipped": skipped}

    async def load_latest_database_snapshot_pairs(
        self,
    ) -> dict[tuple[str, str], tuple[WhaleRankSnapshot | None, WhaleRankSnapshot | None]]:
        result: dict[tuple[str, str], tuple[WhaleRankSnapshot | None, WhaleRankSnapshot | None]] = {}
        async with async_session_maker() as session:
            for chain, asset in ASSET_KEYS:
                dates_result = await session.execute(
                    select(OnchainWhaleDailySnapshot.snapshot_date)
                    .where(
                        OnchainWhaleDailySnapshot.chain == chain,
                        OnchainWhaleDailySnapshot.asset == asset,
                    )
                    .group_by(OnchainWhaleDailySnapshot.snapshot_date)
                    .order_by(desc(OnchainWhaleDailySnapshot.snapshot_date))
                    .limit(2)
                )
                dates = [row[0] for row in dates_result.fetchall()]
                if not dates:
                    continue
                current = await self._load_database_snapshot(session, chain=chain, asset=asset, snapshot_date=dates[0])
                prior = (
                    await self._load_database_snapshot(session, chain=chain, asset=asset, snapshot_date=dates[1])
                    if len(dates) > 1
                    else None
                )
                result[(chain, asset)] = (current, prior)
        return result

    async def cleanup_database_snapshots(self, *, now: datetime | None = None) -> dict[str, object]:
        cutoff = (now or utcnow()).date() - timedelta(days=self.daily_retention_days)
        async with async_session_maker() as session:
            async with session.begin():
                rows_result = await session.execute(
                    select(func.count()).select_from(OnchainWhaleDailySnapshot).where(
                        OnchainWhaleDailySnapshot.snapshot_date < cutoff.isoformat()
                    )
                )
                runs_result = await session.execute(
                    select(func.count()).select_from(OnchainWhaleSnapshotRun).where(
                        OnchainWhaleSnapshotRun.snapshot_date.is_not(None),
                        OnchainWhaleSnapshotRun.snapshot_date < cutoff.isoformat(),
                    )
                )
                rows_deleted = int(rows_result.scalar() or 0)
                runs_deleted = int(runs_result.scalar() or 0)
                await session.execute(
                    delete(OnchainWhaleDailySnapshot).where(
                        OnchainWhaleDailySnapshot.snapshot_date < cutoff.isoformat()
                    )
                )
                await session.execute(
                    delete(OnchainWhaleSnapshotRun).where(
                        OnchainWhaleSnapshotRun.snapshot_date.is_not(None),
                        OnchainWhaleSnapshotRun.snapshot_date < cutoff.isoformat(),
                    )
                )
        return {
            "cutoff_date": cutoff.isoformat(),
            "rows_deleted": rows_deleted,
            "runs_deleted": runs_deleted,
            "retention_days": self.daily_retention_days,
        }

    async def _load_database_snapshot(self, session, *, chain: str, asset: str, snapshot_date: str) -> WhaleRankSnapshot | None:
        rows_result = await session.execute(
            select(OnchainWhaleDailySnapshot)
            .where(
                OnchainWhaleDailySnapshot.chain == chain,
                OnchainWhaleDailySnapshot.asset == asset,
                OnchainWhaleDailySnapshot.snapshot_date == snapshot_date,
            )
            .order_by(OnchainWhaleDailySnapshot.rank.asc())
        )
        rows = list(rows_result.scalars().all())
        if not rows:
            return None
        first = rows[0]
        if self._is_non_production_source(first.source_mode):
            return None
        return WhaleRankSnapshot(
            chain=chain,
            asset=asset,
            snapshotBlock=0,
            snapshotTime=first.snapshot_time,
            rankLimit=first.rank_limit,
            sourceMode=first.source_mode,
            addresses=[
                WhaleSnapshotAddress(
                    address=row.address,
                    rank=row.rank,
                    balance=row.balance,
                    balanceUsd=_to_float(_parse_decimal(row.balance_usd)) if row.balance_usd is not None else None,
                    label=row.label or "unknown",
                    labelConfidence=_to_float(_parse_decimal(row.label_confidence)) or 0.0,
                    destinationClass=row.destination_class,
                    flowConfidence=_to_float(_parse_decimal(row.flow_confidence)) if row.flow_confidence is not None else None,
                    flowEdges=json.loads(row.flow_edges_json or "[]"),
                    evidence=json.loads(row.evidence_json or "{}"),
                )
                for row in rows
            ],
        )

    async def rotate_current_snapshots(self) -> None:
        for chain, asset in ASSET_KEYS:
            current = self.snapshot_path(chain, asset, "current")
            if not current.exists():
                continue
            prev = self.snapshot_path(chain, asset, "prev_hour")
            prev.parent.mkdir(parents=True, exist_ok=True)
            self._write_json_atomic(prev, json.loads(current.read_text()))

    async def cleanup_expired(self, *, now: datetime | None = None) -> CleanupReport:
        self.ensure_dirs()
        cutoff = (now or utcnow()) - timedelta(hours=self.cache_retention_hours)
        protected = {self.latest_public_path.resolve()}
        for chain, asset in ASSET_KEYS:
            for name in ("current", "prev_hour", "yesterday_anchor"):
                protected.add(self.snapshot_path(chain, asset, name).resolve())

        deleted = 0
        released = 0
        retained = 0
        daily_root = (self.cache_dir / "daily").resolve()
        for path in self.cache_dir.rglob("*"):
            if not path.is_file():
                continue
            try:
                resolved = path.resolve()
                stat = path.stat()
            except FileNotFoundError:
                continue
            if resolved == daily_root or daily_root in resolved.parents:
                retained += 1
                continue
            if resolved in protected:
                retained += 1
                continue
            modified = datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc)
            if modified >= cutoff:
                retained += 1
                continue
            released += stat.st_size
            path.unlink(missing_ok=True)
            deleted += 1

        return CleanupReport(deleted_files=deleted, released_bytes=released, retained_files=retained)

    async def daily_snapshot_retention(self, *, now: datetime | None = None) -> CleanupReport:
        self.ensure_dirs()
        cutoff = (now or utcnow()) - timedelta(days=self.daily_retention_days)
        daily_dir = self.cache_dir / "daily"
        deleted = 0
        released = 0
        retained = 0
        for path in daily_dir.rglob("*"):
            if not path.is_file():
                continue
            stat = path.stat()
            modified = datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc)
            if modified >= cutoff:
                retained += 1
                continue
            released += stat.st_size
            path.unlink(missing_ok=True)
            deleted += 1
        return CleanupReport(deleted_files=deleted, released_bytes=released, retained_files=retained)

    def _build_asset_radar(
        self,
        *,
        chain: str,
        asset: str,
        current: WhaleRankSnapshot | None,
        yesterday: WhaleRankSnapshot | None,
    ) -> WhaleAssetRadar:
        if current is None:
            return self._empty_asset(chain, asset, warning=f"{asset.lower()}_snapshot_unavailable")

        current_map = {row.address: row for row in current.addresses}
        yesterday_map = {row.address: row for row in yesterday.addresses} if yesterday else {}
        movers = self._build_top_movers(chain, asset, current, current_map, yesterday, yesterday_map)
        label_coverage = self._label_coverage(current.addresses)
        confidence = min(
            0.95,
            0.35
            + min(len(current.addresses), max(current.rank_limit, 1)) / max(current.rank_limit, 1) * 0.25
            + (0.25 if yesterday else 0.0)
            + label_coverage * 0.15,
        )
        exchange_pressure = self._score_by_destination(movers, EXCHANGE_CLASSES)
        custody_score = self._score_by_destination(movers, CUSTODY_CLASSES)
        rank_score = self._rank_momentum_score(movers)
        warnings = []
        if not yesterday:
            warnings.append(f"{asset.lower()}_yesterday_anchor_missing")
        if len(current.addresses) < min(current.rank_limit, 100):
            warnings.append(f"{asset.lower()}_coverage_below_rank_limit")

        return WhaleAssetRadar(
            available=True,
            rankMomentumScore=rank_score,
            exchangeInflowPressure=exchange_pressure,
            custodyMigrationScore=custody_score,
            confidence=round(confidence, 4),
            coverage=WhaleCoverage(
                rankLimit=current.rank_limit,
                snapshotMode=current.source_mode,
                confidence=round(confidence, 4),
                indexedAddresses=len(current.addresses),
                hasYesterdayAnchor=bool(yesterday),
            ),
            topMovers=movers[: self._public_mover_limit(current, yesterday)],
            warnings=warnings,
        )

    def _public_mover_limit(self, current: WhaleRankSnapshot, yesterday: WhaleRankSnapshot | None) -> int:
        """Keep both current Top N and prior Top N so exited addresses remain visible."""
        prior_limit = yesterday.rank_limit if yesterday else 0
        return min(MAX_PUBLIC_MOVERS_PER_ASSET, max(current.rank_limit, prior_limit, 1) * 2)

    def _build_top_movers(
        self,
        chain: str,
        asset: str,
        current: WhaleRankSnapshot,
        current_map: dict[str, WhaleSnapshotAddress],
        yesterday: WhaleRankSnapshot | None,
        yesterday_map: dict[str, WhaleSnapshotAddress],
    ) -> list[WhaleTopMover]:
        candidates: list[WhaleTopMover] = []
        addresses = set(current_map) | set(yesterday_map)
        for address in addresses:
            now_row = current_map.get(address)
            prior_row = yesterday_map.get(address)
            if not now_row and not prior_row:
                continue
            has_comparable_balance = now_row is not None and prior_row is not None
            balance_now = _parse_decimal(now_row.balance if now_row else "0")
            balance_prior = _parse_decimal(prior_row.balance if prior_row else "0")
            balance_delta = balance_now - balance_prior if has_comparable_balance else None
            prior_usd = _parse_decimal(prior_row.balance_usd if prior_row and prior_row.balance_usd is not None else None)
            now_usd = _parse_decimal(now_row.balance_usd if now_row and now_row.balance_usd is not None else None)
            balance_delta_usd = (
                now_usd - prior_usd
                if has_comparable_balance and (now_usd or prior_usd)
                else None
            )
            balance_delta_pct = None
            if has_comparable_balance and balance_prior != 0 and balance_delta is not None:
                balance_delta_pct = _to_float(balance_delta / balance_prior)
            rank_delta = None
            if now_row and prior_row:
                # Positive means the address moved down in rank, matching the public table:
                # yesterday #1 -> today #5 is +4; yesterday #5 -> today #1 is -4.
                rank_delta = now_row.rank - prior_row.rank
            if has_comparable_balance and balance_delta is not None:
                if balance_delta > 0:
                    change_type = "increase"
                elif balance_delta < 0:
                    change_type = "decrease"
                else:
                    change_type = "unchanged"
            elif now_row and not prior_row and yesterday is not None:
                change_type = "entered_top"
            elif prior_row and not now_row:
                change_type = "exited_top"
            else:
                change_type = "baseline"

            row = now_row or prior_row
            destination_class = (now_row.destination_class if now_row else None) or "unknown"
            flow_confidence = now_row.flow_confidence if now_row and now_row.flow_confidence is not None else 0.0
            flow_edges = list(now_row.flow_edges if now_row else [])
            inflow_native = sum(edge.amount_native or 0.0 for edge in flow_edges if edge.direction == "inflow")
            outflow_native = sum(edge.amount_native or 0.0 for edge in flow_edges if edge.direction == "outflow")
            inflow_usd_values = [edge.amount_usd or 0.0 for edge in flow_edges if edge.direction == "inflow"]
            outflow_usd_values = [edge.amount_usd or 0.0 for edge in flow_edges if edge.direction == "outflow"]
            inflow_usd = sum(inflow_usd_values) if inflow_usd_values else None
            outflow_usd = sum(outflow_usd_values) if outflow_usd_values else None
            evidence = WhaleEvidence(
                sourceMode=current.source_mode,
                snapshotBlock=current.snapshot_block,
                priorSnapshotBlock=yesterday.snapshot_block if yesterday else None,
                reason="rank_or_balance_delta_from_daily_top_n_snapshot",
                notes=[
                    "Address rank is not entity rank.",
                    "Exchange inflow is a sell-pressure proxy, not confirmed selling.",
                ],
            )
            candidates.append(
                WhaleTopMover(
                    chain=chain,
                    asset=asset,
                    address=address,
                    addressDisplay=_display_address(address),
                    label=row.label,
                    priorRank=prior_row.rank if prior_row else None,
                    currentRank=now_row.rank if now_row else None,
                    rankDelta=rank_delta,
                    priorBalance=_to_float(balance_prior) if prior_row else None,
                    currentBalance=_to_float(balance_now) if now_row else None,
                    priorBalanceUsd=_to_float(prior_usd) if prior_row and prior_row.balance_usd is not None else None,
                    currentBalanceUsd=_to_float(now_usd) if now_row and now_row.balance_usd is not None else None,
                    balanceDelta=_to_float(balance_delta) if balance_delta is not None else None,
                    balanceDeltaPct=balance_delta_pct,
                    balanceDeltaUsd=_to_float(balance_delta_usd) if balance_delta_usd is not None else None,
                    changeType=change_type,
                    inflowNative=inflow_native,
                    outflowNative=outflow_native,
                    inflowUsd=inflow_usd,
                    outflowUsd=outflow_usd,
                    destinationClass=destination_class,
                    flowConfidence=flow_confidence,
                    flowEdges=flow_edges[:20],
                    evidence=evidence,
                )
            )

        def sort_key(mover: WhaleTopMover) -> float:
            if mover.balance_delta_usd is not None:
                return abs(mover.balance_delta_usd)
            if mover.balance_delta is not None:
                return abs(mover.balance_delta)
            if mover.rank_delta is not None:
                return abs(mover.rank_delta) * 1_000_000.0
            rank = mover.current_rank or mover.prior_rank or 1_000_000
            return -float(rank) / 1_000_000.0

        return sorted(candidates, key=sort_key, reverse=True)

    def _score_by_destination(self, movers: Iterable[WhaleTopMover], classes: set[str]) -> int:
        weighted = 0.0
        total = 0.0
        for mover in movers:
            amount = abs(mover.balance_delta_usd or 0.0)
            if amount <= 0:
                amount = abs(mover.balance_delta or 0.0)
            if amount <= 0:
                continue
            total += amount
            if mover.destination_class in classes and (mover.balance_delta or 0) < 0:
                weighted += amount * max(mover.flow_confidence, 0.25)
        if total <= 0:
            return 0
        return _clamp_int((weighted / total) * 100)

    def _rank_momentum_score(self, movers: Iterable[WhaleTopMover]) -> int:
        pressure = 0.0
        for mover in movers:
            usd = mover.balance_delta_usd or 0.0
            rank_delta = mover.rank_delta or 0
            if usd < 0:
                pressure += min(abs(usd) / 10_000_000.0, 15.0)
            elif usd > 0:
                pressure -= min(abs(usd) / 10_000_000.0, 15.0)
            pressure += max(min(rank_delta / 10.0, 5.0), -5.0)
        return _clamp_int(50 + pressure)

    def _label_coverage(self, rows: list[WhaleSnapshotAddress]) -> float:
        if not rows:
            return 0.0
        scored = [row.label_confidence for row in rows if row.label != "unknown"]
        return sum(scored) / len(rows)

    def _load_snapshot(self, chain: str, asset: str, name: str) -> WhaleRankSnapshot | None:
        path = self.snapshot_path(chain, asset, name)
        if not path.exists():
            return None
        try:
            snapshot = WhaleRankSnapshot.model_validate_json(path.read_text())
            if self._is_non_production_source(snapshot.source_mode):
                return None
            return snapshot
        except Exception:
            return None

    def _validate_daily_snapshot(self, snapshot: WhaleRankSnapshot) -> None:
        if self._is_non_production_source(snapshot.source_mode):
            raise ValueError(f"{snapshot.chain}:{snapshot.asset} snapshot source is not allowed for public data")
        if not snapshot.addresses:
            raise ValueError(f"{snapshot.chain}:{snapshot.asset} daily snapshot has no rows")
        if len(snapshot.addresses) > snapshot.rank_limit:
            raise ValueError(f"{snapshot.chain}:{snapshot.asset} daily snapshot exceeds rank limit")
        ranks = [row.rank for row in snapshot.addresses]
        if len(set(ranks)) != len(ranks):
            raise ValueError(f"{snapshot.chain}:{snapshot.asset} daily snapshot has duplicate ranks")
        if min(ranks) < 1:
            raise ValueError(f"{snapshot.chain}:{snapshot.asset} daily snapshot rank must be positive")
        for row in snapshot.addresses:
            if _parse_decimal(row.balance) < 0:
                raise ValueError(f"{snapshot.chain}:{snapshot.asset} daily snapshot has negative balance")

    def _sanitize_snapshot(self, snapshot: WhaleRankSnapshot) -> WhaleRankSnapshot:
        addresses = []
        for row in sorted(snapshot.addresses, key=lambda item: item.rank):
            if len(row.flow_edges) > MAX_FLOW_EDGES_PER_ADDRESS:
                row = row.model_copy(update={"flow_edges": row.flow_edges[:MAX_FLOW_EDGES_PER_ADDRESS]})
            addresses.append(row)
        return snapshot.model_copy(update={"addresses": addresses})

    def _is_non_production_source(self, source_mode: str) -> bool:
        value = (source_mode or "").strip().lower()
        return any(marker in value for marker in ("sample", "demo", "mock", "fixture", "test_only"))

    def _empty_asset(self, chain: str, asset: str, warning: str) -> WhaleAssetRadar:
        return WhaleAssetRadar(
            available=False,
            rankMomentumScore=0,
            exchangeInflowPressure=0,
            custodyMigrationScore=0,
            confidence=0.0,
            coverage=WhaleCoverage(
                rankLimit=settings.ONCHAIN_WHALE_RANK_LIMIT,
                snapshotMode="unavailable",
                confidence=0.0,
                indexedAddresses=0,
                hasYesterdayAnchor=False,
            ),
            topMovers=[],
            warnings=[warning],
        )

    def _empty_payload(self, *, stale: bool, warning: str) -> WhalePublicResponse:
        return WhalePublicResponse(
            asOf=isoformat_z(utcnow()),
            stale=stale,
            cacheTtlSeconds=min(self.cache_retention_hours * 3600, 3600),
            sourceMode="unavailable",
            delayHours=1,
            btc=self._empty_asset("bitcoin", "BTC", "btc_snapshot_unavailable"),
            eth=self._empty_asset("ethereum", "ETH", "eth_snapshot_unavailable"),
            methodology=WhaleMethodology(),
            storagePolicy=self._storage_policy(),
            warnings=[warning],
        )

    def _storage_policy(self) -> WhaleStoragePolicy:
        return WhaleStoragePolicy(
            storageMode="layered_index_daily_snapshot_public_cache",
            indexStateInTradingDb=False,
            rawChainDataInBusinessDb=False,
            dailySnapshotRetentionDays=self.daily_retention_days,
            cacheRetentionHours=self.cache_retention_hours,
            databaseRedlineMb=self.database_redline_mb,
        )

    def _snapshot_hash(self, snapshot: WhaleRankSnapshot) -> str:
        payload = snapshot.model_dump(mode="json", by_alias=True)
        encoded = json.dumps(payload, ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode("utf-8")
        return hashlib.sha256(encoded).hexdigest()

    def _row_hash(self, snapshot: WhaleRankSnapshot, row: WhaleSnapshotAddress) -> str:
        payload = {
            "snapshotTime": snapshot.snapshot_time,
            "sourceMode": snapshot.source_mode,
            "asset": snapshot.asset,
            "rank": row.rank,
            "address": row.address,
            "balance": row.balance,
            "balanceUsd": row.balance_usd,
            "label": row.label,
            "destinationClass": row.destination_class,
            "evidence": row.evidence,
        }
        encoded = json.dumps(payload, ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode("utf-8")
        return hashlib.sha256(encoded).hexdigest()

    def _write_json_atomic(self, path: Path, payload: dict[str, object]) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        with NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, delete=False) as tmp:
            json.dump(payload, tmp, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
            tmp.write("\n")
            tmp_path = Path(tmp.name)
        os.replace(tmp_path, path)

    def _write_run(
        self,
        *,
        run_id: str,
        task_name: str,
        started_at: datetime,
        status: str,
        output: dict[str, object],
        error_message: str | None,
    ) -> None:
        payload = {
            "run_id": run_id,
            "task_name": task_name,
            "started_at": isoformat_z(started_at),
            "finished_at": isoformat_z(utcnow()),
            "status": status,
            "output": output,
            "error_message": error_message,
        }
        self._write_json_atomic(self.run_path(run_id), payload)


onchain_whale_service = OnchainWhaleRadarService()
