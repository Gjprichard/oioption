from __future__ import annotations

import asyncio
import html
import json
import logging
import re
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from typing import Any, cast
from xml.etree import ElementTree

import httpx

from app.config import settings
from app.content.research_quality import (
    assert_minimum_research_length,
    daily_author_slug,
    research_read_time,
)
from app.content.schemas import ManagedInsightArticlePayload, SupportedContentLocale
from app.content.store import content_store, utc_now_iso
from app.market.schemas import EquityMarketSummaryResponse, KlineResponse
from app.market.service import PUBLIC_EQUITY_OPTION_CHAIN_LIMIT, market_service


logger = logging.getLogger(__name__)
EQUITY_RESEARCH_LOCALES = ("en", "zh")
EQUITY_RESEARCH_MINIMUM_UNITS = 500
EQUITY_NEWS_MAX_ITEMS = 4
EQUITY_KLINE_RETRY_DELAYS_SECONDS = (0, 3, 10)
EQUITY_KLINE_CACHE_MAX_AGE = timedelta(days=7)
TRUSTED_EQUITY_NEWS_SOURCES = (
    "reuters",
    "bloomberg",
    "financial times",
    "marketwatch",
    "cnbc",
    "associated press",
    "ap news",
    "wall street journal",
    "federal reserve",
    "sec",
)


@dataclass(frozen=True)
class EquityStructureSnapshot:
    symbol: str
    rank: int
    last_price: float | None
    session_volume: float
    turnover_usd: float
    day_change_pct: float | None
    call_open_interest: float
    put_open_interest: float
    option_rows: int
    source_age_seconds: int
    week_change_pct: float | None = None
    month_change_pct: float | None = None
    sma20: float | None = None
    sma50: float | None = None
    support_level: float | None = None
    resistance_level: float | None = None
    kline_degraded: bool = False


@dataclass(frozen=True)
class EquityNewsItem:
    source: str
    title: str
    url: str
    published_at: str | None
    category: str


@dataclass(frozen=True)
class DailyEquityResearchReport:
    as_of: date
    generated_at: datetime
    market_summary: EquityMarketSummaryResponse
    active_snapshots: list[EquityStructureSnapshot]
    news: list[EquityNewsItem]
    benchmark_chart_path: Path
    benchmark_chart_url: str
    options_chart_path: Path
    options_chart_url: str
    news_degraded: bool = False


EQUITY_COPY: dict[str, dict[str, Any]] = {
    "en": {
        "title": "US Equity Daily",
        "description": "An evidence-led assessment of US equity direction, participation, volatility and option inventory across major index proxies and the most active verified names.",
        "eyebrow": "US Equity Strategy",
        "category": "US Equity Research",
        "headlines": {
            "riskOn": "Broad benchmarks retain a constructive bias",
            "riskOff": "Broad benchmarks signal a defensive regime",
            "mixed": "Index leadership is split and conviction is limited",
        },
        "sections": (
            "Investment view",
            "The evidence behind the view",
            "Options activity: participation, not a directional vote",
            "Event and news context",
            "Scenario map and conclusion",
        ),
        "takeaway": "Desk conclusion",
        "methodology": "Methodology",
        "sources": "Data and news sources",
        "disclosure": "Disclosure",
        "directions": {"riskOn": "constructive", "riskOff": "defensive", "mixed": "neutral"},
        "regimes": {"quiet": "quiet", "balanced": "balanced", "active": "active", "stressed": "stressed"},
        "option_directions": {"callHeavy": "call-heavy", "putHeavy": "put-heavy", "twoSided": "two-sided"},
        "view": "Our base case is {direction}, with {confidence}% confidence. QQQ, SPY and DIA show an average one-day move of {day}, a five-session move of {week}, and a one-month move of {month}. The tape is in a {regime} regime, with average 20-day realized volatility of {rv}.",
        "view_logic": "The conclusion comes from breadth, not from the strongest single ticker: {positive} of {coverage} available benchmark proxies are positive over one month and {negative} are negative. {implication}",
        "authority": "Evidence is ranked deliberately: cross-index price breadth determines direction; realized volatility and volume determine the quality of that direction; option inventory measures where participation is concentrated; news supplies testable context. A lower-ranked input cannot overrule a contradictory higher-ranked signal.",
        "cutoff": "Data cutoff: benchmark bars are observed through {benchmark_as_of}; option inventory is observed through {option_as_of}. Both are delayed reference snapshots, and the publication date must not be read as a live quote timestamp.",
        "implications": {
            "riskOn": "That alignment supports risk appetite, although the volatility regime still determines how much confidence to place in the move.",
            "riskOff": "That alignment shows capital preservation is currently more important than chasing isolated rebounds.",
            "mixed": "The disagreement argues for a neutral aggregate view until participation broadens or weakness becomes common across indices.",
        },
        "benchmark_intro": "We treat QQQ, SPY and DIA as liquid proxies for growth, the broad large-cap market and industrial/value exposure. Agreement among them is stronger evidence than a move concentrated in one index.",
        "benchmark_line": "{symbol} ({name}) closed at {price}: {day} over one day, {week} over five sessions and {month} over one month. Realized volatility is {rv}; latest volume is {volume} of its 20-day average. {read}",
        "trend_reads": {
            "up": "The weekly and monthly horizons confirm each other, so the trend evidence is positive rather than merely intraday.",
            "down": "The weekly and monthly horizons confirm each other on the downside, which makes a one-day bounce insufficient to reverse the signal.",
            "divergent": "The horizons disagree, so this proxy is a source of dispersion rather than confirmation.",
        },
        "options_intro": "The three highest-turnover verified option underlyings are {symbols}. Their combined chain contains {contracts} contracts, {volume} contracts of reported session volume and {oi} contracts of open interest. Aggregate inventory is {direction}, but open interest cannot reveal whether options were bought or sold; it measures where exposure exists, not the sign of the trade.",
        "option_line": "#{rank} {symbol}: underlying turnover {turnover}; spot {price}; one-day / five-session / one-month returns {day} / {week} / {month}. The verified chain contains {rows} rows with call/put open interest of {call_oi} / {put_oi} ({call_share} calls) and ATM IV of {iv}. The snapshot is {age} old. {structure}",
        "structures": {
            "above": "Price is above both the 20- and 50-day averages, so option activity is occurring inside a positive trend structure.",
            "below": "Price is below both the 20- and 50-day averages, so option activity is occurring inside a weak trend structure.",
            "split": "Price sits between or close to the two moving averages, leaving trend confirmation incomplete.",
        },
        "news_intro": "News is used as context, not as a retroactive explanation for every price move. The following recent items can affect discount rates, index earnings expectations or active names in this report; causality still requires confirmation in price, breadth and volatility.",
        "news_unavailable": "No current qualifying news items were available from the configured public sources at the publication cutoff. The market and option evidence above remains usable; this section is intentionally left without an invented headline.",
        "kline_degraded": "One or more active names did not return a fresh Yahoo daily bar after bounded retries. The report uses the latest persisted bar when available and labels unavailable fields as n/a; option inventory and benchmark evidence remain independently sourced.",
        "news_line": "{source}{date}: {title} Relevance: {relevance}",
        "news_relevance": {
            "policy": "policy and rates can reprice the equity discount rate across all three benchmarks.",
            "company": "the item may explain idiosyncratic activity in a high-turnover name but not the broad market by itself.",
            "market": "the item bears on aggregate risk appetite and should be checked against index breadth.",
        },
        "scenario_base": "Base case: retain the {direction} assessment until at least two benchmark proxies establish a common five-session direction inconsistent with the aggregate view. The present reading is a market-state assessment, not a price target.",
        "scenario_up": "Upside confirmation requires at least two of QQQ, SPY and DIA to remain positive over five sessions while volume participation moves toward or above the 20-day norm. That combination would show breadth and participation reinforcing price.",
        "scenario_down": "Downside confirmation requires at least two proxies to turn negative over five sessions alongside rising realized volatility. For the active names, breaks below the observed 20-session ranges ({supports}) would add company-level evidence, but would not alone define the index regime.",
        "scenario_final": "Conclusion: {conclusion} The options data supports the participation assessment, while the benchmark complex remains the authority for market direction. The view should change when the cross-index evidence changes, not when one headline or one option strike becomes conspicuous.",
        "conclusions": {
            "riskOn": "US equities are constructive, but the signal is conditional on breadth surviving and volatility remaining orderly.",
            "riskOff": "US equities are defensive, and isolated call-heavy option inventory does not overturn weak cross-index price evidence.",
            "mixed": "US equities lack a unified direction; preserving optionality is more defensible than forcing a bullish or bearish narrative.",
        },
        "takeaways": (
            "Direction: {direction}, supported by {positive}/{coverage} positive one-month benchmark proxies.",
            "Participation: the top-turnover option group is {option_direction}, but inventory is not treated as a directional flow signal.",
            "What changes the view: a common five-session reversal across at least two benchmark proxies, confirmed by volume and realized volatility.",
        ),
        "methodology_items": (
            "Market direction uses equal-weight observations from QQQ, SPY and DIA delayed daily bars: one-day, five-session and one-month returns, 20-day realized volatility and volume versus its 20-day average.",
            "Options breadth uses the three highest-turnover members of the complete verified US-equity universe. Call/put open interest describes inventory only; it is not classified as bought or sold flow.",
            "News items come from public RSS sources, are filtered for US-equity relevance and are cited without asserting causality unless price, breadth and volatility independently confirm it.",
        ),
        "risk": (
            "All market and option-chain observations are delayed reference data and may differ from executable prices. This report is informational research, not investment advice or a solicitation.",
            "ETF proxies do not represent every US stock, and option open interest can reflect hedges, spreads, overwriting or stale positions. Conclusions should be updated when source coverage, freshness or cross-index agreement changes.",
        ),
        "chart_titles": ("Cross-index return and volatility map", "High-turnover option inventory"),
        "chart_descriptions": (
            "QQQ, SPY and DIA returns across three horizons with 20-day realized volatility and participation.",
            "Call/put open-interest composition for the three highest-turnover verified option underlyings.",
        ),
    },
    "zh": {
        "title": "美股每日策略观察",
        "description": "以证据链评估美股方向、参与度、波动环境与期权库存，覆盖主要指数 ETF 代理及经验证的高成交额标的。",
        "eyebrow": "美股策略研究",
        "category": "美股研究",
        "headlines": {
            "riskOn": "主要指数仍保持建设性共振",
            "riskOff": "主要指数进入防御状态",
            "mixed": "指数表现分化，方向置信度有限",
        },
        "sections": ("核心观点", "观点背后的证据", "期权活跃度：衡量参与，不替代方向", "事件与新闻背景", "情景推演与结论"),
        "takeaway": "研究结论",
        "methodology": "方法论",
        "sources": "数据与新闻来源",
        "disclosure": "风险披露",
        "directions": {"riskOn": "偏积极", "riskOff": "偏防御", "mixed": "中性"},
        "regimes": {"quiet": "平静", "balanced": "均衡", "active": "活跃", "stressed": "承压"},
        "option_directions": {"callHeavy": "Call 库存占优", "putHeavy": "Put 库存占优", "twoSided": "双向均衡"},
        "view": "我们的基准判断为{direction}，置信度 {confidence}%。QQQ、SPY 与 DIA 的平均单日、五个交易日和一个月涨跌分别为 {day}、{week} 和 {month}；市场处于{regime}状态，20 日平均实现波动率为 {rv}。",
        "view_logic": "这个结论来自市场宽度，而不是表现最强的一只股票：可用的 {coverage} 个指数代理中，{positive} 个近一个月上涨，{negative} 个下跌。{implication}",
        "authority": "证据按层级使用：跨指数价格宽度决定方向，实现波动率与成交量判断方向质量，期权库存衡量参与集中度，新闻只提供可验证的背景。低层级证据不能推翻与之矛盾的高层级信号。",
        "cutoff": "数据截止时间：指数日线观察至 {benchmark_as_of}，期权库存观察至 {option_as_of}。两者均为延迟参考快照，文章发布日期不能被理解为实时行情时间。",
        "implications": {
            "riskOn": "这种共振支持风险偏好，但波动率状态仍决定这段走势可以承载多高的置信度。",
            "riskOff": "这种共振说明当前更应重视资本保护，而不是追逐孤立反弹。",
            "mixed": "这种分歧意味着总量判断应保持中性，直到上涨参与度扩散，或弱势在多个指数间形成共识。",
        },
        "benchmark_intro": "我们分别以 QQQ、SPY 和 DIA 代表成长风格、大盘蓝筹以及工业与价值风格。三者共同确认的信号，比单一指数的突出表现更有解释力。",
        "benchmark_line": "{symbol}（{name}）收于 {price}：单日 {day}、五个交易日 {week}、一个月 {month}；20 日实现波动率 {rv}，最新成交量为 20 日均值的 {volume}。{read}",
        "trend_reads": {
            "up": "周度与月度方向一致，说明积极信号并非只来自单日波动。",
            "down": "周度与月度共同走弱，单日反弹不足以扭转这一信号。",
            "divergent": "不同周期方向不一致，因此该指数目前贡献的是分化，而不是确认。",
        },
        "options_intro": "经验证的期权标的中，成交额前三为 {symbols}。对应链合计覆盖 {contracts} 张合约、当日成交 {volume} 张、未平仓 {oi} 张，整体为{direction}。但未平仓量无法识别期权是买入还是卖出，只说明风险暴露集中在哪里，不能直接等同于看多或看空资金流。",
        "option_line": "第 {rank} 名 {symbol}：正股成交额 {turnover}，现价 {price}，单日/五个交易日/一个月涨跌为 {day}/{week}/{month}。有效期权链含 {rows} 行，Call/Put 未平仓量为 {call_oi}/{put_oi}，Call 占比 {call_share}，平值 IV 为 {iv}；快照距今 {age}。{structure}",
        "structures": {
            "above": "价格同时位于 20 日与 50 日均线上方，期权活跃发生在正向趋势结构中。",
            "below": "价格同时位于 20 日与 50 日均线下方，期权活跃发生在弱势趋势结构中。",
            "split": "价格位于两条均线之间或附近，趋势确认仍不完整。",
        },
        "news_intro": "新闻在这里用于补充背景，不用于事后解释每一次价格变动。以下事件可能影响折现率、指数盈利预期或本文涉及的活跃标的；是否构成真正驱动，仍需由价格、宽度与波动率共同确认。",
        "news_unavailable": "截至本次发布时间，配置的公开来源没有返回足够的合格新闻。上文的市场与期权证据仍然有效；本段不会编造不存在的标题。",
        "kline_degraded": "一个或多个活跃标的在有限重试后仍未返回最新 Yahoo 日线。报告优先使用最近一次持久化日线，并将无法取得的字段标为 n/a；期权库存与指数证据来自独立来源。",
        "news_line": "{source}{date}：{title} 相关性：{relevance}",
        "news_relevance": {
            "policy": "政策与利率变化可能重估三个主要指数共同面对的折现率。",
            "company": "事件可能解释高成交额个股的特异性活动，但不能单独代表整个市场。",
            "market": "事件关系到整体风险偏好，需要结合指数宽度验证。",
        },
        "scenario_base": "基准情景：维持{direction}判断，直到至少两个指数代理形成与当前总量观点不一致的共同五日方向。这里描述的是市场状态，不是点位预测。",
        "scenario_up": "上行情景需要至少两个指数维持五日上涨，同时成交参与度回到或超过 20 日常态；只有价格、宽度和参与度共同改善，积极判断才应上调。",
        "scenario_down": "下行情景需要至少两个指数转为五日下跌，并伴随实现波动率上升。对活跃个股而言，跌破各自 20 日观察区间下沿（{supports}）会增加公司层面的弱势证据，但不能单独定义指数状态。",
        "scenario_final": "结论：{conclusion} 期权数据只负责验证参与度，市场方向仍以指数基准为权威。真正需要改变观点的，是跨指数证据发生变化，而不是某一条新闻或某一个醒目的行权价。",
        "conclusions": {
            "riskOn": "美股结构偏积极，但前提是市场宽度能够延续，且波动率不出现失序扩张。",
            "riskOff": "美股结构偏防御，局部 Call 库存占优不足以推翻跨指数的弱势价格证据。",
            "mixed": "美股尚未形成统一方向；在证据收敛之前，保留选择权比强行编造多空叙事更合理。",
        },
        "takeaways": (
            "方向：{direction}，依据是 {coverage} 个指数代理中有 {positive} 个近一个月上涨。",
            "参与度：成交额前三期权标的整体为{option_direction}，但库存不被当作方向性资金流。",
            "观点切换条件：至少两个指数出现共同的五日反转，并由成交量与实现波动率确认。",
        ),
        "methodology_items": (
            "市场方向等权观察 QQQ、SPY 与 DIA 的延迟日线，使用单日、五个交易日、一个月收益率，20 日实现波动率及成交量相对 20 日均值。",
            "期权宽度取完整且经验证的美股标的池中成交额最高的三个成员。Call/Put 未平仓量仅描述库存，不判断其为买入或卖出资金流。",
            "新闻来自公开 RSS，经美股相关性筛选并逐条引用；除非价格、宽度与波动率独立确认，否则不宣称新闻与行情之间存在因果关系。",
        ),
        "risk": (
            "所有市场与期权链数据均为延迟参考数据，可能与可执行价格不同。本报告仅供信息研究，不构成投资建议或交易邀约。",
            "ETF 代理不能代表所有美股，期权未平仓量也可能来自对冲、价差、备兑或历史仓位。当数据覆盖、时效或指数共振变化时，结论必须随之更新。",
        ),
        "chart_titles": ("跨指数收益与波动率图谱", "高成交额标的期权库存"),
        "chart_descriptions": (
            "QQQ、SPY 与 DIA 的单日、五日、一个月表现，以及 20 日实现波动率和成交参与度。",
            "经验证的成交额前三期权标的 Call/Put 未平仓结构。",
        ),
    },
}


def _copy(locale: SupportedContentLocale) -> dict[str, Any]:
    if locale not in EQUITY_RESEARCH_LOCALES:
        raise ValueError(f"institutional equity research is not authored for locale: {locale}")
    return EQUITY_COPY[locale]


def _number(value: Any) -> float:
    try:
        return float(str(value).replace(",", ""))
    except (TypeError, ValueError):
        return 0.0


def _field_value(row: dict[str, Any], field: str) -> float:
    value = row.get(field)
    return _number(value.get("value")) if isinstance(value, dict) else _number(value)


def _format_money(value: float | None) -> str:
    return "n/a" if value is None else f"${value:,.2f}"


def _format_compact(value: float) -> str:
    for scale, suffix in ((1_000_000_000, "bn"), (1_000_000, "m"), (1_000, "k")):
        if abs(value) >= scale:
            return f"{value / scale:.2f}{suffix}"
    return f"{value:,.0f}"


def _format_compact_money(value: float) -> str:
    for scale, suffix in ((1_000_000_000_000, "tn"), (1_000_000_000, "bn"), (1_000_000, "m")):
        if abs(value) >= scale:
            return f"${value / scale:.2f}{suffix}"
    return _format_money(value)


def _format_duration(seconds: int) -> str:
    if seconds < 120:
        return f"{seconds}s"
    if seconds < 7200:
        return f"{seconds / 60:.0f}m"
    return f"{seconds / 3600:.1f}h"


def _format_pct(value: float | None) -> str:
    return "n/a" if value is None else f"{value:+.2f}%"


def _format_plain_pct(value: float | None) -> str:
    return "n/a" if value is None else f"{value:.1f}%"


def _format_iv(value: float | None) -> str:
    if value is None:
        return "n/a"
    normalized = value * 100 if abs(value) <= 3 else value
    return f"{normalized:.1f}%"


def _kline_cache_path(data_root: Path, symbol: str) -> Path:
    return data_root / "content_assets" / "daily-equity" / "kline-cache" / f"{symbol.upper()}-1d.json"


def _load_persisted_kline(data_root: Path, symbol: str) -> KlineResponse | None:
    path = _kline_cache_path(data_root, symbol)
    if not path.exists():
        return None
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
        as_of = datetime.fromisoformat(str(payload.get("asOf", "")).replace("Z", "+00:00"))
        if as_of.tzinfo is None:
            as_of = as_of.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) - as_of > EQUITY_KLINE_CACHE_MAX_AGE:
            return None
        return KlineResponse.model_validate(payload).model_copy(update={"cached": True, "stale": True})
    except (OSError, TypeError, ValueError, json.JSONDecodeError):
        logger.warning("Ignoring invalid persisted equity K-line cache for %s", symbol)
        return None


def _persist_kline(data_root: Path, symbol: str, response: Any) -> None:
    if not hasattr(response, "model_dump"):
        return
    path = _kline_cache_path(data_root, symbol)
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        temporary = path.with_suffix(".tmp")
        temporary.write_text(
            json.dumps(response.model_dump(mode="json", by_alias=True), ensure_ascii=False),
            encoding="utf-8",
        )
        temporary.replace(path)
    except (OSError, TypeError, ValueError):
        logger.warning("Unable to persist equity K-line cache for %s", symbol, exc_info=True)


async def _get_resilient_equity_kline(symbol: str, data_root: Path) -> KlineResponse | None:
    for attempt, delay in enumerate(EQUITY_KLINE_RETRY_DELAYS_SECONDS, start=1):
        if delay:
            await asyncio.sleep(delay)
        try:
            response = await market_service.get_kline_ohlcv(symbol=symbol, timeframe="1d", limit=60, exchange="yahoo")
            _persist_kline(data_root, symbol, response)
            return response
        except Exception as exc:
            logger.warning(
                "Equity K-line attempt %s/%s failed for %s; retrying if budget remains",
                attempt,
                len(EQUITY_KLINE_RETRY_DELAYS_SECONDS),
                symbol,
                exc_info=attempt == len(EQUITY_KLINE_RETRY_DELAYS_SECONDS),
            )
    cached = _load_persisted_kline(data_root, symbol)
    if cached is not None:
        logger.warning("Serving persisted stale equity K-line for %s after refresh failure", symbol)
        return cached
    logger.error("No usable equity K-line for %s after retries; publishing with n/a trend fields", symbol)
    return None


async def _build_snapshot(member: dict[str, Any], rank: int, data_root: Path) -> EquityStructureSnapshot:
    symbol = str(member["symbol"]).upper()
    chain, kline = await asyncio.gather(
        market_service.get_equity_option_chain(symbol, limit=PUBLIC_EQUITY_OPTION_CHAIN_LIMIT),
        _get_resilient_equity_kline(symbol, data_root),
    )
    rows = cast(list[dict[str, Any]], chain["data"])
    call_oi = sum(_field_value(row, "open_interest") for row in rows if row.get("option_kind") == "call")
    put_oi = sum(_field_value(row, "open_interest") for row in rows if row.get("option_kind") == "put")
    candles = sorted(kline.data, key=lambda candle: candle.timestamp) if kline is not None else []
    closes = [float(candle.close) for candle in candles if float(candle.close) > 0]
    recent = candles[-20:]
    return EquityStructureSnapshot(
        symbol=symbol,
        rank=rank,
        last_price=closes[-1] if closes else (_number(member.get("last_price")) or None),
        session_volume=_number(member.get("volume")),
        turnover_usd=_number(member.get("turnover_usd")),
        day_change_pct=(closes[-1] / closes[-2] - 1) * 100 if len(closes) >= 2 else None,
        call_open_interest=call_oi,
        put_open_interest=put_oi,
        option_rows=len(rows),
        source_age_seconds=int(chain["source_age_seconds"]),
        week_change_pct=(closes[-1] / closes[-6] - 1) * 100 if len(closes) >= 6 else None,
        month_change_pct=(closes[-1] / closes[-21] - 1) * 100 if len(closes) >= 21 else None,
        sma20=sum(closes[-20:]) / min(20, len(closes)) if closes else None,
        sma50=sum(closes[-50:]) / min(50, len(closes)) if closes else None,
        support_level=min(float(candle.low) for candle in recent) if recent else None,
        resistance_level=max(float(candle.high) for candle in recent) if recent else None,
        kline_degraded=kline is None or bool(getattr(kline, "stale", False)),
    )


async def build_daily_equity_options_report(as_of: date, data_root: Path | None = None) -> list[EquityStructureSnapshot]:
    del as_of  # Selection comes from the latest complete verified universe.
    root = data_root or content_store.path.parent
    universe = await market_service.get_equity_option_universe()
    eligible = [
        item
        for item in universe["data"]
        if item.get("option_data_available", True)
        and int(item.get("rank") or 0) > 0
        and _number(item.get("turnover_usd")) > 0
    ]
    ranked = sorted(eligible, key=lambda item: (int(item["rank"]), str(item.get("symbol", ""))))[:3]
    if len(ranked) != 3:
        raise RuntimeError("verified US-equity option universe has fewer than three turnover-ranked symbols")
    return await asyncio.gather(*(_build_snapshot(member, rank, root) for rank, member in enumerate(ranked, start=1)))


def _news_cache_path(data_root: Path, as_of: date) -> Path:
    return data_root / "content_assets" / "daily-equity" / f"{as_of.isoformat()}-news.json"


def _load_news_cache(data_root: Path, as_of: date) -> list[EquityNewsItem] | None:
    path = _news_cache_path(data_root, as_of)
    if not path.exists():
        return None
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
        generated_at = datetime.fromisoformat(str(payload["generated_at"]).replace("Z", "+00:00"))
        if generated_at.tzinfo is None:
            generated_at = generated_at.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) - generated_at > timedelta(hours=max(settings.PUBLIC_RESEARCH_NEWS_CACHE_HOURS, 1)):
            return None
        return [EquityNewsItem(**item) for item in payload.get("items", []) if isinstance(item, dict)]
    except (KeyError, TypeError, ValueError, json.JSONDecodeError):
        return None


def _write_news_cache(data_root: Path, as_of: date, items: list[EquityNewsItem]) -> None:
    path = _news_cache_path(data_root, as_of)
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "items": [
            {
                "source": item.source,
                "title": item.title,
                "url": item.url,
                "published_at": item.published_at,
                "category": item.category,
            }
            for item in items
        ],
    }
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")


def _clean_text(value: str | None, max_chars: int = 240) -> str:
    normalized = html.unescape(re.sub(r"\s+", " ", (value or "").strip()))
    if len(normalized) <= max_chars:
        return normalized
    return normalized[:max_chars].rsplit(" ", 1)[0].rstrip(".,;:") + "."


def _xml_text(element: ElementTree.Element, *names: str) -> str:
    wanted = {name.lower() for name in names}
    for child in list(element):
        if child.tag.rsplit("}", 1)[-1].lower() in wanted:
            return _clean_text(child.text)
    return ""


def _xml_link(element: ElementTree.Element) -> str:
    for child in list(element):
        if child.tag.rsplit("}", 1)[-1].lower() == "link":
            return _clean_text(child.text or child.attrib.get("href"), 500)
    return ""


def _parse_news_datetime(raw: str) -> str | None:
    if not raw:
        return None
    try:
        parsed = parsedate_to_datetime(raw)
    except (TypeError, ValueError):
        try:
            parsed = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        except ValueError:
            return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def _news_is_current(item: EquityNewsItem, as_of: date) -> bool:
    if item.published_at is None:
        return False
    try:
        published = datetime.fromisoformat(item.published_at.replace("Z", "+00:00")).date()
    except ValueError:
        return False
    return as_of - timedelta(days=3) <= published <= as_of + timedelta(days=1)


def _news_category(title: str, symbols: set[str]) -> str:
    lower = title.lower()
    if any(term in lower for term in ("fed", "rate", "treasury", "sec ", "policy", "inflation", "jobs", "payroll")):
        return "policy"
    if any(re.search(rf"\b{re.escape(symbol.lower())}\b", lower) for symbol in symbols):
        return "company"
    return "market"


def _trusted_news_source(source: str) -> bool:
    normalized = source.casefold()
    return any(marker in normalized for marker in TRUSTED_EQUITY_NEWS_SOURCES)


def _news_is_relevant(title: str, source: str, symbols: set[str]) -> bool:
    lower = f"{title} {source}".lower()
    if any(re.search(rf"\b{re.escape(symbol.lower())}\b", lower) for symbol in symbols):
        return True
    if any(term in lower for term in ("u.s. stock", "us stock", "wall street", "nasdaq", "s&p 500", "dow jones", "stock futures")):
        return True
    if "federal reserve" in source.lower() or source.strip().lower() == "sec":
        return True
    return any(term in lower for term in ("federal reserve", "fed's ", "fed ", "u.s. treasury", "us treasury"))


def _parse_system_news(payload: dict[str, Any], symbols: set[str]) -> list[EquityNewsItem]:
    rows = payload.get("data") if isinstance(payload.get("data"), list) else []
    result: list[EquityNewsItem] = []
    for row in rows:
        if not isinstance(row, dict):
            continue
        title = _clean_text(str(row.get("title") or ""))
        source = _clean_text(str(row.get("source") or row.get("author") or ""), 120)
        url = _clean_text(str(row.get("url") or ""), 500)
        if not title or not url or not _trusted_news_source(source) or not _news_is_relevant(title, source, symbols):
            continue
        result.append(
            EquityNewsItem(
                source=source,
                title=title,
                url=url,
                published_at=_parse_news_datetime(str(row.get("published_at") or row.get("publishedAt") or "")),
                category=_news_category(title, symbols),
            )
        )
    return result


def _parse_news_feed(label: str, raw_xml: str, symbols: set[str]) -> list[EquityNewsItem]:
    root = ElementTree.fromstring(raw_xml)
    entries = [item for item in root.iter() if item.tag.rsplit("}", 1)[-1].lower() in {"item", "entry"}]
    result: list[EquityNewsItem] = []
    for entry in entries[:16]:
        title = _xml_text(entry, "title")
        url = _xml_link(entry)
        source = _xml_text(entry, "source") or label
        if not title or not url or not _trusted_news_source(source) or not _news_is_relevant(title, source, symbols):
            continue
        result.append(
            EquityNewsItem(
                source=source,
                title=title,
                url=url,
                published_at=_parse_news_datetime(_xml_text(entry, "pubDate", "published", "updated")),
                category=_news_category(title, symbols),
            )
        )
    return result


async def _fetch_equity_news(as_of: date, symbols: list[str], data_root: Path) -> list[EquityNewsItem]:
    cached = _load_news_cache(data_root, as_of)
    if cached is not None:
        return cached[:EQUITY_NEWS_MAX_ITEMS]
    if not settings.PUBLIC_RESEARCH_NEWS_ENABLED:
        return []
    feeds = (
        ("Federal Reserve", "https://www.federalreserve.gov/feeds/press_all.xml"),
        ("SEC", "https://www.sec.gov/news/pressreleases.rss"),
    )
    timeout = max(settings.PUBLIC_RESEARCH_NEWS_TIMEOUT_SECONDS, 3)
    system_news_url = f"{settings.FRONTEND_URL.rstrip('/')}/trading-api/public/news/recent?days=3&limit=24"
    async with httpx.AsyncClient(
        timeout=timeout,
        follow_redirects=True,
        headers={"User-Agent": "OIOption-Research/1.0 research@oioption.com"},
    ) as client:
        system_response, *responses = await asyncio.gather(
            client.get(system_news_url),
            *(client.get(url) for _, url in feeds),
            return_exceptions=True,
        )
    candidates: list[EquityNewsItem] = []
    symbol_set = {symbol.upper() for symbol in symbols}
    if not isinstance(system_response, BaseException):
        try:
            system_response.raise_for_status()
            candidates.extend(_parse_system_news(system_response.json(), symbol_set))
        except (httpx.HTTPError, json.JSONDecodeError, TypeError, ValueError) as exc:
            logger.warning("OIOption public news feed invalid: %s", exc)
    else:
        logger.warning("OIOption public news feed unavailable: %s", system_response)
    for (label, _), response in zip(feeds, responses):
        if isinstance(response, BaseException):
            logger.warning("Equity research news feed unavailable: %s: %s", label, response)
            continue
        try:
            response.raise_for_status()
            candidates.extend(_parse_news_feed(label, response.text, symbol_set))
        except (httpx.HTTPError, ElementTree.ParseError) as exc:
            logger.warning("Equity research news feed invalid: %s: %s", label, exc)
    seen: set[str] = set()
    selected: list[EquityNewsItem] = []
    current = [item for item in candidates if _news_is_current(item, as_of)]
    source_first: list[EquityNewsItem] = []
    remaining: list[EquityNewsItem] = []
    seen_sources: set[str] = set()
    for item in sorted(current, key=lambda row: row.published_at or "", reverse=True):
        source_key = item.source.casefold()
        if source_key not in seen_sources:
            seen_sources.add(source_key)
            source_first.append(item)
        else:
            remaining.append(item)
    for item in [*source_first, *remaining]:
        key = re.sub(r"\W+", " ", item.title.lower()).strip()
        if not key or key in seen:
            continue
        seen.add(key)
        selected.append(item)
        if len(selected) == EQUITY_NEWS_MAX_ITEMS:
            break
    if len(selected) >= 2:
        _write_news_cache(data_root, as_of, selected)
    return selected


def _asset_paths(as_of: date, data_root: Path, suffix: str) -> tuple[Path, str]:
    relative = Path("daily-equity") / f"{as_of.isoformat()}-{suffix}.svg"
    return data_root / "content_assets" / relative, f"/api/v1/content/assets/{relative.as_posix()}"


def _svg_text(value: str) -> str:
    return html.escape(value, quote=False)


def render_equity_benchmark_svg(report: DailyEquityResearchReport) -> str:
    benchmarks = report.market_summary.benchmarks
    moves = [abs(value) for item in benchmarks for value in (item.day_change_pct, item.week_change_pct, item.month_change_pct)]
    max_move = max(moves or [1.0])
    rows: list[str] = []
    for index, item in enumerate(benchmarks):
        y = 175 + index * 135
        bars: list[str] = []
        series = (("1D", item.day_change_pct, "#55c98b"), ("5D", item.week_change_pct, "#6fa8ff"), ("1M", item.month_change_pct, "#e6b85c"))
        for offset, (label, value, color) in enumerate(series):
            bar_y = y + offset * 28
            width = max(2, int(abs(value) / max_move * 180))
            x2 = 500 + width if value >= 0 else 500 - width
            bars.append(
                f'<text x="250" y="{bar_y + 14}" class="label">{label}</text>'
                f'<line x1="500" y1="{bar_y + 8}" x2="{x2}" y2="{bar_y + 8}" stroke="{color}" stroke-width="12"/>'
                f'<text x="705" y="{bar_y + 14}" class="value">{value:+.2f}%</text>'
            )
        rv_width = min(250, int(item.realized_volatility / 60 * 250))
        rows.append(
            f'<g><text x="60" y="{y + 22}" class="symbol">{item.symbol}</text>'
            f'<text x="60" y="{y + 49}" class="muted">{_svg_text(item.index_name)}</text>{"".join(bars)}'
            f'<text x="820" y="{y + 12}" class="label">20D realized vol</text>'
            f'<rect x="820" y="{y + 28}" width="250" height="14" rx="7" class="track"/>'
            f'<rect x="820" y="{y + 28}" width="{rv_width}" height="14" rx="7" fill="#d66f7a"/>'
            f'<text x="820" y="{y + 68}" class="value">{item.realized_volatility:.1f}%</text>'
            f'<text x="950" y="{y + 68}" class="muted">volume {item.volume_ratio:.2f}x</text></g>'
        )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img" aria-label="US equity benchmark return and volatility map">
<style>.title{{font:700 34px Arial,sans-serif;fill:#f4f7f5}}.subtitle{{font:400 16px Arial,sans-serif;fill:#9ca9a1}}.symbol{{font:700 28px Arial,sans-serif;fill:#f4f7f5}}.muted{{font:400 14px Arial,sans-serif;fill:#9ca9a1}}.label{{font:600 13px Arial,sans-serif;fill:#cad3cd}}.value{{font:600 15px Arial,sans-serif;fill:#f4f7f5}}.track{{fill:#25312a}}</style>
<rect width="1200" height="675" fill="#08100b"/><text x="56" y="58" class="title">Cross-index return and volatility map</text><text x="56" y="90" class="subtitle">QQQ / SPY / DIA delayed daily bars | as of {_svg_text(report.as_of.isoformat())}</text><line x1="500" y1="140" x2="500" y2="575" stroke="#56625a"/><text x="440" y="127" class="muted">negative</text><text x="512" y="127" class="muted">positive</text>{''.join(rows)}<text x="56" y="635" class="muted">Source: Yahoo delayed daily bars via OIOption. Returns are price changes; realized volatility is annualized from 20 sessions.</text></svg>'''


def render_equity_options_svg(report: DailyEquityResearchReport) -> str:
    rows: list[str] = []
    for index, item in enumerate(report.market_summary.option_breadth.components):
        y = 185 + index * 140
        total = max(item.total_open_interest, 1)
        call_width = int(700 * item.call_open_interest / total)
        put_width = 700 - call_width
        rows.append(
            f'<g><text x="58" y="{y + 27}" class="symbol">#{item.rank} {item.symbol}</text>'
            f'<text x="205" y="{y + 24}" class="muted">turnover ${item.turnover_usd / 1_000_000_000:.2f}bn</text>'
            f'<rect x="390" y="{y}" width="{call_width}" height="34" rx="6" fill="#55c98b"/>'
            f'<rect x="{390 + call_width}" y="{y}" width="{put_width}" height="34" rx="6" fill="#d66f7a"/>'
            f'<text x="390" y="{y + 62}" class="value">Call {_format_compact(item.call_open_interest)} ({item.call_open_interest / total:.0%})</text>'
            f'<text x="690" y="{y + 62}" class="value">Put {_format_compact(item.put_open_interest)} ({item.put_open_interest / total:.0%})</text>'
            f'<text x="985" y="{y + 62}" class="muted">ATM IV {_format_iv(item.atm_iv)}</text></g>'
        )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img" aria-label="High-turnover US equity option inventory">
<style>.title{{font:700 34px Arial,sans-serif;fill:#f4f7f5}}.subtitle{{font:400 16px Arial,sans-serif;fill:#9ca9a1}}.symbol{{font:700 24px Arial,sans-serif;fill:#f4f7f5}}.muted{{font:400 14px Arial,sans-serif;fill:#9ca9a1}}.value{{font:600 14px Arial,sans-serif;fill:#e5ebe7}}</style>
<rect width="1200" height="675" fill="#08100b"/><text x="56" y="58" class="title">High-turnover option inventory</text><text x="56" y="90" class="subtitle">Call and put open interest for the top three verified underlying-turnover names | as of {_svg_text(report.as_of.isoformat())}</text><rect x="900" y="50" width="18" height="12" rx="3" fill="#55c98b"/><text x="926" y="61" class="muted">Call OI</text><rect x="1030" y="50" width="18" height="12" rx="3" fill="#d66f7a"/><text x="1056" y="61" class="muted">Put OI</text>{''.join(rows)}<text x="56" y="635" class="muted">Source: verified delayed option-chain snapshots via OIOption QDP. Open interest is inventory and does not identify buyer/seller direction.</text></svg>'''


def _write_chart(path: Path, svg: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(svg, encoding="utf-8")


async def build_daily_equity_research_report(
    as_of: date,
    data_root: Path | None = None,
) -> DailyEquityResearchReport:
    root = data_root or content_store.path.parent
    market_summary, active_snapshots = await asyncio.gather(
        market_service.get_equity_market_summary(),
        build_daily_equity_options_report(as_of, data_root=root),
    )
    if market_summary.status == "unavailable" or len(market_summary.benchmarks) < 2 or market_summary.summary is None:
        raise RuntimeError("US-equity benchmark coverage is insufficient for institutional research publication")
    if market_summary.option_breadth.status != "available" or len(market_summary.option_breadth.components) != 3:
        raise RuntimeError("US-equity option breadth is incomplete for institutional research publication")
    news = await _fetch_equity_news(as_of, [item.symbol for item in active_snapshots], root)
    benchmark_path, benchmark_url = _asset_paths(as_of, root, "benchmark-regime")
    options_path, options_url = _asset_paths(as_of, root, "option-inventory")
    report = DailyEquityResearchReport(
        as_of=as_of,
        generated_at=datetime.now(timezone.utc),
        market_summary=market_summary,
        active_snapshots=active_snapshots,
        news=news,
        benchmark_chart_path=benchmark_path,
        benchmark_chart_url=benchmark_url,
        options_chart_path=options_path,
        options_chart_url=options_url,
        news_degraded=len(news) < 2,
    )
    _write_chart(benchmark_path, render_equity_benchmark_svg(report))
    _write_chart(options_path, render_equity_options_svg(report))
    return report


def _stance(report: DailyEquityResearchReport) -> tuple[str, int]:
    summary = report.market_summary.summary
    assert summary is not None
    stance = {"riskOn": "long", "riskOff": "short", "mixed": "neutral"}[summary.direction]
    agreement = max(summary.positive_benchmarks, summary.negative_benchmarks) / max(report.market_summary.coverage.available, 1)
    stale_penalty = 8 if any(item.stale for item in report.market_summary.benchmarks) else 0
    return stance, round(min(86, max(52, 54 + agreement * 28 - stale_penalty)))


def _trend_read(item: Any) -> str:
    if item.week_change_pct is None or item.month_change_pct is None:
        return "divergent"
    if item.week_change_pct > 0 and item.month_change_pct > 0:
        return "up"
    if item.week_change_pct < 0 and item.month_change_pct < 0:
        return "down"
    return "divergent"


def _structure_read(item: EquityStructureSnapshot) -> str:
    if item.last_price is None or item.sma20 is None or item.sma50 is None:
        return "split"
    if item.last_price > item.sma20 and item.last_price > item.sma50:
        return "above"
    if item.last_price < item.sma20 and item.last_price < item.sma50:
        return "below"
    return "split"


def _quality_gate(
    article: ManagedInsightArticlePayload,
    news: list[EquityNewsItem],
    *,
    news_degraded: bool = False,
) -> None:
    body = [
        *article.intro,
        *[paragraph for section in article.sections for paragraph in section.paragraphs],
        *[bullet for section in article.sections for bullet in (section.bullets or [])],
        *article.takeaways,
    ]
    normalized = [re.sub(r"\s+", " ", part).strip().casefold() for part in body if part.strip()]
    if len(normalized) != len(set(normalized)):
        raise ValueError("equity research contains duplicate body paragraphs")
    if len(article.sections) < 5:
        raise ValueError("equity research must include view, evidence, options, events and scenarios")
    if len(article.charts) < 2:
        raise ValueError("equity research must include benchmark and option-inventory charts")
    news_sources = {item.source.casefold() for item in news}
    minimum_citations = 5 if news_degraded else 7
    if (not news_degraded and (len(news) < 2 or len(news_sources) < 2)) or len(
        [item for item in article.citations if item.href.startswith("http")]
    ) < minimum_citations:
        raise ValueError("equity research requires current news and complete external data citations")
    public_text = " ".join(normalized)
    if any(term in public_text for term in ("btc", "bitcoin", "ethereum", "crypto market")):
        raise ValueError("crypto-specific language leaked into US-equity research")
    assert_minimum_research_length(body, article.locale, minimum=EQUITY_RESEARCH_MINIMUM_UNITS)


def build_equity_article(
    report: DailyEquityResearchReport,
    as_of: date,
    locale: SupportedContentLocale,
    status: str,
) -> ManagedInsightArticlePayload:
    copy = _copy(locale)
    if report.as_of != as_of:
        raise ValueError("equity research date does not match its evidence snapshot")
    if len(report.active_snapshots) != 3:
        raise ValueError("daily US-equity report requires exactly three turnover-ranked symbols")
    summary = report.market_summary.summary
    option_summary = report.market_summary.option_breadth.summary
    if summary is None or option_summary is None:
        raise ValueError("daily US-equity report requires complete benchmark and option summaries")
    direction_key = summary.direction
    stance, confidence = _stance(report)
    direction = copy["directions"][direction_key]
    intro = [
        copy["view"].format(
            direction=direction,
            confidence=confidence,
            day=_format_pct(summary.average_day_change_pct),
            week=_format_pct(summary.average_week_change_pct),
            month=_format_pct(summary.average_month_change_pct),
            regime=copy["regimes"][summary.regime],
            rv=_format_plain_pct(summary.average_realized_volatility),
        ),
        copy["view_logic"].format(
            positive=summary.positive_benchmarks,
            negative=summary.negative_benchmarks,
            coverage=report.market_summary.coverage.available,
            implication=copy["implications"][direction_key],
        ),
    ]
    benchmark_paragraphs = [copy["benchmark_intro"]]
    benchmark_paragraphs.extend(
        copy["benchmark_line"].format(
            symbol=item.symbol,
            name=item.index_name,
            price=_format_money(item.latest_price),
            day=_format_pct(item.day_change_pct),
            week=_format_pct(item.week_change_pct),
            month=_format_pct(item.month_change_pct),
            rv=_format_plain_pct(item.realized_volatility),
            volume=f"{item.volume_ratio:.2f}x",
            read=copy["trend_reads"][_trend_read(item)],
        )
        for item in report.market_summary.benchmarks
    )
    symbols = ", ".join(item.symbol for item in report.active_snapshots)
    option_paragraphs = [
        copy["options_intro"].format(
            symbols=symbols,
            contracts=option_summary.total_contracts,
            volume=_format_compact(option_summary.session_volume),
            oi=_format_compact(option_summary.total_open_interest),
            direction=copy["option_directions"][option_summary.direction],
        )
    ]
    components = {item.symbol: item for item in report.market_summary.option_breadth.components}
    for item in report.active_snapshots:
        component = components.get(item.symbol)
        if component is None:
            raise ValueError(f"option breadth is missing turnover-ranked symbol {item.symbol}")
        total_oi = component.call_open_interest + component.put_open_interest
        option_paragraphs.append(
            copy["option_line"].format(
                rank=item.rank,
                symbol=item.symbol,
                turnover=_format_compact_money(item.turnover_usd),
                price=_format_money(item.last_price),
                day=_format_pct(item.day_change_pct),
                week=_format_pct(item.week_change_pct),
                month=_format_pct(item.month_change_pct),
                rows=item.option_rows,
                call_oi=_format_compact(component.call_open_interest),
                put_oi=_format_compact(component.put_open_interest),
                call_share=f"{component.call_open_interest / max(total_oi, 1):.1%}",
                iv=_format_iv(component.atm_iv),
                age=_format_duration(component.source_age_seconds),
                structure=copy["structures"][_structure_read(item)],
            )
        )
    news_bullets = [
        copy["news_line"].format(
            source=item.source,
            date=f" ({item.published_at[:10]})" if item.published_at else "",
            title=item.title,
            relevance=copy["news_relevance"].get(item.category, copy["news_relevance"]["market"]),
        )
        for item in report.news
    ]
    if not news_bullets:
        news_bullets = [copy["news_unavailable"]]
    if any(item.kline_degraded for item in report.active_snapshots):
        option_paragraphs.append(copy["kline_degraded"])
    supports = ", ".join(f"{item.symbol} {_format_money(item.support_level)}" for item in report.active_snapshots)
    scenario_paragraphs = [
        copy["scenario_base"].format(direction=direction),
        copy["scenario_up"],
        copy["scenario_down"].format(supports=supports),
        copy["scenario_final"].format(conclusion=copy["conclusions"][direction_key]),
    ]
    headings = copy["sections"]
    sections = [
        {
            "heading": headings[0],
            "paragraphs": [
                copy["authority"],
                copy["cutoff"].format(
                    benchmark_as_of=report.market_summary.as_of or "unavailable",
                    option_as_of=report.market_summary.option_breadth.as_of or "unavailable",
                ),
            ],
        },
        {"heading": headings[1], "paragraphs": benchmark_paragraphs},
        {"heading": headings[2], "paragraphs": option_paragraphs},
        {"heading": headings[3], "paragraphs": [copy["news_intro"]], "bullets": news_bullets},
        {"heading": headings[4], "paragraphs": scenario_paragraphs},
    ]
    takeaways = [
        copy["takeaways"][0].format(
            direction=direction,
            positive=summary.positive_benchmarks,
            coverage=report.market_summary.coverage.available,
        ),
        copy["takeaways"][1].format(option_direction=copy["option_directions"][option_summary.direction]),
        copy["takeaways"][2],
    ]
    body_parts = [
        *intro,
        *benchmark_paragraphs,
        *option_paragraphs,
        copy["news_intro"],
        *news_bullets,
        *scenario_paragraphs,
        *takeaways,
    ]
    citations = [
        {"label": "Yahoo Finance QQQ historical data", "href": "https://finance.yahoo.com/quote/QQQ/history/"},
        {"label": "Yahoo Finance SPY historical data", "href": "https://finance.yahoo.com/quote/SPY/history/"},
        {"label": "Yahoo Finance DIA historical data", "href": "https://finance.yahoo.com/quote/DIA/history/"},
        {"label": "Nasdaq stock screener", "href": "https://www.nasdaq.com/market-activity/stocks/screener"},
        {"label": "Cboe delayed quotes", "href": "https://www.cboe.com/delayed_quotes/"},
        *(
            {"label": _clean_text(f"{item.source}: {item.title}", 195), "href": item.url}
            for item in report.news
        ),
    ]
    title_separator = "：" if locale == "zh" else ": "
    article = ManagedInsightArticlePayload(
        slug=f"us-equity-options-daily-structure-{as_of.isoformat()}",
        title=f"{copy['title']}{title_separator}{copy['headlines'][direction_key]} ({as_of.isoformat()})",
        description=copy["description"],
        publishedAt=as_of.isoformat(),
        updatedAt=as_of.isoformat(),
        author="OIOption Research Desk",
        authorSlug=daily_author_slug(as_of),
        category=copy["category"],
        readTime=research_read_time(body_parts, locale),
        heroEyebrow=copy["eyebrow"],
        intro=intro,
        marketStance=stance,
        stanceConfidence=confidence,
        sections=sections,
        takeawayTitle=copy["takeaway"],
        takeaways=takeaways,
        relatedPages=[
            {"title": "US Equity Market", "href": "/"},
            {"title": "US Equity Option Chain", "href": "/us-equity-options"},
        ],
        pillar="us_equity_research",
        reportType="US Equity Daily Strategy Note",
        primaryTopicCluster="us-equity-options",
        topicClusters=["us-equity-options"],
        topicalKeywords=["US equity market", "QQQ SPY DIA", "equity option breadth", "realized volatility"],
        sourceLanguage="en",
        translationStatus="original" if locale == "en" else "localized",
        reviewStatus="approved",
        reviewedBy="Daily Equity Research Quality Gate",
        reviewedAt=utc_now_iso(),
        approvalNotes=(
            "Published with complete benchmark breadth, three verified turnover-ranked option chains and two evidence charts."
            if report.news_degraded
            else "Published only with complete benchmark breadth, three verified turnover-ranked option chains, two evidence charts and current cited news."
        ),
        methodologyTitle=copy["methodology"],
        methodology=list(copy["methodology_items"]),
        citationsTitle=copy["sources"],
        citations=citations,
        disclaimerTitle=copy["disclosure"],
        disclaimer=list(copy["risk"]),
        charts=[
            {
                "title": copy["chart_titles"][0],
                "description": copy["chart_descriptions"][0],
                "imageUrl": report.benchmark_chart_url,
                "alt": copy["chart_descriptions"][0],
            },
            {
                "title": copy["chart_titles"][1],
                "description": copy["chart_descriptions"][1],
                "imageUrl": report.options_chart_url,
                "alt": copy["chart_descriptions"][1],
            },
        ],
        locale=locale,
        status=status,  # type: ignore[arg-type]
    )
    _quality_gate(article, report.news, news_degraded=report.news_degraded)
    return article


async def persist_daily_equity_options_report(
    as_of: date,
    locales: list[str],
    status: str = "published",
    data_root: Path | None = None,
    prebuilt_report: DailyEquityResearchReport | None = None,
) -> list[ManagedInsightArticlePayload]:
    report = prebuilt_report or await build_daily_equity_research_report(as_of, data_root=data_root)
    articles: list[ManagedInsightArticlePayload] = []
    for raw_locale in locales:
        if raw_locale not in EQUITY_RESEARCH_LOCALES:
            raise ValueError(f"institutional equity research is not authored for locale: {raw_locale}")
        article = build_equity_article(report, as_of, cast(SupportedContentLocale, raw_locale), status)
        await content_store.upsert_article(article)
        articles.append(article)
    return articles
