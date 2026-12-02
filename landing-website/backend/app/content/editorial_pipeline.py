from __future__ import annotations

import asyncio
import hashlib
import json
import re
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from random import Random
from typing import Any, Literal
from urllib.parse import urlparse

import httpx

from app.content.schemas import ManagedInsightArticlePayload
from app.content.news_evidence import NewsEvidence, fetch_current_news
from app.content.store import content_store, utc_now_iso
from app.market.exchanges.okx import OKXPublicClient
from app.market.service import market_service


ScheduleSlot = Literal["manual", "tuesday", "friday"]
TemplateKey = Literal[
    "macro-pulse",
    "trend-balance",
    "selloff-audit",
    "policy-crossfire",
    "positioning-shift",
    "volatility-regime",
    "expiry-focus",
    "leadership-rotation",
    "rebound-repair",
]
SectionKey = Literal["macro", "btc", "eth", "technical", "risk", "positioning", "volatility", "rotation", "expiry"]
MarketRegime = Literal["uptrend", "stress", "mixed", "range"]
ToneProfile = Literal[
    "calm_confident",
    "measured_optimistic",
    "breakout_alert",
    "trend_extension",
    "defensive_sharp",
    "liquidation_watch",
    "fragile_rebound",
    "anxious_range",
    "coiled_range",
    "impatient_range",
    "skeptical_balanced",
    "rotation_watch",
]


@dataclass
class CandlePoint:
    timestamp: datetime
    open: float
    high: float
    low: float
    close: float
    volume: float


@dataclass
class TechnicalSnapshot:
    last_close: float
    day_change_pct: float
    week_change_pct: float
    month_change_pct: float
    sma20: float | None
    sma50: float | None
    support_20d: float | None
    resistance_20d: float | None
    rsi14: float | None
    volume_ratio: float | None
    candle_bias: str
    as_of: datetime | None = None


@dataclass
class OptionsSnapshot:
    reference_price: float | None
    total_open_interest: float
    total_volume_24h: float
    atm_iv: float | None
    put_call_ratio: float | None
    front_expiry_share: float | None
    as_of: datetime | None = None
    sources_online: int = 0
    stale_rows: int = 0
    top_call_strikes: list[float] = field(default_factory=list)
    top_put_strikes: list[float] = field(default_factory=list)
    top_expiries: list[str] = field(default_factory=list)


@dataclass
class SymbolContext:
    underlying: str
    options: OptionsSnapshot
    technical: TechnicalSnapshot


@dataclass
class EditorialBrief:
    as_of: str | None = None
    macro_data: list[str] = field(default_factory=list)
    monetary_policy: list[str] = field(default_factory=list)
    political_speeches: list[str] = field(default_factory=list)
    policy_tailwinds: list[str] = field(default_factory=list)
    policy_headwinds: list[str] = field(default_factory=list)
    watch_items: list[str] = field(default_factory=list)
    citations: list[str] = field(default_factory=list)
    source_path: str | None = None

    @property
    def has_context(self) -> bool:
        return any(
            (
                self.macro_data,
                self.monetary_policy,
                self.political_speeches,
                self.policy_tailwinds,
                self.policy_headwinds,
                self.watch_items,
            )
        )


@dataclass
class ArticleContext:
    as_of: date
    slot: ScheduleSlot
    template: TemplateKey
    regime: MarketRegime
    tone: ToneProfile
    btc: SymbolContext
    eth: SymbolContext
    brief: EditorialBrief
    news_evidence: list[NewsEvidence] = field(default_factory=list)
    generated_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))


@dataclass
class RenderedDraft:
    article: ManagedInsightArticlePayload
    markdown: str
    metadata: dict[str, Any]


TEMPLATE_ORDER: tuple[TemplateKey, ...] = (
    "macro-pulse",
    "trend-balance",
    "selloff-audit",
    "policy-crossfire",
    "positioning-shift",
    "volatility-regime",
    "expiry-focus",
    "leadership-rotation",
    "rebound-repair",
)


TEMPLATE_META: dict[TemplateKey, dict[str, str]] = {
    "macro-pulse": {
        "badge": "Weekly Macro",
        "category": "Macro Pulse",
    },
    "trend-balance": {
        "badge": "Trend Check",
        "category": "Trend Check",
    },
    "selloff-audit": {
        "badge": "Selloff Audit",
        "category": "Risk Review",
    },
    "policy-crossfire": {
        "badge": "Policy Watch",
        "category": "Policy Watch",
    },
    "positioning-shift": {
        "badge": "Positioning Shift",
        "category": "Positioning Shift",
    },
    "volatility-regime": {
        "badge": "Volatility Regime",
        "category": "Volatility Regime",
    },
    "expiry-focus": {
        "badge": "Expiry Focus",
        "category": "Expiry Focus",
    },
    "leadership-rotation": {
        "badge": "Leadership Rotation",
        "category": "Leadership Rotation",
    },
    "rebound-repair": {
        "badge": "Rebound Repair",
        "category": "Repair Check",
    },
}


SECTION_HEADINGS: dict[TemplateKey, dict[SectionKey, str]] = {
    "macro-pulse": {
        "macro": "Macro pulse: liquidity remains the first input",
        "positioning": "Positioning is constructive, not carefree",
        "btc": "BTC still carries the cleaner conviction",
        "eth": "ETH keeps the richer premium",
        "risk": "What would actually change the view",
    },
    "trend-balance": {
        "macro": "The backdrop is helpful, but not generous",
        "btc": "Bitcoin is still leading the tape",
        "technical": "The chart is cleaner than the headlines",
        "eth": "Ethereum still carries the richer volatility premium",
        "risk": "Where the trend still needs to hold",
    },
    "selloff-audit": {
        "macro": "Macro conditions are still not offering relief",
        "volatility": "Volatility is still writing the script",
        "btc": "BTC structure: conviction is still being tested",
        "eth": "ETH volatility is still marking the pressure",
        "risk": "What would need to improve",
    },
    "policy-crossfire": {
        "macro": "Policy and politics are back in the driver’s seat",
        "rotation": "Leadership still depends on which narrative sticks",
        "btc": "BTC remains the cleaner expression of conviction",
        "eth": "ETH is trading the same tape with a higher volatility premium",
        "risk": "What the market still has to prove",
    },
    "positioning-shift": {
        "positioning": "The positioning map is moving before price fully confirms",
        "btc": "BTC remains the primary balance sheet",
        "eth": "ETH is still the higher-beta question",
        "technical": "Charts decide whether the repositioning can hold",
        "risk": "Where the repositioning could fail",
    },
    "volatility-regime": {
        "volatility": "Implied volatility is setting the weekly tone",
        "expiry": "The front-end expiry stack matters more than usual",
        "btc": "BTC can absorb stress better, but not ignore it",
        "eth": "ETH still carries the more expensive optionality",
        "risk": "What would cool the volatility regime",
    },
    "expiry-focus": {
        "expiry": "Front-end expiries are shaping the script",
        "btc": "BTC strikes still define the main battlefield",
        "eth": "ETH remains the more reactive expiry trade",
        "technical": "Spot still has to validate the expiry read",
        "risk": "What to watch into the roll",
    },
    "leadership-rotation": {
        "rotation": "Leadership is rotating, not broadening cleanly",
        "btc": "BTC still sets the quality bar",
        "eth": "ETH can lead bursts without owning the tape",
        "macro": "Macro only matters if rotation starts confirming it",
        "risk": "What would turn rotation into trend",
    },
    "rebound-repair": {
        "technical": "The bounce is visible, but the damage is not gone",
        "volatility": "Volatility has eased, not reset",
        "btc": "BTC repair looks better, not finished",
        "eth": "ETH still needs more proof",
        "risk": "What would turn relief into repair",
    },
}


TEMPLATE_BLUEPRINTS: dict[TemplateKey, list[SectionKey]] = {
    "macro-pulse": ["macro", "positioning", "btc", "eth", "risk"],
    "trend-balance": ["macro", "btc", "technical", "eth", "risk"],
    "selloff-audit": ["macro", "volatility", "btc", "eth", "risk"],
    "policy-crossfire": ["macro", "rotation", "btc", "eth", "risk"],
    "positioning-shift": ["positioning", "btc", "eth", "technical", "risk"],
    "volatility-regime": ["volatility", "expiry", "btc", "eth", "risk"],
    "expiry-focus": ["expiry", "btc", "eth", "technical", "risk"],
    "leadership-rotation": ["rotation", "btc", "eth", "macro", "risk"],
    "rebound-repair": ["technical", "volatility", "btc", "eth", "risk"],
}


TONE_META: dict[ToneProfile, dict[str, str]] = {
    "calm_confident": {"family": "uptrend", "label": "Calm Confident"},
    "measured_optimistic": {"family": "uptrend", "label": "Measured Optimistic"},
    "breakout_alert": {"family": "uptrend", "label": "Breakout Alert"},
    "trend_extension": {"family": "uptrend", "label": "Trend Extension"},
    "defensive_sharp": {"family": "stress", "label": "Defensive Sharp"},
    "liquidation_watch": {"family": "stress", "label": "Liquidation Watch"},
    "fragile_rebound": {"family": "stress", "label": "Fragile Rebound"},
    "anxious_range": {"family": "range", "label": "Anxious Range"},
    "coiled_range": {"family": "range", "label": "Coiled Range"},
    "impatient_range": {"family": "range", "label": "Impatient Range"},
    "skeptical_balanced": {"family": "mixed", "label": "Skeptical Balanced"},
    "rotation_watch": {"family": "mixed", "label": "Rotation Watch"},
}


VIRTUAL_BYLINES = [
    "Marian Vale",
    "Elias Ward",
    "Nora Ellison",
    "Jonah Mercer",
    "Clara Haines",
]


FALLBACK_CITATIONS = [
    ("OKX options market data", "https://www.okx.com/markets/options"),
    ("Binance spot market overview", "https://www.binance.com/en/markets/overview"),
]


def _tone_family(tone: ToneProfile) -> str:
    return TONE_META[tone]["family"]


def default_data_root() -> Path:
    return content_store.path.parent


def _parse_float(raw: Any) -> float | None:
    try:
        if raw is None or raw == "":
            return None
        return float(raw)
    except (TypeError, ValueError):
        return None


def _parse_datetime(raw: Any) -> datetime | None:
    if not raw:
        return None
    try:
        parsed = datetime.fromisoformat(str(raw).replace("Z", "+00:00"))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def _mean(values: list[float]) -> float | None:
    if not values:
        return None
    return sum(values) / len(values)


def _pct_change(current: float, previous: float | None) -> float:
    if previous in (None, 0):
        return 0.0
    return ((current / previous) - 1.0) * 100.0


def _compute_rsi(closes: list[float], period: int = 14) -> float | None:
    if len(closes) <= period:
        return None
    gains = 0.0
    losses = 0.0
    for left, right in zip(closes[-period - 1 : -1], closes[-period:]):
        delta = right - left
        if delta > 0:
            gains += delta
        else:
            losses -= delta
    if losses == 0:
        return 100.0
    rs = (gains / period) / (losses / period)
    return 100.0 - (100.0 / (1.0 + rs))


def _format_money(value: float | None) -> str:
    if value is None:
        return "n/a"
    absolute = abs(value)
    if absolute >= 1_000_000_000:
        return f"${value / 1_000_000_000:.2f}B"
    if absolute >= 1_000_000:
        return f"${value / 1_000_000:.2f}M"
    if absolute >= 1_000:
        return f"${value / 1_000:.1f}K"
    return f"${value:.0f}"


def _format_price(value: float | None) -> str:
    if value is None:
        return "n/a"
    if value >= 1000:
        return f"${value:,.0f}"
    if value >= 100:
        return f"${value:,.2f}"
    return f"${value:,.4f}"


def _format_pct(value: float | None, digits: int = 1) -> str:
    if value is None:
        return "n/a"
    return f"{value:+.{digits}f}%"


def _format_vol(value: float | None) -> str:
    if value is None:
        return "n/a"
    return f"{value:.1f}%"


def _normalize_iv_pct(value: float | None) -> float | None:
    if value is None:
        return None
    if abs(value) <= 3:
        return value * 100.0
    return value


def _format_strikes(strikes: list[float]) -> str:
    if not strikes:
        return "the active price zone"
    return ", ".join(_format_price(strike) for strike in strikes[:3])


def _slugify(raw: str) -> str:
    return re.sub(r"-{2,}", "-", re.sub(r"[^a-z0-9]+", "-", raw.lower())).strip("-")


def _read_time_minutes(paragraphs: list[str]) -> str:
    words = sum(len(item.split()) for item in paragraphs)
    minutes = max(6, round(words / 220))
    return f"{minutes} min read"


def _pick(items: list[str], index: int = 0, fallback: str = "") -> str:
    if not items:
        return fallback
    return items[min(index, len(items) - 1)]


def _load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def _coerce_lines(raw: Any) -> list[str]:
    if isinstance(raw, list):
        return [str(item).strip() for item in raw if str(item).strip()]
    if isinstance(raw, str) and raw.strip():
        return [raw.strip()]
    return []


def load_editorial_brief(as_of: date, data_root: Path, brief_path: str | None = None) -> EditorialBrief:
    candidate: Path | None = None
    if brief_path:
        candidate = Path(brief_path)
    else:
        brief_dir = data_root / "editorial_briefs"
        if brief_dir.exists():
            files = sorted(brief_dir.glob("*.json"))
            if files:
                candidate = files[-1]

    if candidate is None or not candidate.exists():
        return EditorialBrief()

    payload = _load_json(candidate)
    brief = EditorialBrief(
        as_of=str(payload.get("asOf") or payload.get("as_of") or as_of.isoformat()),
        macro_data=_coerce_lines(payload.get("macroData") or payload.get("macro_data")),
        monetary_policy=_coerce_lines(payload.get("monetaryPolicy") or payload.get("monetary_policy")),
        political_speeches=_coerce_lines(payload.get("politicalSpeeches") or payload.get("political_speeches")),
        policy_tailwinds=_coerce_lines(payload.get("policyTailwinds") or payload.get("policy_tailwinds")),
        policy_headwinds=_coerce_lines(payload.get("policyHeadwinds") or payload.get("policy_headwinds")),
        watch_items=_coerce_lines(payload.get("watchItems") or payload.get("watch_items")),
        citations=_coerce_lines(payload.get("citations")),
        source_path=str(candidate),
    )
    return brief


def _load_manifest(path: Path) -> list[dict[str, Any]]:
    if not path.exists():
        return []
    try:
        payload = _load_json(path)
    except Exception:
        return []
    entries = payload.get("entries") if isinstance(payload, dict) else None
    if not isinstance(entries, list):
        return []
    return [item for item in entries if isinstance(item, dict)]


def _save_manifest(path: Path, entries: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"version": 1, "entries": entries[-50:]}, ensure_ascii=False, indent=2), encoding="utf-8")


def _least_recent_template(entries: list[dict[str, Any]], candidates: list[TemplateKey]) -> TemplateKey:
    fallback = candidates[0]
    for item in reversed(entries):
        key = item.get("template")
        if key in candidates:
            candidates = [candidate for candidate in candidates if candidate != key]
            if not candidates:
                return fallback
    return candidates[0]


def _dedupe_templates(candidates: list[TemplateKey]) -> list[TemplateKey]:
    seen: set[TemplateKey] = set()
    ordered: list[TemplateKey] = []
    for candidate in candidates:
        if candidate in seen:
            continue
        seen.add(candidate)
        ordered.append(candidate)
    return ordered


def _recent_templates(entries: list[dict[str, Any]], limit: int = 3) -> list[TemplateKey]:
    recent: list[TemplateKey] = []
    for item in reversed(entries):
        key = item.get("template")
        if key in TEMPLATE_META:
            recent.append(key)
        if len(recent) >= limit:
            break
    return recent


def _rotating_template_choice(entries: list[dict[str, Any]], candidates: list[TemplateKey]) -> TemplateKey:
    ordered = _dedupe_templates(candidates)
    if not ordered:
        return "macro-pulse"
    recent = set(_recent_templates(entries, limit=3))
    filtered = [candidate for candidate in ordered if candidate not in recent]
    return _least_recent_template(entries, filtered or ordered)


def _iv_gap_points(btc: SymbolContext, eth: SymbolContext) -> float | None:
    if btc.options.atm_iv is None or eth.options.atm_iv is None:
        return None
    return eth.options.atm_iv - btc.options.atm_iv


def select_template(
    slot: ScheduleSlot,
    regime: MarketRegime,
    brief: EditorialBrief,
    manifest_entries: list[dict[str, Any]],
    btc: SymbolContext,
    eth: SymbolContext,
    override: TemplateKey | None = None,
) -> TemplateKey:
    if override:
        return override

    btc_front = btc.options.front_expiry_share or 0.0
    eth_front = eth.options.front_expiry_share or 0.0
    expiry_loaded = max(btc_front, eth_front) >= 32.0
    rotation_gap = abs(btc.technical.week_change_pct - eth.technical.week_change_pct)
    iv_gap = _iv_gap_points(btc, eth)
    split_surface = iv_gap is not None and abs(iv_gap) >= 12.0
    has_policy_context = bool(
        brief.monetary_policy or brief.political_speeches or brief.policy_tailwinds or brief.policy_headwinds
    )
    rebound_setup = regime == "stress" and (
        btc.technical.day_change_pct > 0
        or eth.technical.day_change_pct > 0
        or btc.technical.candle_bias in {"firm_close", "impulsive_bid"}
        or eth.technical.candle_bias in {"firm_close", "impulsive_bid"}
    )

    candidates: list[TemplateKey] = []

    if regime == "stress":
        if rebound_setup:
            candidates.append("rebound-repair")
        candidates.append("selloff-audit")
        if expiry_loaded or split_surface:
            candidates.append("volatility-regime")
        if has_policy_context:
            candidates.append("policy-crossfire")
        candidates.extend(["volatility-regime", "selloff-audit", "rebound-repair"])
        return _rotating_template_choice(manifest_entries, candidates)

    if slot == "tuesday":
        if has_policy_context:
            candidates.extend(["policy-crossfire", "macro-pulse"])
        if rotation_gap >= 2.5 or split_surface:
            candidates.append("leadership-rotation")
        if expiry_loaded:
            candidates.append("volatility-regime")
        candidates.extend(["macro-pulse", "volatility-regime", "leadership-rotation", "positioning-shift"])
        return _rotating_template_choice(manifest_entries, candidates)

    if slot == "friday":
        if expiry_loaded:
            candidates.extend(["expiry-focus", "positioning-shift"])
        else:
            candidates.extend(["positioning-shift", "trend-balance"])
        if rotation_gap >= 2.5 or split_surface:
            candidates.append("leadership-rotation")
        candidates.extend(["trend-balance", "expiry-focus", "macro-pulse"])
        return _rotating_template_choice(manifest_entries, candidates)

    if regime == "uptrend":
        candidates.extend(["trend-balance", "positioning-shift"])
        if rotation_gap >= 2.5:
            candidates.append("leadership-rotation")
        if expiry_loaded:
            candidates.append("expiry-focus")
        candidates.extend(["macro-pulse", "volatility-regime"])
        return _rotating_template_choice(manifest_entries, candidates)

    if regime == "range":
        candidates.extend(["volatility-regime", "expiry-focus"])
        if rotation_gap >= 2.5 or split_surface:
            candidates.append("leadership-rotation")
        candidates.extend(["macro-pulse", "positioning-shift", "trend-balance"])
        return _rotating_template_choice(manifest_entries, candidates)

    if has_policy_context:
        candidates.append("policy-crossfire")
    if rotation_gap >= 2.5 or split_surface:
        candidates.append("leadership-rotation")
    if expiry_loaded:
        candidates.append("positioning-shift")
    candidates.extend(["macro-pulse", "positioning-shift", "volatility-regime", "trend-balance"])
    return _rotating_template_choice(manifest_entries, candidates)


def detect_market_regime(btc: SymbolContext, eth: SymbolContext) -> MarketRegime:
    btc_day = btc.technical.day_change_pct
    btc_week = btc.technical.week_change_pct
    eth_day = eth.technical.day_change_pct
    eth_week = eth.technical.week_change_pct

    if btc_day <= -3.5 or btc_week <= -8.0 or eth_day <= -5.0 or eth_week <= -12.0:
        return "stress"
    if btc_day >= 1.2 and btc_week >= 4.5 and (btc.options.atm_iv or 0) <= 55:
        return "uptrend"
    if abs(btc_week) <= 2.0 and abs(eth_week) <= 3.0:
        return "range"
    return "mixed"


def tone_for_regime(regime: MarketRegime, btc: SymbolContext, eth: SymbolContext) -> ToneProfile:
    btc_day = btc.technical.day_change_pct
    btc_week = btc.technical.week_change_pct
    eth_day = eth.technical.day_change_pct
    eth_week = eth.technical.week_change_pct
    btc_volume = btc.technical.volume_ratio or 1.0
    eth_volume = eth.technical.volume_ratio or 1.0
    btc_iv = btc.options.atm_iv or 0.0
    eth_iv = eth.options.atm_iv or 0.0
    iv_gap = eth_iv - btc_iv
    front_share = max(btc.options.front_expiry_share or 0.0, eth.options.front_expiry_share or 0.0)

    if btc_day > 0.5 and (btc_week <= -4.0 or eth_week <= -6.0):
        return "fragile_rebound"

    if regime == "stress":
        if btc_day <= -5.0 or eth_day <= -7.0 or btc.technical.candle_bias == "heavy_sell_close":
            return "liquidation_watch"
        return "defensive_sharp"

    if regime == "uptrend":
        if btc_day >= 2.8 or btc.technical.candle_bias == "impulsive_bid" or btc_volume >= 1.35:
            return "breakout_alert"
        if btc_week >= 7.0 and eth_week >= 4.0 and front_share >= 30.0:
            return "trend_extension"
        if iv_gap >= 16.0 or eth_iv >= 60.0:
            return "measured_optimistic"
        return "calm_confident"

    if regime == "range":
        if front_share >= 35.0 or btc_iv >= 50.0 or eth_iv >= 72.0:
            return "anxious_range"
        if btc_volume <= 0.88 and eth_volume <= 0.88:
            return "coiled_range"
        return "impatient_range"

    if (btc_week > 0 > eth_week) or (eth_week > 0 > btc_week) or abs(iv_gap) >= 14.0:
        return "rotation_watch"
    return "skeptical_balanced"


async def _fetch_okx_daily_candles(client: httpx.AsyncClient, underlying: str, limit: int = 90) -> list[CandlePoint]:
    response = await client.get(
        f"{OKXPublicClient.BASE_URL}/market/history-candles",
        params={"instId": f"{underlying.upper()}-USDT", "bar": "1Dutc", "limit": str(limit)},
    )
    response.raise_for_status()
    payload = response.json()
    rows = payload.get("data") or []
    candles: list[CandlePoint] = []
    for row in reversed(rows):
        if not isinstance(row, list) or len(row) < 6:
            continue
        ts = datetime.fromtimestamp(int(row[0]) / 1000.0, tz=timezone.utc)
        candles.append(
            CandlePoint(
                timestamp=ts,
                open=float(row[1]),
                high=float(row[2]),
                low=float(row[3]),
                close=float(row[4]),
                volume=float(row[6] if len(row) > 6 else row[5]),
            )
        )
    return candles


async def _fetch_binance_daily_candles(client: httpx.AsyncClient, underlying: str, limit: int = 90) -> list[CandlePoint]:
    response = await client.get(
        "https://api.binance.com/api/v3/klines",
        params={"symbol": f"{underlying.upper()}USDT", "interval": "1d", "limit": str(limit)},
    )
    response.raise_for_status()
    rows = response.json()
    candles: list[CandlePoint] = []
    for row in rows:
        candles.append(
            CandlePoint(
                timestamp=datetime.fromtimestamp(int(row[0]) / 1000.0, tz=timezone.utc),
                open=float(row[1]),
                high=float(row[2]),
                low=float(row[3]),
                close=float(row[4]),
                volume=float(row[7] if len(row) > 7 else row[5]),
            )
        )
    return candles


async def fetch_daily_candles(client: httpx.AsyncClient, underlying: str, limit: int = 90) -> list[CandlePoint]:
    try:
        candles = await _fetch_okx_daily_candles(client, underlying, limit=limit)
        if candles:
            return candles
    except Exception:
        pass
    candles = await _fetch_binance_daily_candles(client, underlying, limit=limit)
    if not candles:
        raise RuntimeError(f"unable to fetch daily candles for {underlying}")
    return candles


def build_technical_snapshot(candles: list[CandlePoint]) -> TechnicalSnapshot:
    if len(candles) < 20:
        raise ValueError("at least 20 candles are required to build technical snapshot")

    closes = [item.close for item in candles]
    volumes = [item.volume for item in candles]
    last = candles[-1]
    prev_close = candles[-2].close if len(candles) >= 2 else last.close
    week_ref = candles[-8].close if len(candles) >= 8 else candles[0].close
    month_ref = candles[-31].close if len(candles) >= 31 else candles[0].close
    sma20 = _mean(closes[-20:])
    sma50 = _mean(closes[-50:]) if len(closes) >= 50 else _mean(closes)
    support_20d = min(item.low for item in candles[-20:])
    resistance_20d = max(item.high for item in candles[-20:])
    volume_avg = _mean(volumes[-20:])
    volume_ratio = (last.volume / volume_avg) if volume_avg else None

    day_change = _pct_change(last.close, prev_close)
    if day_change <= -2.0 and last.close < last.open:
        candle_bias = "heavy_sell_close"
    elif day_change >= 2.0 and last.close > last.open:
        candle_bias = "impulsive_bid"
    elif last.close >= last.open:
        candle_bias = "firm_close"
    else:
        candle_bias = "offered_close"

    return TechnicalSnapshot(
        last_close=last.close,
        day_change_pct=day_change,
        week_change_pct=_pct_change(last.close, week_ref),
        month_change_pct=_pct_change(last.close, month_ref),
        sma20=sma20,
        sma50=sma50,
        support_20d=support_20d,
        resistance_20d=resistance_20d,
        rsi14=_compute_rsi(closes),
        volume_ratio=volume_ratio,
        candle_bias=candle_bias,
        as_of=last.timestamp,
    )


def build_options_snapshot(snapshot: Any, as_of: date) -> OptionsSnapshot:
    rows = list(getattr(snapshot, "rows", []) or [])
    summary = getattr(snapshot, "summary", None)

    call_rows = [row for row in rows if getattr(row, "type", "") == "C" and getattr(row, "open_interest", None)]
    put_rows = [row for row in rows if getattr(row, "type", "") == "P" and getattr(row, "open_interest", None)]
    call_oi = sum(float(getattr(row, "open_interest", 0) or 0) for row in call_rows)
    put_oi = sum(float(getattr(row, "open_interest", 0) or 0) for row in put_rows)
    total_oi = float(getattr(summary, "total_open_interest", 0) or 0)
    front_oi = 0.0
    expiry_totals: dict[str, float] = {}

    for row in rows:
        expiry = str(getattr(row, "expiry", "") or "")
        oi = float(getattr(row, "open_interest", 0) or 0)
        if not expiry or oi <= 0:
            continue
        expiry_totals[expiry] = expiry_totals.get(expiry, 0.0) + oi
        try:
            expiry_date = datetime.strptime(expiry, "%Y-%m-%d").date()
        except ValueError:
            continue
        if 0 <= (expiry_date - as_of).days <= 14:
            front_oi += oi

    top_calls = sorted(call_rows, key=lambda item: float(getattr(item, "open_interest", 0) or 0), reverse=True)
    top_puts = sorted(put_rows, key=lambda item: float(getattr(item, "open_interest", 0) or 0), reverse=True)
    top_expiries = sorted(expiry_totals.items(), key=lambda item: item[1], reverse=True)

    return OptionsSnapshot(
        reference_price=getattr(summary, "reference_underlying_price", None),
        total_open_interest=total_oi,
        total_volume_24h=float(getattr(summary, "total_volume_24h", 0) or 0),
        atm_iv=_normalize_iv_pct(_parse_float(getattr(summary, "atm_iv", None))),
        put_call_ratio=(put_oi / call_oi) if call_oi > 0 else None,
        front_expiry_share=((front_oi / total_oi) * 100.0) if total_oi > 0 else None,
        as_of=_parse_datetime(getattr(snapshot, "as_of", None)),
        sources_online=int(getattr(summary, "sources_online", 0) or 0),
        stale_rows=int(getattr(summary, "stale_rows", 0) or 0),
        top_call_strikes=[float(getattr(item, "strike", 0) or 0) for item in top_calls[:3] if getattr(item, "strike", None)],
        top_put_strikes=[float(getattr(item, "strike", 0) or 0) for item in top_puts[:3] if getattr(item, "strike", None)],
        top_expiries=[item[0] for item in top_expiries[:3]],
    )


async def build_symbol_context(client: httpx.AsyncClient, underlying: str, as_of: date) -> SymbolContext:
    market_summary, market_snapshot, candle_rows = await asyncio.gather(
        market_service.get_summary(underlying=underlying),
        market_service.get_snapshot(underlying=underlying, limit=160),
        fetch_daily_candles(client, underlying=underlying, limit=90),
    )
    options = build_options_snapshot(market_snapshot, as_of=as_of)
    if options.reference_price is None:
        options.reference_price = getattr(market_summary, "reference_underlying_price", None)
    technical = build_technical_snapshot(candle_rows)
    return SymbolContext(underlying=underlying.upper(), options=options, technical=technical)


async def fetch_live_context(
    as_of: date,
    slot: ScheduleSlot,
    data_root: Path,
    brief_path: str | None,
    template_override: TemplateKey | None,
) -> ArticleContext:
    async with httpx.AsyncClient(timeout=15.0, headers={"User-Agent": "OIOption-Editorial/1.0"}) as client:
        btc, eth, news_evidence = await asyncio.gather(
            build_symbol_context(client, "BTC", as_of=as_of),
            build_symbol_context(client, "ETH", as_of=as_of),
            fetch_current_news(client),
        )

    brief = load_editorial_brief(as_of=as_of, data_root=data_root, brief_path=brief_path)
    regime = detect_market_regime(btc, eth)
    manifest_entries = _load_manifest(data_root / "article_generation_manifest.json")
    template = select_template(slot, regime, brief, manifest_entries, btc, eth, override=template_override)
    return ArticleContext(
        as_of=as_of,
        slot=slot,
        template=template,
        regime=regime,
        tone=tone_for_regime(regime, btc, eth),
        btc=btc,
        eth=eth,
        brief=brief,
        news_evidence=news_evidence,
    )


def build_sample_context(as_of: date, slot: ScheduleSlot, template_override: TemplateKey | None = None) -> ArticleContext:
    generated_at = datetime(as_of.year, as_of.month, as_of.day, 12, tzinfo=timezone.utc)
    brief = EditorialBrief(
        as_of=as_of.isoformat(),
        macro_data=[
            "US Treasury yields have stayed sticky, which keeps easy-liquidity narratives on a short leash.",
            "Dollar weakness has helped risk sentiment without giving the market a free pass.",
        ],
        monetary_policy=[
            "Recent Federal Reserve remarks have been cautious rather than outright dovish, leaving room for risk but not blind leverage.",
        ],
        political_speeches=[
            "US campaign rhetoric around crypto has become more openly competitive, which keeps regulatory language tradable.",
        ],
        policy_tailwinds=[
            "Spot-ETF flow resilience and friendlier digital-asset policy language are still helping BTC on shallow pullbacks.",
        ],
        policy_headwinds=[
            "Any fresh enforcement-heavy rhetoric would likely hit ETH beta harder than BTC leadership.",
        ],
        watch_items=["Fed speakers", "ETF flows", "US regulatory headlines"],
    )

    btc = SymbolContext(
        underlying="BTC",
        options=OptionsSnapshot(
            reference_price=75923.0,
            total_open_interest=25_400_000_000,
            total_volume_24h=4_360_000_000,
            atm_iv=39.5,
            put_call_ratio=0.86,
            front_expiry_share=34.2,
            as_of=generated_at - timedelta(minutes=2),
            sources_online=3,
            stale_rows=0,
            top_call_strikes=[80000.0, 85000.0, 78000.0],
            top_put_strikes=[70000.0, 72000.0, 68000.0],
            top_expiries=["2026-04-24", "2026-05-01", "2026-06-26"],
        ),
        technical=TechnicalSnapshot(
            last_close=75923.0,
            day_change_pct=1.4,
            week_change_pct=5.8,
            month_change_pct=11.2,
            sma20=73240.0,
            sma50=70190.0,
            support_20d=70850.0,
            resistance_20d=76880.0,
            rsi14=63.8,
            volume_ratio=1.12,
            candle_bias="firm_close",
            as_of=generated_at.replace(hour=0),
        ),
    )
    eth = SymbolContext(
        underlying="ETH",
        options=OptionsSnapshot(
            reference_price=2363.0,
            total_open_interest=4_580_000_000,
            total_volume_24h=191_300_000,
            atm_iv=57.8,
            put_call_ratio=0.98,
            front_expiry_share=37.5,
            as_of=generated_at - timedelta(minutes=2),
            sources_online=3,
            stale_rows=0,
            top_call_strikes=[2600.0, 2800.0, 2500.0],
            top_put_strikes=[2200.0, 2100.0, 2000.0],
            top_expiries=["2026-04-24", "2026-05-31", "2026-06-26"],
        ),
        technical=TechnicalSnapshot(
            last_close=2363.0,
            day_change_pct=0.6,
            week_change_pct=3.1,
            month_change_pct=6.8,
            sma20=2292.0,
            sma50=2215.0,
            support_20d=2208.0,
            resistance_20d=2428.0,
            rsi14=58.4,
            volume_ratio=0.94,
            candle_bias="firm_close",
            as_of=generated_at.replace(hour=0),
        ),
    )
    regime = detect_market_regime(btc, eth)
    template = select_template(slot, regime, brief, [], btc, eth, override=template_override)
    return ArticleContext(
        as_of=as_of,
        slot=slot,
        template=template,
        regime=regime,
        tone=tone_for_regime(regime, btc, eth),
        btc=btc,
        eth=eth,
        brief=brief,
        news_evidence=[
            NewsEvidence(
                source="Reuters",
                title="Bitcoin options stay active as traders assess the latest Federal Reserve signal - Reuters",
                url="https://www.reuters.com/markets/sample-evidence",
                published_at=generated_at - timedelta(hours=1),
                fetched_at=generated_at,
                topic="macro",
            )
        ],
        generated_at=generated_at,
    )


def _seeded_random(context: ArticleContext) -> Random:
    seed = hashlib.sha256(
        f"{context.as_of.isoformat()}::{context.slot}::{context.template}::{context.regime}::{context.tone}".encode("utf-8")
    ).hexdigest()
    return Random(seed)


def _author_for_context(context: ArticleContext) -> str:
    template_offset = TEMPLATE_ORDER.index(context.template)
    slot_offset = {
        "manual": 0,
        "tuesday": 1,
        "friday": 2,
    }[context.slot]
    index = (context.as_of.toordinal() + template_offset + slot_offset) % len(VIRTUAL_BYLINES)
    return VIRTUAL_BYLINES[index]


def _source_label_from_href(href: str) -> str:
    parsed = urlparse(href)
    domain = parsed.netloc.replace("www.", "").strip("/")
    path = parsed.path.strip("/")
    if not domain:
        return href
    if not path:
        return domain
    return f"{domain}/{path[:60]}".rstrip("/")


def _parse_citation(raw: str) -> tuple[str, str] | None:
    text = raw.strip()
    if not text:
        return None

    for separator in (" | ", " - "):
        if separator in text:
            label, href = text.split(separator, 1)
            href = href.strip()
            if href.startswith(("http://", "https://")):
                return label.strip() or _source_label_from_href(href), href

    if text.startswith(("http://", "https://")):
        return _source_label_from_href(text), text

    match = re.search(r"(https?://\S+)", text)
    if match:
        href = match.group(1).rstrip(").,;")
        label = text.replace(match.group(1), "").strip(" ()-") or _source_label_from_href(href)
        return label, href

    return None


def _citations_for_context(context: ArticleContext) -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    seen: set[str] = set()

    def add(label: str, href: str) -> None:
        if not href or href in seen:
            return
        seen.add(href)
        items.append({"label": label, "href": href})

    for label, href in FALLBACK_CITATIONS:
        add(label, href)

    if context.brief.monetary_policy:
        add("Federal Reserve speeches and testimony", "https://www.federalreserve.gov/newsevents/speech.htm")
    if context.brief.political_speeches or context.brief.policy_tailwinds or context.brief.policy_headwinds:
        add("SEC speeches and public statements", "https://www.sec.gov/newsroom/speeches-statements")

    for raw in context.brief.citations:
        parsed = _parse_citation(raw)
        if parsed is None:
            continue
        label, href = parsed
        add(label, href)

    return items


def _methodology_for_context(context: ArticleContext) -> list[str]:
    lines = [
        (
            "This note combines live BTC and ETH options snapshots from the landing market service with daily spot-candle "
            "structure, then ranks the tape through open interest, 24-hour volume, ATM implied volatility, put-call balance, "
            "front-expiry concentration, and 20-day / 50-day trend levels."
        ),
        (
            "Template and tone are selected by deterministic rules rather than ad hoc wording. The regime read is driven by "
            "day and week price change, implied-volatility pressure, volume participation, and whether the latest daily close "
            "looked impulsive, defensive, or indecisive."
        ),
    ]
    if context.brief.has_context:
        lines.append(
            "Macro, policy, and political framing comes from the latest editorial brief supplied to the desk and is used as "
            "context for the market read, not as a substitute for the live derivatives and price inputs."
        )
    return lines


def _disclaimer_for_context(context: ArticleContext) -> list[str]:
    lines = [
        "This report is market commentary for informational purposes only. It is not investment advice, not a solicitation, and not a recommendation to buy or sell any instrument.",
        (
            "Crypto derivatives can reprice quickly around macro headlines, policy language, and concentrated expiry windows. "
            "Spot, implied volatility, and liquidity can all change materially before the next publication."
        ),
    ]
    if context.brief.has_context:
        lines.append(
            "Macro and policy observations are incorporated as editorial context alongside market data and should be read with the same timing sensitivity as the tape itself."
        )
    return lines


def _join_signals(signals: list[str], limit: int = 2) -> str:
    items = [item.rstrip(".") for item in signals[:limit] if item]
    if not items:
        return ""
    if len(items) == 1:
        return items[0]
    return f"{items[0]}; {items[1]}"


def _macro_bridge(context: ArticleContext) -> str:
    brief = context.brief
    parts = [
        _join_signals(brief.macro_data, limit=1),
        _join_signals(brief.monetary_policy, limit=1),
        _join_signals(brief.policy_tailwinds, limit=1),
    ]
    joined = ". ".join(part for part in parts if part)
    if joined:
        return joined
    return "The macro backdrop is not providing a single clean catalyst, so price structure and options positioning deserve more weight."


def _tone_intro(context: ArticleContext, picker: Random) -> tuple[str, str]:
    btc_price = _format_price(context.btc.options.reference_price or context.btc.technical.last_close)
    eth_price = _format_price(context.eth.options.reference_price or context.eth.technical.last_close)
    bridge = _macro_bridge(context)
    openers: dict[ToneProfile, list[str]] = {
        "calm_confident": [
            f"The market is moving higher without showing obvious signs of euphoria. BTC is trading near {btc_price}, ETH near {eth_price}, and the tape still looks selective rather than reckless.",
            f"Price is firm, but the tape still looks orderly. BTC is near {btc_price}, ETH near {eth_price}, and leadership still looks deliberate.",
        ],
        "measured_optimistic": [
            f"The trend still leans constructive. BTC is trading near {btc_price}, ETH near {eth_price}, but the options surface is still asking traders to stay selective.",
            f"Price is moving the right way, even if the tape is not fully relaxed. BTC is near {btc_price}, ETH near {eth_price}, and the market is still charging more for weaker parts of the board.",
        ],
        "breakout_alert": [
            f"Momentum is picking up. BTC is trading near {btc_price}, ETH near {eth_price}, and the tape is starting to act like it wants a cleaner extension.",
            f"The move is gaining energy. BTC is near {btc_price}, ETH near {eth_price}, and the market is beginning to test whether the breakout tone can hold.",
        ],
        "trend_extension": [
            f"The uptrend is still in place, but it is further along now. BTC is trading near {btc_price}, ETH near {eth_price}, and entry quality matters more than broad enthusiasm.",
            f"Price is still climbing, though the tape now looks more mature than early. BTC is near {btc_price}, ETH near {eth_price}, and the market is rewarding discipline more than impulse.",
        ],
        "defensive_sharp": [
            f"Price action remains under pressure. BTC is trading near {btc_price}, ETH near {eth_price}, and the options market is still pricing a cautious stance.",
            f"This remains a demanding tape. BTC is sitting around {btc_price}, ETH around {eth_price}, and traders are still paying for downside protection with some urgency.",
        ],
        "liquidation_watch": [
            f"The market still looks disorderly. BTC is trading near {btc_price}, ETH near {eth_price}, and the tape is acting like hedging demand can still push the next move.",
            f"This still looks like a market clearing weak positioning. BTC is around {btc_price}, ETH near {eth_price}, and downside protection remains expensive enough to matter.",
        ],
        "fragile_rebound": [
            f"The bounce is visible, but confidence is not back yet. BTC is trading near {btc_price}, ETH near {eth_price}, and the tape still looks like it is repairing from stress rather than escaping it.",
            f"Price has stabilised for the moment. BTC is around {btc_price}, ETH near {eth_price}, but the market still reads more like a rebound test than a clean reset.",
        ],
        "anxious_range": [
            f"The market is still range-bound, but not relaxed. BTC is trading near {btc_price}, ETH near {eth_price}, and the tape keeps reacting quickly without producing a decisive move.",
            f"The range is intact, though the tone still feels jumpy. BTC is near {btc_price}, ETH near {eth_price}, and traders are still pricing enough uncertainty to keep the tape nervous.",
        ],
        "coiled_range": [
            f"The market is still stuck in a range, but the compression is becoming more obvious. BTC is trading near {btc_price}, ETH near {eth_price}, and traders are watching for the next clean expansion.",
            f"Price is not trending yet, though the tape looks increasingly compressed. BTC is near {btc_price}, ETH near {eth_price}, and the market still feels like it is waiting for release.",
        ],
        "impatient_range": [
            f"The market keeps moving without settling. BTC is trading near {btc_price}, ETH near {eth_price}, and the tape still looks impatient for direction.",
            f"The tape is active, but not resolved. BTC is sitting around {btc_price}, ETH near {eth_price}, and traders still want a cleaner answer than the market is willing to give.",
        ],
        "skeptical_balanced": [
            f"This market is moving, but it is still arguing with itself. BTC is trading near {btc_price}, ETH near {eth_price}, and the options surface is still the cleaner guide.",
            f"The tape is tradable, not clean. BTC is sitting around {btc_price}, ETH near {eth_price}, and the market still looks like it wants proof before it commits harder.",
        ],
        "rotation_watch": [
            f"The market still has risk appetite, but leadership is rotating unevenly. BTC is trading near {btc_price}, ETH near {eth_price}, and the tape looks split rather than unified.",
            f"The move is less about one clean trend and more about where leadership is rotating next. BTC is near {btc_price}, ETH near {eth_price}, and traders are still sorting out which pocket deserves conviction.",
        ],
    }
    second_by_tone: dict[ToneProfile, str] = {
        "calm_confident": f"{bridge}. The constructive case still depends on liquidity and positioning continuing to confirm each other.",
        "measured_optimistic": f"{bridge}. The market can keep edging higher here, but the richer ETH premium keeps the tone selective rather than carefree.",
        "breakout_alert": f"{bridge}. The move is gaining energy, but traders still need confirmation that momentum can hold without a disorderly jump in volatility.",
        "trend_extension": f"{bridge}. The trend is already mature enough that position quality matters more than broad enthusiasm.",
        "defensive_sharp": f"{bridge}. In a falling tape, that backdrop does not repair risk on its own. It mainly tells you where pressure can show up next.",
        "liquidation_watch": f"{bridge}. In this kind of tape, macro nuance matters less than whether the market is still forcing hedges and clearing weak positioning.",
        "fragile_rebound": f"{bridge}. The rebound matters, but it is still sitting on top of damaged structure and needs more proof than one green session.",
        "anxious_range": f"{bridge}. With no clean directional handoff, even small moves can feel larger than they are because positioning is quick to react.",
        "coiled_range": f"{bridge}. The market is not resolving the disagreement yet, which keeps traders focused on the next expansion in volatility and volume.",
        "impatient_range": f"{bridge}. The tape still looks impatient for direction, but it has not earned a cleaner trend read yet.",
        "skeptical_balanced": f"{bridge}. That leaves traders with the same practical job: read the structure, filter the noise, and avoid overreacting to every headline.",
        "rotation_watch": f"{bridge}. The main question is not whether risk exists, but where leadership is rotating and whether that rotation can persist.",
    }
    template_kickers: dict[TemplateKey, str] = {
        "macro-pulse": "This week, the emphasis is on whether the macro handoff is actually being confirmed by live options positioning.",
        "trend-balance": "The key question is whether trend quality still outweighs headline volatility.",
        "selloff-audit": "The job here is not to guess the bottom, but to audit where the pressure is still being priced.",
        "policy-crossfire": "This frame cares less about isolated headlines and more about whether policy language is shifting actual leadership.",
        "positioning-shift": "This week is better read through the positioning map than through isolated price candles.",
        "volatility-regime": "This frame starts with the volatility surface because it is still the cleanest summary of trader urgency.",
        "expiry-focus": "The front-end expiry board deserves the first look because it can still bend short-term price action.",
        "leadership-rotation": "The main question is whether leadership is broadening or just rotating from one pocket to another.",
        "rebound-repair": "This week is about separating a useful bounce from a genuinely repaired tape.",
    }
    return picker.choice(openers[context.tone]), f"{second_by_tone[context.tone]} {template_kickers[context.template]}"


def _macro_section(context: ArticleContext) -> tuple[list[str], list[str]]:
    brief = context.brief
    lines: list[str] = []
    bullets: list[str] = []

    if brief.has_context:
        lead = []
        if brief.macro_data:
            lead.append(_pick(brief.macro_data, 0))
        if brief.monetary_policy:
            lead.append(_pick(brief.monetary_policy, 0))
        if brief.political_speeches:
            lead.append(_pick(brief.political_speeches, 0))
        paragraph_one = " ".join(item.rstrip(".") + "." for item in lead[:3])
        lines.append(paragraph_one)
        lines.append(
            {
                "calm_confident": "That mix stays constructive without looking careless. Risk can grind higher here, provided flows keep confirming the same direction.",
                "measured_optimistic": "That mix is constructive, but it still argues for selectivity rather than broad complacency. The market can move higher while still charging up for uncertainty in weaker pockets.",
                "breakout_alert": "That backdrop is supportive enough for momentum to keep pushing, but traders still need confirmation that macro comfort is broadening rather than just flattering the tape.",
                "trend_extension": "That backdrop keeps the trend alive, but it does not remove the need for discipline. Late-stage trend extensions can still punish weak entries.",
                "defensive_sharp": "None of that guarantees another leg lower by itself, but it does explain why traders are still treating rallies cautiously. When macro conviction is thin, leverage tends to get repriced before confidence returns.",
                "liquidation_watch": "In this kind of tape, macro inputs mainly tell you what is failing to stabilise the move. Once positioning starts clearing, price can outrun the headline logic for a while.",
                "fragile_rebound": "The backdrop is no longer worsening at the same speed, but it is not clean enough to grant the rebound much trust yet.",
                "anxious_range": "That backdrop is active enough to keep traders nervous, but not decisive enough to produce a sustained trend. That is why the tape can feel more urgent than directional.",
                "coiled_range": "That backdrop keeps the market watchful rather than decisive. It is enough to keep traders engaged, but not enough to settle the direction cleanly.",
                "impatient_range": "That backdrop keeps the market reacting quickly, but not progressing far. The result is movement without much resolution.",
                "skeptical_balanced": "That backdrop is enough to shape positioning, but not enough to hand the market a clean one-way script. It keeps crypto reactive to policy language while still forcing traders to respect the tape itself.",
                "rotation_watch": "That backdrop is enough to shape positioning, but not enough to keep leadership stable. It leaves the market sensitive to rotation between BTC, ETH, and the broader risk complex.",
            }[context.tone]
        )
    else:
        lines.append(
            "The macro calendar is not doing the heavy lifting here, which is exactly why the price structure matters more than the noise. When there is no dominant policy impulse, the options board usually gives the cleaner read."
        )
        family_fallbacks = {
            "uptrend": "That does not make macro irrelevant. It simply means the constructive read still has to be confirmed by actual positioning and not just by a friendlier headline tone.",
            "stress": "That does not make macro irrelevant. It simply means traders should pay closer attention to who is still paying for protection and how fast leverage is being repriced.",
            "range": "That does not make macro irrelevant. It simply means the absence of a clean catalyst is part of why the tape keeps stalling back into the same debate.",
            "mixed": "That does not make macro irrelevant. It simply means traders should stop outsourcing every move to headlines and pay more attention to where conviction is actually holding.",
        }
        lines.append(family_fallbacks[_tone_family(context.tone)])

    bullets.extend(brief.policy_tailwinds[:2])
    bullets.extend(brief.policy_headwinds[:1])
    bullets.extend(brief.watch_items[:2])
    bullets = bullets[:4]
    return lines, bullets


def _positioning_section(context: ArticleContext) -> tuple[list[str], list[str]]:
    btc = context.btc.options
    eth = context.eth.options
    total_oi = btc.total_open_interest + eth.total_open_interest
    btc_share = ((btc.total_open_interest / total_oi) * 100.0) if total_oi > 0 else None
    btc_front = btc.front_expiry_share or 0.0
    eth_front = eth.front_expiry_share or 0.0

    lines = [
        (
            f"Across BTC and ETH, tracked options open interest sits near {_format_money(total_oi)}, "
            f"with BTC accounting for {f'{btc_share:.0f}%' if btc_share is not None else 'most'} of that stack. "
            "That still tells you where the market prefers to warehouse real size."
        ),
        (
            f"BTC is carrying about {_format_money(btc.total_volume_24h)} of 24-hour options volume versus "
            f"{_format_money(eth.total_volume_24h)} in ETH, while the front-end expiry share is "
            f"{btc_front:.1f}% in BTC and {eth_front:.1f}% in ETH."
        ),
        {
            "uptrend": "That positioning is supportive because the larger book is still sitting in the cleaner asset rather than being sprayed across weaker expressions of risk.",
            "stress": "In a pressured tape, concentrated size matters because the market can turn mechanical around the largest books and the nearest expiry stacks.",
            "range": "That positioning is active enough to matter, but not directional enough to settle the market on its own. It keeps the range busy without resolving it.",
            "mixed": "That positioning still argues for selectivity. The market is committing size, but not in a way that fully settles the cross-asset leadership debate.",
        }[_tone_family(context.tone)],
    ]

    bullets = []
    if btc.top_expiries:
        bullets.append(f"BTC positioning cluster: {', '.join(btc.top_expiries[:3])}.")
    if eth.top_expiries:
        bullets.append(f"ETH positioning cluster: {', '.join(eth.top_expiries[:3])}.")
    return lines, bullets


def _btc_section(context: ArticleContext) -> tuple[list[str], list[str]]:
    btc = context.btc
    options = btc.options
    ratio_text = f"{options.put_call_ratio:.2f}" if options.put_call_ratio is not None else "n/a"
    lines = [
        (
            f"BTC options still carry real size. Total open interest sits near {_format_money(options.total_open_interest)}, "
            f"24-hour volume is around {_format_money(options.total_volume_24h)}, and at-the-money implied volatility is near {_format_vol(options.atm_iv)}."
        ),
        (
            f"The put-call open-interest ratio is {ratio_text}, "
            f"with the heaviest call interest clustered around {_format_strikes(options.top_call_strikes)} "
            f"and put protection concentrated near {_format_strikes(options.top_put_strikes)}."
        ),
    ]
    lines[1] = lines[1].replace("The put-call open-interest ratio is n/a", "Put-call positioning is still uneven")
    lines.append(
        {
            "calm_confident": "That is constructive as long as spot keeps holding above the obvious support shelf. Size is there, but the volatility bill still looks manageable.",
            "measured_optimistic": "That is constructive, but it is also selective. BTC still looks like the cleaner long, while the rest of the tape has to earn the same confidence.",
            "breakout_alert": "That structure supports the move, but traders still need to see whether momentum can keep expanding without dragging volatility sharply higher.",
            "trend_extension": "That structure still supports the trend, but it also suggests the market is further along in the move. Entries matter more here than broad conviction slogans.",
            "defensive_sharp": "In a stressed tape, those strike clusters matter more because they can turn into pressure points. If spot slips toward the heavier put zone, hedging demand can rise quickly.",
            "liquidation_watch": "In a fast selloff, those nearby strikes can become acceleration points rather than reference markers. That is where hedging demand and forced positioning can start feeding each other.",
            "fragile_rebound": "The rebound is useful, but the structure still needs to prove it can absorb supply near the obvious stress zones before the tone can improve.",
            "anxious_range": "That structure keeps BTC relevant, but it does not yet settle the range. Nearby inventory can still exaggerate short swings around the same price band.",
            "coiled_range": "That structure looks compressed rather than resolved. If spot starts to leave the range, nearby positioning can make the break feel cleaner than the recent tape.",
            "impatient_range": "That structure is tradable, but it still requires discipline. The market has enough nearby inventory to amplify moves if traders start leaning too hard in one direction.",
            "skeptical_balanced": "That structure is tradable, but the market still has enough nearby inventory to amplify moves if traders start leaning too hard in one direction.",
            "rotation_watch": "That structure still favors BTC leadership, but the real question is whether the rest of the market follows or keeps rotating away.",
        }[context.tone]
    )

    bullets = []
    if options.front_expiry_share is not None:
        bullets.append(f"Front-two-week BTC OI share: {options.front_expiry_share:.1f}%.")
    if options.top_expiries:
        bullets.append(f"Heaviest BTC expiries: {', '.join(options.top_expiries[:3])}.")
    return lines, bullets


def _eth_section(context: ArticleContext) -> tuple[list[str], list[str]]:
    eth = context.eth
    btc = context.btc
    options = eth.options
    iv_gap = None
    if options.atm_iv is not None and btc.options.atm_iv is not None:
        iv_gap = options.atm_iv - btc.options.atm_iv

    lines = [
        (
            f"ETH is still trading with a richer volatility bill. Total ETH options open interest is around {_format_money(options.total_open_interest)}, "
            f"24-hour volume is near {_format_money(options.total_volume_24h)}, and ATM IV is sitting around {_format_vol(options.atm_iv)}."
        )
    ]
    if iv_gap is not None:
        lines.append(
            f"That leaves ETH carrying roughly {iv_gap:.1f} volatility points more than BTC. The spread says the market is still willing to own upside, but it is charging extra for uncertainty outside the cleaner Bitcoin trend."
        )
    else:
        lines.append(
            "The relative read still matters more than the absolute number: ETH is the noisier expression, and traders are still paying for that privilege."
        )

    lines.append(
        {
            "calm_confident": "That does not break the constructive case. It simply means ETH still needs cleaner confirmation than BTC before traders treat it as the same quality of long.",
            "measured_optimistic": "That premium is not a deal-breaker, but it does keep ETH in the 'earn it' bucket rather than the 'trust it' bucket.",
            "breakout_alert": "That premium keeps ETH supportive rather than clean. If momentum broadens, ETH can participate, but traders are still paying for uncertainty on the way.",
            "trend_extension": "That premium is manageable, but it also says ETH is less forgiving than BTC at this stage of the move.",
            "defensive_sharp": "When the market breaks lower, ETH usually reprices risk faster than BTC. The higher volatility premium means hesitation can become expensive more quickly there.",
            "liquidation_watch": "When stress accelerates, ETH usually feels it faster than BTC. The higher volatility premium means downside repricing can stay aggressive even after the first wave lower.",
            "fragile_rebound": "ETH can rebound, but the richer premium says traders still want proof that the tape is stabilising rather than just bouncing.",
            "anxious_range": "That premium keeps ETH sensitive inside the range. Even small changes in tone can feel larger because traders are still paying for optionality.",
            "coiled_range": "That premium says the market still expects movement, even if spot has not delivered it yet. That is often how compressed ranges stay unstable underneath.",
            "impatient_range": "That premium keeps ETH interesting, but it also raises the execution bar. Without cleaner follow-through, the move still risks stalling.",
            "skeptical_balanced": "That premium keeps ETH interesting, but it also raises the execution bar. If the market loses discipline, ETH is still where volatility tends to reprice faster.",
            "rotation_watch": "That premium matters because ETH can lead parts of the tape intraday without taking control of the broader market. That keeps the read more rotational than directional.",
        }[context.tone]
    )

    bullets = []
    if options.put_call_ratio is not None:
        bullets.append(f"ETH put-call OI ratio: {options.put_call_ratio:.2f}.")
    if options.top_expiries:
        bullets.append(f"Heaviest ETH expiries: {', '.join(options.top_expiries[:3])}.")
    return lines, bullets


def _volatility_section(context: ArticleContext) -> tuple[list[str], list[str]]:
    btc = context.btc.options
    eth = context.eth.options
    iv_gap = _iv_gap_points(context.btc, context.eth)
    btc_front = btc.front_expiry_share or 0.0
    eth_front = eth.front_expiry_share or 0.0

    lines = [
        (
            f"Implied volatility is still defining the regime. BTC ATM IV is near {_format_vol(btc.atm_iv)} and "
            f"ETH ATM IV is near {_format_vol(eth.atm_iv)}"
            f"{f', leaving ETH about {iv_gap:.1f} volatility points richer' if iv_gap is not None else ''}."
        ).replace(" is near n/a", " is still patchy"),
        (
            f"The near-dated board is loaded enough to matter: about {btc_front:.1f}% of BTC open interest and "
            f"{eth_front:.1f}% of ETH open interest sit inside the next two weeks, which keeps hedging flows relevant "
            "even when spot looks calmer than the options surface."
        ),
        {
            "uptrend": "That volatility mix is still manageable, but it is not cheap enough to justify careless chasing. The market still wants proof, especially outside BTC leadership.",
            "stress": "That is exactly the kind of volatility backdrop that can make price action feel harsher than the headline tape. Once hedging takes over, spot can start following vol instead of leading it.",
            "range": "That volatility profile is why the range still feels tense. Spot has not resolved much, but the market is still charging for the possibility that it soon will.",
            "mixed": "That volatility spread still says the market is selective rather than settled. Traders are willing to own exposure, but they are pricing the weaker parts of the board more carefully.",
        }[_tone_family(context.tone)],
    ]

    bullets = []
    if btc.put_call_ratio is not None:
        bullets.append(f"BTC put-call OI ratio: {btc.put_call_ratio:.2f}.")
    if eth.put_call_ratio is not None:
        bullets.append(f"ETH put-call OI ratio: {eth.put_call_ratio:.2f}.")
    return lines, bullets


def _rotation_section(context: ArticleContext) -> tuple[list[str], list[str]]:
    btc = context.btc
    eth = context.eth
    btc_week = btc.technical.week_change_pct
    eth_week = eth.technical.week_change_pct
    week_gap = btc_week - eth_week
    iv_gap = _iv_gap_points(btc, eth)

    if week_gap >= 1.5:
        lead_line = (
            f"Leadership still leans BTC. Bitcoin is {_format_pct(btc_week, digits=1)} on the week versus "
            f"{_format_pct(eth_week, digits=1)} for ETH, which keeps the quality bid concentrated in the cleaner asset."
        )
    elif week_gap <= -1.5:
        lead_line = (
            f"Leadership has tilted toward ETH this week. Ethereum is {_format_pct(eth_week, digits=1)} on the week "
            f"versus {_format_pct(btc_week, digits=1)} for BTC, but the richer volatility bill still raises the execution bar."
        )
    else:
        lead_line = (
            f"Neither BTC nor ETH has won leadership cleanly. BTC is {_format_pct(btc_week, digits=1)} on the week and "
            f"ETH is {_format_pct(eth_week, digits=1)}, which leaves the tape looking rotational rather than unified."
        )

    btc_volume = btc.technical.volume_ratio
    eth_volume = eth.technical.volume_ratio
    volume_line = "Volume is not giving a clean relative read yet."
    if btc_volume is not None and eth_volume is not None:
        volume_line = (
            f"Participation also remains uneven. BTC is trading at {btc_volume:.2f}x of its 20-day average volume versus "
            f"{eth_volume:.2f}x for ETH"
            f"{f', while ETH still carries roughly {iv_gap:.1f} extra vol points' if iv_gap is not None else ''}."
        )

    lines = [
        lead_line,
        volume_line,
        {
            "uptrend": "That rotation is healthy only if strength keeps broadening without forcing ETH volatility sharply higher. Otherwise the move stays BTC-led and narrower than it looks.",
            "stress": "In a pressured tape, unstable leadership usually means weak confidence rather than hidden strength. That keeps traders focused on who is actually absorbing supply, not who bounced first.",
            "range": "Inside a range, leadership rotation can create plenty of motion without creating a real trend. That is why relative strength matters more than isolated green candles.",
            "mixed": "That is the practical read: there is opportunity in the rotation, but not enough agreement for traders to treat the whole complex as one clean trend.",
        }[_tone_family(context.tone)],
    ]

    bullets = [
        f"BTC 1-week / 1-month: {_format_pct(btc.technical.week_change_pct, digits=1)} / {_format_pct(btc.technical.month_change_pct, digits=1)}.",
        f"ETH 1-week / 1-month: {_format_pct(eth.technical.week_change_pct, digits=1)} / {_format_pct(eth.technical.month_change_pct, digits=1)}.",
    ]
    return lines, bullets


def _technical_paragraph(symbol: SymbolContext, tone: ToneProfile) -> str:
    technical = symbol.technical
    above_20 = technical.sma20 is not None and technical.last_close >= technical.sma20
    above_50 = technical.sma50 is not None and technical.last_close >= technical.sma50
    posture = []
    posture.append("above" if above_20 else "below")
    posture.append("above" if above_50 else "below")

    tone_tail = {
        "calm_confident": "That keeps the trend constructive as long as those averages keep holding.",
        "measured_optimistic": "That is supportive, though it still needs confirmation from volume and volatility.",
        "breakout_alert": "That is the kind of structure traders want to see in a breakout, but it still has to hold under fresh participation.",
        "trend_extension": "That keeps the trend intact, though the setup is less forgiving than it was earlier in the move.",
        "defensive_sharp": "That is not a setup to read loosely.",
        "liquidation_watch": "That leaves very little room for casual risk-taking.",
        "fragile_rebound": "That is better than the prior damage, but not enough to call the tape repaired.",
        "anxious_range": "That is why short-term traders keep reacting quickly even when the bigger move is still absent.",
        "coiled_range": "That keeps the market compressed, with traders waiting for a cleaner break.",
        "impatient_range": "That is why the tape can feel busy without becoming directional.",
        "skeptical_balanced": "That matters more than short-term narrative swings.",
        "rotation_watch": "That matters because leadership can rotate even while the aggregate tape looks unchanged.",
    }[tone]
    rsi_text = f"{technical.rsi14:.1f}" if technical.rsi14 is not None else "n/a"

    return (
        f"{symbol.underlying} is trading {_format_pct(technical.week_change_pct, digits=1)} over the last week and "
        f"{_format_pct(technical.month_change_pct, digits=1)} over the last month. The close is {posture[0]} the 20-day average "
        f"({_format_price(technical.sma20)}) and {posture[1]} the 50-day average ({_format_price(technical.sma50)}), "
        f"with 20-day support near {_format_price(technical.support_20d)} and resistance near {_format_price(technical.resistance_20d)}. "
        f"RSI is around {rsi_text}. {tone_tail}"
    ).replace("RSI is around n/a", "Momentum is neutral enough that traders still need confirmation")


def _technical_section(context: ArticleContext) -> tuple[list[str], list[str]]:
    lines = [
        _technical_paragraph(context.btc, context.tone),
        _technical_paragraph(context.eth, context.tone),
    ]
    bullets = []
    if context.btc.technical.volume_ratio is not None:
        bullets.append(f"BTC daily volume versus 20-day average: {context.btc.technical.volume_ratio:.2f}x.")
    if context.eth.technical.volume_ratio is not None:
        bullets.append(f"ETH daily volume versus 20-day average: {context.eth.technical.volume_ratio:.2f}x.")
    return lines, bullets


def _expiry_section(context: ArticleContext) -> tuple[list[str], list[str]]:
    btc = context.btc.options
    eth = context.eth.options
    btc_front = btc.front_expiry_share or 0.0
    eth_front = eth.front_expiry_share or 0.0
    focus_symbol = "BTC" if btc_front >= eth_front else "ETH"

    lines = [
        (
            f"The front end is dense enough to shape the week. {focus_symbol} carries the heavier near-dated stack, "
            f"with {btc_front:.1f}% of BTC open interest and {eth_front:.1f}% of ETH open interest set to expire inside two weeks."
        ),
        (
            f"BTC call interest is clustered around {_format_strikes(btc.top_call_strikes)} with put protection near "
            f"{_format_strikes(btc.top_put_strikes)}, while ETH calls are concentrated around {_format_strikes(eth.top_call_strikes)} "
            f"and puts near {_format_strikes(eth.top_put_strikes)}."
        ),
        {
            "uptrend": "If spot can stay firm into those expiries, the market can digest the front-end inventory without much drama. If not, the same inventory can make pullbacks feel sharper than they first look.",
            "stress": "In a stressed market, that kind of front-end concentration matters because expiry hedging can start reinforcing the move instead of cushioning it.",
            "range": "That expiry stack is one reason the range still feels jumpy. There is enough nearby inventory to exaggerate short moves without resolving the broader trend.",
            "mixed": "That expiry map matters because it can make leadership look cleaner or weaker than the underlying conviction really is. Traders still need spot to confirm the expiry read.",
        }[_tone_family(context.tone)],
    ]

    bullets = []
    if btc.top_expiries:
        bullets.append(f"BTC key expiries: {', '.join(btc.top_expiries[:3])}.")
    if eth.top_expiries:
        bullets.append(f"ETH key expiries: {', '.join(eth.top_expiries[:3])}.")
    return lines, bullets


def _risk_section(context: ArticleContext) -> tuple[list[str], list[str]]:
    btc = context.btc.technical
    eth = context.eth.technical
    risk_lines: dict[ToneProfile, list[str]] = {
        "calm_confident": [
            f"The constructive read stays intact while BTC keeps defending {_format_price(btc.support_20d)} and ETH stays north of {_format_price(eth.support_20d)} with volatility contained.",
            "If spot keeps holding those shelves and IV does not spike into the move, buyers still control the pace. If that changes, the market will tell you quickly.",
        ],
        "measured_optimistic": [
            f"The constructive case still holds while BTC defends {_format_price(btc.support_20d)} and ETH avoids giving back {_format_price(eth.support_20d)}, but the richer volatility premium means traders should keep position size honest.",
            "If those shelves hold, the market can keep grinding higher. If volatility starts to lead spot again, the tone becomes selective fast.",
        ],
        "breakout_alert": [
            f"The bullish case strengthens if BTC keeps building above {_format_price(btc.support_20d)} and ETH holds {_format_price(eth.support_20d)} while volume stays firm.",
            "If momentum can hold without a sharp IV reset, the move has room to extend. If not, breakout enthusiasm can cool quickly.",
        ],
        "trend_extension": [
            f"The trend remains intact while BTC holds {_format_price(btc.support_20d)} and ETH stays above {_format_price(eth.support_20d)}, but the more extended structure leaves less room for lazy entries.",
            "At this stage the question is less about direction and more about whether the market can digest gains without a deeper reset.",
        ],
        "defensive_sharp": [
            f"The first step toward stabilisation is simple: BTC needs to stop leaking toward {_format_price(btc.support_20d)} and ETH needs to hold the zone around {_format_price(eth.support_20d)} without immediately repricing vol higher.",
            "Until that happens, traders should treat every bounce as a test rather than confirmation of repair. The market still needs to prove that buyers can hold the pace.",
        ],
        "liquidation_watch": [
            f"The immediate job is to see whether BTC can stabilise above {_format_price(btc.support_20d)} and whether ETH can hold {_format_price(eth.support_20d)} without another jump in volatility.",
            "If that fails, the next leg can become more mechanical than analytical because hedging and de-risking start to do the work.",
        ],
        "fragile_rebound": [
            f"The rebound needs BTC to stay above {_format_price(btc.support_20d)} and ETH to defend {_format_price(eth.support_20d)} while IV cools rather than re-accelerates.",
            "If that sequence holds, the tone can improve. If not, this still looks more like relief than repair.",
        ],
        "anxious_range": [
            f"The range will keep feeling noisy while BTC oscillates around {_format_price(btc.support_20d)} and ETH around {_format_price(eth.support_20d)} with volatility still sensitive.",
            "Until price picks a side cleanly, traders are likely to keep over-reading small moves and under-trusting follow-through.",
        ],
        "coiled_range": [
            f"The key question is whether BTC can keep coiling above {_format_price(btc.support_20d)} and ETH above {_format_price(eth.support_20d)} long enough for a cleaner directional break to build.",
            "If volume expands with the move, the range can finally resolve. If not, the tape likely stays compressed and repetitive.",
        ],
        "impatient_range": [
            f"The range remains intact while BTC keeps circling {_format_price(btc.support_20d)} and ETH stays near {_format_price(eth.support_20d)} without a clear volatility reset.",
            "That leaves traders dealing with a tape that looks urgent intraday but still unresolved on the bigger board.",
        ],
        "skeptical_balanced": [
            f"The clean version of the thesis needs BTC to keep working above {_format_price(btc.support_20d)} and ETH to avoid slipping back toward {_format_price(eth.support_20d)} while volatility expands.",
            "If those conditions fail, the market probably stays range-bound at best and disorderly at worst. Either way, the right move is to respect the structure before trusting the story.",
        ],
        "rotation_watch": [
            f"The main risk is that BTC keeps holding {_format_price(btc.support_20d)} while ETH and the broader tape rotate unevenly around {_format_price(eth.support_20d)}.",
            "If leadership rotates cleanly, the structure can broaden. If not, traders are still dealing with a split market rather than a unified trend.",
        ],
    }
    lines = risk_lines[context.tone]

    bullets = context.brief.watch_items[:3]
    return lines, bullets


def _title_for_context(context: ArticleContext, picker: Random) -> str:
    date_label = context.as_of.strftime("%B %d, %Y").replace(" 0", " ")
    variants: dict[TemplateKey, list[str]] = {
        "macro-pulse": [
            f"Crypto Macro Pulse for {date_label}: Liquidity Is Helping, but BTC and ETH Still Need Confirmation",
            f"BTC and ETH Macro Pulse for {date_label}: Options Positioning Still Matters More Than the Noise",
        ],
        "trend-balance": [
            f"Crypto Trend Check for {date_label}: BTC Keeps the Lead While ETH Still Trades Rich",
            f"Trend Balance for {date_label}: BTC Holds Structure and ETH Keeps the Volatility Premium",
        ],
        "selloff-audit": [
            f"Crypto Selloff Audit for {date_label}: BTC Support Is Under Review and ETH Volatility Stays Firm",
            f"Selloff Audit for {date_label}: Options Stress Still Matters More Than Relief Headlines",
        ],
        "policy-crossfire": [
            f"Crypto Policy Watch for {date_label}: BTC and ETH Are Trading the Same Headlines Differently",
            f"Policy Crossfire for {date_label}: Macro Language Is Steering Leadership Again",
        ],
        "positioning-shift": [
            f"Crypto Positioning Shift for {date_label}: The Options Board Is Moving Before Price Fully Confirms",
            f"Positioning Shift for {date_label}: BTC Still Warehouses Size While ETH Trades Louder",
        ],
        "volatility-regime": [
            f"Crypto Volatility Regime for {date_label}: The Surface Still Sets the Weekly Tone",
            f"Volatility Regime Check for {date_label}: ETH Still Pays Up While BTC Holds the Cleaner Book",
        ],
        "expiry-focus": [
            f"Crypto Expiry Focus for {date_label}: Front-End Positioning Can Still Bend the Tape",
            f"Expiry Focus for {date_label}: The Next Two Weeks Matter More Than the Headline Flow",
        ],
        "leadership-rotation": [
            f"Crypto Leadership Rotation for {date_label}: BTC and ETH Are Not Pulling the Same Tape",
            f"Leadership Rotation for {date_label}: Relative Strength Still Matters More Than the Narrative",
        ],
        "rebound-repair": [
            f"Crypto Rebound Repair Check for {date_label}: The Bounce Is Real, but the Tape Still Needs Proof",
            f"Rebound Repair for {date_label}: Relief Has Arrived Faster Than Full Stabilisation",
        ],
    }
    return picker.choice(variants[context.template])


def _description_for_context(context: ArticleContext) -> str:
    btc_price = _format_price(context.btc.options.reference_price or context.btc.technical.last_close)
    eth_price = _format_price(context.eth.options.reference_price or context.eth.technical.last_close)
    descriptions: dict[TemplateKey, str] = {
        "macro-pulse": (
            f"A macro-first desk read on BTC near {btc_price}, ETH near {eth_price}, and whether liquidity, policy tone, "
            "and live options positioning are actually pointing in the same direction."
        ),
        "trend-balance": (
            f"A trend-quality check on BTC near {btc_price}, ETH near {eth_price}, current volatility premiums, and the "
            "support levels that decide whether momentum is still clean."
        ),
        "selloff-audit": (
            f"A downside-pressure audit on BTC near {btc_price}, ETH near {eth_price}, the volatility surface, and the "
            "conditions that would turn relief into stabilisation."
        ),
        "policy-crossfire": (
            f"A policy-driven market read on BTC near {btc_price}, ETH near {eth_price}, with macro and political signals "
            "filtered through live options leadership rather than headlines alone."
        ),
        "positioning-shift": (
            f"A positioning-led view of BTC near {btc_price}, ETH near {eth_price}, where size is sitting, and whether the "
            "latest move is being confirmed by the options board."
        ),
        "volatility-regime": (
            f"A volatility-first read on BTC near {btc_price}, ETH near {eth_price}, how the IV surface is shaping the week, "
            "and why the front-end board still matters."
        ),
        "expiry-focus": (
            f"An expiry-led desk note on BTC near {btc_price}, ETH near {eth_price}, front-end open-interest concentration, "
            "and the strike zones that can still bend short-term price action."
        ),
        "leadership-rotation": (
            f"A relative-strength read on BTC near {btc_price}, ETH near {eth_price}, where leadership is rotating, and "
            "whether that rotation is broadening into a real trend."
        ),
        "rebound-repair": (
            f"A repair-versus-relief check on BTC near {btc_price}, ETH near {eth_price}, whether volatility is actually "
            "cooling, and what the tape still needs to prove."
        ),
    }
    return descriptions[context.template]


def _takeaways_for_context(context: ArticleContext) -> list[str]:
    template_focus: dict[TemplateKey, str] = {
        "macro-pulse": "Macro tone matters this week, but the constructive case only holds if the options board keeps confirming it.",
        "trend-balance": "BTC still owns the cleaner trend template, while ETH remains the costlier and less forgiving expression of the same move.",
        "selloff-audit": "This is still a damage-assessment tape, which means volatility and support integrity matter more than isolated relief candles.",
        "policy-crossfire": "Policy language only deserves attention if it starts changing leadership and positioning, not just headlines.",
        "positioning-shift": "The options board is moving earlier than the broader narrative, which makes positioning a cleaner read than commentary this week.",
        "volatility-regime": "The volatility surface is still the best summary of trader urgency, especially with ETH holding the richer premium.",
        "expiry-focus": "Front-end open-interest concentration is heavy enough to make expiry-related hedging a real part of the weekly script.",
        "leadership-rotation": "This tape is better read through relative strength and leadership rotation than through aggregate market headlines.",
        "rebound-repair": "The bounce matters, but it only becomes repair if spot structure and implied volatility improve at the same time.",
    }
    takeaways = [
        template_focus[context.template],
        (
            f"BTC options remain the cleaner read, with ATM IV near {_format_vol(context.btc.options.atm_iv)} and key strike "
            f"interest around {_format_strikes(context.btc.options.top_call_strikes)} / {_format_strikes(context.btc.options.top_put_strikes)}."
        ),
        (
            f"ETH is still carrying a richer volatility premium at {_format_vol(context.eth.options.atm_iv)}, which keeps "
            "upside tradable but makes complacency expensive."
        ),
    ]
    if _tone_family(context.tone) == "stress":
        takeaways[2] = (
            f"Stabilisation only starts to look credible if BTC can hold above {_format_price(context.btc.technical.support_20d)} "
            f"and ETH stops sliding back toward {_format_price(context.eth.technical.support_20d)}."
        )
    elif _tone_family(context.tone) == "range":
        takeaways[2] = (
            f"The range does not resolve cleanly unless BTC can hold above {_format_price(context.btc.technical.support_20d)} "
            f"and ETH can keep defending {_format_price(context.eth.technical.support_20d)} with volatility behaving better."
        )
    elif context.template == "rebound-repair":
        takeaways[2] = (
            f"Repair only starts to look durable if BTC can keep working above {_format_price(context.btc.technical.support_20d)} "
            f"while ETH volatility stops re-accelerating from current levels."
        )
    return takeaways


def _related_pages(context: ArticleContext) -> list[dict[str, str]]:
    pages = [
        {"title": "BTC IV Surface", "href": "/btc-iv-surface"},
        {"title": "ETH IV Surface", "href": "/eth-iv-surface"},
        {"title": "Options Skew Analysis", "href": "/options-skew-analysis"},
    ]
    if context.template in {"macro-pulse", "positioning-shift", "expiry-focus"}:
        pages[0] = {"title": "Crypto Open Interest", "href": "/crypto-open-interest"}
    if context.template in {"leadership-rotation", "policy-crossfire"}:
        pages[2] = {"title": "Crypto Open Interest", "href": "/crypto-open-interest"}
    return pages


def _topic_clusters_for_context(context: ArticleContext) -> list[str]:
    topics = ["crypto-options", "bitcoin-options", "ethereum-options"]
    if context.template in {"expiry-focus", "positioning-shift"}:
        return ["bitcoin-options", "crypto-options", "ethereum-options"]
    if context.template in {"volatility-regime", "leadership-rotation"}:
        return ["ethereum-options", "crypto-options", "bitcoin-options"]
    return topics


def _topical_keywords_for_context(context: ArticleContext) -> list[str]:
    base_keywords = [
        "crypto options",
        "crypto options research",
        "crypto options analytics",
        "bitcoin options",
        "btc options open interest",
        "bitcoin options implied volatility",
        "ethereum options",
        "eth options skew",
        "ethereum options implied volatility",
    ]
    template_keywords: dict[TemplateKey, list[str]] = {
        "macro-pulse": ["crypto options macro outlook", "bitcoin options market outlook"],
        "trend-balance": ["bitcoin options trend", "crypto options trend analysis"],
        "selloff-audit": ["crypto options risk review", "options downside positioning"],
        "policy-crossfire": ["crypto options policy risk", "institutional crypto positioning"],
        "positioning-shift": ["bitcoin options positioning", "crypto open interest shift"],
        "volatility-regime": ["crypto options iv", "ethereum options volatility regime"],
        "expiry-focus": ["bitcoin options expiry", "front expiry options positioning"],
        "leadership-rotation": ["bitcoin versus ethereum options", "crypto options rotation"],
        "rebound-repair": ["crypto options rebound", "ethereum options recovery setup"],
    }
    seen: set[str] = set()
    ordered: list[str] = []
    for keyword in [*base_keywords, *template_keywords.get(context.template, [])]:
        normalized = keyword.strip().lower()
        if not normalized or normalized in seen:
            continue
        seen.add(normalized)
        ordered.append(keyword)
    return ordered


def build_article(context: ArticleContext) -> RenderedDraft:
    picker = _seeded_random(context)
    title = _title_for_context(context, picker)
    description = _description_for_context(context)
    author = _author_for_context(context)
    intro_one, intro_two = _tone_intro(context, picker)
    methodology = _methodology_for_context(context)
    citations = _citations_for_context(context)
    disclaimer = _disclaimer_for_context(context)
    topic_clusters = _topic_clusters_for_context(context)
    topical_keywords = _topical_keywords_for_context(context)

    section_builders: dict[SectionKey, Any] = {
        "macro": _macro_section,
        "positioning": _positioning_section,
        "btc": _btc_section,
        "eth": _eth_section,
        "technical": _technical_section,
        "volatility": _volatility_section,
        "rotation": _rotation_section,
        "expiry": _expiry_section,
        "risk": _risk_section,
    }
    sections = []
    for key in TEMPLATE_BLUEPRINTS[context.template]:
        paragraphs, bullets = section_builders[key](context)
        sections.append(
            {
                "heading": SECTION_HEADINGS[context.template][key],
                "paragraphs": paragraphs,
                "bullets": bullets or None,
            }
        )

    all_paragraphs = [intro_one, intro_two]
    for section in sections:
        all_paragraphs.extend(section["paragraphs"])
        all_paragraphs.extend(section.get("bullets") or [])

    slug = _slugify(f"{context.template}-{context.as_of.isoformat()}")
    article = ManagedInsightArticlePayload(
        slug=slug,
        title=title,
        description=description[:320],
        publishedAt=context.as_of.isoformat(),
        updatedAt=context.as_of.isoformat(),
        author=author,
        category=TEMPLATE_META[context.template]["category"],
        readTime=_read_time_minutes(all_paragraphs),
        heroEyebrow=TEMPLATE_META[context.template]["badge"],
        intro=[intro_one, intro_two],
        sections=sections,
        takeawayTitle="The short version",
        takeaways=_takeaways_for_context(context),
        relatedPages=_related_pages(context),
        reportType="Market Research Brief",
        primaryTopicCluster=topic_clusters[0],
        topicClusters=topic_clusters,
        topicalKeywords=topical_keywords,
        sourceLanguage="en",
        translationStatus="original",
        methodologyTitle="Methodology",
        methodology=methodology,
        citationsTitle="Sources",
        citations=citations,
        disclaimerTitle="Disclosure",
        disclaimer=disclaimer,
        locale="en",
        status="draft",
    )

    markdown_lines = [
        f"# {article.title}",
        "",
        f"- Slug: `{article.slug}`",
        f"- Date: `{article.publishedAt}`",
        f"- Author: `{article.author}`",
        f"- Template: `{context.template}`",
        f"- Regime: `{context.regime}`",
        f"- Tone: `{context.tone}`",
        f"- Primary topic: `{article.primaryTopicCluster}`",
        f"- Topic clusters: `{', '.join(article.topicClusters)}`",
        "",
        f"> {article.description}",
        "",
    ]
    for paragraph in article.intro:
        markdown_lines.append(paragraph)
        markdown_lines.append("")
    for section in article.sections:
        markdown_lines.append(f"## {section.heading}")
        markdown_lines.append("")
        for paragraph in section.paragraphs:
            markdown_lines.append(paragraph)
            markdown_lines.append("")
        for bullet in section.bullets or []:
            markdown_lines.append(f"- {bullet}")
        if section.bullets:
            markdown_lines.append("")
    markdown_lines.append(f"## {article.takeawayTitle}")
    markdown_lines.append("")
    for bullet in article.takeaways:
        markdown_lines.append(f"- {bullet}")
    markdown_lines.append("")
    markdown_lines.append(f"## {article.methodologyTitle}")
    markdown_lines.append("")
    for paragraph in article.methodology:
        markdown_lines.append(paragraph)
        markdown_lines.append("")
    markdown_lines.append(f"## {article.citationsTitle}")
    markdown_lines.append("")
    for citation in article.citations:
        markdown_lines.append(f"- [{citation.label}]({citation.href})")
    markdown_lines.append("")
    markdown_lines.append(f"## {article.disclaimerTitle}")
    markdown_lines.append("")
    for paragraph in article.disclaimer:
        markdown_lines.append(paragraph)
        markdown_lines.append("")

    metadata = {
        "generatedAt": utc_now_iso(),
        "author": article.author,
        "slot": context.slot,
        "template": context.template,
        "regime": context.regime,
        "tone": context.tone,
        "primaryTopicCluster": article.primaryTopicCluster,
        "topicClusters": article.topicClusters,
        "topicalKeywords": article.topicalKeywords,
        "briefPath": context.brief.source_path,
        "briefCitations": context.brief.citations,
        "citationCount": len(article.citations),
        "btc": {
            "referencePrice": context.btc.options.reference_price,
            "totalOpenInterest": context.btc.options.total_open_interest,
            "totalVolume24h": context.btc.options.total_volume_24h,
            "atmIv": context.btc.options.atm_iv,
            "weekChangePct": context.btc.technical.week_change_pct,
        },
        "eth": {
            "referencePrice": context.eth.options.reference_price,
            "totalOpenInterest": context.eth.options.total_open_interest,
            "totalVolume24h": context.eth.options.total_volume_24h,
            "atmIv": context.eth.options.atm_iv,
            "weekChangePct": context.eth.technical.week_change_pct,
        },
    }

    return RenderedDraft(article=article, markdown="\n".join(markdown_lines).strip() + "\n", metadata=metadata)


async def persist_draft(
    draft: RenderedDraft,
    *,
    data_root: Path,
    status: Literal["draft", "published"] = "draft",
    auto_approve_review: bool = False,
) -> dict[str, str]:
    bundle_dir = data_root / "generated_articles"
    bundle_dir.mkdir(parents=True, exist_ok=True)
    markdown_path = bundle_dir / f"{draft.article.slug}.md"
    metadata_path = bundle_dir / f"{draft.article.slug}.json"

    payload_updates: dict[str, Any] = {"status": status}
    if status == "published" and auto_approve_review:
        payload_updates.update(
            {
                "reviewStatus": "approved",
                "reviewedBy": draft.article.reviewedBy or "SEO Automation",
                "reviewedAt": draft.article.reviewedAt or utc_now_iso(),
                "approvalNotes": draft.article.approvalNotes or "Auto-published by scheduled SEO article job.",
            }
        )

    payload = ManagedInsightArticlePayload.model_validate(
        {
            **draft.article.model_dump(),
            **payload_updates,
        }
    )
    saved = await content_store.upsert_article(payload)
    markdown_path.write_text(draft.markdown, encoding="utf-8")
    metadata_path.write_text(json.dumps({"article": saved, "metadata": draft.metadata}, ensure_ascii=False, indent=2), encoding="utf-8")

    manifest_path = data_root / "article_generation_manifest.json"
    entries = _load_manifest(manifest_path)
    entries.append(
        {
            "slug": payload.slug,
            "status": status,
            "publishedAt": payload.publishedAt,
            "template": draft.metadata["template"],
            "regime": draft.metadata["regime"],
            "tone": draft.metadata["tone"],
            "generatedAt": draft.metadata["generatedAt"],
        }
    )
    _save_manifest(manifest_path, entries)

    return {
        "content_slug": payload.slug,
        "content_status": status,
        "markdown_path": str(markdown_path),
        "metadata_path": str(metadata_path),
    }
