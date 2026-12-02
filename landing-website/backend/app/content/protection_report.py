from __future__ import annotations

import asyncio
import html
import json
import math
import re
import statistics
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from typing import Any, cast
from urllib.parse import quote_plus
from xml.etree import ElementTree

import httpx

from app.content.editorial_pipeline import CandlePoint, fetch_daily_candles
from app.content.localization import SUPPORTED_LOCALIZATION_LOCALES
from app.content.research_quality import assert_minimum_research_length, daily_author_slug, research_read_time, stance_from_scores
from app.content.schemas import ManagedInsightArticlePayload, SupportedContentLocale
from app.content.store import content_store, utc_now_iso
from app.config import settings
from app.market.service import market_service


@dataclass
class ProtectionLeg:
    horizon_label: str
    target_date: date
    expiry: str
    strike: float | None
    option_type: str
    premium_pct: float | None
    spread_pct: float | None
    open_interest: float | None
    volume_24h: float | None
    liquidity_score: float
    note: str


@dataclass
class LiquidityWall:
    strike: float
    option_type: str
    open_interest: float
    volume_24h: float | None


@dataclass
class ProtectionSnapshot:
    underlying: str
    spot: float | None
    atm_iv: float | None
    forecast_rv: float | None
    iv_rv_spread: float | None
    day_change_pct: float | None
    week_change_pct: float | None
    front_expiry_share: float | None
    put_call_ratio: float | None
    tail_risk_score: float
    protection_stance: str
    support_level: float | None
    resistance_level: float | None
    liquidity_walls: list[LiquidityWall] = field(default_factory=list)
    legs: list[ProtectionLeg] = field(default_factory=list)
    month_change_pct: float | None = None
    sma20: float | None = None
    sma50: float | None = None


@dataclass
class MacroContext:
    regime: str
    score: float
    source_status: str
    source_detail: str
    btc_dvol: float | None = None
    eth_dvol: float | None = None
    btc_dvol_change_24h: float | None = None
    eth_dvol_change_24h: float | None = None
    btc_perp_change_24h: float | None = None
    eth_perp_change_24h: float | None = None
    btc_funding_8h: float | None = None
    eth_funding_8h: float | None = None
    drivers: list[str] = field(default_factory=list)
    external_signals: list["ExternalResearchSignal"] = field(default_factory=list)


@dataclass
class ExternalResearchSignal:
    source: str
    title: str
    url: str
    published_at: str | None
    category: str


@dataclass
class DailyProtectionReport:
    as_of: date
    generated_at: datetime
    snapshots: list[ProtectionSnapshot]
    macro_context: MacroContext
    chart_url: str
    chart_path: Path
    liquidity_wall_chart_url: str
    liquidity_wall_chart_path: Path
    risk_gate_chart_url: str
    risk_gate_chart_path: Path
    entry_band_chart_url: str
    entry_band_chart_path: Path
    execution_discipline_chart_url: str
    execution_discipline_chart_path: Path


REPORT_TEMPLATES = [
    {
        "title": "Crypto Options Market Structure Brief",
        "eyebrow": "Market Structure Brief",
        "category": "Crypto Market Structure",
        "chart_title": "BTC and ETH market structure map",
        "chart_description": "Spot, volatility, risk score, support/resistance zones and visible options liquidity walls.",
        "intro_style": "desk",
        "takeaway_title": "Desk response",
    },
    {
        "title": "BTC and ETH Options Risk Map",
        "eyebrow": "Options Risk Map",
        "category": "Options Risk",
        "chart_title": "BTC and ETH options risk map",
        "chart_description": "Current IV/RV spread, tail-risk pressure, major put/call OI walls and tradeable hedge zones.",
        "intro_style": "risk",
        "takeaway_title": "Action points",
    },
    {
        "title": "Crypto Market Pressure and Liquidity Wall Update",
        "eyebrow": "Liquidity Wall Update",
        "category": "Liquidity Structure",
        "chart_title": "BTC and ETH liquidity wall update",
        "chart_description": "Current support, resistance, liquidity walls, volatility spread and execution risk conditions.",
        "intro_style": "liquidity",
        "takeaway_title": "Response checklist",
    },
]

ARTICLE_TEMPLATES: dict[SupportedContentLocale, list[dict[str, str]]] = {
    "en": REPORT_TEMPLATES,
    "zh": [
        {
            "title": "加密期权市场结构简报",
            "eyebrow": "市场结构简报",
            "category": "加密市场结构",
            "chart_title": "BTC 与 ETH 市场结构图",
            "chart_description": "现货、波动率、风险评分、支撑阻力区间和可见期权流动性墙。",
            "intro_style": "desk",
            "takeaway_title": "交易台响应",
        },
        {
            "title": "BTC 与 ETH 期权风险图",
            "eyebrow": "期权风险图",
            "category": "期权风险",
            "chart_title": "BTC 与 ETH 期权风险图",
            "chart_description": "当前 IV/RV 差值、尾部风险压力、主要 Put/Call OI 墙和可交易保护区间。",
            "intro_style": "risk",
            "takeaway_title": "执行要点",
        },
        {
            "title": "加密市场压力与流动性墙更新",
            "eyebrow": "流动性墙更新",
            "category": "流动性结构",
            "chart_title": "BTC 与 ETH 流动性墙更新",
            "chart_description": "当前支撑、阻力、流动性墙、波动率差值和执行风险状态。",
            "intro_style": "liquidity",
            "takeaway_title": "响应清单",
        },
    ],
    "ko": [
        {
            "title": "크립토 옵션 시장 구조 브리프",
            "eyebrow": "시장 구조 브리프",
            "category": "크립토 시장 구조",
            "chart_title": "BTC 및 ETH 시장 구조 맵",
            "chart_description": "현물, 변동성, 리스크 점수, 지지/저항 구간과 가시적인 옵션 유동성 벽.",
            "intro_style": "desk",
            "takeaway_title": "데스크 대응",
        },
        {
            "title": "BTC 및 ETH 옵션 리스크 맵",
            "eyebrow": "옵션 리스크 맵",
            "category": "옵션 리스크",
            "chart_title": "BTC 및 ETH 옵션 리스크 맵",
            "chart_description": "현재 IV/RV 스프레드, 꼬리 리스크 압력, 주요 Put/Call OI 벽과 거래 가능한 헤지 구간.",
            "intro_style": "risk",
            "takeaway_title": "실행 포인트",
        },
        {
            "title": "크립토 시장 압력 및 유동성 벽 업데이트",
            "eyebrow": "유동성 벽 업데이트",
            "category": "유동성 구조",
            "chart_title": "BTC 및 ETH 유동성 벽 업데이트",
            "chart_description": "현재 지지, 저항, 유동성 벽, 변동성 스프레드와 실행 리스크 조건.",
            "intro_style": "liquidity",
            "takeaway_title": "대응 체크리스트",
        },
    ],
    "ja": [
        {
            "title": "暗号資産オプション市場構造ブリーフ",
            "eyebrow": "市場構造ブリーフ",
            "category": "暗号資産市場構造",
            "chart_title": "BTC と ETH の市場構造マップ",
            "chart_description": "スポット、ボラティリティ、リスクスコア、サポート/レジスタンス帯、可視化されたオプション流動性ウォール。",
            "intro_style": "desk",
            "takeaway_title": "デスク対応",
        },
        {
            "title": "BTC と ETH のオプションリスクマップ",
            "eyebrow": "オプションリスクマップ",
            "category": "オプションリスク",
            "chart_title": "BTC と ETH のオプションリスクマップ",
            "chart_description": "現在の IV/RV スプレッド、テールリスク圧力、主要 Put/Call OI ウォール、取引可能なヘッジ帯。",
            "intro_style": "risk",
            "takeaway_title": "実行ポイント",
        },
        {
            "title": "暗号資産市場圧力と流動性ウォール更新",
            "eyebrow": "流動性ウォール更新",
            "category": "流動性構造",
            "chart_title": "BTC と ETH の流動性ウォール更新",
            "chart_description": "現在のサポート、レジスタンス、流動性ウォール、ボラティリティ差、実行リスク条件。",
            "intro_style": "liquidity",
            "takeaway_title": "対応チェックリスト",
        },
    ],
    "es": [
        {
            "title": "Informe de estructura del mercado de opciones cripto",
            "eyebrow": "Estructura de mercado",
            "category": "Estructura de mercado cripto",
            "chart_title": "Mapa de estructura de mercado de BTC y ETH",
            "chart_description": "Spot, volatilidad, puntuación de riesgo, zonas de soporte/resistencia y muros visibles de liquidez en opciones.",
            "intro_style": "desk",
            "takeaway_title": "Respuesta de mesa",
        },
        {
            "title": "Mapa de riesgo de opciones BTC y ETH",
            "eyebrow": "Mapa de riesgo de opciones",
            "category": "Riesgo de opciones",
            "chart_title": "Mapa de riesgo de opciones BTC y ETH",
            "chart_description": "Spread IV/RV actual, presión de cola, principales muros OI de puts/calls y zonas de cobertura negociables.",
            "intro_style": "risk",
            "takeaway_title": "Puntos de acción",
        },
        {
            "title": "Actualización de presión cripto y muros de liquidez",
            "eyebrow": "Muros de liquidez",
            "category": "Estructura de liquidez",
            "chart_title": "Actualización de muros de liquidez de BTC y ETH",
            "chart_description": "Soporte, resistencia, muros de liquidez, spread de volatilidad y condiciones de riesgo de ejecución.",
            "intro_style": "liquidity",
            "takeaway_title": "Lista de respuesta",
        },
    ],
    "fr": [
        {
            "title": "Brief de structure du marché des options crypto",
            "eyebrow": "Structure de marché",
            "category": "Structure du marché crypto",
            "chart_title": "Carte de structure de marché BTC et ETH",
            "chart_description": "Spot, volatilité, score de risque, zones de support/résistance et murs de liquidité visibles sur options.",
            "intro_style": "desk",
            "takeaway_title": "Réponse du desk",
        },
        {
            "title": "Carte de risque des options BTC et ETH",
            "eyebrow": "Carte de risque options",
            "category": "Risque options",
            "chart_title": "Carte de risque des options BTC et ETH",
            "chart_description": "Spread IV/RV actuel, pression de risque de queue, principaux murs OI put/call et zones de couverture négociables.",
            "intro_style": "risk",
            "takeaway_title": "Points d'action",
        },
        {
            "title": "Mise à jour pression crypto et murs de liquidité",
            "eyebrow": "Murs de liquidité",
            "category": "Structure de liquidité",
            "chart_title": "Mise à jour des murs de liquidité BTC et ETH",
            "chart_description": "Support, résistance, murs de liquidité, spread de volatilité et conditions de risque d'exécution.",
            "intro_style": "liquidity",
            "takeaway_title": "Liste de réponse",
        },
    ],
    "ru": [
        {
            "title": "Обзор структуры рынка криптоопционов",
            "eyebrow": "Структура рынка",
            "category": "Структура крипторынка",
            "chart_title": "Карта рыночной структуры BTC и ETH",
            "chart_description": "Спот, волатильность, риск-оценка, зоны поддержки/сопротивления и видимые стены ликвидности опционов.",
            "intro_style": "desk",
            "takeaway_title": "Реакция деска",
        },
        {
            "title": "Карта риска опционов BTC и ETH",
            "eyebrow": "Карта риска опционов",
            "category": "Риск опционов",
            "chart_title": "Карта риска опционов BTC и ETH",
            "chart_description": "Текущий спред IV/RV, давление хвостового риска, крупные put/call OI стены и рабочие зоны хеджирования.",
            "intro_style": "risk",
            "takeaway_title": "Действия",
        },
        {
            "title": "Обновление давления рынка и стен ликвидности",
            "eyebrow": "Стены ликвидности",
            "category": "Структура ликвидности",
            "chart_title": "Обновление стен ликвидности BTC и ETH",
            "chart_description": "Текущие поддержка, сопротивление, стены ликвидности, спред волатильности и условия риска исполнения.",
            "intro_style": "liquidity",
            "takeaway_title": "Контрольный список",
        },
    ],
    "pt": [
        {
            "title": "Brief de estrutura do mercado de opções cripto",
            "eyebrow": "Estrutura de mercado",
            "category": "Estrutura de mercado cripto",
            "chart_title": "Mapa de estrutura de mercado de BTC e ETH",
            "chart_description": "Spot, volatilidade, pontuação de risco, zonas de suporte/resistência e paredes visíveis de liquidez em opções.",
            "intro_style": "desk",
            "takeaway_title": "Resposta da mesa",
        },
        {
            "title": "Mapa de risco de opções BTC e ETH",
            "eyebrow": "Mapa de risco de opções",
            "category": "Risco de opções",
            "chart_title": "Mapa de risco de opções BTC e ETH",
            "chart_description": "Spread IV/RV atual, pressão de cauda, principais paredes de OI em puts/calls e zonas negociáveis de hedge.",
            "intro_style": "risk",
            "takeaway_title": "Pontos de ação",
        },
        {
            "title": "Atualização de pressão cripto e paredes de liquidez",
            "eyebrow": "Paredes de liquidez",
            "category": "Estrutura de liquidez",
            "chart_title": "Atualização das paredes de liquidez de BTC e ETH",
            "chart_description": "Suporte, resistência, paredes de liquidez, spread de volatilidade e condições de risco de execução.",
            "intro_style": "liquidity",
            "takeaway_title": "Checklist de resposta",
        },
    ],
}

ARTICLE_COPY: dict[SupportedContentLocale, dict[str, Any]] = {
    "en": {
        "pair_label": "BTC and ETH",
        "description": "Daily BTC and ETH options market structure update covering spot context, support and resistance zones, liquidity walls, macro conditions, risk points and response measures.",
        "author": "OIOption Research Desk",
        "read_time": "5 min read",
        "approval_notes": "Auto-published from live options and spot candle snapshots.",
        "bias": {
            "constructive": "constructive but still liquidity-sensitive",
            "defensive": "defensive, with downside liquidity more relevant than headline direction",
            "range": "range-bound, with support and resistance levels carrying more information than momentum",
            "mixed": "mixed, with options positioning and spot confirmation still not fully aligned",
        },
        "intro": {
            "desk": [
                "The market is best read through structure first: spot location, visible options liquidity, volatility pricing and whether support-resistance zones are being respected.",
                "{support_line} BTC IV-RV spread is {btc_iv_rv}, while ETH IV-RV spread is {eth_iv_rv}. That keeps execution quality and liquidity walls central to the current read.",
            ],
            "risk": [
                "The current setup is a risk-map problem rather than a simple direction call. The important levels are where spot meets clustered options liquidity and whether volatility is priced above or below recent realized movement.",
                "{support_line} The risk score is {btc_risk}/100 for BTC and {eth_risk}/100 for ETH; the quality of any position response therefore depends on level confirmation and executable quotes.",
            ],
            "liquidity": [
                "Liquidity walls are the cleanest signal in the current options tape. On their own they describe positioning rather than direction, while showing where hedging, rolling and forced execution can become more sensitive.",
                "{support_line} Current volatility pricing is mixed: BTC ATM IV is {btc_atm_iv} and ETH ATM IV is {eth_atm_iv}, with realized-vol forecasts still important for premium discipline.",
            ],
        },
        "support_line": "BTC is trading near {btc_spot} with support around {btc_support} and resistance around {btc_resistance}. ETH is trading near {eth_spot} with support around {eth_support} and resistance around {eth_resistance}.",
        "structure_heading": "{underlying} market structure",
        "structure_para": "{underlying} is trading around {spot}. The current structure is {market_bias}. The commonly watched support zone sits near {support}, while resistance is near {resistance}. Visible options liquidity places the nearest put wall around {put_wall} and the nearest call wall around {call_wall}.",
        "vol_para": "ATM IV is {atm_iv} versus forecast realized volatility at {forecast_rv}, leaving an IV-RV spread of {iv_rv}. The market-risk score is {risk_score}/100, and front-expiry concentration is {front_expiry}.",
        "wall_focus": "Liquidity wall focus: {put_wall} on the downside and {call_wall} on the upside.",
        "pcr": "Put-call OI ratio: {pcr:.2f}.",
        "pcr_na": "Put-call OI ratio is not available from the current snapshot.",
        "option_ref": "Options reference row: {expiry} {underlying} put around {strike} with estimated premium {premium} of spot.",
        "option_ref_na": "No liquid options reference row was available in the current snapshot.",
        "macro_heading": "Macro environment",
        "macro_high_risk": "The macro backdrop is risk-sensitive. Rates, dollar strength, ETF flow headlines and policy language can quickly feed through crypto liquidity because options positioning is already carrying elevated risk pressure.",
        "macro_vol_premium": "The macro backdrop is not forcing panic, but the options market is charging a meaningful volatility premium. In this regime, late hedges tend to carry a higher cost while liquid strikes provide the clearest reference points.",
        "macro_vol_discount": "The macro backdrop remains event-sensitive while implied volatility is not demanding an excessive premium versus recent realized movement. That leaves protection comparatively easier to justify if spot is close to major support.",
        "macro_balanced": "The macro backdrop is balanced rather than generous. Crypto still reacts to dollar liquidity, rates expectations, ETF flow data and regulatory headlines, so the cleaner read comes from whether spot respects the current support-resistance map.",
        "macro_second": "For crypto options, the practical macro question is whether spot can hold structure while liquidity remains orderly. If macro headlines lift realized volatility faster than implied volatility adjusts, the market can move from calm positioning into rapid hedge demand.",
        "macro_bullets": [
            "Rates and dollar direction remain the primary broad risk-appetite variables.",
            "ETF flow and crypto policy headlines remain the main sources of BTC-led impulse.",
            "Exchange liquidity and option spread quality determine how much of the observed signal is executable.",
        ],
        "risk_heading": "Risk points and response",
        "risk_para_1": "The main risk is not a single direction call. It is the combination of spot moving through a liquidity wall, spreads widening, and hedges becoming expensive after the market has already moved.",
        "risk_para_2": "The response remains conditional: the support-resistance map, quote quality and persistence after a level touch carry more weight than the touch itself.",
        "risk_points": [
            "A break below the nearest put wall would shift the market from range management into forced-risk reduction.",
            "A move into call-wall resistance without volume confirmation would leave the tape vulnerable to failed breakout behavior.",
            "If bid/ask spreads widen while IV rises, execution quality becomes the main risk rather than direction alone.",
        ],
        "risk_front_expiry": "Front-expiry concentration is high enough that dealer hedging and expiry rolls can amplify short-term moves.",
        "risk_iv_discount": "Forecast realized volatility is above implied volatility in part of the stack, which can reprice quickly if spot starts moving.",
        "response_points": [
            "Near illiquid strikes, smaller size and limit-order execution generally produce more controlled outcomes than crossing a wide market.",
            "Support is considered invalidated only after spot trades below it with volume and quote deterioration.",
            "Resistance is considered confirmed only if spot holds above the call-wall zone without a disorderly volatility spike.",
            "For large spot books, protection centered on liquid strikes is generally more robust than selecting the lowest-premium rows.",
        ],
        "response_high_risk": "Hedge priority rises while the market-risk score is elevated, before liquidity conditions deteriorate further.",
        "takeaway_levels": "BTC support/resistance: {btc_support} / {btc_resistance}; ETH support/resistance: {eth_support} / {eth_resistance}.",
        "takeaways": [
            "Liquidity quality is the first execution constraint: wide spreads and stale option rows reduce the reliability of additional size.",
            "If spot breaks a liquidity wall with volume and IV expansion, discretionary exposure becomes less attractive and protection closer to the active zone becomes more relevant.",
        ],
        "related_pages": [
            ("Crypto Options Protection", "/crypto-options"),
            ("Live Options Chain", "/markets/options"),
            ("Institutional Crypto Options", "/institutional-crypto-options"),
            ("Crypto Open Interest", "/crypto-open-interest"),
        ],
        "report_type": "Daily Market Structure Brief",
        "topical_keywords": [
            "crypto options market structure",
            "BTC liquidity wall",
            "ETH liquidity wall",
            "crypto support resistance",
            "IV vs realized volatility",
            "crypto macro risk",
        ],
        "methodology_title": "Methodology",
        "methodology": [
            "Forecast realized volatility is computed from recent daily log returns and annualized on a 365-day crypto calendar.",
            "Support and resistance use recent daily candle extremes, then are cross-checked against visible options liquidity walls around spot.",
            "Liquidity walls rank visible put and call strikes by open interest while retaining volume context. These levels are market-structure references, not deterministic price targets.",
            "Market-risk score combines IV versus forecast RV, recent spot drawdown, front-expiry concentration and put-call open-interest balance. It is a decision aid, not a price forecast.",
            "Options playbook language is conditional. A downside, upside, or range response is only framed after explicit confirmation variables such as spot acceptance, volume, fresh OI, IV behavior and executable spread quality.",
            "External macro, policy, capital-flow or news claims appear only when a source is available and cited. When the report uses options and spot structure as a fallback proxy, that limitation is identified.",
        ],
        "citations_title": "Data sources",
        "citation_labels": [
            "OKX options market data",
            "Deribit options market data",
            "Binance spot market data",
        ],
        "disclaimer_title": "Disclosure",
        "disclaimer": [
            "This research note is for market-structure analysis and product education. It is not investment advice, a solicitation, or a guarantee of execution quality.",
            "Option quotes and liquidity walls can change quickly. Live bid/ask depth, account margin rules, fees and settlement mechanics remain outside this research note and affect any trading decision.",
        ],
        "charts": [
            None,
            ("BTC and ETH liquidity wall map", "Standalone view of visible BTC and ETH put/call open-interest walls around spot.", "BTC and ETH options liquidity wall map as of {as_of}"),
            ("Crypto options risk and liquidity map", "Public view of market-risk pressure and the liquidity conditions surrounding BTC and ETH options.", "Crypto options risk and liquidity map for BTC and ETH as of {as_of}"),
            ("BTC and ETH price zones", "Spot reference zones shown alongside nearby put and call open-interest concentrations.", "BTC and ETH price zones and options liquidity as of {as_of}"),
            ("Institutional market-structure workflow", "A public analytical view connecting options structure, price zones, market quality and position monitoring.", "Institutional crypto options market-structure workflow as of {as_of}"),
        ],
    },
    "zh": {
        "pair_label": "BTC 与 ETH",
        "description": "每日 BTC 与 ETH 期权市场结构更新，覆盖现货位置、支撑阻力区、流动性墙、宏观环境、风险点和响应措施。",
        "author": "OIOption 研究台",
        "read_time": "5 分钟阅读",
        "approval_notes": "由实时期权与现货 K 线快照自动发布。",
        "bias": {
            "constructive": "偏建设性，但仍高度依赖流动性质量",
            "defensive": "偏防御，下方流动性比表面方向更重要",
            "range": "区间状态，支撑与阻力比动量更有信息量",
            "mixed": "偏混合，期权仓位与现货确认尚未完全一致",
        },
        "intro": {
            "desk": [
                "当前市场应先从结构读取：现货位置、可见期权流动性、波动率定价，以及支撑阻力区是否被尊重。",
                "{support_line} BTC IV-RV 差值为 {btc_iv_rv}，ETH IV-RV 差值为 {eth_iv_rv}。因此执行质量和流动性墙仍是当前读盘核心。",
            ],
            "risk": [
                "当前结构不是简单方向判断，而是风险地图问题。关键位置在于现货与集中期权流动性相遇的区域，以及波动率是否高于近期实际波动。",
                "{support_line} BTC 风险评分为 {btc_risk}/100，ETH 风险评分为 {eth_risk}/100，仓位响应应取决于价位确认和报价质量。",
            ],
            "liquidity": [
                "流动性墙是当前期权盘面里最干净的结构信号。它不单独预测方向，但能显示对冲、展期和被动执行更敏感的位置。",
                "{support_line} 当前波动率定价偏混合：BTC ATM IV 为 {btc_atm_iv}，ETH ATM IV 为 {eth_atm_iv}，实际波动预测仍决定权利金纪律。",
            ],
        },
        "support_line": "BTC 交易在 {btc_spot} 附近，支撑约 {btc_support}，阻力约 {btc_resistance}。ETH 交易在 {eth_spot} 附近，支撑约 {eth_support}，阻力约 {eth_resistance}。",
        "structure_heading": "{underlying} 市场结构",
        "structure_para": "{underlying} 交易在 {spot} 附近。当前结构{market_bias}。常用支撑区约在 {support}，阻力约在 {resistance}。可见期权流动性显示，最近 Put 墙约在 {put_wall}，最近 Call 墙约在 {call_wall}。",
        "vol_para": "ATM IV 为 {atm_iv}，预测实际波动率为 {forecast_rv}，IV-RV 差值为 {iv_rv}。市场风险评分为 {risk_score}/100，近端到期集中度为 {front_expiry}。",
        "wall_focus": "流动性墙关注：下方 {put_wall}，上方 {call_wall}。",
        "pcr": "Put-call OI 比率：{pcr:.2f}。",
        "pcr_na": "当前快照无法获得 Put-call OI 比率。",
        "option_ref": "期权参考行：{expiry} {underlying} put，行权价约 {strike}，估算权利金为现货的 {premium}。",
        "option_ref_na": "当前快照没有可用的高流动性期权参考行。",
        "macro_heading": "宏观环境",
        "macro_high_risk": "宏观背景处于风险敏感状态。利率、美元强弱、ETF 资金流和政策措辞都可能迅速传导到加密流动性，因为期权仓位已经承载较高风险压力。",
        "macro_vol_premium": "宏观背景没有迫使市场恐慌，但期权市场正在收取明显波动率溢价。在这种环境中，后置保护通常成本更高，流动行权价提供了更清晰的参考。",
        "macro_vol_discount": "宏观背景仍受事件影响，而隐含波动率相对近期实际波动并未索取过高溢价。如果现货接近主要支撑，保护更容易被证明合理。",
        "macro_balanced": "宏观背景偏均衡但并不宽松。加密资产仍会受美元流动性、利率预期、ETF 流量和监管消息影响，因此更干净的判断来自现货是否尊重当前支撑阻力图。",
        "macro_second": "对加密期权而言，实际宏观问题是现货能否守住结构，同时流动性保持有序。如果宏观消息推升实际波动快于隐含波动调整，市场会从平静持仓迅速转入对冲需求。",
        "macro_bullets": [
            "利率与美元方向是整体风险偏好的主要变量。",
            "ETF 流量与加密政策消息是 BTC 主导冲击的主要来源。",
            "交易所流动性和期权价差质量决定信号的可执行程度。",
        ],
        "risk_heading": "风险点与响应",
        "risk_para_1": "主要风险不是单一方向判断，而是现货穿过流动性墙、价差扩张、对冲在行情已移动后变贵的组合。",
        "risk_para_2": "响应仍然是条件性的：支撑阻力图、报价质量以及触及价位后的持续性，比单次触价本身更具分析权重。",
        "risk_points": [
            "跌破最近 Put 墙会让市场从区间管理切换到被动降风险。",
            "没有成交量确认就进入 Call 墙阻力区，盘面容易出现假突破。",
            "如果买卖价差扩张同时 IV 上升，执行质量会成为比方向更重要的风险。",
        ],
        "risk_front_expiry": "近端到期集中度足够高时，做市商对冲与到期滚动可能放大短线波动。",
        "risk_iv_discount": "部分结构中预测实际波动率高于隐含波动率，一旦现货开始移动，定价可能快速重估。",
        "response_points": [
            "低流动性行权价附近，较小仓位和限价单通常比跨越宽价差更容易获得可控结果。",
            "只有现货放量跌破且报价质量恶化后，支撑才被视为失效。",
            "只有现货站稳 Call 墙区域上方且波动率没有失序拉升，阻力突破才被视为确认。",
            "对于大额现货账本，集中在高流动性行权价的保护通常比选择最低权利金行更稳健。",
        ],
        "response_high_risk": "市场风险评分升高时，保护优先级上升，且在流动性进一步恶化前更具价值。",
        "takeaway_levels": "BTC 支撑/阻力：{btc_support} / {btc_resistance}；ETH 支撑/阻力：{eth_support} / {eth_resistance}。",
        "takeaways": [
            "流动性质量是第一道执行约束：宽价差或陈旧期权行会降低新增仓位的可靠性。",
            "如果现货放量突破流动性墙且 IV 扩张，主动风险的吸引力下降，靠近活跃区域的保护更具相关性。",
        ],
        "related_pages": [
            ("加密期权保护", "/crypto-options"),
            ("实时期权链", "/markets/options"),
            ("机构级加密期权", "/institutional-crypto-options"),
            ("加密未平仓合约", "/crypto-open-interest"),
        ],
        "report_type": "每日市场结构简报",
        "topical_keywords": ["加密期权市场结构", "BTC 流动性墙", "ETH 流动性墙", "加密支撑阻力", "IV 与实际波动率", "加密宏观风险"],
        "methodology_title": "方法论",
        "methodology": [
            "预测实际波动率基于近期日线对数收益计算，并按 365 天加密交易日年化。",
            "支撑与阻力使用近期日线极值，并与现货附近可见期权流动性墙交叉核验。",
            "流动性墙按可见 Put/Call 行权价的未平仓合约排序，同时保留成交量背景。这些位置是市场结构参考，不是确定性价格目标。",
            "市场风险评分结合 IV 与预测 RV、近期现货回撤、近端到期集中度和 Put-call OI 平衡。它是决策辅助，不是价格预测。",
        ],
        "citations_title": "数据来源",
        "citation_labels": ["OKX 期权市场数据", "Deribit 期权市场数据", "Binance 现货市场数据"],
        "disclaimer_title": "披露",
        "disclaimer": [
            "本研究笔记用于市场结构分析和产品教育，不构成投资建议、招揽或执行质量保证。",
            "期权报价和流动性墙会快速变化。交易台下单前应核验实时买卖深度、账户保证金规则、费用和结算机制。",
        ],
        "charts": [
            None,
            ("BTC 与 ETH 流动性墙图", "独立展示现货附近可见的 BTC 与 ETH Put/Call 未平仓合约墙。", "{as_of} BTC 与 ETH 期权流动性墙图"),
            ("加密期权风险与流动性图", "展示 BTC 与 ETH 期权的市场风险压力及其周边流动性条件。", "{as_of} BTC 与 ETH 加密期权风险与流动性图"),
            ("BTC 与 ETH 价格区间", "将现货参考区间与附近 Put/Call 未平仓量集中区域并列展示。", "{as_of} BTC 与 ETH 价格区间及期权流动性"),
            ("机构级市场结构流程", "连接期权结构、价格区间、市场质量和持仓监测的公开分析视图。", "{as_of} 机构级加密期权市场结构流程"),
        ],
    },
    "ko": {
        "pair_label": "BTC 및 ETH",
        "description": "BTC와 ETH 옵션 시장 구조의 일일 업데이트로, 현물 위치, 지지/저항 구간, 유동성 벽, 매크로 환경, 리스크 포인트와 대응을 다룹니다.",
        "author": "OIOption 리서치 데스크",
        "read_time": "5분 읽기",
        "approval_notes": "실시간 옵션 및 현물 캔들 스냅샷에서 자동 발행되었습니다.",
        "bias": {
            "constructive": "건설적이지만 여전히 유동성 품질에 민감한 상태",
            "defensive": "방어적이며 표면 방향보다 하방 유동성이 더 중요한 상태",
            "range": "박스권이며 모멘텀보다 지지와 저항이 더 많은 정보를 주는 상태",
            "mixed": "혼재되어 있으며 옵션 포지셔닝과 현물 확인이 아직 완전히 맞지 않는 상태",
        },
        "intro": {
            "desk": [
                "현재 시장은 구조를 먼저 읽어야 합니다. 현물 위치, 가시적인 옵션 유동성, 변동성 가격, 지지/저항 구간의 존중 여부가 핵심입니다.",
                "{support_line} BTC IV-RV 스프레드는 {btc_iv_rv}, ETH IV-RV 스프레드는 {eth_iv_rv}입니다. 따라서 실행 품질과 유동성 벽이 현재 판단의 중심입니다.",
            ],
            "risk": [
                "현재 구도는 단순 방향 판단이 아니라 리스크 맵의 문제입니다. 핵심 레벨은 현물이 집중 옵션 유동성과 만나는 지점, 그리고 변동성이 최근 실현 움직임 대비 어떻게 가격화되는지입니다.",
                "{support_line} 리스크 점수는 BTC {btc_risk}/100, ETH {eth_risk}/100입니다. 포지션 대응은 레벨 확인과 호가 품질에 조건부여야 합니다.",
            ],
            "liquidity": [
                "유동성 벽은 현재 옵션 테이프에서 가장 명확한 구조 신호입니다. 방향을 단독 예측하지는 않지만 헤지, 롤링, 강제 실행이 민감해지는 위치를 보여줍니다.",
                "{support_line} 현재 변동성 가격은 혼재되어 있습니다. BTC ATM IV는 {btc_atm_iv}, ETH ATM IV는 {eth_atm_iv}이며, 실현 변동성 전망은 프리미엄 규율에 중요합니다.",
            ],
        },
        "support_line": "BTC는 {btc_spot} 부근에서 거래되며 지지는 {btc_support}, 저항은 {btc_resistance} 부근입니다. ETH는 {eth_spot} 부근에서 거래되며 지지는 {eth_support}, 저항은 {eth_resistance} 부근입니다.",
        "structure_heading": "{underlying} 시장 구조",
        "structure_para": "{underlying}는 {spot} 부근에서 거래되고 있습니다. 현재 구조는 {market_bias}입니다. 주목되는 지지 구간은 {support}, 저항은 {resistance} 부근입니다. 가시적인 옵션 유동성은 최근 put 벽을 {put_wall}, 최근 call 벽을 {call_wall} 부근에 둡니다.",
        "vol_para": "ATM IV는 {atm_iv}, 예상 실현 변동성은 {forecast_rv}이며 IV-RV 스프레드는 {iv_rv}입니다. 시장 리스크 점수는 {risk_score}/100, 프런트 만기 집중도는 {front_expiry}입니다.",
        "wall_focus": "유동성 벽 초점: 하방 {put_wall}, 상방 {call_wall}.",
        "pcr": "Put-call OI 비율: {pcr:.2f}.",
        "pcr_na": "현재 스냅샷에서 Put-call OI 비율을 사용할 수 없습니다.",
        "option_ref": "옵션 참고 행: {expiry} {underlying} put, 행사가 {strike} 부근, 추정 프리미엄은 현물의 {premium}.",
        "option_ref_na": "현재 스냅샷에서 유동성 있는 옵션 참고 행을 찾을 수 없습니다.",
        "macro_heading": "매크로 환경",
        "macro_high_risk": "매크로 배경은 리스크 민감 상태입니다. 금리, 달러 강세, ETF 플로우 헤드라인과 정책 언어는 옵션 포지셔닝이 이미 높은 리스크 압력을 담고 있어 크립토 유동성으로 빠르게 전이될 수 있습니다.",
        "macro_vol_premium": "매크로 배경이 패닉을 강제하지는 않지만 옵션 시장은 의미 있는 변동성 프리미엄을 요구하고 있습니다. 이 국면에서는 늦은 헤지의 비용이 높아지는 경향이 있으며 유동 행사가가 더 명확한 기준점을 제공합니다.",
        "macro_vol_discount": "매크로 배경은 이벤트에 민감하지만, 내재 변동성이 최근 실현 움직임 대비 과도한 프리미엄을 요구하지는 않습니다. 현물이 주요 지지에 가까우면 보호 논리가 더 쉽게 정당화됩니다.",
        "macro_balanced": "매크로 배경은 우호적이라기보다 균형적입니다. 크립토는 여전히 달러 유동성, 금리 기대, ETF 플로우와 규제 헤드라인에 반응하므로 현물이 현재 지지/저항 지도를 존중하는지가 더 깨끗한 판단입니다.",
        "macro_second": "크립토 옵션에서 실무적 매크로 질문은 현물이 구조를 지키면서 유동성이 질서 있게 유지되는지입니다. 매크로 헤드라인이 내재 변동성 조정보다 실현 변동성을 빠르게 올리면 시장은 차분한 포지셔닝에서 빠른 헤지 수요로 이동할 수 있습니다.",
        "macro_bullets": ["전반적 위험 선호를 위해 금리와 달러 방향을 봅니다.", "BTC 주도 충격을 위해 ETF 플로우와 크립토 정책 뉴스를 봅니다.", "사이즈 확대 전 거래소 유동성과 옵션 스프레드 품질을 확인합니다."],
        "risk_heading": "리스크 포인트와 대응",
        "risk_para_1": "주요 리스크는 단일 방향 콜이 아닙니다. 현물이 유동성 벽을 통과하고, 스프레드가 확대되며, 시장이 이미 움직인 뒤 헤지가 비싸지는 조합입니다.",
        "risk_para_2": "대응은 조건부입니다. 현재 지지/저항 지도, 호가 품질과 가격대 터치 이후의 지속성이 단일 터치보다 높은 분석 가치를 가집니다.",
        "risk_points": ["최근 put 벽 하향 이탈은 시장을 박스권 관리에서 강제 리스크 축소로 전환시킬 수 있습니다.", "거래량 확인 없이 call 벽 저항으로 진입하면 실패한 돌파에 취약해집니다.", "IV 상승과 함께 bid/ask 스프레드가 확대되면 방향보다 실행 품질이 핵심 리스크가 됩니다."],
        "risk_front_expiry": "프런트 만기 집중도가 높으면 딜러 헤지와 만기 롤이 단기 움직임을 증폭할 수 있습니다.",
        "risk_iv_discount": "스택 일부에서 예상 실현 변동성이 내재 변동성보다 높아, 현물이 움직이기 시작하면 빠르게 재가격화될 수 있습니다.",
        "response_points": ["비유동 행사가 주변에서는 사이즈를 줄이고 넓은 시장가 체결보다 지정가를 사용합니다.", "현물이 거래량과 호가 악화와 함께 하향 거래된 뒤에만 지지를 무효로 봅니다.", "현물이 call 벽 위에 안착하고 변동성이 무질서하게 튀지 않을 때만 저항 돌파를 확인합니다.", "대형 현물 장부의 보호는 최저 프리미엄 행보다 유동적인 행사가에 집중합니다."],
        "response_high_risk": "시장 리스크 점수가 높을 때는 헤지 우선순위를 올리고 유동성이 사라질 때까지 기다리지 않습니다.",
        "takeaway_levels": "BTC 지지/저항: {btc_support} / {btc_resistance}; ETH 지지/저항: {eth_support} / {eth_resistance}.",
        "takeaways": ["첫 번째 실행 필터는 유동성 품질입니다. 넓은 스프레드나 오래된 옵션 행에서 사이즈를 늘리지 않습니다.", "현물이 거래량과 IV 확장으로 유동성 벽을 돌파하면 재량 익스포저를 줄이거나 보호를 활성 구간에 더 가깝게 옮깁니다."],
        "related_pages": [("크립토 옵션 보호", "/crypto-options"), ("실시간 옵션 체인", "/markets/options"), ("기관용 크립토 옵션", "/institutional-crypto-options"), ("크립토 미결제약정", "/crypto-open-interest")],
        "report_type": "일일 시장 구조 브리프",
        "topical_keywords": ["크립토 옵션 시장 구조", "BTC 유동성 벽", "ETH 유동성 벽", "크립토 지지 저항", "IV 대 실현 변동성", "크립토 매크로 리스크"],
        "methodology_title": "방법론",
        "methodology": ["예상 실현 변동성은 최근 일간 로그 수익률로 계산하고 365일 크립토 캘린더로 연율화합니다.", "지지와 저항은 최근 일봉 극값을 사용하고 현물 주변 가시 옵션 유동성 벽과 교차 확인합니다.", "유동성 벽은 가시 put/call 행사가를 미결제약정 기준으로 순위화하며 거래량 맥락을 유지합니다. 이는 시장 구조 참고이지 확정적 가격 목표가 아닙니다.", "시장 리스크 점수는 IV 대 예상 RV, 최근 현물 하락, 프런트 만기 집중도와 put-call OI 균형을 결합합니다. 이는 의사결정 보조이며 가격 예측이 아닙니다."],
        "citations_title": "데이터 출처",
        "citation_labels": ["OKX 옵션 시장 데이터", "Deribit 옵션 시장 데이터", "Binance 현물 시장 데이터"],
        "disclaimer_title": "공시",
        "disclaimer": ["이 리서치 노트는 시장 구조 분석과 제품 교육용이며 투자 조언, 권유 또는 실행 품질 보장이 아닙니다.", "옵션 호가와 유동성 벽은 빠르게 변할 수 있습니다. 거래 전 실시간 bid/ask 깊이, 계정 마진 규칙, 수수료와 결제 메커니즘을 확인해야 합니다."],
        "charts": [None, ("BTC 및 ETH 유동성 벽 맵", "현물 주변의 BTC 및 ETH put/call 미결제약정 벽을 독립적으로 보여줍니다.", "{as_of} 기준 BTC 및 ETH 옵션 유동성 벽 맵"), ("크립토 옵션 위험과 유동성", "BTC 및 ETH 옵션의 시장 위험 압력과 주변 유동성 조건을 보여주는 뷰.", "{as_of} 기준 BTC 및 ETH 크립토 옵션 위험과 유동성"), ("BTC 및 ETH 가격 구간", "현물 가격 구간과 주변 put/call 미결제약정 집중을 함께 보여주는 뷰.", "{as_of} 기준 BTC 및 ETH 가격 구간과 옵션 유동성"), ("기관 시장 구조 흐름", "옵션 구조, 가격 구간, 시장 품질과 포지션 모니터링을 연결하는 공개 분석 뷰.", "{as_of} 기준 기관용 크립토 옵션 시장 구조 흐름")],
    },
    "ja": {
        "pair_label": "BTC と ETH",
        "description": "BTC と ETH オプション市場構造の日次アップデート。スポット位置、サポート/レジスタンス帯、流動性ウォール、マクロ環境、リスク項目、対応策を扱います。",
        "author": "OIOption リサーチデスク",
        "read_time": "5分で読了",
        "approval_notes": "ライブオプションとスポットローソク足スナップショットから自動公開。",
        "bias": {
            "constructive": "建設的だが、なお流動性品質に敏感",
            "defensive": "防御的で、表面的な方向より下方流動性が重要",
            "range": "レンジ内で、モメンタムよりサポートとレジスタンスの情報量が大きい",
            "mixed": "混合的で、オプション配置とスポット確認がまだ完全に一致していない",
        },
        "intro": {
            "desk": ["現在の市場は構造を先に読むべきです。スポット位置、可視化されたオプション流動性、ボラティリティ価格、サポート/レジスタンス帯が尊重されているかが焦点です。", "{support_line} BTC の IV-RV スプレッドは {btc_iv_rv}、ETH は {eth_iv_rv} です。したがって実行品質と流動性ウォールが現在の読みの中心です。"],
            "risk": ["現在のセットアップは単純な方向判断ではなくリスクマップの問題です。重要なのは、スポットが集中したオプション流動性と交差するレベル、そしてボラティリティが最近の実現変動に対してどう価格付けされているかです。", "{support_line} リスクスコアは BTC {btc_risk}/100、ETH {eth_risk}/100 です。ポジション対応はレベル確認とクオート品質に条件付けるべきです。"],
            "liquidity": ["流動性ウォールは現在のオプションテープで最も明確な構造シグナルです。単独で方向を予測するものではありませんが、ヘッジ、ロール、強制執行が敏感になる位置を示します。", "{support_line} 現在のボラティリティ価格は混在しています。BTC ATM IV は {btc_atm_iv}、ETH ATM IV は {eth_atm_iv} で、実現ボラ予測はプレミアム規律に重要です。"],
        },
        "support_line": "BTC は {btc_spot} 付近で取引され、サポートは {btc_support}、レジスタンスは {btc_resistance} 付近です。ETH は {eth_spot} 付近で取引され、サポートは {eth_support}、レジスタンスは {eth_resistance} 付近です。",
        "structure_heading": "{underlying} 市場構造",
        "structure_para": "{underlying} は {spot} 付近で取引されています。現在の構造は{market_bias}です。注目されるサポート帯は {support}、レジスタンスは {resistance} 付近です。可視化されたオプション流動性では、最寄りの put ウォールが {put_wall}、call ウォールが {call_wall} 付近にあります。",
        "vol_para": "ATM IV は {atm_iv}、予測実現ボラティリティは {forecast_rv} で、IV-RV スプレッドは {iv_rv} です。市場リスクスコアは {risk_score}/100、フロント限月集中度は {front_expiry} です。",
        "wall_focus": "流動性ウォールの焦点：下方 {put_wall}、上方 {call_wall}。",
        "pcr": "Put-call OI 比率：{pcr:.2f}。",
        "pcr_na": "現在のスナップショットでは Put-call OI 比率を利用できません。",
        "option_ref": "オプション参考行：{expiry} {underlying} put、権利行使価格は {strike} 付近、推定プレミアムはスポットの {premium}。",
        "option_ref_na": "現在のスナップショットでは流動性のあるオプション参考行がありません。",
        "macro_heading": "マクロ環境",
        "macro_high_risk": "マクロ背景はリスク感応的な状態です。金利、ドルの強さ、ETF フローの見出し、政策文言は、オプション配置がすでに高いリスク圧力を抱えているため、暗号資産流動性へ素早く波及します。",
        "macro_vol_premium": "マクロ背景はパニックを強制していませんが、オプション市場は意味のあるボラティリティプレミアムを要求しています。この局面では遅れたヘッジのコストが高くなる傾向があり、流動的なストライクが明確な基準になります。",
        "macro_vol_discount": "マクロ背景はイベントに敏感なままですが、インプライドボラティリティは最近の実現変動に対して過度なプレミアムを要求していません。スポットが主要サポートに近い場合、保護の正当性は高まります。",
        "macro_balanced": "マクロ背景は寛大ではなく均衡的です。暗号資産はなおドル流動性、金利期待、ETF フロー、規制見出しに反応するため、より明確な読みはスポットが現在のサポート/レジスタンスマップを尊重するかです。",
        "macro_second": "暗号資産オプションで実務上のマクロ論点は、スポットが構造を維持し、流動性が秩序を保てるかです。マクロ見出しがインプライドボラの調整より速く実現ボラを押し上げると、市場は静かなポジショニングから急速なヘッジ需要へ移ります。",
        "macro_bullets": ["広いリスク選好を見るため金利とドル方向を確認します。", "BTC 主導のインパルスを見るため ETF フローと暗号資産政策の見出しを確認します。", "サイズを増やす前に取引所流動性とオプションスプレッド品質を確認します。"],
        "risk_heading": "リスク項目と対応",
        "risk_para_1": "主なリスクは単一の方向判断ではありません。スポットが流動性ウォールを通過し、スプレッドが広がり、市場が動いた後にヘッジが高くなる組み合わせです。",
        "risk_para_2": "対応は条件付きです。現在のサポート/レジスタンスマップ、クオート品質、レベル接触後の持続性が単一のタッチより高い分析価値を持ちます。",
        "risk_points": ["最寄りの put ウォールを下抜けると、市場はレンジ管理から強制的なリスク削減へ移行します。", "出来高確認なしに call ウォール抵抗へ入ると、失敗したブレイクアウトに弱くなります。", "IV 上昇と同時に bid/ask スプレッドが広がる場合、方向より実行品質が主要リスクになります。"],
        "risk_front_expiry": "フロント限月集中度が高い場合、ディーラーヘッジと限月ロールが短期変動を増幅します。",
        "risk_iv_discount": "一部のスタックで予測実現ボラティリティがインプライドボラティリティを上回っており、スポットが動き始めると素早く再価格化されます。",
        "response_points": ["非流動的なストライク付近ではサイズを小さくし、広い市場を跨がず指値注文を使います。", "スポットが出来高とクオート悪化を伴って下抜けた後にのみサポート無効と見ます。", "スポットが call ウォール帯の上で維持され、ボラティリティが無秩序に跳ねない場合にのみレジスタンス突破を確認します。", "大きなスポットブックの保護は最低プレミアム行ではなく流動的なストライクへ集中します。"],
        "response_high_risk": "市場リスクスコアが高い間はヘッジ優先度を上げ、流動性が消えるまで待たないこと。",
        "takeaway_levels": "BTC サポート/レジスタンス：{btc_support} / {btc_resistance}；ETH サポート/レジスタンス：{eth_support} / {eth_resistance}。",
        "takeaways": ["最初の実行フィルターは流動性品質です。広いスプレッドや古いオプション行でサイズを増やさないこと。", "スポットが出来高と IV 拡大を伴って流動性ウォールを突破した場合、裁量エクスポージャーを減らすか、保護をアクティブゾーンへ近づけます。"],
        "related_pages": [("暗号資産オプション保護", "/crypto-options"), ("ライブオプションチェーン", "/markets/options"), ("機関向け暗号資産オプション", "/institutional-crypto-options"), ("暗号資産オープンインタレスト", "/crypto-open-interest")],
        "report_type": "日次市場構造ブリーフ",
        "topical_keywords": ["暗号資産オプション市場構造", "BTC 流動性ウォール", "ETH 流動性ウォール", "暗号資産サポート抵抗", "IV と実現ボラティリティ", "暗号資産マクロリスク"],
        "methodology_title": "方法論",
        "methodology": ["予測実現ボラティリティは最近の日次ログリターンから計算し、365 日の暗号資産カレンダーで年率化します。", "サポートとレジスタンスは最近の日足極値を使用し、スポット周辺の可視オプション流動性ウォールと照合します。", "流動性ウォールは可視 put/call ストライクをオープンインタレストで順位付けし、出来高文脈を保持します。これは市場構造の参考であり、確定的な価格目標ではありません。", "市場リスクスコアは IV 対予測 RV、最近のスポット下落、フロント限月集中、put-call OI バランスを組み合わせます。これは意思決定補助であり価格予測ではありません。"],
        "citations_title": "データソース",
        "citation_labels": ["OKX オプション市場データ", "Deribit オプション市場データ", "Binance スポット市場データ"],
        "disclaimer_title": "開示",
        "disclaimer": ["本リサーチノートは市場構造分析とプロダクト教育を目的としており、投資助言、勧誘、実行品質の保証ではありません。", "オプションクオートと流動性ウォールは急速に変化します。取引前にライブ bid/ask 深度、口座マージン規則、手数料、決済メカニズムを確認してください。"],
        "charts": [None, ("BTC と ETH の流動性ウォールマップ", "スポット周辺に見える BTC と ETH の put/call オープンインタレストウォールを単独で表示。", "{as_of} 時点の BTC と ETH オプション流動性ウォールマップ"), ("暗号資産オプションのリスクと流動性", "BTC と ETH オプションの市場リスクと周辺流動性を示すビュー。", "{as_of} 時点の BTC と ETH 暗号資産オプションのリスクと流動性"), ("BTC と ETH の価格帯", "スポットの価格帯と周辺の put/call 建玉集中を並べて示すビュー。", "{as_of} 時点の BTC と ETH の価格帯とオプション流動性"), ("機関投資家向け市場構造フロー", "オプション構造、価格帯、市場品質、ポジション監視をつなぐ公開分析ビュー。", "{as_of} 時点の機関向け暗号資産オプション市場構造フロー")],
    },
    "es": {
        "pair_label": "BTC y ETH",
        "description": "Actualización diaria de estructura de mercado de opciones BTC y ETH: contexto spot, soportes, resistencias, muros de liquidez, entorno macro, riesgos y respuestas.",
        "author": "Mesa de investigación OIOption",
        "read_time": "5 min de lectura",
        "approval_notes": "Publicado automáticamente desde instantáneas de opciones en vivo y velas spot.",
        "bias": {"constructive": "constructiva, pero aún sensible a la liquidez", "defensive": "defensiva, con la liquidez bajista más relevante que la dirección principal", "range": "en rango, con soportes y resistencias más informativos que el momentum", "mixed": "mixta, con posicionamiento de opciones y confirmación spot aún no alineados"},
        "intro": {
            "desk": ["El mercado se lee mejor desde la estructura: ubicación spot, liquidez visible en opciones, precio de volatilidad y respeto de las zonas de soporte/resistencia.", "{support_line} El spread IV-RV de BTC es {btc_iv_rv}, mientras que el de ETH es {eth_iv_rv}. Eso mantiene la calidad de ejecución y los muros de liquidez en el centro de la lectura."],
            "risk": ["El escenario actual es un mapa de riesgo, no una simple apuesta direccional. Importan los niveles donde el spot se cruza con liquidez concentrada de opciones y si la volatilidad está cara o barata frente al movimiento realizado reciente.", "{support_line} La puntuación de riesgo es {btc_risk}/100 para BTC y {eth_risk}/100 para ETH, por lo que la respuesta de posición debe depender de confirmación de nivel y calidad de cotización."],
            "liquidity": ["Los muros de liquidez son la señal más limpia de la cinta de opciones. No predicen dirección por sí solos, pero muestran dónde cobertura, roll y ejecución forzada pueden volverse más sensibles.", "{support_line} El precio de volatilidad está mixto: BTC ATM IV es {btc_atm_iv} y ETH ATM IV es {eth_atm_iv}; las previsiones de volatilidad realizada siguen siendo clave para disciplina de prima."],
        },
        "support_line": "BTC cotiza cerca de {btc_spot}, con soporte alrededor de {btc_support} y resistencia cerca de {btc_resistance}. ETH cotiza cerca de {eth_spot}, con soporte alrededor de {eth_support} y resistencia cerca de {eth_resistance}.",
        "structure_heading": "Estructura de mercado de {underlying}",
        "structure_para": "{underlying} cotiza alrededor de {spot}. La estructura actual es {market_bias}. La zona de soporte observada está cerca de {support}, mientras la resistencia está cerca de {resistance}. La liquidez visible de opciones sitúa el muro put más cercano en torno a {put_wall} y el muro call más cercano en torno a {call_wall}.",
        "vol_para": "ATM IV es {atm_iv} frente a volatilidad realizada prevista de {forecast_rv}, dejando un spread IV-RV de {iv_rv}. La puntuación de riesgo de mercado es {risk_score}/100 y la concentración de vencimiento frontal es {front_expiry}.",
        "wall_focus": "Foco de muro de liquidez: {put_wall} a la baja y {call_wall} al alza.",
        "pcr": "Ratio OI put-call: {pcr:.2f}.",
        "pcr_na": "El ratio OI put-call no está disponible en la instantánea actual.",
        "option_ref": "Fila de referencia de opciones: put {underlying} {expiry} cerca de {strike}, con prima estimada de {premium} del spot.",
        "option_ref_na": "No hubo una fila de opciones líquida disponible en la instantánea actual.",
        "macro_heading": "Entorno macro",
        "macro_high_risk": "El trasfondo macro es sensible al riesgo. Tasas, fortaleza del dólar, flujos ETF y lenguaje de política pueden transmitirse rápido a la liquidez cripto porque el posicionamiento de opciones ya carga presión elevada.",
        "macro_vol_premium": "El macro no fuerza pánico, pero el mercado de opciones cobra una prima de volatilidad relevante. En este régimen, las coberturas tardías tienden a ser más costosas y los strikes líquidos ofrecen referencias más claras.",
        "macro_vol_discount": "El macro sigue sensible a eventos, mientras la volatilidad implícita no exige una prima excesiva frente al movimiento realizado reciente. Eso hace más justificable la protección si el spot está cerca de soporte principal.",
        "macro_balanced": "El macro está equilibrado, no generoso. Cripto sigue reaccionando a liquidez del dólar, expectativas de tasas, flujos ETF y titulares regulatorios; la lectura más limpia es si el spot respeta el mapa de soporte/resistencia.",
        "macro_second": "En opciones cripto, la pregunta práctica es si el spot puede mantener estructura mientras la liquidez sigue ordenada. Si titulares macro elevan la volatilidad realizada más rápido que la implícita, el mercado puede pasar de posicionamiento tranquilo a demanda rápida de cobertura.",
        "macro_bullets": ["Las tasas y el dólar son las principales variables del apetito de riesgo amplio.", "Los flujos ETF y los titulares de política cripto son las principales fuentes del impulso liderado por BTC.", "La liquidez del exchange y la calidad del spread determinan la ejecutabilidad de la señal."],
        "risk_heading": "Riesgos y respuesta",
        "risk_para_1": "El riesgo principal no es una dirección única. Es la combinación de spot atravesando un muro de liquidez, spreads ampliándose y coberturas encareciéndose después del movimiento.",
        "risk_para_2": "La respuesta es condicional: el mapa de soporte/resistencia, la calidad de cotización y la persistencia tras tocar un nivel tienen más peso que el toque aislado.",
        "risk_points": ["Una ruptura bajo el muro put más cercano cambia el mercado de gestión de rango a reducción forzada de riesgo.", "Un movimiento hacia resistencia de muro call sin volumen deja la cinta vulnerable a una falsa ruptura.", "Si los spreads bid/ask se amplían mientras sube la IV, la calidad de ejecución pasa a ser el riesgo principal."],
        "risk_front_expiry": "La concentración en vencimiento frontal es suficientemente alta para que cobertura de dealers y rolls amplifiquen movimientos cortos.",
        "risk_iv_discount": "La volatilidad realizada prevista supera la implícita en parte de la pila, lo que puede repricing rápido si el spot empieza a moverse.",
        "response_points": ["Mantener menor tamaño cerca de strikes ilíquidos; usar órdenes limitadas en lugar de cruzar mercados amplios.", "Tratar soporte como inválido solo si el spot opera por debajo con volumen y deterioro de cotizaciones.", "Confirmar resistencia solo si el spot sostiene sobre la zona de muro call y la volatilidad no salta de forma desordenada.", "Para libros spot grandes, centrar protección en strikes líquidos y no en las filas de prima más baja."],
        "response_high_risk": "Elevar prioridad de cobertura mientras la puntuación de riesgo está alta; no esperar a que desaparezca la liquidez.",
        "takeaway_levels": "Soporte/resistencia BTC: {btc_support} / {btc_resistance}; soporte/resistencia ETH: {eth_support} / {eth_resistance}.",
        "takeaways": ["El primer filtro de ejecución es calidad de liquidez: evitar añadir tamaño en spreads amplios o filas de opciones obsoletas.", "Si el spot rompe un muro de liquidez con volumen y expansión de IV, reducir exposición discrecional o acercar la protección a la zona activa."],
        "related_pages": [("Protección con opciones cripto", "/crypto-options"), ("Cadena de opciones en vivo", "/markets/options"), ("Opciones cripto institucionales", "/institutional-crypto-options"), ("Open interest cripto", "/crypto-open-interest")],
        "report_type": "Brief diario de estructura de mercado",
        "topical_keywords": ["estructura de mercado de opciones cripto", "muro de liquidez BTC", "muro de liquidez ETH", "soporte resistencia cripto", "IV frente a volatilidad realizada", "riesgo macro cripto"],
        "methodology_title": "Metodología",
        "methodology": ["La volatilidad realizada prevista se calcula con retornos logarítmicos diarios recientes y se anualiza con calendario cripto de 365 días.", "Soporte y resistencia usan extremos recientes de velas diarias y se cruzan con muros visibles de liquidez de opciones alrededor del spot.", "Los muros de liquidez ordenan strikes put y call visibles por open interest, manteniendo contexto de volumen. Son referencias de estructura, no objetivos deterministas.", "La puntuación de riesgo combina IV frente a RV prevista, drawdown spot reciente, concentración de vencimiento frontal y balance OI put-call. Es ayuda de decisión, no pronóstico de precio."],
        "citations_title": "Fuentes de datos",
        "citation_labels": ["Datos de mercado de opciones OKX", "Datos de mercado de opciones Deribit", "Datos de mercado spot Binance"],
        "disclaimer_title": "Divulgación",
        "disclaimer": ["Esta nota es para análisis de estructura de mercado y educación de producto. No es asesoramiento de inversión, solicitud ni garantía de calidad de ejecución.", "Cotizaciones de opciones y muros de liquidez pueden cambiar rápido. Las mesas deben verificar profundidad bid/ask, reglas de margen, comisiones y liquidación antes de operar."],
        "charts": [None, ("Mapa de muros de liquidez BTC y ETH", "Vista independiente de muros visibles de OI put/call de BTC y ETH alrededor del spot.", "Mapa de muros de liquidez de opciones BTC y ETH al {as_of}"), ("Riesgo y liquidez de opciones cripto", "Vista pública de la presión de riesgo y las condiciones de liquidez alrededor de BTC y ETH.", "Riesgo y liquidez de opciones cripto para BTC y ETH al {as_of}"), ("Zonas de precio BTC y ETH", "Vista conjunta de las zonas de precio spot y la concentración cercana de OI put/call.", "Zonas de precio y liquidez de opciones BTC y ETH al {as_of}"), ("Flujo institucional de estructura de mercado", "Vista pública que conecta estructura de opciones, zonas de precio, calidad de mercado y seguimiento de posiciones.", "Flujo institucional de estructura de mercado cripto al {as_of}")],
    },
    "fr": {
        "pair_label": "BTC et ETH",
        "description": "Mise à jour quotidienne de la structure des options BTC et ETH : spot, supports, résistances, murs de liquidité, contexte macro, risques et réponses.",
        "author": "Desk de recherche OIOption",
        "read_time": "5 min de lecture",
        "approval_notes": "Publié automatiquement à partir des instantanés d'options live et de bougies spot.",
        "bias": {"constructive": "constructive mais toujours sensible à la qualité de liquidité", "defensive": "défensive, avec une liquidité baissière plus importante que la direction affichée", "range": "en range, les supports et résistances portant plus d'information que le momentum", "mixed": "mixte, avec un positionnement options et une confirmation spot pas encore alignés"},
        "intro": {
            "desk": ["Le marché se lit d'abord par la structure : position du spot, liquidité visible des options, prix de volatilité et respect des zones support/résistance.", "{support_line} Le spread IV-RV BTC est {btc_iv_rv}, tandis que celui d'ETH est {eth_iv_rv}. La qualité d'exécution et les murs de liquidité restent donc centraux."],
            "risk": ["Le setup actuel est un problème de carte de risque, pas un simple appel directionnel. Les niveaux clés sont ceux où le spot rencontre une liquidité options concentrée et où la volatilité se price face au mouvement réalisé récent.", "{support_line} Le score de risque est {btc_risk}/100 pour BTC et {eth_risk}/100 pour ETH ; la réponse de position doit donc dépendre de la confirmation de niveau et de la qualité de cotation."],
            "liquidity": ["Les murs de liquidité sont le signal le plus net de la bande options actuelle. Ils ne prédisent pas la direction seuls, mais montrent où couverture, roll et exécution forcée deviennent plus sensibles.", "{support_line} Le prix de volatilité est mixte : BTC ATM IV est {btc_atm_iv} et ETH ATM IV est {eth_atm_iv}, les prévisions de volatilité réalisée restant importantes pour la discipline de prime."],
        },
        "support_line": "BTC se traite près de {btc_spot}, avec support autour de {btc_support} et résistance autour de {btc_resistance}. ETH se traite près de {eth_spot}, avec support autour de {eth_support} et résistance autour de {eth_resistance}.",
        "structure_heading": "Structure de marché {underlying}",
        "structure_para": "{underlying} se traite autour de {spot}. La structure actuelle est {market_bias}. La zone de support suivie se situe près de {support}, tandis que la résistance est près de {resistance}. La liquidité visible des options place le mur put le plus proche autour de {put_wall} et le mur call le plus proche autour de {call_wall}.",
        "vol_para": "ATM IV est {atm_iv} contre une volatilité réalisée prévue de {forecast_rv}, soit un spread IV-RV de {iv_rv}. Le score de risque de marché est {risk_score}/100 et la concentration front-expiry est {front_expiry}.",
        "wall_focus": "Focus murs de liquidité : {put_wall} en bas et {call_wall} en haut.",
        "pcr": "Ratio OI put-call : {pcr:.2f}.",
        "pcr_na": "Le ratio OI put-call n'est pas disponible dans l'instantané actuel.",
        "option_ref": "Ligne de référence options : put {underlying} {expiry} autour de {strike}, prime estimée à {premium} du spot.",
        "option_ref_na": "Aucune ligne d'options liquide n'était disponible dans l'instantané actuel.",
        "macro_heading": "Environnement macro",
        "macro_high_risk": "Le contexte macro est sensible au risque. Taux, dollar, flux ETF et langage de politique peuvent se transmettre vite à la liquidité crypto car le positionnement options porte déjà une pression élevée.",
        "macro_vol_premium": "Le contexte macro ne force pas la panique, mais le marché options facture une prime de volatilité significative. Dans ce régime, les hedges tardifs tendent à coûter davantage et les strikes liquides offrent des repères plus clairs.",
        "macro_vol_discount": "Le contexte macro reste sensible aux événements tandis que la volatilité implicite n'exige pas une prime excessive face au mouvement réalisé récent. La protection est plus facile à justifier si le spot est proche d'un support majeur.",
        "macro_balanced": "Le contexte macro est équilibré plutôt que généreux. La crypto réagit encore à la liquidité dollar, aux anticipations de taux, aux flux ETF et aux titres réglementaires ; la lecture la plus propre vient du respect de la carte support/résistance.",
        "macro_second": "Pour les options crypto, la question macro pratique est de savoir si le spot peut tenir sa structure pendant que la liquidité reste ordonnée. Si les titres macro montent la volatilité réalisée plus vite que l'implicite, le marché peut passer d'un positionnement calme à une demande rapide de couverture.",
        "macro_bullets": ["Les taux et le dollar sont les principales variables de l'appétit de risque global.", "Les flux ETF et les titres de politique crypto sont les principales sources de l'impulsion menée par BTC.", "La liquidité d'exchange et la qualité des spreads déterminent l'exécutabilité du signal."],
        "risk_heading": "Points de risque et réponse",
        "risk_para_1": "Le risque principal n'est pas une direction unique. C'est la combinaison d'un spot traversant un mur de liquidité, de spreads qui s'élargissent et de couvertures qui deviennent chères après le mouvement.",
        "risk_para_2": "La réponse reste conditionnelle : la carte support/résistance, la qualité des cotations et la persistance après contact pèsent davantage qu'un contact isolé.",
        "risk_points": ["Une cassure sous le mur put le plus proche ferait passer le marché d'une gestion de range à une réduction forcée du risque.", "Un mouvement vers la résistance de mur call sans confirmation de volume laisse la bande vulnérable à une fausse cassure.", "Si les spreads bid/ask s'élargissent pendant que l'IV monte, la qualité d'exécution devient le risque principal."],
        "risk_front_expiry": "La concentration front-expiry est assez élevée pour que les hedges dealers et les rolls amplifient les mouvements courts.",
        "risk_iv_discount": "La volatilité réalisée prévue dépasse l'implicite dans une partie de la pile, ce qui peut se repricer vite si le spot commence à bouger.",
        "response_points": ["Réduire la taille près des strikes illiquides ; utiliser des limites plutôt que traverser de larges marchés.", "Ne considérer le support invalide qu'après un passage sous le niveau avec volume et détérioration des cotations.", "Confirmer la résistance seulement si le spot tient au-dessus de la zone call-wall et que la volatilité ne saute pas de façon désordonnée.", "Pour les grands livres spot, concentrer la protection sur des strikes liquides plutôt que les lignes de prime les plus basses."],
        "response_high_risk": "Augmenter la priorité de couverture lorsque le score de risque est élevé ; ne pas attendre que la liquidité disparaisse.",
        "takeaway_levels": "Support/résistance BTC : {btc_support} / {btc_resistance} ; support/résistance ETH : {eth_support} / {eth_resistance}.",
        "takeaways": ["Le premier filtre d'exécution est la qualité de liquidité : éviter d'ajouter de la taille dans des spreads larges ou des lignes d'options obsolètes.", "Si le spot casse un mur de liquidité avec volume et expansion d'IV, réduire l'exposition discrétionnaire ou rapprocher la protection de la zone active."],
        "related_pages": [("Protection options crypto", "/crypto-options"), ("Chaîne d'options live", "/markets/options"), ("Options crypto institutionnelles", "/institutional-crypto-options"), ("Open interest crypto", "/crypto-open-interest")],
        "report_type": "Brief quotidien de structure de marché",
        "topical_keywords": ["structure marché options crypto", "mur de liquidité BTC", "mur de liquidité ETH", "support résistance crypto", "IV contre volatilité réalisée", "risque macro crypto"],
        "methodology_title": "Méthodologie",
        "methodology": ["La volatilité réalisée prévue est calculée à partir des rendements logarithmiques quotidiens récents et annualisée sur un calendrier crypto de 365 jours.", "Support et résistance utilisent les extrêmes récents des bougies quotidiennes puis sont croisés avec les murs visibles de liquidité options autour du spot.", "Les murs de liquidité classent les strikes put et call visibles par open interest tout en conservant le contexte de volume. Ce sont des références de structure, pas des objectifs de prix déterministes.", "Le score de risque combine IV contre RV prévue, drawdown spot récent, concentration front-expiry et équilibre OI put-call. C'est une aide à la décision, pas une prévision de prix."],
        "citations_title": "Sources de données",
        "citation_labels": ["Données de marché options OKX", "Données de marché options Deribit", "Données de marché spot Binance"],
        "disclaimer_title": "Avertissement",
        "disclaimer": ["Cette note sert à l'analyse de structure de marché et à l'éducation produit. Elle ne constitue pas un conseil en investissement, une sollicitation ni une garantie de qualité d'exécution.", "Les cotations options et les murs de liquidité peuvent changer vite. Les desks doivent vérifier profondeur bid/ask, règles de marge, frais et mécanismes de règlement avant d'opérer."],
        "charts": [None, ("Carte des murs de liquidité BTC et ETH", "Vue indépendante des murs OI put/call visibles de BTC et ETH autour du spot.", "Carte des murs de liquidité options BTC et ETH au {as_of}"), ("Risque et liquidité des options crypto", "Vue publique de la pression de risque et des conditions de liquidité autour de BTC et ETH.", "Risque et liquidité des options crypto BTC et ETH au {as_of}"), ("Zones de prix BTC et ETH", "Vue conjointe des zones de prix spot et de la concentration voisine de l'OI put/call.", "Zones de prix et liquidité options BTC et ETH au {as_of}"), ("Flux institutionnel de structure de marché", "Vue publique reliant structure options, zones de prix, qualité de marché et suivi des positions.", "Flux institutionnel de structure de marché crypto au {as_of}")],
    },
    "ru": {
        "pair_label": "BTC и ETH",
        "description": "Ежедневное обновление структуры рынка опционов BTC и ETH: спот, поддержка, сопротивление, стены ликвидности, макроусловия, риски и реакция.",
        "author": "Исследовательский деск OIOption",
        "read_time": "5 мин чтения",
        "approval_notes": "Автоматически опубликовано на основе live-снимков опционов и спотовых свечей.",
        "bias": {"constructive": "конструктивная, но все еще чувствительная к качеству ликвидности", "defensive": "защитная, где нижняя ликвидность важнее заголовочного направления", "range": "диапазонная, где поддержка и сопротивление информативнее импульса", "mixed": "смешанная, позиционирование опционов и подтверждение спота еще не полностью согласованы"},
        "intro": {
            "desk": ["Рынок лучше читать сначала через структуру: положение спота, видимую ликвидность опционов, цену волатильности и уважение зон поддержки/сопротивления.", "{support_line} Спред IV-RV BTC равен {btc_iv_rv}, а ETH - {eth_iv_rv}. Поэтому качество исполнения и стены ликвидности остаются центром текущего чтения."],
            "risk": ["Текущая конфигурация - это карта риска, а не простой направленный взгляд. Важны уровни, где спот встречает концентрированную опционную ликвидность, и то, как волатильность оценивается относительно недавнего реализованного движения.", "{support_line} Риск-оценка BTC составляет {btc_risk}/100, ETH - {eth_risk}/100, поэтому реакция позиции должна зависеть от подтверждения уровня и качества котировок."],
            "liquidity": ["Стены ликвидности - самый чистый структурный сигнал в текущей ленте опционов. Они не предсказывают направление сами по себе, но показывают зоны, где хеджирование, роллы и вынужденное исполнение становятся чувствительнее.", "{support_line} Текущая цена волатильности смешанная: BTC ATM IV равна {btc_atm_iv}, ETH ATM IV равна {eth_atm_iv}; прогноз RV остается важным для дисциплины премии."],
        },
        "support_line": "BTC торгуется около {btc_spot}, поддержка примерно {btc_support}, сопротивление около {btc_resistance}. ETH торгуется около {eth_spot}, поддержка примерно {eth_support}, сопротивление около {eth_resistance}.",
        "structure_heading": "Структура рынка {underlying}",
        "structure_para": "{underlying} торгуется около {spot}. Текущая структура {market_bias}. Наблюдаемая зона поддержки находится около {support}, сопротивление - около {resistance}. Видимая ликвидность опционов ставит ближайшую put-стену около {put_wall}, а ближайшую call-стену около {call_wall}.",
        "vol_para": "ATM IV равна {atm_iv} против прогнозной реализованной волатильности {forecast_rv}, спред IV-RV составляет {iv_rv}. Рыночная риск-оценка {risk_score}/100, концентрация ближнего срока {front_expiry}.",
        "wall_focus": "Фокус стен ликвидности: {put_wall} снизу и {call_wall} сверху.",
        "pcr": "Put-call OI ratio: {pcr:.2f}.",
        "pcr_na": "Put-call OI ratio недоступен в текущем снимке.",
        "option_ref": "Опционная строка-ориентир: put {underlying} {expiry} около {strike}, расчетная премия {premium} от спота.",
        "option_ref_na": "В текущем снимке нет ликвидной опционной строки-ориентира.",
        "macro_heading": "Макросреда",
        "macro_high_risk": "Макрофон следует считать чувствительным к риску. Ставки, сила доллара, потоки ETF и политическая риторика могут быстро перейти в криптоликвидность, поскольку опционное позиционирование уже несет повышенное давление.",
        "macro_vol_premium": "Макрофон не заставляет рынок паниковать, но рынок опционов берет значимую премию за волатильность. Обычно это значит, что дескам не стоит догонять поздние хеджи, а лучше ждать более чистых входов около ликвидных страйков.",
        "macro_vol_discount": "Макрофон остается чувствительным к событиям, при этом implied volatility не требует чрезмерной премии к недавнему реализованному движению. Это делает защиту проще обосновать, если спот близок к ключевой поддержке.",
        "macro_balanced": "Макрофон скорее сбалансирован, чем щедр. Крипто по-прежнему реагирует на долларовую ликвидность, ожидания ставок, ETF-потоки и регуляторные заголовки; более чистое чтение дает то, уважает ли спот текущую карту поддержки/сопротивления.",
        "macro_second": "Для криптоопционов практический макровопрос - может ли спот удержать структуру при упорядоченной ликвидности. Если макрозаголовки поднимают реализованную волатильность быстрее, чем адаптируется implied, рынок может перейти от спокойного позиционирования к быстрому спросу на хедж.",
        "macro_bullets": ["Следить за ставками и долларом для общей склонности к риску.", "Следить за ETF-потоками и криптополитикой для BTC-импульса.", "Проверять ликвидность бирж и качество спредов опционов перед увеличением размера."],
        "risk_heading": "Риски и реакция",
        "risk_para_1": "Главный риск - не один направленный прогноз. Это сочетание прохода спота через стену ликвидности, расширения спредов и удорожания хеджа после движения рынка.",
        "risk_para_2": "Реакция остается условной: карта поддержки/сопротивления, качество котировок и устойчивость после касания имеют больший аналитический вес, чем единичный контакт.",
        "risk_points": ["Пробой ниже ближайшей put-стены переведет рынок из управления диапазоном в вынужденное снижение риска.", "Движение в сопротивление call-стены без подтверждения объемом оставляет ленту уязвимой к ложному пробою.", "Если bid/ask спреды расширяются вместе с ростом IV, качество исполнения становится главным риском."],
        "risk_front_expiry": "Концентрация ближнего срока достаточно высока, чтобы дилерское хеджирование и роллы усиливали краткосрочные движения.",
        "risk_iv_discount": "В части стека прогнозная реализованная волатильность выше implied volatility, что может быстро переоцениться при движении спота.",
        "response_points": ["Уменьшать размер около неликвидных страйков; использовать лимитные заявки вместо пересечения широких рынков.", "Считать поддержку недействительной только после торговли ниже нее с объемом и ухудшением котировок.", "Подтверждать сопротивление только если спот удерживается выше call-wall зоны, а волатильность не растет хаотично.", "Для крупных спотовых книг держать защиту в ликвидных страйках, а не в строках с самой низкой премией."],
        "response_high_risk": "Повысить приоритет хеджа при высокой риск-оценке; не ждать исчезновения ликвидности.",
        "takeaway_levels": "Поддержка/сопротивление BTC: {btc_support} / {btc_resistance}; поддержка/сопротивление ETH: {eth_support} / {eth_resistance}.",
        "takeaways": ["Первый фильтр исполнения - качество ликвидности: не добавлять размер в широких спредах или устаревших опционных строках.", "Если спот пробивает стену ликвидности с объемом и расширением IV, сократить discretionary exposure или переместить защиту ближе к активной зоне."],
        "related_pages": [("Защита криптоопционами", "/crypto-options"), ("Live цепочка опционов", "/markets/options"), ("Институциональные криптоопционы", "/institutional-crypto-options"), ("Крипто open interest", "/crypto-open-interest")],
        "report_type": "Ежедневный обзор структуры рынка",
        "topical_keywords": ["структура рынка криптоопционов", "стена ликвидности BTC", "стена ликвидности ETH", "поддержка сопротивление крипто", "IV против realized volatility", "макрориск крипто"],
        "methodology_title": "Методология",
        "methodology": ["Прогнозная реализованная волатильность считается по недавним дневным лог-доходностям и годится по 365-дневному криптокалендарю.", "Поддержка и сопротивление используют недавние экстремумы дневных свечей и сверяются с видимыми стенами опционной ликвидности вокруг спота.", "Стены ликвидности ранжируют видимые put и call страйки по open interest с сохранением контекста объема. Это структурные ориентиры, не детерминированные ценовые цели.", "Риск-оценка объединяет IV против прогнозной RV, недавнюю просадку спота, концентрацию ближнего срока и баланс put-call OI. Это помощь для решения, не прогноз цены."],
        "citations_title": "Источники данных",
        "citation_labels": ["Данные рынка опционов OKX", "Данные рынка опционов Deribit", "Данные спотового рынка Binance"],
        "disclaimer_title": "Раскрытие",
        "disclaimer": ["Эта заметка предназначена для анализа рыночной структуры и продуктового обучения. Это не инвестиционный совет, не предложение и не гарантия качества исполнения.", "Котировки опционов и стены ликвидности могут быстро меняться. Перед сделками дески должны проверять live bid/ask глубину, правила маржи, комиссии и расчеты."],
        "charts": [None, ("Карта стен ликвидности BTC и ETH", "Отдельный вид видимых put/call OI стен BTC и ETH вокруг спота.", "Карта стен ликвидности опционов BTC и ETH на {as_of}"), ("Риск и ликвидность криптоопционов", "Публичный вид давления рыночного риска и условий ликвидности вокруг BTC и ETH.", "Риск и ликвидность криптоопционов BTC и ETH на {as_of}"), ("Ценовые зоны BTC и ETH", "Совместный вид ценовых зон спота и ближайшей концентрации put/call OI.", "Ценовые зоны и ликвидность опционов BTC и ETH на {as_of}"), ("Институциональный поток рыночной структуры", "Публичный аналитический вид, связывающий опционную структуру, ценовые зоны, качество рынка и мониторинг позиций.", "Институциональный поток рыночной структуры криптоопционов на {as_of}")],
    },
    "pt": {
        "pair_label": "BTC e ETH",
        "description": "Atualização diária da estrutura de opções BTC e ETH: contexto spot, suportes, resistências, paredes de liquidez, ambiente macro, riscos e respostas.",
        "author": "Mesa de pesquisa OIOption",
        "read_time": "5 min de leitura",
        "approval_notes": "Publicado automaticamente a partir de snapshots de opções ao vivo e candles spot.",
        "bias": {"constructive": "construtiva, mas ainda sensível à qualidade da liquidez", "defensive": "defensiva, com liquidez de baixa mais relevante que a direção aparente", "range": "em faixa, com suporte e resistência carregando mais informação que momentum", "mixed": "mista, com posicionamento de opções e confirmação spot ainda não alinhados"},
        "intro": {
            "desk": ["O mercado deve ser lido primeiro pela estrutura: localização do spot, liquidez visível em opções, preço de volatilidade e respeito às zonas de suporte/resistência.", "{support_line} O spread IV-RV de BTC é {btc_iv_rv}, enquanto o de ETH é {eth_iv_rv}. Isso mantém qualidade de execução e paredes de liquidez no centro da leitura atual."],
            "risk": ["O setup atual é um mapa de risco, não uma simples chamada direcional. Os níveis importantes são onde o spot encontra liquidez concentrada em opções e se a volatilidade está precificada acima ou abaixo do movimento realizado recente.", "{support_line} A pontuação de risco é {btc_risk}/100 para BTC e {eth_risk}/100 para ETH; a resposta de posição deve depender de confirmação de nível e qualidade de cotação."],
            "liquidity": ["Paredes de liquidez são o sinal mais limpo na fita de opções atual. Elas não preveem direção sozinhas, mas mostram onde hedge, rolagem e execução forçada podem ficar mais sensíveis.", "{support_line} O preço de volatilidade está misto: BTC ATM IV é {btc_atm_iv} e ETH ATM IV é {eth_atm_iv}; previsões de volatilidade realizada seguem importantes para disciplina de prêmio."],
        },
        "support_line": "BTC negocia perto de {btc_spot}, com suporte em torno de {btc_support} e resistência perto de {btc_resistance}. ETH negocia perto de {eth_spot}, com suporte em torno de {eth_support} e resistência perto de {eth_resistance}.",
        "structure_heading": "Estrutura de mercado de {underlying}",
        "structure_para": "{underlying} negocia em torno de {spot}. A estrutura atual é {market_bias}. A zona de suporte observada fica perto de {support}, enquanto a resistência está perto de {resistance}. A liquidez visível de opções coloca a parede put mais próxima em torno de {put_wall} e a parede call mais próxima em torno de {call_wall}.",
        "vol_para": "ATM IV é {atm_iv} contra volatilidade realizada prevista de {forecast_rv}, deixando um spread IV-RV de {iv_rv}. A pontuação de risco de mercado é {risk_score}/100 e a concentração de vencimento frontal é {front_expiry}.",
        "wall_focus": "Foco de parede de liquidez: {put_wall} para baixo e {call_wall} para cima.",
        "pcr": "Razão OI put-call: {pcr:.2f}.",
        "pcr_na": "A razão OI put-call não está disponível no snapshot atual.",
        "option_ref": "Linha de referência de opções: put {underlying} {expiry} perto de {strike}, com prêmio estimado de {premium} do spot.",
        "option_ref_na": "Nenhuma linha de opções líquida estava disponível no snapshot atual.",
        "macro_heading": "Ambiente macro",
        "macro_high_risk": "O pano de fundo macro deve ser tratado como sensível ao risco. Juros, força do dólar, fluxos de ETF e linguagem de política podem se transmitir rapidamente à liquidez cripto porque o posicionamento de opções já carrega pressão elevada.",
        "macro_vol_premium": "O macro não força pânico, mas o mercado de opções cobra prêmio relevante de volatilidade. Normalmente isso significa evitar perseguir hedges atrasados e esperar entradas mais limpas perto de strikes líquidos.",
        "macro_vol_discount": "O macro segue sensível a eventos, enquanto a volatilidade implícita não exige prêmio excessivo frente ao movimento realizado recente. Isso torna a proteção mais justificável se o spot estiver perto de suporte principal.",
        "macro_balanced": "O macro está equilibrado, não generoso. Cripto ainda reage à liquidez do dólar, expectativas de juros, fluxos de ETF e manchetes regulatórias; a leitura mais limpa vem de o spot respeitar o mapa atual de suporte/resistência.",
        "macro_second": "Em opções cripto, a pergunta prática é se o spot consegue manter estrutura enquanto a liquidez permanece ordenada. Se manchetes macro elevam a volatilidade realizada mais rápido que a implícita ajusta, o mercado pode sair de posicionamento calmo para demanda rápida por hedge.",
        "macro_bullets": ["Observar juros e direção do dólar para apetite de risco amplo.", "Observar fluxos de ETF e manchetes de política cripto para impulso liderado por BTC.", "Observar liquidez de exchange e qualidade de spreads de opções antes de aumentar tamanho."],
        "risk_heading": "Riscos e resposta",
        "risk_para_1": "O risco principal não é uma direção única. É a combinação de spot atravessando uma parede de liquidez, spreads abrindo e hedges ficando caros depois do movimento.",
        "risk_para_2": "A resposta é condicional: o mapa de suporte/resistência, a qualidade das cotações e a persistência após o toque têm mais peso que um contato isolado.",
        "risk_points": ["Uma quebra abaixo da parede put mais próxima muda o mercado de gestão de faixa para redução forçada de risco.", "Um movimento para resistência de parede call sem confirmação de volume deixa a fita vulnerável a falso rompimento.", "Se spreads bid/ask abrem enquanto IV sobe, qualidade de execução vira o principal risco."],
        "risk_front_expiry": "A concentração no vencimento frontal é alta o suficiente para hedges de dealers e rolagens amplificarem movimentos curtos.",
        "risk_iv_discount": "A volatilidade realizada prevista está acima da implícita em parte da pilha, o que pode reprificar rápido se o spot começar a se mover.",
        "response_points": ["Manter tamanho menor perto de strikes ilíquidos; usar ordens limitadas em vez de cruzar mercados largos.", "Tratar suporte como inválido só depois que o spot negocia abaixo com volume e deterioração de cotações.", "Confirmar resistência apenas se o spot sustentar acima da zona de parede call e a volatilidade não saltar de forma desordenada.", "Para livros spot grandes, manter proteção focada em strikes líquidos em vez das linhas de menor prêmio."],
        "response_high_risk": "Elevar prioridade de hedge enquanto a pontuação de risco está alta; não esperar a liquidez desaparecer.",
        "takeaway_levels": "Suporte/resistência BTC: {btc_support} / {btc_resistance}; suporte/resistência ETH: {eth_support} / {eth_resistance}.",
        "takeaways": ["O primeiro filtro de execução é qualidade de liquidez: evitar adicionar tamanho em spreads largos ou linhas de opções obsoletas.", "Se o spot rompe uma parede de liquidez com volume e expansão de IV, reduzir exposição discricionária ou aproximar a proteção da zona ativa."],
        "related_pages": [("Proteção com opções cripto", "/crypto-options"), ("Cadeia de opções ao vivo", "/markets/options"), ("Opções cripto institucionais", "/institutional-crypto-options"), ("Open interest cripto", "/crypto-open-interest")],
        "report_type": "Brief diário de estrutura de mercado",
        "topical_keywords": ["estrutura de mercado de opções cripto", "parede de liquidez BTC", "parede de liquidez ETH", "suporte resistência cripto", "IV versus volatilidade realizada", "risco macro cripto"],
        "methodology_title": "Metodologia",
        "methodology": ["A volatilidade realizada prevista é calculada com retornos logarítmicos diários recentes e anualizada em calendário cripto de 365 dias.", "Suporte e resistência usam extremos recentes de candles diários e são cruzados com paredes visíveis de liquidez de opções ao redor do spot.", "Paredes de liquidez ranqueiam strikes put e call visíveis por open interest mantendo contexto de volume. São referências de estrutura, não alvos determinísticos de preço.", "A pontuação de risco combina IV contra RV prevista, drawdown spot recente, concentração de vencimento frontal e equilíbrio OI put-call. É auxílio de decisão, não previsão de preço."],
        "citations_title": "Fontes de dados",
        "citation_labels": ["Dados de mercado de opções OKX", "Dados de mercado de opções Deribit", "Dados de mercado spot Binance"],
        "disclaimer_title": "Divulgação",
        "disclaimer": ["Esta nota é para análise de estrutura de mercado e educação de produto. Não é recomendação de investimento, solicitação ou garantia de qualidade de execução.", "Cotações de opções e paredes de liquidez podem mudar rapidamente. Mesas devem verificar profundidade bid/ask ao vivo, regras de margem, taxas e liquidação antes de operar."],
        "charts": [None, ("Mapa de paredes de liquidez BTC e ETH", "Vista independente das paredes visíveis de OI put/call de BTC e ETH ao redor do spot.", "Mapa de paredes de liquidez de opções BTC e ETH em {as_of}"), ("Risco e liquidez de opções cripto", "Visão pública da pressão de risco e das condições de liquidez ao redor de BTC e ETH.", "Risco e liquidez de opções cripto BTC e ETH em {as_of}"), ("Zonas de preço BTC e ETH", "Visão conjunta das zonas de preço spot e da concentração próxima de OI put/call.", "Zonas de preço e liquidez de opções BTC e ETH em {as_of}"), ("Fluxo institucional de estrutura de mercado", "Visão pública que conecta estrutura de opções, zonas de preço, qualidade de mercado e monitoramento de posições.", "Fluxo institucional de estrutura de mercado cripto em {as_of}")],
    },
}


DERIBIT_PUBLIC_API_BASE = "https://www.deribit.com/api/v2/public"
DERIBIT_MACRO_CACHE_HOURS = 18
MACRO_SOURCE_LIVE_DERIBIT = "live_deribit"
MACRO_SOURCE_CACHED_DERIBIT = "cached_deribit"
MACRO_SOURCE_FALLBACK = "fallback_option_proxy"
MACRO_SOURCE_SAMPLE = "sample"
PUBLIC_RESEARCH_KEYWORDS = (
    "bitcoin",
    "btc",
    "ethereum",
    "eth",
    "crypto",
    "etf",
    "options",
    "volatility",
    "liquidity",
    "fed",
    "rates",
    "dollar",
    "treasury",
    "sec",
    "election",
    "regulation",
    "policy",
)
DEFAULT_PUBLIC_RESEARCH_RSS_FEEDS = (
    (
        "Google News: crypto macro liquidity",
        "https://news.google.com/rss/search?q=crypto%20macro%20liquidity%20OR%20bitcoin%20ETF%20flows%20when%3A1d&hl=en-US&gl=US&ceid=US:en",
    ),
    (
        "Google News: Bloomberg crypto",
        "https://news.google.com/rss/search?q=site%3Abloomberg.com%20bitcoin%20OR%20ethereum%20OR%20crypto%20when%3A1d&hl=en-US&gl=US&ceid=US:en",
    ),
    (
        "Google News: Reuters crypto policy",
        "https://news.google.com/rss/search?q=site%3Areuters.com%20crypto%20policy%20OR%20bitcoin%20ETF%20when%3A1d&hl=en-US&gl=US&ceid=US:en",
    ),
    (
        "Google News: CNBC crypto markets",
        "https://news.google.com/rss/search?q=site%3Acnbc.com%20bitcoin%20OR%20crypto%20markets%20when%3A1d&hl=en-US&gl=US&ceid=US:en",
    ),
    (
        "Google News: EBC crypto macro",
        "https://news.google.com/rss/search?q=site%3Aebc.com%20crypto%20OR%20bitcoin%20macro%20when%3A1d&hl=en-US&gl=US&ceid=US:en",
    ),
    ("Federal Reserve press releases", "https://www.federalreserve.gov/feeds/press_all.xml"),
    ("SEC press releases", "https://www.sec.gov/news/pressreleases.rss"),
)

MACRO_CONTEXT_COPY: dict[SupportedContentLocale, dict[str, Any]] = {
    "en": {
        "regimes": {
            "supportive": "supportive",
            "balanced": "balanced",
            "risk_sensitive": "risk-sensitive",
            "defensive": "defensive",
        },
        "live_para": "Current macro-volatility read is {regime} with a {score}/100 pressure score. Deribit volatility proxies show BTC DVOL at {btc_dvol} and ETH DVOL at {eth_dvol}; perpetual 24h impulse is BTC {btc_change} and ETH {eth_change}.",
        "fallback_para": "Current macro-volatility read is {regime} with a {score}/100 pressure score, using options and spot structure as the macro proxy for this run.",
        "second": {
            "supportive": "The desk view is constructive but not careless: macro is not blocking risk, while execution discipline remains important around crowded levels and premium cost.",
            "balanced": "The desk view is neutral: macro is not handing the market a clean one-way script, so support, resistance and quote quality carry more weight than narrative.",
            "risk_sensitive": "The desk view is selective: rising volatility pressure means entries need cleaner confirmation and smaller initial size.",
            "defensive": "The desk view is defensive: volatility pressure is high enough for hedge and exit planning to matter before spot reaches the active liquidity wall.",
        },
        "vol_bullet": "Volatility proxy: BTC DVOL {btc_dvol} ({btc_dvol_change} 24h), ETH DVOL {eth_dvol} ({eth_dvol_change} 24h).",
        "perp_bullet": "Perpetual impulse: BTC {btc_change} 24h, ETH {eth_change} 24h; funding is BTC {btc_funding}, ETH {eth_funding}.",
        "action_bullet": "Macro is used as an execution-quality filter; it adjusts entry discipline and hedge urgency, not the core strategy signal.",
        "methodology": "Macro context uses Deribit volatility-index and perpetual-ticker data when available, then falls back to options/spot structure so publication is not blocked by an external feed.",
        "citation_label": "Deribit volatility and perpetual market data",
    },
    "zh": {
        "regimes": {"supportive": "支持风险", "balanced": "均衡", "risk_sensitive": "风险敏感", "defensive": "防御"},
        "live_para": "当前宏观波动读数为{regime}，压力分数 {score}/100。Deribit 波动率代理显示 BTC DVOL 为 {btc_dvol}、ETH DVOL 为 {eth_dvol}；永续 24 小时动能为 BTC {btc_change}、ETH {eth_change}。",
        "fallback_para": "当前宏观波动读数为{regime}，压力分数 {score}/100；本次使用期权与现货结构作为宏观代理。",
        "second": {
            "supportive": "交易台观点偏建设性但不激进：宏观没有阻断风险，执行纪律的重点是不在拥挤价位附近支付过高成本。",
            "balanced": "交易台观点偏中性：宏观没有给出清晰单边脚本，支撑阻力和报价质量比叙事更重要。",
            "risk_sensitive": "交易台观点偏选择性：波动压力上行时，入场需要更干净的确认，并降低首笔仓位。",
            "defensive": "交易台观点偏防御：波动压力足够高，保护和退出应在现货触及主动流动性墙之前预先规划。",
        },
        "vol_bullet": "波动率代理：BTC DVOL {btc_dvol}（24 小时 {btc_dvol_change}），ETH DVOL {eth_dvol}（24 小时 {eth_dvol_change}）。",
        "perp_bullet": "永续动能：BTC 24 小时 {btc_change}，ETH 24 小时 {eth_change}；资金费率 BTC {btc_funding}，ETH {eth_funding}。",
        "action_bullet": "宏观只作为执行质量过滤器；它调整入场纪律和对冲优先级，不改变核心策略信号。",
        "methodology": "宏观上下文优先使用 Deribit 波动率指数与永续 ticker；外部数据不可用时降级为期权/现货结构代理，确保日报发布不被阻塞。",
        "citation_label": "Deribit 波动率与永续市场数据",
    },
    "ko": {
        "regimes": {"supportive": "위험 선호 우호", "balanced": "균형", "risk_sensitive": "리스크 민감", "defensive": "방어적"},
        "live_para": "현재 매크로 변동성 판단은 {regime}이며 압력 점수는 {score}/100입니다. Deribit 변동성 프록시는 BTC DVOL {btc_dvol}, ETH DVOL {eth_dvol}를 가리키고, 무기한 24시간 모멘텀은 BTC {btc_change}, ETH {eth_change}입니다.",
        "fallback_para": "현재 매크로 변동성 판단은 {regime}이며 압력 점수는 {score}/100입니다. 이번 실행에서는 옵션과 현물 구조를 매크로 프록시로 사용합니다.",
        "second": {
            "supportive": "데스크 관점은 건설적이지만 과감하지 않습니다. 매크로가 리스크를 막지는 않으므로 혼잡한 레벨에서 과도한 비용을 내지 않는 것이 핵심입니다.",
            "balanced": "데스크 관점은 중립입니다. 매크로가 한 방향 스크립트를 주지 않으므로 지지, 저항, 호가 품질이 더 중요합니다.",
            "risk_sensitive": "데스크 관점은 선택적입니다. 변동성 압력이 오르면 진입 확인은 더 깨끗해야 하고 첫 사이즈는 작아야 합니다.",
            "defensive": "데스크 관점은 방어적입니다. 변동성 압력이 높아 현물이 활성 유동성 벽에 닿기 전에 헤지와 이탈을 계획해야 합니다.",
        },
        "vol_bullet": "변동성 프록시: BTC DVOL {btc_dvol} (24시간 {btc_dvol_change}), ETH DVOL {eth_dvol} (24시간 {eth_dvol_change}).",
        "perp_bullet": "무기한 모멘텀: BTC 24시간 {btc_change}, ETH 24시간 {eth_change}; 펀딩은 BTC {btc_funding}, ETH {eth_funding}.",
        "action_bullet": "매크로는 실행 품질 필터입니다. 핵심 전략 신호를 바꾸지 않고 진입 규율과 헤지 우선순위를 조정합니다.",
        "methodology": "매크로 맥락은 가능한 경우 Deribit 변동성 지수와 무기한 ticker를 사용하고, 외부 피드가 실패하면 옵션/현물 구조로 대체해 발행을 막지 않습니다.",
        "citation_label": "Deribit 변동성 및 무기한 시장 데이터",
    },
    "ja": {
        "regimes": {"supportive": "リスク選好に支援的", "balanced": "均衡", "risk_sensitive": "リスク感応的", "defensive": "防御的"},
        "live_para": "現在のマクロ・ボラティリティ判断は{regime}で、圧力スコアは {score}/100 です。Deribit のボラティリティ代理は BTC DVOL {btc_dvol}、ETH DVOL {eth_dvol} を示し、無期限 24 時間モメンタムは BTC {btc_change}、ETH {eth_change} です。",
        "fallback_para": "現在のマクロ・ボラティリティ判断は{regime}で、圧力スコアは {score}/100 です。今回はオプションとスポット構造をマクロ代理として使用しています。",
        "second": {
            "supportive": "デスク見解は建設的ですが無警戒ではありません。マクロがリスクを妨げていないため、混雑した水準で過払いしないことが焦点です。",
            "balanced": "デスク見解は中立です。マクロは明確な一方向シナリオを与えておらず、サポート、レジスタンス、クオート品質がより重要です。",
            "risk_sensitive": "デスク見解は選別的です。ボラティリティ圧力が上がる局面では、エントリー確認を厳しくし、初期サイズを小さくすべきです。",
            "defensive": "デスク見解は防御的です。ボラティリティ圧力が高く、スポットが有効な流動性ウォールへ到達する前にヘッジと出口を準備すべきです。",
        },
        "vol_bullet": "ボラティリティ代理：BTC DVOL {btc_dvol}（24時間 {btc_dvol_change}）、ETH DVOL {eth_dvol}（24時間 {eth_dvol_change}）。",
        "perp_bullet": "無期限モメンタム：BTC 24時間 {btc_change}、ETH 24時間 {eth_change}；資金調達率は BTC {btc_funding}、ETH {eth_funding}。",
        "action_bullet": "マクロは実行品質フィルターとして使います。コア戦略シグナルは変えず、エントリー規律とヘッジ優先度を調整します。",
        "methodology": "マクロ文脈は可能な場合 Deribit のボラティリティ指数と無期限 ticker を使用し、外部フィード失敗時はオプション/スポット構造へ降格して発行を止めません。",
        "citation_label": "Deribit ボラティリティおよび無期限市場データ",
    },
    "es": {
        "regimes": {"supportive": "favorable al riesgo", "balanced": "equilibrado", "risk_sensitive": "sensible al riesgo", "defensive": "defensivo"},
        "live_para": "La lectura macro de volatilidad es {regime}, con una presión de {score}/100. Los proxys de volatilidad de Deribit muestran BTC DVOL en {btc_dvol} y ETH DVOL en {eth_dvol}; el impulso perpetuo de 24h es BTC {btc_change} y ETH {eth_change}.",
        "fallback_para": "La lectura macro de volatilidad es {regime}, con una presión de {score}/100, usando estructura de opciones y spot como proxy macro en esta ejecución.",
        "second": {
            "supportive": "La mesa puede ser constructiva sin perder disciplina: el macro no bloquea riesgo, pero la prioridad es no sobrepagar cerca de niveles congestionados.",
            "balanced": "La mesa debe mantenerse neutral: el macro no ofrece un guion direccional limpio, por lo que soporte, resistencia y calidad de cotización pesan más que la narrativa.",
            "risk_sensitive": "La mesa debe ser selectiva: la presión de volatilidad exige confirmación más limpia y menor tamaño inicial.",
            "defensive": "La mesa debe ser defensiva: la presión de volatilidad justifica planear coberturas y salidas antes de que el spot alcance la pared de liquidez activa.",
        },
        "vol_bullet": "Proxy de volatilidad: BTC DVOL {btc_dvol} ({btc_dvol_change} 24h), ETH DVOL {eth_dvol} ({eth_dvol_change} 24h).",
        "perp_bullet": "Impulso perpetuo: BTC {btc_change} 24h, ETH {eth_change} 24h; funding BTC {btc_funding}, ETH {eth_funding}.",
        "action_bullet": "El macro se usa como filtro de calidad de ejecución; ajusta disciplina de entrada y urgencia de cobertura, no la señal central de estrategia.",
        "methodology": "El contexto macro usa datos de índice de volatilidad y ticker perpetuo de Deribit cuando están disponibles; si falla el feed externo, cae a estructura de opciones/spot para no bloquear la publicación.",
        "citation_label": "Datos Deribit de volatilidad y perpetuos",
    },
    "fr": {
        "regimes": {"supportive": "favorable au risque", "balanced": "équilibré", "risk_sensitive": "sensible au risque", "defensive": "défensif"},
        "live_para": "La lecture macro-volatilité est {regime}, avec un score de pression de {score}/100. Les proxys Deribit indiquent BTC DVOL à {btc_dvol} et ETH DVOL à {eth_dvol}; l'impulsion perpétuelle 24h est BTC {btc_change} et ETH {eth_change}.",
        "fallback_para": "La lecture macro-volatilité est {regime}, avec un score de pression de {score}/100, en utilisant la structure options/spot comme proxy macro pour cette exécution.",
        "second": {
            "supportive": "La vue desk est constructive sans être complaisante : le macro ne bloque pas le risque, mais il faut éviter de surpayer près des niveaux encombrés.",
            "balanced": "La vue desk reste neutre : le macro ne donne pas de scénario unidirectionnel propre, donc support, résistance et qualité de cotation priment.",
            "risk_sensitive": "La vue desk est sélective : la pression de volatilité impose une confirmation plus nette et une taille initiale plus faible.",
            "defensive": "La vue desk est défensive : la pression de volatilité exige de planifier hedges et sorties avant que le spot touche le mur de liquidité actif.",
        },
        "vol_bullet": "Proxy volatilité : BTC DVOL {btc_dvol} ({btc_dvol_change} 24h), ETH DVOL {eth_dvol} ({eth_dvol_change} 24h).",
        "perp_bullet": "Impulsion perpétuelle : BTC {btc_change} 24h, ETH {eth_change} 24h ; funding BTC {btc_funding}, ETH {eth_funding}.",
        "action_bullet": "Le macro sert de filtre de qualité d'exécution ; il ajuste discipline d'entrée et urgence de hedge, pas le signal stratégique central.",
        "methodology": "Le contexte macro utilise l'indice de volatilité et le ticker perpétuel Deribit quand disponibles, puis revient à la structure options/spot si le flux externe échoue afin de ne pas bloquer la publication.",
        "citation_label": "Données Deribit de volatilité et perpétuels",
    },
    "ru": {
        "regimes": {"supportive": "поддерживает риск", "balanced": "сбалансированный", "risk_sensitive": "чувствителен к риску", "defensive": "защитный"},
        "live_para": "Текущая макро-волатильностная оценка: {regime}, давление {score}/100. Прокси Deribit показывают BTC DVOL {btc_dvol} и ETH DVOL {eth_dvol}; 24ч импульс perpetual: BTC {btc_change}, ETH {eth_change}.",
        "fallback_para": "Текущая макро-волатильностная оценка: {regime}, давление {score}/100; в этом запуске используется структура опционов и спота как макро-прокси.",
        "second": {
            "supportive": "Взгляд деска конструктивен, но без самоуспокоения: макро не блокирует риск, поэтому важно не переплачивать около перегруженных уровней.",
            "balanced": "Взгляд деска нейтрален: макро не дает чистого одностороннего сценария, поэтому поддержка, сопротивление и качество котировок важнее нарратива.",
            "risk_sensitive": "Взгляд деска избирателен: рост волатильностного давления требует более чистого подтверждения и меньшего первого размера.",
            "defensive": "Взгляд деска защитный: давление волатильности достаточно высоко, чтобы заранее планировать хеджи и выходы до активной стены ликвидности.",
        },
        "vol_bullet": "Прокси волатильности: BTC DVOL {btc_dvol} ({btc_dvol_change} 24ч), ETH DVOL {eth_dvol} ({eth_dvol_change} 24ч).",
        "perp_bullet": "Импульс perpetual: BTC {btc_change} 24ч, ETH {eth_change} 24ч; funding BTC {btc_funding}, ETH {eth_funding}.",
        "action_bullet": "Макро используется как фильтр качества исполнения; он меняет дисциплину входа и срочность хеджа, но не базовый сигнал стратегии.",
        "methodology": "Макроконтекст использует индекс волатильности и perpetual ticker Deribit при доступности, затем переходит к структуре опционов/спота, чтобы внешний фид не блокировал публикацию.",
        "citation_label": "Данные Deribit по волатильности и perpetual",
    },
    "pt": {
        "regimes": {"supportive": "favorável ao risco", "balanced": "equilibrado", "risk_sensitive": "sensível ao risco", "defensive": "defensivo"},
        "live_para": "A leitura macro de volatilidade é {regime}, com pressão de {score}/100. Os proxys Deribit mostram BTC DVOL em {btc_dvol} e ETH DVOL em {eth_dvol}; o impulso perpétuo de 24h é BTC {btc_change} e ETH {eth_change}.",
        "fallback_para": "A leitura macro de volatilidade é {regime}, com pressão de {score}/100, usando estrutura de opções e spot como proxy macro nesta execução.",
        "second": {
            "supportive": "A mesa pode ser construtiva sem complacência: o macro não bloqueia risco, mas a prioridade é não pagar caro perto de níveis congestionados.",
            "balanced": "A mesa deve ficar neutra: o macro não entrega roteiro direcional limpo, então suporte, resistência e qualidade de cotação pesam mais que narrativa.",
            "risk_sensitive": "A mesa deve ser seletiva: pressão de volatilidade exige confirmação mais limpa e tamanho inicial menor.",
            "defensive": "A mesa deve ser defensiva: a pressão de volatilidade justifica planejar hedges e saídas antes de o spot alcançar a parede de liquidez ativa.",
        },
        "vol_bullet": "Proxy de volatilidade: BTC DVOL {btc_dvol} ({btc_dvol_change} 24h), ETH DVOL {eth_dvol} ({eth_dvol_change} 24h).",
        "perp_bullet": "Impulso perpétuo: BTC {btc_change} 24h, ETH {eth_change} 24h; funding BTC {btc_funding}, ETH {eth_funding}.",
        "action_bullet": "Macro é filtro de qualidade de execução; ajusta disciplina de entrada e urgência de hedge, não o sinal central da estratégia.",
        "methodology": "O contexto macro usa índice de volatilidade e ticker perpétuo Deribit quando disponíveis; se o feed externo falhar, volta para estrutura opções/spot para não bloquear a publicação.",
        "citation_label": "Dados Deribit de volatilidade e perpétuos",
    },
}


def _clamp(value: float, lower: float = 0.0, upper: float = 100.0) -> float:
    return max(lower, min(upper, value))


def _parse_float(raw: Any) -> float | None:
    try:
        if raw is None or raw == "":
            return None
        return float(raw)
    except (TypeError, ValueError):
        return None


def _fmt_money(value: float | None) -> str:
    if value is None:
        return "n/a"
    if abs(value) >= 1000:
        return f"${value:,.0f}"
    return f"${value:,.2f}"


def _fmt_pct(value: float | None, digits: int = 1) -> str:
    if value is None:
        return "n/a"
    return f"{value:+.{digits}f}%"


def _fmt_plain_pct(value: float | None, digits: int = 1) -> str:
    if value is None:
        return "n/a"
    return f"{value:.{digits}f}%"


def _normalize_iv(value: float | None) -> float | None:
    if value is None:
        return None
    return value * 100.0 if abs(value) <= 3.0 else value


def _forecast_realized_vol(candles: list[CandlePoint], lookback: int = 14) -> float | None:
    closes = [item.close for item in candles if item.close > 0]
    if len(closes) < lookback + 1:
        return None
    returns = [math.log(right / left) for left, right in zip(closes[-lookback - 1 : -1], closes[-lookback:])]
    if len(returns) < 2:
        return None
    return statistics.stdev(returns) * math.sqrt(365.0) * 100.0


def _pct_change(current: float, previous: float | None) -> float | None:
    if previous in (None, 0):
        return None
    return ((current / previous) - 1.0) * 100.0


def _front_expiry_share(rows: list[Any], as_of: date) -> float | None:
    total_oi = 0.0
    front_oi = 0.0
    for row in rows:
        oi = _parse_float(getattr(row, "open_interest", None)) or 0.0
        if oi <= 0:
            continue
        total_oi += oi
        expiry = str(getattr(row, "expiry", "") or "")
        try:
            expiry_date = datetime.strptime(expiry, "%Y-%m-%d").date()
        except ValueError:
            continue
        if 0 <= (expiry_date - as_of).days <= 7:
            front_oi += oi
    if total_oi <= 0:
        return None
    return front_oi / total_oi * 100.0


def _put_call_ratio(rows: list[Any]) -> float | None:
    call_oi = 0.0
    put_oi = 0.0
    for row in rows:
        oi = _parse_float(getattr(row, "open_interest", None)) or 0.0
        if oi <= 0:
            continue
        if getattr(row, "type", "") == "P":
            put_oi += oi
        elif getattr(row, "type", "") == "C":
            call_oi += oi
    if call_oi <= 0:
        return None
    return put_oi / call_oi


def _liquidity_walls(rows: list[Any], spot: float | None) -> list[LiquidityWall]:
    if spot is None:
        return []

    put_candidates: dict[float, LiquidityWall] = {}
    call_candidates: dict[float, LiquidityWall] = {}
    for row in rows:
        strike = _parse_float(getattr(row, "strike", None))
        oi = _parse_float(getattr(row, "open_interest", None)) or 0.0
        if strike is None or oi <= 0:
            continue
        volume_24h = _parse_float(getattr(row, "volume_24h", None))
        option_type = str(getattr(row, "type", "") or "")
        if option_type == "P" and strike <= spot:
            current = put_candidates.get(strike)
            if current is None or oi > current.open_interest:
                put_candidates[strike] = LiquidityWall(strike=strike, option_type="P", open_interest=oi, volume_24h=volume_24h)
        elif option_type == "C" and strike >= spot:
            current = call_candidates.get(strike)
            if current is None or oi > current.open_interest:
                call_candidates[strike] = LiquidityWall(strike=strike, option_type="C", open_interest=oi, volume_24h=volume_24h)

    puts = sorted(put_candidates.values(), key=lambda item: item.open_interest, reverse=True)[:3]
    calls = sorted(call_candidates.values(), key=lambda item: item.open_interest, reverse=True)[:3]
    return sorted(puts + calls, key=lambda item: item.strike)


def _technical_levels(candles: list[CandlePoint]) -> tuple[float | None, float | None]:
    if not candles:
        return None, None
    window = candles[-20:] if len(candles) >= 20 else candles
    return min(item.low for item in window), max(item.high for item in window)


def _nearest_wall(walls: list[LiquidityWall], spot: float | None, option_type: str) -> LiquidityWall | None:
    if spot is None:
        return None
    candidates = [wall for wall in walls if wall.option_type == option_type]
    if not candidates:
        return None
    return min(candidates, key=lambda wall: abs(wall.strike - spot))


def _liquidity_score(row: Any) -> float:
    spread_pct = _parse_float(getattr(row, "spread_pct", None))
    source_count = int(getattr(row, "source_count", 0) or 0)
    volume_24h = _parse_float(getattr(row, "volume_24h", None)) or 0.0
    open_interest = _parse_float(getattr(row, "open_interest", None)) or 0.0
    stale_penalty = 35.0 if getattr(row, "stale", False) else 0.0
    spread_penalty = min((spread_pct or 0.25) * 180.0, 55.0)
    source_bonus = min(source_count * 8.0, 20.0)
    activity_bonus = 0.0
    if volume_24h > 0 and open_interest > 0:
        activity_bonus = min((volume_24h / open_interest) * 35.0, 18.0)
    return _clamp(70.0 - spread_penalty - stale_penalty + source_bonus + activity_bonus)


def _premium_pct(row: Any, spot: float | None) -> float | None:
    if spot in (None, 0):
        return None
    premium = _parse_float(getattr(row, "ask", None)) or _parse_float(getattr(row, "mark", None)) or _parse_float(getattr(row, "last", None))
    if premium is None:
        return None
    return premium / spot * 100.0


def _candidate_expiry(rows: list[Any], target_date: date) -> str | None:
    expiries: list[date] = []
    for row in rows:
        expiry = str(getattr(row, "expiry", "") or "")
        try:
            expiry_date = datetime.strptime(expiry, "%Y-%m-%d").date()
        except ValueError:
            continue
        if expiry_date >= target_date:
            expiries.append(expiry_date)
    if not expiries:
        return None
    return min(expiries).isoformat()


def _select_protection_leg(rows: list[Any], spot: float | None, target_date: date, horizon_label: str) -> ProtectionLeg:
    expiry = _candidate_expiry(rows, target_date)
    if expiry is None or spot is None:
        return ProtectionLeg(
            horizon_label=horizon_label,
            target_date=target_date,
            expiry="n/a",
            strike=None,
            option_type="P",
            premium_pct=None,
            spread_pct=None,
            open_interest=None,
            volume_24h=None,
            liquidity_score=0.0,
            note="No eligible expiry was available in the current snapshot.",
        )

    strike_ceiling = spot * 0.97
    puts = [
        row
        for row in rows
        if getattr(row, "type", "") == "P"
        and str(getattr(row, "expiry", "") or "") == expiry
        and (_parse_float(getattr(row, "strike", None)) or 0.0) <= strike_ceiling
    ]
    if not puts:
        puts = [
            row
            for row in rows
            if getattr(row, "type", "") == "P" and str(getattr(row, "expiry", "") or "") == expiry
        ]

    if not puts:
        return ProtectionLeg(
            horizon_label=horizon_label,
            target_date=target_date,
            expiry=expiry,
            strike=None,
            option_type="P",
            premium_pct=None,
            spread_pct=None,
            open_interest=None,
            volume_24h=None,
            liquidity_score=0.0,
            note="No protective put was visible for the selected expiry.",
        )

    def score(row: Any) -> tuple[float, float, float]:
        strike = _parse_float(getattr(row, "strike", None)) or 0.0
        distance_penalty = abs((strike / spot) - 0.97) * 100.0 if spot else 99.0
        return (_liquidity_score(row), -distance_penalty, _parse_float(getattr(row, "open_interest", None)) or 0.0)

    selected = max(puts, key=score)
    strike = _parse_float(getattr(selected, "strike", None))
    spread_pct = _parse_float(getattr(selected, "spread_pct", None))
    liquidity = _liquidity_score(selected)
    note = "Tradable protection candidate" if liquidity >= 55 else "Use limit execution; liquidity is thin."
    return ProtectionLeg(
        horizon_label=horizon_label,
        target_date=target_date,
        expiry=expiry,
        strike=strike,
        option_type="P",
        premium_pct=_premium_pct(selected, spot),
        spread_pct=spread_pct * 100.0 if spread_pct is not None else None,
        open_interest=_parse_float(getattr(selected, "open_interest", None)),
        volume_24h=_parse_float(getattr(selected, "volume_24h", None)),
        liquidity_score=liquidity,
        note=note,
    )


def _tail_risk_score(
    atm_iv: float | None,
    forecast_rv: float | None,
    day_change_pct: float | None,
    week_change_pct: float | None,
    front_expiry_share: float | None,
    put_call_ratio: float | None,
) -> float:
    score = 35.0
    if forecast_rv is not None and atm_iv is not None:
        score += max(forecast_rv - atm_iv, 0.0) * 0.65
        score += max(atm_iv - 45.0, 0.0) * 0.25
    if day_change_pct is not None:
        score += max(-day_change_pct, 0.0) * 4.0
    if week_change_pct is not None:
        score += max(-week_change_pct, 0.0) * 1.8
    if front_expiry_share is not None:
        score += max(front_expiry_share - 25.0, 0.0) * 0.45
    if put_call_ratio is not None:
        score += max(put_call_ratio - 0.9, 0.0) * 12.0
    return _clamp(score)


def _protection_stance(iv_rv_spread: float | None, tail_risk_score: float) -> str:
    if iv_rv_spread is not None and iv_rv_spread <= -5.0:
        return "Protection screens cheap versus forecast realized volatility."
    if tail_risk_score >= 70.0:
        return "Tail risk is elevated; protection is more effective when established before a disorderly move than when pursued afterward."
    if iv_rv_spread is not None and iv_rv_spread >= 12.0:
        return "Protection is expensive; only liquid strikes deserve premium."
    return "Protection is fairly priced; focus on liquidity and exit quality."


def _mean_optional(values: list[float | None]) -> float | None:
    clean = [value for value in values if value is not None]
    if not clean:
        return None
    return statistics.mean(clean)


def _normalize_vol_index(value: float | None) -> float | None:
    if value is None:
        return None
    return value * 100.0 if abs(value) <= 3.0 else value


def _normalize_funding_pct(value: float | None) -> float | None:
    if value is None:
        return None
    return value * 100.0 if abs(value) <= 1.0 else value


def _macro_cache_path(data_root: Path, as_of: date) -> Path:
    return data_root / "content_assets" / "daily-protection" / f"{as_of.isoformat()}-macro-context.json"


def _macro_context_payload(context: MacroContext) -> dict[str, Any]:
    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "regime": context.regime,
        "score": context.score,
        "source_status": context.source_status,
        "source_detail": context.source_detail,
        "btc_dvol": context.btc_dvol,
        "eth_dvol": context.eth_dvol,
        "btc_dvol_change_24h": context.btc_dvol_change_24h,
        "eth_dvol_change_24h": context.eth_dvol_change_24h,
        "btc_perp_change_24h": context.btc_perp_change_24h,
        "eth_perp_change_24h": context.eth_perp_change_24h,
        "btc_funding_8h": context.btc_funding_8h,
        "eth_funding_8h": context.eth_funding_8h,
        "drivers": context.drivers,
    }


def _macro_context_from_payload(payload: dict[str, Any], source_status: str) -> MacroContext | None:
    regime = str(payload.get("regime") or "")
    if regime not in {"supportive", "balanced", "risk_sensitive", "defensive"}:
        return None
    return MacroContext(
        regime=regime,
        score=_clamp(_parse_float(payload.get("score")) or 50.0),
        source_status=source_status,
        source_detail=str(payload.get("source_detail") or "Deribit macro cache"),
        btc_dvol=_parse_float(payload.get("btc_dvol")),
        eth_dvol=_parse_float(payload.get("eth_dvol")),
        btc_dvol_change_24h=_parse_float(payload.get("btc_dvol_change_24h")),
        eth_dvol_change_24h=_parse_float(payload.get("eth_dvol_change_24h")),
        btc_perp_change_24h=_parse_float(payload.get("btc_perp_change_24h")),
        eth_perp_change_24h=_parse_float(payload.get("eth_perp_change_24h")),
        btc_funding_8h=_parse_float(payload.get("btc_funding_8h")),
        eth_funding_8h=_parse_float(payload.get("eth_funding_8h")),
        drivers=[str(item) for item in payload.get("drivers", []) if item],
    )


def _load_macro_context_cache(data_root: Path, as_of: date) -> MacroContext | None:
    path = _macro_cache_path(data_root, as_of)
    if not path.exists():
        return None
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
        generated_raw = str(payload.get("generated_at") or "")
        generated_at = datetime.fromisoformat(generated_raw)
        if generated_at.tzinfo is None:
            generated_at = generated_at.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) - generated_at > timedelta(hours=DERIBIT_MACRO_CACHE_HOURS):
            return None
        return _macro_context_from_payload(payload, MACRO_SOURCE_CACHED_DERIBIT)
    except Exception:
        return None


def _write_macro_context_cache(data_root: Path, as_of: date, context: MacroContext) -> None:
    path = _macro_cache_path(data_root, as_of)
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(_macro_context_payload(context), ensure_ascii=False, indent=2), encoding="utf-8")
    except Exception:
        pass


def _external_research_cache_path(data_root: Path, as_of: date) -> Path:
    return data_root / "content_assets" / "daily-protection" / f"{as_of.isoformat()}-external-research.json"


def _signal_payload(signal: ExternalResearchSignal) -> dict[str, Any]:
    return {
        "source": signal.source,
        "title": signal.title,
        "url": signal.url,
        "published_at": signal.published_at,
        "category": signal.category,
    }


def _signal_from_payload(payload: dict[str, Any]) -> ExternalResearchSignal | None:
    title = str(payload.get("title") or "").strip()
    url = str(payload.get("url") or "").strip()
    if not title or not url:
        return None
    return ExternalResearchSignal(
        source=str(payload.get("source") or "Public source").strip(),
        title=title,
        url=url,
        published_at=str(payload.get("published_at") or "").strip() or None,
        category=str(payload.get("category") or "macro").strip(),
    )


def _load_external_research_cache(data_root: Path, as_of: date) -> list[ExternalResearchSignal] | None:
    path = _external_research_cache_path(data_root, as_of)
    if not path.exists():
        return None
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
        generated_at = datetime.fromisoformat(str(payload.get("generated_at") or ""))
        if generated_at.tzinfo is None:
            generated_at = generated_at.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) - generated_at > timedelta(hours=max(settings.PUBLIC_RESEARCH_NEWS_CACHE_HOURS, 1)):
            return None
        rows = payload.get("signals") if isinstance(payload.get("signals"), list) else []
        return [signal for item in rows if isinstance(item, dict) and (signal := _signal_from_payload(item))]
    except Exception:
        return None


def _write_external_research_cache(data_root: Path, as_of: date, signals: list[ExternalResearchSignal]) -> None:
    path = _external_research_cache_path(data_root, as_of)
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(
            json.dumps(
                {
                    "generated_at": datetime.now(timezone.utc).isoformat(),
                    "signals": [_signal_payload(signal) for signal in signals],
                },
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf-8",
        )
    except Exception:
        pass


def _clean_external_text(value: str | None, max_chars: int = 220) -> str:
    normalized = html.unescape(re.sub(r"\s+", " ", (value or "").strip()))
    if len(normalized) <= max_chars:
        return normalized
    clipped = normalized[:max_chars].rsplit(" ", 1)[0].strip()
    return clipped.rstrip(".,;:") + "."


def _child_text(element: ElementTree.Element, *names: str) -> str:
    normalized_names = {name.lower() for name in names}
    for child in list(element):
        tag = child.tag.rsplit("}", 1)[-1].lower()
        if tag in normalized_names:
            return _clean_external_text(child.text)
    return ""


def _child_attr(element: ElementTree.Element, name: str, attr: str) -> str:
    normalized_name = name.lower()
    for child in list(element):
        tag = child.tag.rsplit("}", 1)[-1].lower()
        if tag == normalized_name:
            return _clean_external_text(child.attrib.get(attr))
    return ""


def _parse_external_datetime(value: str) -> str | None:
    raw = (value or "").strip()
    if not raw:
        return None
    try:
        parsed = parsedate_to_datetime(raw)
    except Exception:
        try:
            parsed = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        except Exception:
            return raw[:40]
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc).isoformat()


def _signal_category(title: str, source: str, default: str) -> str:
    text = f"{title} {source}".lower()
    if any(term in text for term in ("sec", "regulat", "policy", "election", "treasury", "fed")):
        return "policy"
    if any(term in text for term in ("flow", "etf", "fund", "liquidity", "capital")):
        return "capital"
    if any(term in text for term in ("option", "volatility", "iv", "deribit", "cme")):
        return "technical"
    if "youtube" in text:
        return "youtube"
    if "x.com" in text or "twitter" in text:
        return "x"
    return default


def _signal_is_relevant(signal: ExternalResearchSignal) -> bool:
    text = f"{signal.title} {signal.source}".lower()
    return any(keyword in text for keyword in PUBLIC_RESEARCH_KEYWORDS)


def _dedupe_signals(signals: list[ExternalResearchSignal]) -> list[ExternalResearchSignal]:
    seen: set[str] = set()
    deduped: list[ExternalResearchSignal] = []
    for signal in signals:
        key = (signal.url or signal.title).strip().lower()
        if not key or key in seen:
            continue
        seen.add(key)
        deduped.append(signal)
    return deduped


def _parse_rss_signals(feed_label: str, raw_xml: str, default_category: str) -> list[ExternalResearchSignal]:
    root = ElementTree.fromstring(raw_xml)
    entries = [item for item in root.iter() if item.tag.rsplit("}", 1)[-1].lower() in {"item", "entry"}]
    fetched_at = datetime.now(timezone.utc)
    signals: list[ExternalResearchSignal] = []
    for entry in entries[:12]:
        title = _child_text(entry, "title")
        link = _child_text(entry, "link") or _child_attr(entry, "link", "href")
        source = _child_text(entry, "source") or feed_label
        published = _parse_external_datetime(_child_text(entry, "pubDate", "published", "updated"))
        if not title or not link or not _external_timestamp_is_valid(published, fetched_at):
            continue
        signal = ExternalResearchSignal(
            source=source,
            title=title,
            url=link,
            published_at=published,
            category=_signal_category(title, source, default_category),
        )
        if _signal_is_relevant(signal):
            signals.append(signal)
    return signals


def _external_timestamp_is_valid(value: str | None, fetched_at: datetime) -> bool:
    """Reject malformed or future feed dates before they reach report caches."""
    if not value:
        return True
    try:
        parsed = datetime.fromisoformat(value)
    except ValueError:
        return False
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc) <= fetched_at


async def _fetch_rss_signals(
    client: httpx.AsyncClient,
    feed_label: str,
    url: str,
    default_category: str = "macro",
) -> list[ExternalResearchSignal]:
    try:
        response = await client.get(url)
        response.raise_for_status()
        return _parse_rss_signals(feed_label, response.text, default_category)
    except Exception:
        return []


def _youtube_feed_specs() -> list[tuple[str, str]]:
    specs: list[tuple[str, str]] = []
    for raw_item in (settings.PUBLIC_RESEARCH_YOUTUBE_CHANNEL_IDS or "").split(","):
        item = raw_item.strip()
        if not item:
            continue
        if ":" in item:
            label, channel_id = [part.strip() for part in item.split(":", 1)]
        else:
            label, channel_id = "YouTube", item
        if channel_id:
            specs.append((label or "YouTube", f"https://www.youtube.com/feeds/videos.xml?channel_id={quote_plus(channel_id)}"))
    return specs


def _extra_rss_feed_specs() -> list[tuple[str, str]]:
    specs: list[tuple[str, str]] = []
    for raw_item in (settings.PUBLIC_RESEARCH_EXTRA_RSS_FEEDS or "").split(";"):
        item = raw_item.strip()
        if not item:
            continue
        if "|" in item:
            label, url = [part.strip() for part in item.split("|", 1)]
        else:
            label, url = "Public RSS", item
        if url.startswith("http"):
            specs.append((label or "Public RSS", url))
    return specs


async def _fetch_x_handle_signals(client: httpx.AsyncClient, handle: str) -> list[ExternalResearchSignal]:
    bearer = (settings.PUBLIC_RESEARCH_X_BEARER_TOKEN or "").strip()
    clean_handle = handle.strip().lstrip("@")
    if not bearer or not clean_handle:
        return []
    query = f"from:{clean_handle} (bitcoin OR btc OR ethereum OR eth OR crypto OR ETF OR options OR volatility) -is:retweet"
    try:
        response = await client.get(
            "https://api.x.com/2/tweets/search/recent",
            params={
                "query": query,
                "max_results": "10",
                "tweet.fields": "created_at",
            },
            headers={"Authorization": f"Bearer {bearer}"},
        )
        response.raise_for_status()
        payload = response.json()
    except Exception:
        return []

    signals: list[ExternalResearchSignal] = []
    for row in payload.get("data") or []:
        text = _clean_external_text(str(row.get("text") or ""))
        tweet_id = str(row.get("id") or "").strip()
        if not text or not tweet_id:
            continue
        signal = ExternalResearchSignal(
            source=f"X @{clean_handle}",
            title=text,
            url=f"https://x.com/{clean_handle}/status/{tweet_id}",
            published_at=str(row.get("created_at") or "") or None,
            category="x",
        )
        if _signal_is_relevant(signal):
            signals.append(signal)
    return signals


async def _fetch_external_research_signals(
    as_of: date,
    data_root: Path,
    sample: bool = False,
) -> list[ExternalResearchSignal]:
    if sample or not settings.PUBLIC_RESEARCH_NEWS_ENABLED:
        return []
    cached = _load_external_research_cache(data_root, as_of)
    if cached is not None:
        return cached[: _research_news_limit()]

    timeout = max(settings.PUBLIC_RESEARCH_NEWS_TIMEOUT_SECONDS, 3)
    async with httpx.AsyncClient(timeout=timeout, headers={"User-Agent": "OIOption-ResearchSources/1.0"}) as client:
        tasks = [
            _fetch_rss_signals(client, label, url, "macro")
            for label, url in DEFAULT_PUBLIC_RESEARCH_RSS_FEEDS
        ]
        tasks.extend(_fetch_rss_signals(client, label, url, "macro") for label, url in _extra_rss_feed_specs())
        tasks.extend(_fetch_rss_signals(client, label, url, "youtube") for label, url in _youtube_feed_specs())
        tasks.extend(
            _fetch_x_handle_signals(client, handle)
            for handle in (settings.PUBLIC_RESEARCH_X_HANDLES or "").split(",")
            if handle.strip()
        )
        results = await asyncio.gather(*tasks, return_exceptions=True)

    signals: list[ExternalResearchSignal] = []
    for result in results:
        if isinstance(result, Exception):
            continue
        signals.extend(result)
    signals = _dedupe_signals(signals)[: _research_news_limit()]
    _write_external_research_cache(data_root, as_of, signals)
    return signals


async def _deribit_public_get(client: httpx.AsyncClient, method: str, params: dict[str, Any]) -> Any:
    response = await client.get(f"{DERIBIT_PUBLIC_API_BASE}/{method}", params=params)
    response.raise_for_status()
    payload = response.json()
    if payload.get("error"):
        raise RuntimeError(f"Deribit {method} error: {payload['error']}")
    return payload.get("result")


def _extract_vol_points(result: Any) -> list[tuple[int, float]]:
    rows = result.get("data") if isinstance(result, dict) else result
    points: list[tuple[int, float]] = []
    if not isinstance(rows, list):
        return points
    for row in rows:
        if isinstance(row, dict):
            ts = int(row.get("timestamp") or row.get("time") or 0)
            close = _normalize_vol_index(_parse_float(row.get("close") or row.get("c")))
        elif isinstance(row, list) and len(row) >= 5:
            ts = int(row[0] or 0)
            close = _normalize_vol_index(_parse_float(row[4]))
        else:
            continue
        if ts > 0 and close is not None:
            points.append((ts, close))
    return sorted(points, key=lambda item: item[0])


async def _fetch_deribit_dvol(client: httpx.AsyncClient, currency: str) -> tuple[float | None, float | None]:
    end = datetime.now(timezone.utc)
    start = end - timedelta(hours=30)
    result = await _deribit_public_get(
        client,
        "get_volatility_index_data",
        {
            "currency": currency.upper(),
            "start_timestamp": int(start.timestamp() * 1000),
            "end_timestamp": int(end.timestamp() * 1000),
            "resolution": "3600",
        },
    )
    points = _extract_vol_points(result)
    if not points:
        return None, None
    latest_ts, latest = points[-1]
    comparison = points[0][1]
    cutoff = latest_ts - int(timedelta(hours=24).total_seconds() * 1000)
    for ts, close in reversed(points):
        if ts <= cutoff:
            comparison = close
            break
    return latest, latest - comparison


async def _fetch_deribit_perp_summary(client: httpx.AsyncClient, currency: str) -> tuple[float | None, float | None]:
    result = await _deribit_public_get(
        client,
        "ticker",
        {"instrument_name": f"{currency.upper()}-PERPETUAL"},
    )
    if not isinstance(result, dict):
        return None, None
    stats = result.get("stats") if isinstance(result.get("stats"), dict) else {}
    price_change = _parse_float(stats.get("price_change")) or _parse_float(result.get("price_change"))
    funding = _normalize_funding_pct(
        _parse_float(result.get("funding_8h"))
        if result.get("funding_8h") is not None
        else _parse_float(result.get("current_funding"))
    )
    return price_change, funding


def _classify_macro_regime(score: float) -> str:
    if score >= 68.0:
        return "defensive"
    if score >= 56.0:
        return "risk_sensitive"
    if score <= 42.0:
        return "supportive"
    return "balanced"


def _build_macro_drivers(context: MacroContext) -> list[str]:
    drivers: list[str] = []
    avg_dvol = _mean_optional([context.btc_dvol, context.eth_dvol])
    avg_dvol_change = _mean_optional([context.btc_dvol_change_24h, context.eth_dvol_change_24h])
    avg_perp_change = _mean_optional([context.btc_perp_change_24h, context.eth_perp_change_24h])
    if avg_dvol is not None:
        drivers.append(f"Average BTC/ETH volatility proxy is {avg_dvol:.1f}.")
    if avg_dvol_change is not None:
        drivers.append(f"Average volatility proxy changed {avg_dvol_change:+.1f} points over 24h.")
    if avg_perp_change is not None:
        drivers.append(f"Average perpetual 24h impulse is {avg_perp_change:+.1f}%.")
    return drivers


def _live_macro_context(
    *,
    btc_dvol: float | None,
    eth_dvol: float | None,
    btc_dvol_change_24h: float | None,
    eth_dvol_change_24h: float | None,
    btc_perp_change_24h: float | None,
    eth_perp_change_24h: float | None,
    btc_funding_8h: float | None,
    eth_funding_8h: float | None,
    snapshots: list[ProtectionSnapshot],
) -> MacroContext:
    avg_dvol = _mean_optional([btc_dvol, eth_dvol])
    avg_dvol_change = _mean_optional([btc_dvol_change_24h, eth_dvol_change_24h])
    avg_perp_change = _mean_optional([btc_perp_change_24h, eth_perp_change_24h])
    avg_funding_abs = _mean_optional([abs(value) for value in [btc_funding_8h, eth_funding_8h] if value is not None])
    avg_tail_risk = statistics.mean(item.tail_risk_score for item in snapshots)

    score = 45.0 + (avg_tail_risk - 50.0) * 0.20
    if avg_dvol is not None:
        score += (avg_dvol - 45.0) * 0.65
    if avg_dvol_change is not None:
        score += max(avg_dvol_change, 0.0) * 1.8
        score -= max(-avg_dvol_change, 0.0) * 0.5
    if avg_perp_change is not None:
        score += max(-avg_perp_change, 0.0) * 3.5
        score -= min(max(avg_perp_change, 0.0) * 1.2, 7.0)
    if avg_funding_abs is not None:
        score += min(avg_funding_abs * 45.0, 6.0)

    context = MacroContext(
        regime=_classify_macro_regime(_clamp(score)),
        score=_clamp(score),
        source_status=MACRO_SOURCE_LIVE_DERIBIT,
        source_detail="Deribit volatility-index and perpetual-ticker data",
        btc_dvol=btc_dvol,
        eth_dvol=eth_dvol,
        btc_dvol_change_24h=btc_dvol_change_24h,
        eth_dvol_change_24h=eth_dvol_change_24h,
        btc_perp_change_24h=btc_perp_change_24h,
        eth_perp_change_24h=eth_perp_change_24h,
        btc_funding_8h=btc_funding_8h,
        eth_funding_8h=eth_funding_8h,
    )
    context.drivers = _build_macro_drivers(context)
    return context


def _fallback_macro_context(snapshots: list[ProtectionSnapshot], source_status: str = MACRO_SOURCE_FALLBACK) -> MacroContext:
    avg_tail_risk = statistics.mean(item.tail_risk_score for item in snapshots)
    avg_iv_spread = _mean_optional([item.iv_rv_spread for item in snapshots]) or 0.0
    avg_day_change = _mean_optional([item.day_change_pct for item in snapshots]) or 0.0
    score = 48.0 + (avg_tail_risk - 50.0) * 0.45 + max(avg_iv_spread - 8.0, 0.0) * 0.8 + max(-avg_day_change, 0.0) * 3.0
    context = MacroContext(
        regime=_classify_macro_regime(_clamp(score)),
        score=_clamp(score),
        source_status=source_status,
        source_detail="Options and spot market-structure proxy",
        drivers=[
            f"Average options risk score is {avg_tail_risk:.1f}/100.",
            f"Average IV-RV spread is {avg_iv_spread:+.1f}%.",
            f"Average 24h spot change is {avg_day_change:+.1f}%.",
        ],
    )
    return context


async def _fetch_live_macro_context(snapshots: list[ProtectionSnapshot]) -> MacroContext:
    async with httpx.AsyncClient(timeout=12.0, headers={"User-Agent": "OIOption-DailyMacro/1.0"}) as client:
        btc_dvol_result, eth_dvol_result, btc_perp_result, eth_perp_result = await asyncio.gather(
            _fetch_deribit_dvol(client, "BTC"),
            _fetch_deribit_dvol(client, "ETH"),
            _fetch_deribit_perp_summary(client, "BTC"),
            _fetch_deribit_perp_summary(client, "ETH"),
            return_exceptions=True,
        )

    btc_dvol, btc_dvol_change = (None, None) if isinstance(btc_dvol_result, Exception) else btc_dvol_result
    eth_dvol, eth_dvol_change = (None, None) if isinstance(eth_dvol_result, Exception) else eth_dvol_result
    btc_perp_change, btc_funding = (None, None) if isinstance(btc_perp_result, Exception) else btc_perp_result
    eth_perp_change, eth_funding = (None, None) if isinstance(eth_perp_result, Exception) else eth_perp_result

    if not any(
        value is not None
        for value in [
            btc_dvol,
            eth_dvol,
            btc_perp_change,
            eth_perp_change,
            btc_funding,
            eth_funding,
        ]
    ):
        raise RuntimeError("Deribit macro feed returned no usable data")

    return _live_macro_context(
        btc_dvol=btc_dvol,
        eth_dvol=eth_dvol,
        btc_dvol_change_24h=btc_dvol_change,
        eth_dvol_change_24h=eth_dvol_change,
        btc_perp_change_24h=btc_perp_change,
        eth_perp_change_24h=eth_perp_change,
        btc_funding_8h=btc_funding,
        eth_funding_8h=eth_funding,
        snapshots=snapshots,
    )


async def _build_macro_context(
    snapshots: list[ProtectionSnapshot],
    as_of: date,
    data_root: Path,
    sample: bool = False,
) -> MacroContext:
    if sample:
        return _fallback_macro_context(snapshots, source_status=MACRO_SOURCE_SAMPLE)
    external_signals = await _fetch_external_research_signals(as_of=as_of, data_root=data_root, sample=sample)
    try:
        context = await _fetch_live_macro_context(snapshots)
    except Exception:
        cached = _load_macro_context_cache(data_root, as_of)
        if cached is not None:
            cached.external_signals = external_signals
            return cached
        fallback = _fallback_macro_context(snapshots)
        fallback.external_signals = external_signals
        return fallback
    context.external_signals = external_signals
    _write_macro_context_cache(data_root, as_of, context)
    return context


async def _build_symbol_snapshot(underlying: str, as_of: date, sample: bool = False) -> ProtectionSnapshot:
    if sample:
        return _sample_snapshot(underlying, as_of)

    async with httpx.AsyncClient(timeout=15.0, headers={"User-Agent": "OIOption-DailyProtection/1.0"}) as client:
        snapshot, candles = await asyncio.gather(
            market_service.get_snapshot(underlying=underlying, limit=1500),
            fetch_daily_candles(client, underlying=underlying, limit=90),
        )

    rows = list(getattr(snapshot, "rows", []) or [])
    summary = getattr(snapshot, "summary", None)
    spot = _parse_float(getattr(summary, "reference_underlying_price", None))
    if spot is None and candles:
        spot = candles[-1].close
    atm_iv = _normalize_iv(_parse_float(getattr(summary, "atm_iv", None)))
    forecast_rv = _forecast_realized_vol(candles)
    iv_rv_spread = (atm_iv - forecast_rv) if atm_iv is not None and forecast_rv is not None else None
    last_close = candles[-1].close if candles else None
    day_change_pct = _pct_change(last_close, candles[-2].close if len(candles) >= 2 else None) if last_close else None
    week_change_pct = _pct_change(last_close, candles[-8].close if len(candles) >= 8 else None) if last_close else None
    month_change_pct = _pct_change(last_close, candles[-31].close if len(candles) >= 31 else None) if last_close else None
    closes = [candle.close for candle in candles if candle.close > 0]
    sma20 = statistics.mean(closes[-20:]) if closes else None
    sma50 = statistics.mean(closes[-50:]) if closes else None
    front_share = _front_expiry_share(rows, as_of)
    pcr = _put_call_ratio(rows)
    tail_score = _tail_risk_score(atm_iv, forecast_rv, day_change_pct, week_change_pct, front_share, pcr)
    support_level, resistance_level = _technical_levels(candles)
    walls = _liquidity_walls(rows, spot)
    legs = [
        _select_protection_leg(rows, spot, as_of + timedelta(days=offset), f"D+{offset}")
        for offset in range(1, 4)
    ]
    return ProtectionSnapshot(
        underlying=underlying.upper(),
        spot=spot,
        atm_iv=atm_iv,
        forecast_rv=forecast_rv,
        iv_rv_spread=iv_rv_spread,
        day_change_pct=day_change_pct,
        week_change_pct=week_change_pct,
        front_expiry_share=front_share,
        put_call_ratio=pcr,
        tail_risk_score=tail_score,
        protection_stance=_protection_stance(iv_rv_spread, tail_score),
        support_level=support_level,
        resistance_level=resistance_level,
        liquidity_walls=walls,
        legs=legs,
        month_change_pct=month_change_pct,
        sma20=sma20,
        sma50=sma50,
    )


def _sample_snapshot(underlying: str, as_of: date) -> ProtectionSnapshot:
    if underlying.upper() == "BTC":
        spot = 95420.0
        atm_iv = 48.2
        forecast_rv = 41.7
        pcr = 0.94
        front = 31.0
        day = -1.2
        week = 2.6
        strikes = [92500.0, 92000.0, 91500.0]
        premiums = [0.74, 0.92, 1.08]
        support = 91800.0
        resistance = 98200.0
        walls = [
            LiquidityWall(strike=92000.0, option_type="P", open_interest=18_200_000, volume_24h=3_100_000),
            LiquidityWall(strike=95000.0, option_type="P", open_interest=13_600_000, volume_24h=2_400_000),
            LiquidityWall(strike=98000.0, option_type="C", open_interest=16_900_000, volume_24h=2_800_000),
            LiquidityWall(strike=100000.0, option_type="C", open_interest=24_500_000, volume_24h=4_700_000),
        ]
    else:
        spot = 3215.0
        atm_iv = 61.5
        forecast_rv = 66.4
        pcr = 1.08
        front = 37.5
        day = -2.4
        week = -4.1
        strikes = [3100.0, 3050.0, 3000.0]
        premiums = [1.12, 1.34, 1.56]
        support = 3040.0
        resistance = 3360.0
        walls = [
            LiquidityWall(strike=3000.0, option_type="P", open_interest=7_400_000, volume_24h=1_100_000),
            LiquidityWall(strike=3100.0, option_type="P", open_interest=5_900_000, volume_24h=980_000),
            LiquidityWall(strike=3400.0, option_type="C", open_interest=8_100_000, volume_24h=1_420_000),
            LiquidityWall(strike=3500.0, option_type="C", open_interest=9_800_000, volume_24h=1_650_000),
        ]
    iv_rv = atm_iv - forecast_rv
    score = _tail_risk_score(atm_iv, forecast_rv, day, week, front, pcr)
    legs = [
        ProtectionLeg(
            horizon_label=f"D+{index + 1}",
            target_date=as_of + timedelta(days=index + 1),
            expiry=(as_of + timedelta(days=index + 1)).isoformat(),
            strike=strikes[index],
            option_type="P",
            premium_pct=premiums[index],
            spread_pct=4.5 + index,
            open_interest=12_000_000 - index * 1_000_000,
            volume_24h=2_200_000 - index * 120_000,
            liquidity_score=72.0 - index * 5,
            note="Sample protection candidate.",
        )
        for index in range(3)
    ]
    return ProtectionSnapshot(
        underlying=underlying.upper(),
        spot=spot,
        atm_iv=atm_iv,
        forecast_rv=forecast_rv,
        iv_rv_spread=iv_rv,
        day_change_pct=day,
        week_change_pct=week,
        front_expiry_share=front,
        put_call_ratio=pcr,
        tail_risk_score=score,
        protection_stance=_protection_stance(iv_rv, score),
        support_level=support,
        resistance_level=resistance,
        liquidity_walls=walls,
        legs=legs,
        month_change_pct=0.0,
        sma20=spot,
        sma50=spot,
    )


def _bar(x: int, y: int, width: int, height: int, value: float | None, max_value: float, color: str) -> str:
    if value is None or max_value <= 0:
        return ""
    bar_h = max(3, min(height, int(height * value / max_value)))
    return f'<rect x="{x}" y="{y + height - bar_h}" width="{width}" height="{bar_h}" rx="8" fill="{color}"/>'


def _svg_text(text: str) -> str:
    return html.escape(text, quote=False)


def _template_for_date(as_of: date) -> dict[str, str]:
    return REPORT_TEMPLATES[as_of.toordinal() % len(REPORT_TEMPLATES)]


def _article_template_for_date(as_of: date, locale: SupportedContentLocale) -> dict[str, str]:
    return ARTICLE_TEMPLATES[locale][as_of.toordinal() % len(REPORT_TEMPLATES)]


def _article_copy(locale: SupportedContentLocale) -> dict[str, Any]:
    return ARTICLE_COPY[locale]


def _fmt_oi(value: float | None) -> str:
    if value is None:
        return "n/a"
    if abs(value) >= 1_000_000_000:
        return f"${value / 1_000_000_000:.1f}B"
    if abs(value) >= 1_000_000:
        return f"${value / 1_000_000:.1f}M"
    if abs(value) >= 1_000:
        return f"${value / 1_000:.1f}K"
    return f"${value:.0f}"


def render_protection_svg(report: DailyProtectionReport) -> str:
    btc = next(item for item in report.snapshots if item.underlying == "BTC")
    eth = next(item for item in report.snapshots if item.underlying == "ETH")
    template = _template_for_date(report.as_of)
    max_vol = max([value for item in report.snapshots for value in [item.atm_iv, item.forecast_rv] if value is not None] or [100.0])
    max_vol = max(max_vol * 1.15, 80.0)

    def panel(item: ProtectionSnapshot, x: int) -> str:
        wall_rows = []
        for index, wall in enumerate(item.liquidity_walls[:4]):
            y = 390 + index * 42
            wall_rows.append(
                f'<text x="{x + 28}" y="{y}" class="muted">{_svg_text("Put wall" if wall.option_type == "P" else "Call wall")}</text>'
                f'<text x="{x + 150}" y="{y}" class="body">{_fmt_money(wall.strike)}</text>'
                f'<text x="{x + 280}" y="{y}" class="body">{_fmt_oi(wall.open_interest)}</text>'
                f'<text x="{x + 405}" y="{y}" class="body">{_fmt_oi(wall.volume_24h)}</text>'
            )
        nearest_put = _nearest_wall(item.liquidity_walls, item.spot, "P")
        nearest_call = _nearest_wall(item.liquidity_walls, item.spot, "C")
        return f"""
        <g>
          <rect x="{x}" y="128" width="520" height="450" rx="28" fill="rgba(8,20,12,0.84)" stroke="rgba(104,214,139,0.22)"/>
          <text x="{x + 28}" y="176" class="symbol">{item.underlying}</text>
          <text x="{x + 156}" y="176" class="price">{_fmt_money(item.spot)}</text>
          <text x="{x + 28}" y="216" class="muted">ATM IV</text>
          <text x="{x + 28}" y="246" class="metric">{_fmt_plain_pct(item.atm_iv)}</text>
          <text x="{x + 170}" y="216" class="muted">Forecast RV</text>
          <text x="{x + 170}" y="246" class="metric">{_fmt_plain_pct(item.forecast_rv)}</text>
          <text x="{x + 335}" y="216" class="muted">IV-RV Spread</text>
          <text x="{x + 335}" y="246" class="metric">{_fmt_pct(item.iv_rv_spread)}</text>
          <text x="{x + 28}" y="292" class="muted">Market risk score</text>
          <rect x="{x + 28}" y="308" width="220" height="14" rx="7" fill="rgba(255,255,255,0.08)"/>
          <rect x="{x + 28}" y="308" width="{int(220 * item.tail_risk_score / 100)}" height="14" rx="7" fill="url(#riskGradient)"/>
          <text x="{x + 265}" y="322" class="body">{item.tail_risk_score:.0f}/100</text>
          <text x="{x + 28}" y="352" class="stance">Support {_fmt_money(item.support_level)} / resistance {_fmt_money(item.resistance_level)}</text>
          <text x="{x + 28}" y="374" class="header">Liquidity wall</text>
          <text x="{x + 150}" y="374" class="header">Strike</text>
          <text x="{x + 280}" y="374" class="header">Open interest</text>
          <text x="{x + 405}" y="374" class="header">Volume</text>
          {''.join(wall_rows)}
          <text x="{x + 28}" y="552" class="muted">Nearest put wall: {_fmt_money(nearest_put.strike if nearest_put else None)} / nearest call wall: {_fmt_money(nearest_call.strike if nearest_call else None)}</text>
        </g>
        """

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img" aria-label="OIOption crypto options protection monitor">
      <defs>
        <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="#06130c"/>
          <stop offset="58%" stop-color="#08100b"/>
          <stop offset="100%" stop-color="#101407"/>
        </linearGradient>
        <linearGradient id="riskGradient" x1="0" x2="1">
          <stop offset="0%" stop-color="#55d982"/>
          <stop offset="55%" stop-color="#f7c948"/>
          <stop offset="100%" stop-color="#ff6b6b"/>
        </linearGradient>
        <style>
          .title {{ font: 700 38px Inter, Arial, sans-serif; fill: #f4fff7; letter-spacing: -1.1px; }}
          .subtitle {{ font: 500 17px Inter, Arial, sans-serif; fill: #a9b9ad; }}
          .symbol {{ font: 800 34px Inter, Arial, sans-serif; fill: #f4fff7; }}
          .price {{ font: 700 27px Inter, Arial, sans-serif; fill: #69e394; }}
          .metric {{ font: 800 29px Inter, Arial, sans-serif; fill: #f4fff7; }}
          .muted {{ font: 500 14px Inter, Arial, sans-serif; fill: #91a395; }}
          .header {{ font: 700 12px Inter, Arial, sans-serif; fill: #69e394; text-transform: uppercase; }}
          .body {{ font: 650 15px Inter, Arial, sans-serif; fill: #e7f5ea; }}
          .stance {{ font: 600 14px Inter, Arial, sans-serif; fill: #d7e8da; }}
          .label {{ font: 700 15px Inter, Arial, sans-serif; fill: #e7f5ea; }}
        </style>
      </defs>
      <rect width="1200" height="675" fill="url(#bg)"/>
      <circle cx="1080" cy="90" r="190" fill="#225f35" opacity="0.22"/>
      <circle cx="120" cy="610" r="220" fill="#2f7d46" opacity="0.16"/>
      <text x="56" y="70" class="title">{_svg_text(template["chart_title"])}</text>
      <text x="56" y="104" class="subtitle">Current BTC / ETH options structure, support-resistance zones and visible liquidity walls. As of {report.as_of.isoformat()}.</text>
      <g>
        <rect x="760" y="42" width="360" height="74" rx="20" fill="rgba(255,255,255,0.045)" stroke="rgba(255,255,255,0.08)"/>
        <text x="786" y="73" class="muted">Market read</text>
        <text x="786" y="99" class="label">Structure first. Execution only after liquidity confirms.</text>
      </g>
      {panel(btc, 56)}
      {panel(eth, 624)}
      <g>
        <rect x="56" y="600" width="1088" height="42" rx="18" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)"/>
        <text x="84" y="626" class="muted">Vol bars:</text>
        {_bar(170, 610, 34, 22, btc.atm_iv, max_vol, "#69e394")}
        {_bar(212, 610, 34, 22, btc.forecast_rv, max_vol, "#f7c948")}
        <text x="260" y="626" class="body">BTC IV {_fmt_plain_pct(btc.atm_iv)} vs RV {_fmt_plain_pct(btc.forecast_rv)}</text>
        {_bar(555, 610, 34, 22, eth.atm_iv, max_vol, "#69e394")}
        {_bar(597, 610, 34, 22, eth.forecast_rv, max_vol, "#f7c948")}
        <text x="645" y="626" class="body">ETH IV {_fmt_plain_pct(eth.atm_iv)} vs RV {_fmt_plain_pct(eth.forecast_rv)}</text>
        <text x="955" y="626" class="muted">Source: live OIOption market stack</text>
      </g>
    </svg>"""
    return svg


def render_liquidity_wall_svg(report: DailyProtectionReport) -> str:
    template = _template_for_date(report.as_of)
    max_oi = max(
        [wall.open_interest for item in report.snapshots for wall in item.liquidity_walls if wall.open_interest > 0]
        or [1.0]
    )

    def wall_panel(item: ProtectionSnapshot, x: int) -> str:
        walls = item.liquidity_walls[:6]
        rows = []
        for index, wall in enumerate(walls):
            y = 178 + index * 54
            width = max(8, int(250 * wall.open_interest / max_oi))
            color = "#ef6f7a" if wall.option_type == "P" else "#5bd489"
            label = "Put wall" if wall.option_type == "P" else "Call wall"
            rows.append(
                f'<text x="{x + 28}" y="{y + 19}" class="muted">{_svg_text(label)}</text>'
                f'<text x="{x + 116}" y="{y + 19}" class="body">{_fmt_money(wall.strike)}</text>'
                f'<rect x="{x + 226}" y="{y}" width="{width}" height="24" rx="12" fill="{color}" opacity="0.82"/>'
                f'<text x="{x + 490}" y="{y + 19}" class="body" text-anchor="end">{_fmt_oi(wall.open_interest)}</text>'
            )
        if not rows:
            rows.append(f'<text x="{x + 28}" y="220" class="muted">No visible liquidity wall in current snapshot.</text>')
        return f"""
        <g>
          <rect x="{x}" y="126" width="520" height="420" rx="28" fill="rgba(8,20,12,0.84)" stroke="rgba(104,214,139,0.22)"/>
          <text x="{x + 28}" y="174" class="symbol">{item.underlying}</text>
          <text x="{x + 154}" y="174" class="price">{_fmt_money(item.spot)}</text>
          <text x="{x + 28}" y="214" class="header">Wall</text>
          <text x="{x + 116}" y="214" class="header">Strike</text>
          <text x="{x + 226}" y="214" class="header">Open interest size</text>
          <text x="{x + 490}" y="214" class="header" text-anchor="end">OI</text>
          <g transform="translate(0, 62)">{''.join(rows)}</g>
          <text x="{x + 28}" y="510" class="stance">Support {_fmt_money(item.support_level)} / resistance {_fmt_money(item.resistance_level)}</text>
        </g>
        """

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img" aria-label="OIOption BTC and ETH options liquidity wall map">
      <defs>
        <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="#07130d"/>
          <stop offset="60%" stop-color="#09120c"/>
          <stop offset="100%" stop-color="#141407"/>
        </linearGradient>
        <style>
          .title {{ font: 800 40px Inter, Arial, sans-serif; fill: #f4fff7; letter-spacing: -1.2px; }}
          .subtitle {{ font: 500 17px Inter, Arial, sans-serif; fill: #a9b9ad; }}
          .symbol {{ font: 800 34px Inter, Arial, sans-serif; fill: #f4fff7; }}
          .price {{ font: 700 27px Inter, Arial, sans-serif; fill: #69e394; }}
          .muted {{ font: 500 14px Inter, Arial, sans-serif; fill: #91a395; }}
          .header {{ font: 700 12px Inter, Arial, sans-serif; fill: #69e394; text-transform: uppercase; }}
          .body {{ font: 650 15px Inter, Arial, sans-serif; fill: #e7f5ea; }}
          .stance {{ font: 600 14px Inter, Arial, sans-serif; fill: #d7e8da; }}
          .legend {{ font: 650 14px Inter, Arial, sans-serif; fill: #d7e8da; }}
        </style>
      </defs>
      <rect width="1200" height="675" fill="url(#bg)"/>
      <circle cx="1040" cy="96" r="210" fill="#225f35" opacity="0.18"/>
      <circle cx="120" cy="610" r="220" fill="#80333a" opacity="0.10"/>
      <text x="56" y="70" class="title">BTC and ETH liquidity wall map</text>
      <text x="56" y="104" class="subtitle">Visible options open-interest walls around spot. As of {report.as_of.isoformat()}.</text>
      <g>
        <rect x="770" y="42" width="360" height="74" rx="20" fill="rgba(255,255,255,0.045)" stroke="rgba(255,255,255,0.08)"/>
        <rect x="796" y="65" width="20" height="12" rx="6" fill="#ef6f7a"/>
        <text x="826" y="76" class="legend">Put wall / downside liquidity</text>
        <rect x="796" y="90" width="20" height="12" rx="6" fill="#5bd489"/>
        <text x="826" y="101" class="legend">Call wall / upside liquidity</text>
      </g>
      {wall_panel(next(item for item in report.snapshots if item.underlying == "BTC"), 56)}
      {wall_panel(next(item for item in report.snapshots if item.underlying == "ETH"), 624)}
      <text x="56" y="628" class="muted">Liquidity walls are market-structure references, not deterministic price targets. Source: live OIOption market stack.</text>
    </svg>"""


def _gate_status(item: ProtectionSnapshot) -> tuple[str, str, str]:
    if item.tail_risk_score >= 72:
        return "Elevated", "Market-risk pressure is elevated and fresh exposure carries a higher liquidity burden.", "#ef6f7a"
    if item.tail_risk_score >= 58:
        return "Cautious", "Level confirmation and quote quality remain important as market-risk pressure rises.", "#f7c948"
    return "Moderate", "Market-risk pressure is moderate when strategy direction and live liquidity agree.", "#5bd489"


def render_risk_gate_svg(report: DailyProtectionReport) -> str:
    def panel(item: ProtectionSnapshot, x: int) -> str:
        status, note, color = _gate_status(item)
        return f"""
        <g>
          <rect x="{x}" y="168" width="520" height="365" rx="30" fill="rgba(8,20,12,0.84)" stroke="rgba(104,214,139,0.22)"/>
          <text x="{x + 32}" y="220" class="symbol">{item.underlying}</text>
          <text x="{x + 155}" y="220" class="price">{_fmt_money(item.spot)}</text>
          <text x="{x + 32}" y="268" class="muted">Risk pressure</text>
          <rect x="{x + 32}" y="288" width="210" height="54" rx="18" fill="{color}" opacity="0.18" stroke="{color}" stroke-opacity="0.7"/>
          <text x="{x + 58}" y="323" class="status" fill="{color}">{status}</text>
          <text x="{x + 32}" y="388" class="muted">Market-risk score</text>
          <rect x="{x + 32}" y="410" width="360" height="18" rx="9" fill="rgba(255,255,255,0.08)"/>
          <rect x="{x + 32}" y="410" width="{int(360 * item.tail_risk_score / 100)}" height="18" rx="9" fill="{color}"/>
          <text x="{x + 415}" y="429" class="body">{item.tail_risk_score:.0f}/100</text>
          <text x="{x + 32}" y="474" class="body">{_svg_text(note)}</text>
        </g>
        """

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img" aria-label="OIOption crypto options risk and liquidity map">
      <defs>
        <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="#06130c"/>
          <stop offset="62%" stop-color="#09120c"/>
          <stop offset="100%" stop-color="#151407"/>
        </linearGradient>
        <style>
          .title {{ font: 800 40px Inter, Arial, sans-serif; fill: #f4fff7; letter-spacing: -1.2px; }}
          .subtitle {{ font: 500 17px Inter, Arial, sans-serif; fill: #a9b9ad; }}
          .symbol {{ font: 800 34px Inter, Arial, sans-serif; fill: #f4fff7; }}
          .price {{ font: 700 27px Inter, Arial, sans-serif; fill: #69e394; }}
          .muted {{ font: 500 14px Inter, Arial, sans-serif; fill: #91a395; }}
          .body {{ font: 650 15px Inter, Arial, sans-serif; fill: #e7f5ea; }}
          .status {{ font: 800 24px Inter, Arial, sans-serif; }}
          .label {{ font: 700 15px Inter, Arial, sans-serif; fill: #e7f5ea; }}
        </style>
      </defs>
      <rect width="1200" height="675" fill="url(#bg)"/>
      <circle cx="1030" cy="110" r="220" fill="#225f35" opacity="0.18"/>
      <circle cx="130" cy="620" r="230" fill="#80333a" opacity="0.10"/>
      <text x="56" y="72" class="title">Crypto options risk and liquidity</text>
      <text x="56" y="106" class="subtitle">Market-risk pressure and liquidity conditions around BTC and ETH options. As of {report.as_of.isoformat()}.</text>
      <rect x="56" y="570" width="1088" height="46" rx="18" fill="rgba(255,255,255,0.045)" stroke="rgba(255,255,255,0.08)"/>
      <text x="84" y="600" class="label">The map summarizes market-risk pressure; it does not replace a full view of price, liquidity or portfolio exposure.</text>
      {panel(next(item for item in report.snapshots if item.underlying == "BTC"), 56)}
      {panel(next(item for item in report.snapshots if item.underlying == "ETH"), 624)}
    </svg>"""


def render_entry_band_svg(report: DailyProtectionReport) -> str:
    def panel(item: ProtectionSnapshot, x: int) -> str:
        put_wall = _nearest_wall(item.liquidity_walls, item.spot, "P")
        call_wall = _nearest_wall(item.liquidity_walls, item.spot, "C")
        return f"""
        <g>
          <rect x="{x}" y="154" width="520" height="400" rx="30" fill="rgba(8,20,12,0.84)" stroke="rgba(104,214,139,0.22)"/>
          <text x="{x + 32}" y="208" class="symbol">{item.underlying}</text>
          <text x="{x + 155}" y="208" class="price">{_fmt_money(item.spot)}</text>
          <text x="{x + 32}" y="260" class="muted">Price-zone context</text>
          <line x1="{x + 60}" y1="345" x2="{x + 460}" y2="345" stroke="rgba(255,255,255,0.16)" stroke-width="8" stroke-linecap="round"/>
          <rect x="{x + 70}" y="325" width="120" height="40" rx="18" fill="#ef6f7a" opacity="0.28"/>
          <rect x="{x + 330}" y="325" width="120" height="40" rx="18" fill="#5bd489" opacity="0.28"/>
          <circle cx="{x + 260}" cy="345" r="13" fill="#f4fff7"/>
          <text x="{x + 62}" y="405" class="body">Downside band: {_fmt_money(item.support_level)}</text>
          <text x="{x + 62}" y="442" class="body">Nearest put wall: {_fmt_money(put_wall.strike if put_wall else None)}</text>
          <text x="{x + 292}" y="405" class="body">Upside band: {_fmt_money(item.resistance_level)}</text>
          <text x="{x + 292}" y="442" class="body">Nearest call wall: {_fmt_money(call_wall.strike if call_wall else None)}</text>
          <text x="{x + 32}" y="505" class="muted">The zones provide context for price location alongside nearby options liquidity.</text>
        </g>
        """

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img" aria-label="OIOption crypto options price zones and liquidity map">
      <defs>
        <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="#06130c"/>
          <stop offset="58%" stop-color="#08100b"/>
          <stop offset="100%" stop-color="#101407"/>
        </linearGradient>
        <style>
          .title {{ font: 800 40px Inter, Arial, sans-serif; fill: #f4fff7; letter-spacing: -1.2px; }}
          .subtitle {{ font: 500 17px Inter, Arial, sans-serif; fill: #a9b9ad; }}
          .symbol {{ font: 800 34px Inter, Arial, sans-serif; fill: #f4fff7; }}
          .price {{ font: 700 27px Inter, Arial, sans-serif; fill: #69e394; }}
          .muted {{ font: 500 14px Inter, Arial, sans-serif; fill: #91a395; }}
          .body {{ font: 650 15px Inter, Arial, sans-serif; fill: #e7f5ea; }}
          .label {{ font: 700 15px Inter, Arial, sans-serif; fill: #e7f5ea; }}
        </style>
      </defs>
      <rect width="1200" height="675" fill="url(#bg)"/>
      <circle cx="1060" cy="104" r="210" fill="#225f35" opacity="0.18"/>
      <circle cx="120" cy="610" r="220" fill="#80333a" opacity="0.10"/>
      <text x="56" y="72" class="title">BTC and ETH price zones</text>
      <text x="56" y="106" class="subtitle">Spot reference zones shown alongside nearby options liquidity. As of {report.as_of.isoformat()}.</text>
      {panel(next(item for item in report.snapshots if item.underlying == "BTC"), 56)}
      {panel(next(item for item in report.snapshots if item.underlying == "ETH"), 624)}
      <rect x="56" y="592" width="1088" height="42" rx="18" fill="rgba(255,255,255,0.045)" stroke="rgba(255,255,255,0.08)"/>
      <text x="84" y="619" class="label">Price location and options liquidity provide context for the current market structure.</text>
    </svg>"""


def render_execution_discipline_svg(report: DailyProtectionReport) -> str:
    steps = [
        ("1", "Options structure", "OI, IV, skew, expiry pressure and spot location."),
        ("2", "Risk pressure", "Assess how market conditions affect opening-risk capacity."),
        ("3", "Price zones", "Locate current price relative to support and resistance."),
        ("4", "Live execution", "Quote quality, liquidity and tradeability determine execution conditions."),
        ("5", "Position monitoring", "Stops, profit-taking and exposure remain part of the post-entry state."),
    ]
    step_cards = []
    for index, (number, title, desc) in enumerate(steps):
        x = 70 + index * 218
        step_cards.append(
            f'<rect x="{x}" y="250" width="190" height="235" rx="24" fill="rgba(8,20,12,0.84)" stroke="rgba(104,214,139,0.22)"/>'
            f'<circle cx="{x + 44}" cy="298" r="24" fill="rgba(105,227,148,0.16)" stroke="#69e394" stroke-opacity="0.8"/>'
            f'<text x="{x + 35}" y="308" class="number">{number}</text>'
            f'<text x="{x + 24}" y="358" class="cardTitle">{_svg_text(title)}</text>'
            f'<text x="{x + 24}" y="404" class="cardBody">{_svg_text(desc[:38])}</text>'
            f'<text x="{x + 24}" y="434" class="cardBody">{_svg_text(desc[38:76])}</text>'
            f'<text x="{x + 24}" y="464" class="cardBody">{_svg_text(desc[76:])}</text>'
        )
    avg_risk = statistics.mean(item.tail_risk_score for item in report.snapshots)
    btc = next(item for item in report.snapshots if item.underlying == "BTC")
    eth = next(item for item in report.snapshots if item.underlying == "ETH")

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img" aria-label="OIOption institutional market-structure workflow">
      <defs>
        <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="#06130c"/>
          <stop offset="58%" stop-color="#08100b"/>
          <stop offset="100%" stop-color="#101407"/>
        </linearGradient>
        <style>
          .title {{ font: 800 40px Inter, Arial, sans-serif; fill: #f4fff7; letter-spacing: -1.2px; }}
          .subtitle {{ font: 500 17px Inter, Arial, sans-serif; fill: #a9b9ad; }}
          .number {{ font: 800 24px Inter, Arial, sans-serif; fill: #69e394; }}
          .cardTitle {{ font: 800 20px Inter, Arial, sans-serif; fill: #f4fff7; }}
          .cardBody {{ font: 500 13px Inter, Arial, sans-serif; fill: #a9b9ad; }}
          .metric {{ font: 800 26px Inter, Arial, sans-serif; fill: #f4fff7; }}
          .muted {{ font: 500 14px Inter, Arial, sans-serif; fill: #91a395; }}
          .label {{ font: 700 15px Inter, Arial, sans-serif; fill: #e7f5ea; }}
        </style>
      </defs>
      <rect width="1200" height="675" fill="url(#bg)"/>
      <circle cx="1080" cy="105" r="210" fill="#225f35" opacity="0.18"/>
      <circle cx="120" cy="610" r="220" fill="#2f7d46" opacity="0.13"/>
      <text x="56" y="72" class="title">Institutional market-structure workflow</text>
      <text x="56" y="106" class="subtitle">A public analytical view connecting options structure, price zones, market quality and position monitoring. As of {report.as_of.isoformat()}.</text>
      <rect x="70" y="150" width="1060" height="68" rx="24" fill="rgba(255,255,255,0.045)" stroke="rgba(255,255,255,0.08)"/>
      <text x="100" y="193" class="label">BTC {_fmt_money(btc.spot)} / ETH {_fmt_money(eth.spot)} / average risk pressure {avg_risk:.0f}/100</text>
      {''.join(step_cards)}
      <rect x="70" y="548" width="1060" height="46" rx="18" fill="rgba(255,255,255,0.045)" stroke="rgba(255,255,255,0.08)"/>
      <text x="100" y="578" class="label">The view connects observable market structure with risk pressure and position monitoring.</text>
    </svg>"""


def _asset_paths(as_of: date, data_root: Path, suffix: str) -> tuple[Path, str]:
    relative = Path("daily-protection") / f"{as_of.isoformat()}-{suffix}.svg"
    path = data_root / "content_assets" / relative
    url = f"/api/v1/content/assets/{relative.as_posix()}"
    return path, url


def _write_svg_asset(path: Path, svg: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(svg, encoding="utf-8")


async def build_daily_protection_report(as_of: date, data_root: Path | None = None, sample: bool = False) -> DailyProtectionReport:
    root = data_root or content_store.path.parent
    btc, eth = await asyncio.gather(
        _build_symbol_snapshot("BTC", as_of=as_of, sample=sample),
        _build_symbol_snapshot("ETH", as_of=as_of, sample=sample),
    )
    snapshots = [btc, eth]
    macro_context = await _build_macro_context(snapshots, as_of=as_of, data_root=root, sample=sample)
    chart_path, chart_url = _asset_paths(as_of, root, "crypto-options-market-structure")
    wall_chart_path, wall_chart_url = _asset_paths(as_of, root, "crypto-options-liquidity-walls")
    risk_gate_chart_path, risk_gate_chart_url = _asset_paths(as_of, root, "crypto-options-risk-and-liquidity")
    entry_band_chart_path, entry_band_chart_url = _asset_paths(as_of, root, "crypto-options-price-zones")
    execution_chart_path, execution_chart_url = _asset_paths(as_of, root, "crypto-options-market-structure-workflow")
    report = DailyProtectionReport(
        as_of=as_of,
        generated_at=datetime.now(timezone.utc),
        snapshots=snapshots,
        macro_context=macro_context,
        chart_url=chart_url,
        chart_path=chart_path,
        liquidity_wall_chart_url=wall_chart_url,
        liquidity_wall_chart_path=wall_chart_path,
        risk_gate_chart_url=risk_gate_chart_url,
        risk_gate_chart_path=risk_gate_chart_path,
        entry_band_chart_url=entry_band_chart_url,
        entry_band_chart_path=entry_band_chart_path,
        execution_discipline_chart_url=execution_chart_url,
        execution_discipline_chart_path=execution_chart_path,
    )
    _write_svg_asset(chart_path, render_protection_svg(report))
    _write_svg_asset(wall_chart_path, render_liquidity_wall_svg(report))
    _write_svg_asset(risk_gate_chart_path, render_risk_gate_svg(report))
    _write_svg_asset(entry_band_chart_path, render_entry_band_svg(report))
    _write_svg_asset(execution_chart_path, render_execution_discipline_svg(report))
    return report


def _market_bias(item: ProtectionSnapshot, locale: SupportedContentLocale = "en") -> str:
    bias = cast(dict[str, str], _article_copy(locale)["bias"])
    if (item.week_change_pct or 0) > 3 and (item.tail_risk_score or 0) < 55:
        return bias["constructive"]
    if (item.day_change_pct or 0) < -2 or (item.tail_risk_score or 0) >= 70:
        return bias["defensive"]
    if abs(item.week_change_pct or 0) <= 2:
        return bias["range"]
    return bias["mixed"]


def _macro_context_copy(locale: SupportedContentLocale = "en") -> dict[str, Any]:
    return MACRO_CONTEXT_COPY.get(locale, MACRO_CONTEXT_COPY["en"])


def _fmt_vol_index(value: float | None) -> str:
    return _fmt_plain_pct(value)


def _fmt_vol_change(value: float | None) -> str:
    if value is None:
        return "n/a"
    return f"{value:+.1f} pts"


def _macro_has_live_metrics(context: MacroContext) -> bool:
    return any(
        value is not None
        for value in [
            context.btc_dvol,
            context.eth_dvol,
            context.btc_perp_change_24h,
            context.eth_perp_change_24h,
            context.btc_funding_8h,
            context.eth_funding_8h,
        ]
    )


def _macro_regime_label(context: MacroContext, locale: SupportedContentLocale = "en") -> str:
    copy = _macro_context_copy(locale)
    regimes = cast(dict[str, str], copy["regimes"])
    return regimes.get(context.regime, regimes["balanced"])


def _macro_context_paragraphs(report: DailyProtectionReport, locale: SupportedContentLocale = "en") -> list[str]:
    context = report.macro_context
    copy = _macro_context_copy(locale)
    if _macro_has_live_metrics(context):
        first = cast(str, copy["live_para"]).format(
            regime=_macro_regime_label(context, locale),
            score=f"{context.score:.0f}",
            btc_dvol=_fmt_vol_index(context.btc_dvol),
            eth_dvol=_fmt_vol_index(context.eth_dvol),
            btc_change=_fmt_pct(context.btc_perp_change_24h),
            eth_change=_fmt_pct(context.eth_perp_change_24h),
        )
    else:
        first = cast(str, copy["fallback_para"]).format(
            regime=_macro_regime_label(context, locale),
            score=f"{context.score:.0f}",
        )
    second_by_regime = cast(dict[str, str], copy["second"])
    return [first, second_by_regime.get(context.regime, second_by_regime["balanced"])]


def _macro_context_bullets(report: DailyProtectionReport, locale: SupportedContentLocale = "en") -> list[str]:
    context = report.macro_context
    copy = _macro_context_copy(locale)
    if not _macro_has_live_metrics(context):
        return [
            *cast(list[str], _article_copy(locale)["macro_bullets"][:2]),
            cast(str, copy["action_bullet"]),
        ]
    bullets: list[str] = []
    if context.btc_dvol is not None or context.eth_dvol is not None:
        bullets.append(
            cast(str, copy["vol_bullet"]).format(
                btc_dvol=_fmt_vol_index(context.btc_dvol),
                eth_dvol=_fmt_vol_index(context.eth_dvol),
                btc_dvol_change=_fmt_vol_change(context.btc_dvol_change_24h),
                eth_dvol_change=_fmt_vol_change(context.eth_dvol_change_24h),
            )
        )
    if (
        context.btc_perp_change_24h is not None
        or context.eth_perp_change_24h is not None
        or context.btc_funding_8h is not None
        or context.eth_funding_8h is not None
    ):
        bullets.append(
            cast(str, copy["perp_bullet"]).format(
                btc_change=_fmt_pct(context.btc_perp_change_24h),
                eth_change=_fmt_pct(context.eth_perp_change_24h),
                btc_funding=_fmt_pct(context.btc_funding_8h, 3),
                eth_funding=_fmt_pct(context.eth_funding_8h, 3),
            )
        )
    bullets.append(cast(str, copy["action_bullet"]))
    return bullets


def _macro_methodology_line(locale: SupportedContentLocale = "en") -> str:
    return cast(str, _macro_context_copy(locale)["methodology"])


def _macro_citation_label(locale: SupportedContentLocale = "en") -> str:
    return cast(str, _macro_context_copy(locale)["citation_label"])


def _risk_points(report: DailyProtectionReport, locale: SupportedContentLocale = "en") -> list[str]:
    copy = _article_copy(locale)
    points = list(cast(list[str], copy["risk_points"]))
    if any((item.front_expiry_share or 0) >= 35 for item in report.snapshots):
        points.append(cast(str, copy["risk_front_expiry"]))
    if any((item.iv_rv_spread or 0) <= -5 for item in report.snapshots):
        points.append(cast(str, copy["risk_iv_discount"]))
    return points


def _response_points(report: DailyProtectionReport, locale: SupportedContentLocale = "en") -> list[str]:
    copy = _article_copy(locale)
    points = list(cast(list[str], copy["response_points"]))
    if any(item.tail_risk_score >= 70 for item in report.snapshots):
        points.insert(0, cast(str, copy["response_high_risk"]))
    return points


STANCE_COPY: dict[SupportedContentLocale, dict[str, str]] = {
    "en": {"long": "long bias", "short": "short bias", "neutral": "neutral / wait", "confidence": "Confidence"},
    "zh": {"long": "做多倾向", "short": "做空倾向", "neutral": "中性观望", "confidence": "置信度"},
    "ko": {"long": "롱 우위", "short": "숏 우위", "neutral": "중립 / 관망", "confidence": "신뢰도"},
    "ja": {"long": "ロング寄り", "short": "ショート寄り", "neutral": "中立 / 待機", "confidence": "確信度"},
    "es": {"long": "sesgo alcista", "short": "sesgo bajista", "neutral": "neutral / esperar", "confidence": "Confianza"},
    "fr": {"long": "biais haussier", "short": "biais baissier", "neutral": "neutre / attendre", "confidence": "Confiance"},
    "ru": {"long": "лонговый уклон", "short": "шортовый уклон", "neutral": "нейтрально / ждать", "confidence": "Уверенность"},
    "pt": {"long": "viés comprado", "short": "viés vendido", "neutral": "neutro / aguardar", "confidence": "Confiança"},
}


DEPTH_SENTENCES: dict[SupportedContentLocale, list[str]] = {
        "en": [
        "The first filter is location: a level matters only when spot, traded volume and option inventory meet in the same area.",
        "Daily, weekly and monthly readings are aligned only when the short-term move is supported by the higher-timeframe trend; a single candle cannot replace that test.",
        "Open interest is treated as inventory, not intent. Without turnover, fresh quotes and price acceptance, a large strike remains a map reference rather than a signal.",
        "The useful volatility question is whether implied volatility is repricing faster than realized movement and whether that premium can still be executed at a controlled spread.",
        "A headline becomes information only after it changes spot acceptance, volume, open interest or the quality of executable quotes.",
        "Macro sets the risk budget and urgency of protection; it does not override the observed BTC and ETH structure.",
        "Support and resistance are working zones, not exact predictions. The immediate map gives priority to levels close enough to current spot to remain decision-relevant.",
        "A clean confirmation requires persistence after the first touch, participation through volume and a quote surface that remains tradeable.",
        "A reversible risk posture preserves optionality when evidence is mixed and allows the market to disprove the initial reading without forcing a binary conclusion.",
        "Noise often appears persuasive when stale or correlated observations repeat one narrative; independent evidence separates a durable signal from a convenient story.",
    ],
    "zh": [
        "第一层过滤是位置：只有现货、成交量和期权库存同时在同一价格区域形成交汇，某个价位才具备研究价值。",
        "日、周、月三个周期只有在短线变化得到更高周期趋势支持时才算一致，单根 K 线不能替代这个检验。",
        "未平仓量首先被视为库存，而不是交易意图。没有成交、增量持仓和新鲜报价配合，大额行权价只能作为地图参考，不能直接作为信号。",
        "波动率的实用问题是：隐含波动率是否比已实现波动率更快重定价，以及这部分溢价能否在受控价差内真正执行。",
        "一条新闻只有在改变现货接受度、成交量、未平仓量或可执行报价质量之后，才从叙事变成有效信息。",
        "宏观只负责决定风险预算和保护的紧迫程度，不取代 BTC 与 ETH 已经呈现出来的市场结构。",
        "支撑和阻力是工作区间，不是精确预测。即时地图优先关注距离现价较近、仍然具有决策意义的区间。",
        "有效确认的分析权重来自首次触碰后的持续性、成交量参与以及仍然可交易的报价曲面。",
        "可逆的风险姿态在证据混杂时保留选择权，也让市场有机会证伪初始判断，而不必立即形成二元结论。",
        "当多个过期或高度相关的观察重复同一个故事时，噪音最容易伪装成共识；独立证据有助于区分持久信号和方便的叙事。",
    ],
    "ko": [
        "첫 번째 필터는 위치입니다. 현물, 거래량, 옵션 재고가 같은 가격대에서 만날 때만 해당 레벨을 연구 대상으로 봅니다.",
        "일간, 주간, 월간 흐름은 단기 움직임이 상위 주기의 추세로 뒷받침될 때만 일치하며, 한 개의 캔들은 그 검증을 대신할 수 없습니다.",
        "미결제약정은 의도가 아니라 재고로 해석합니다. 거래량과 신규 포지션, 신선한 호가가 없으면 큰 행사가도 지도상의 참고일 뿐 신호가 아닙니다.",
        "변동성에서는 내재변동성이 실현 움직임보다 빠르게 재가격화되는지, 그 프리미엄을 통제된 스프레드로 실제 체결할 수 있는지가 중요합니다.",
        "뉴스는 현물 수용, 거래량, 미결제약정 또는 실행 가능한 호가 품질을 바꿀 때에만 정보가 됩니다.",
        "매크로는 위험 예산과 헤지의 긴급도를 정하지만 BTC와 ETH의 관측된 구조를 덮어쓰지 않습니다.",
        "지지와 저항은 작업 구간이지 정확한 예측값이 아닙니다. 즉시 지도는 현재 현물과 가까워 판단에 의미가 남는 레벨을 우선합니다.",
        "깨끗한 확인에는 첫 터치 이후의 지속성, 거래량 참여, 거래 가능한 호가 곡면이 함께 필요합니다.",
        "따라서 위험 결정은 되돌릴 수 있는 구조로 평가됩니다. 확인 이후 노출이 늘고 무효화 조건에서는 줄어들며, 의견이 충돌할 때는 선택권이 남습니다.",
        "낡았거나 서로 상관된 관측이 같은 이야기를 반복할 때 노이즈는 가장 설득력 있어집니다. 포지션 전 독립 확인이 필요합니다.",
    ],
    "ja": [
        "最初のフィルターは位置です。スポット、出来高、オプション在庫が同じ価格帯で交差するときだけ、その水準を研究対象とします。",
        "日次、週次、月次の読みは、短期の動きが上位時間軸のトレンドに支えられる場合にだけ一致します。一本のローソク足では代替できません。",
        "建玉は意図ではなく在庫として扱います。売買高、新規建玉、新鮮なクオートがなければ、大きな権利行使価格は地図上の参考に過ぎません。",
        "ボラティリティでは、インプライドが実現変動より速く再評価されているか、そのプレミアムを管理されたスプレッドで執行できるかを確認します。",
        "ニュースはスポットの受容、出来高、建玉、または執行可能なクオート品質を変えたときに初めて情報になります。",
        "マクロはリスク予算とヘッジの緊急度を決めますが、BTC と ETH の観測された構造を上書きしません。",
        "サポートとレジスタンスは作業帯であり、正確な予測値ではありません。即時マップでは、現在のスポットに近く判断に意味のある水準を優先します。",
        "明確な確認には、最初のタッチ後の持続性、出来高の参加、取引可能なクオート曲面が必要です。",
        "したがってリスク判断は可逆的な構造として評価されます。確認後にエクスポージャーが増え、無効化条件では減少し、意見が割れるときは選択肢が残ります。",
        "古い観測や相関した観測が同じ物語を繰り返すとき、ノイズは最も説得的になります。ポジションの前に独立した確認が必要です。",
    ],
    "es": [
        "El primer filtro es la ubicación: un nivel importa cuando el contado, el volumen y el inventario de opciones convergen en la misma zona.",
        "Las lecturas diaria, semanal y mensual solo están alineadas cuando el movimiento corto tiene respaldo de la tendencia superior; una vela no sustituye esa prueba.",
        "El interés abierto se trata como inventario, no como intención. Sin volumen, posiciones nuevas y cotizaciones frescas, una gran huelga es solo una referencia.",
        "La pregunta útil de volatilidad es si la implícita se reajusta más rápido que el movimiento realizado y si esa prima puede ejecutarse con un diferencial controlado.",
        "Un titular se convierte en información solo después de cambiar la aceptación del contado, el volumen, el interés abierto o la calidad de las cotizaciones ejecutables.",
        "El macro fija el presupuesto de riesgo y la urgencia de cobertura; no sustituye la estructura observada de BTC y ETH.",
        "El soporte y la resistencia son zonas de trabajo, no predicciones exactas. El mapa inmediato prioriza los niveles cercanos al contado que aún son relevantes para la decisión.",
        "La confirmación limpia exige persistencia tras el primer toque, participación mediante volumen y una superficie de cotización que siga siendo negociable.",
        "La decisión de riesgo se evalúa por su reversibilidad: la exposición aumenta tras la confirmación, disminuye ante la invalidación y conserva opcionalidad cuando los datos discrepan.",
        "El ruido resulta más convincente cuando observaciones antiguas o correlacionadas repiten la misma historia; hace falta confirmación independiente antes de tomar posición.",
    ],
    "fr": [
        "Le premier filtre est la localisation : un niveau compte lorsque le comptant, le volume et l'inventaire d'options convergent dans la même zone.",
        "Les lectures journalière, hebdomadaire et mensuelle ne sont alignées que si le mouvement court est soutenu par la tendance supérieure ; une seule bougie ne suffit pas.",
        "L'intérêt ouvert est traité comme un inventaire, non comme une intention. Sans volume, nouvelles positions et cotations fraîches, un strike reste une référence.",
        "La question utile sur la volatilité est de savoir si l'implicite se revalorise plus vite que le réalisé et si cette prime reste exécutable avec un spread maîtrisé.",
        "Un titre ne devient une information qu'après avoir modifié l'acceptation du comptant, le volume, l'intérêt ouvert ou la qualité des cotations exécutables.",
        "Le macro fixe le budget de risque et l'urgence de la couverture ; il ne remplace pas la structure observée de BTC et ETH.",
        "Le support et la résistance sont des zones de travail, non des prévisions exactes. La carte immédiate privilégie les niveaux proches du spot qui restent pertinents pour la décision.",
        "Une confirmation propre exige une persistance après le premier contact, une participation du volume et une surface de cotation encore négociable.",
        "La décision de risque se juge à sa réversibilité : l'exposition augmente après confirmation, diminue à l'invalidation et conserve l'optionnalité lorsque les données divergent.",
        "Le bruit est le plus persuasif lorsque des observations anciennes ou corrélées répètent la même histoire ; une confirmation indépendante est nécessaire avant toute position.",
    ],
    "ru": [
        "Первый фильтр — положение цены: уровень важен, когда спот, объем и опционный инвентарь сходятся в одной зоне.",
        "Дневной, недельный и месячный горизонты согласованы только тогда, когда краткосрочное движение поддержано старшим трендом; одной свечи недостаточно.",
        "Открытый интерес рассматривается как инвентарь, а не как намерение. Без оборота, новых позиций и свежих котировок крупный страйк остается справочной отметкой.",
        "В волатильности важны два вопроса: переоценивается ли IV быстрее реализованного движения и можно ли исполнить премию при контролируемом спреде.",
        "Заголовок становится информацией только после изменения принятия спота, объема, открытого интереса или качества исполнимых котировок.",
        "Макрооптика задает бюджет риска и срочность хеджа, но не заменяет наблюдаемую структуру BTC и ETH.",
        "Поддержка и сопротивление — рабочие зоны, а не точные прогнозы. Оперативная карта отдает приоритет уровням, близким к споту и сохраняющим значение для решения.",
        "Чистое подтверждение требует удержания после первого касания, участия объема и сохраняющейся торгуемой поверхности котировок.",
        "Решение по риску оценивается по обратимости: экспозиция увеличивается после подтверждения, сокращается при инвалидации, а при конфликте данных сохраняется выбор.",
        "Шум особенно убедителен, когда старые или коррелированные наблюдения повторяют один сюжет; до позиции нужна независимая проверка.",
        "Связь между ценой и открытым интересом важнее абсолютного размера любой отдельной позиции: именно динамика дает контекст для оценки устойчивости движения.",
        "Когда дневной импульс расходится с недельной структурой, расхождение само становится результатом, а не поводом для преждевременного вывода.",
        "Изменение IV без сопоставимого изменения объема может отражать переоценку премии, а не ожидание направленного движения.",
        "Сочетание устойчивого спота, нового OI и стабильной поверхности котировок имеет более высокую аналитическую ценность, чем повторение одного и того же заголовка.",
        "Такой разбор оставляет место для нескольких исходов и связывает вывод с наблюдаемыми данными, а не с уверенностью формулировки.",
    ],
    "pt": [
        "O primeiro filtro é a localização: um nível importa quando spot, volume negociado e inventário de opções convergem na mesma zona.",
        "As leituras diária, semanal e mensal só estão alinhadas quando o movimento curto é apoiado pela tendência maior; um único candle não substitui esse teste.",
        "O open interest é tratado como inventário, não como intenção. Sem volume, novas posições e cotações frescas, um strike grande é apenas referência.",
        "A pergunta útil sobre volatilidade é se a implícita está sendo reprecificada mais rápido que o movimento realizado e se o prêmio ainda é executável com spread controlado.",
        "Uma manchete vira informação apenas depois de alterar a aceitação do spot, o volume, o open interest ou a qualidade das cotações executáveis.",
        "O macro define o orçamento de risco e a urgência do hedge; não substitui a estrutura observada de BTC e ETH.",
        "Suporte e resistência são zonas de trabalho, não previsões exatas. O mapa imediato prioriza níveis próximos do spot que ainda sejam relevantes para a decisão.",
        "Uma confirmação limpa exige persistência após o primeiro toque, participação do volume e uma superfície de cotações ainda negociável.",
        "A decisão de risco é avaliada pela reversibilidade: a exposição aumenta após confirmação, diminui na invalidação e preserva opcionalidade quando os dados divergem.",
        "O ruído é mais convincente quando observações antigas ou correlacionadas repetem a mesma história; é necessária confirmação independente antes da posição.",
    ],
}

DEPTH_PASS_CONTEXT: dict[SupportedContentLocale, tuple[str, str, str]] = {
    "en": ("At the current price location,", "Across the daily, weekly and monthly horizons,", "For signal quality, the relevant question is"),
    "zh": ("从当前价格位置看，", "放到日、周、月周期中看，", "从信号质量看，关键问题是"),
    "ko": ("현재 가격 위치에서 보면,", "일간·주간·월간 시간축을 함께 보면,", "신호 품질 측면에서 핵심은"),
    "ja": ("現在の価格位置では、", "日次・週次・月次の時間軸を重ねると、", "シグナル品質の観点では、"),
    "es": ("En la ubicación actual del precio,", "Al combinar los horizontes diario, semanal y mensual,", "En cuanto a la calidad de la señal, la cuestión es"),
    "fr": ("À la position actuelle du prix,", "En combinant les horizons quotidien, hebdomadaire et mensuel,", "Pour la qualité du signal, la question est"),
    "ru": ("В текущей ценовой позиции", "При сопоставлении дневного, недельного и месячного горизонтов", "С точки зрения качества сигнала важно"),
    "pt": ("Na posição atual do preço,", "Ao combinar os horizontes diário, semanal e mensal,", "Quanto à qualidade do sinal, a questão é"),
}

DEPTH_SUPPLEMENT: dict[SupportedContentLocale, list[str]] = {
    "en": [
        "{underlying} sits in a market where price location and the shape of the options surface describe different parts of the same state. The spot change gives the immediate direction, while the weekly and monthly readings establish whether that direction belongs to a broader trend. A move that travels toward {support} or {resistance} therefore carries more information when participation and inventory change with it, rather than when price alone prints a new extreme.",
        "The moving-average relationship provides a slower reference for {underlying}. SMA20 at {sma20} and SMA50 at {sma50} describe the recent path and the longer memory of the tape, but neither level is a forecast. When price, the two averages and the nearby option walls point in the same direction, the market is easier to classify; when they diverge, the divergence is itself a material part of the daily result.",
        "The option inventory around {underlying} is useful because it shows where exposure is concentrated, not because it reveals the intention of every participant. Put and call walls at {put} and {call} can influence hedging and rolling when price approaches them. Their significance rises with fresh turnover and stable quotes, and falls when the chain is old or the concentration is isolated from the underlying price response.",
        "ATM IV of {iv} and front-expiry concentration of {front} describe the cost and timing of the market's risk transfer. A high implied-volatility reading can represent demand for protection, event uncertainty or a repricing of premium. The distinction comes from its relationship with realized movement, spot participation and the quality of the available quote surface, rather than from the level in isolation.",
        "The daily, weekly and monthly changes for {underlying} are {day}, {week} and {month}. Reading them together avoids assigning too much meaning to a single session. A positive daily move inside a weak weekly structure has a different implication from a positive daily move that extends an established weekly and monthly trend; the same distinction applies to a downside move.",
        "A market headline becomes analytically relevant when it leaves a measurable trace in {underlying}: a change in spot acceptance, turnover, open interest, implied volatility or quoted depth. Without that trace, the headline remains context. This separation is especially important in options, where a vivid narrative can coexist with unchanged inventory and no durable change in price behavior.",
        "The quality of the signal depends on agreement among independent observations. Price persistence, participation through volume, changes in open interest and a tradeable quote surface each describe a different part of the state. Repetition of the same stale observation does not add the same information as a new observation that confirms the underlying through another channel.",
        "Macro conditions enter the {underlying} analysis through liquidity, rates, the dollar and broad risk appetite. They can alter the speed of a move and the price of protection without erasing the market structure visible in the spot and options data. The useful distinction is between a macro impulse that changes the tape and a macro narrative that has not yet reached it.",
        "The current map remains probabilistic. Support near {support} and resistance near {resistance} are reference zones formed from recent price behavior, while the put and call walls show where options inventory is visible. A zone becomes more informative when price spends time around it and the surrounding data remain coherent; a brief intraday touch has lower evidentiary value.",
        "For {underlying}, the invalidation case is as important as the preferred reading. A move that loses support with participation, a volatility repricing without usable depth, or a material change in inventory can weaken the original interpretation. The result is not a command to act; it is a change in the probability map that belongs in the written conclusion.",
    ],
    "es": [
        "{underlying} se encuentra en un mercado donde la ubicación del precio y la superficie de opciones describen partes distintas del mismo estado. El cambio spot marca la dirección inmediata, mientras que las lecturas semanal y mensual indican si esa dirección pertenece a una tendencia más amplia. Un movimiento hacia {support} o {resistance} tiene mayor valor informativo cuando también cambia la participación y el inventario.",
        "La relación entre SMA20 en {sma20} y SMA50 en {sma50} ofrece una referencia lenta para {underlying}. Describe la trayectoria reciente y la memoria más amplia del mercado, pero no constituye una predicción. Cuando precio, medias y muros de opciones coinciden, la clasificación es más clara; cuando divergen, la divergencia forma parte del resultado diario.",
        "El inventario de opciones alrededor de {underlying} muestra concentración, no la intención individual de cada participante. Los muros put y call en {put} y {call} pueden influir en coberturas y rollovers cuando el precio se aproxima. Su importancia aumenta con volumen reciente y cotizaciones estables, y disminuye cuando la cadena está atrasada o aislada de la respuesta del subyacente.",
        "La IV ATM de {iv} y la concentración del vencimiento próximo en {front} describen el coste y el momento de la transferencia de riesgo. Una IV elevada puede reflejar cobertura, incertidumbre de eventos o repricing de prima. La diferencia se observa al compararla con el movimiento realizado, la participación spot y la profundidad cotizada.",
        "Los cambios diario, semanal y mensual de {underlying} son {day}, {week} y {month}. Su lectura conjunta evita dar un peso excesivo a una sola sesión. Un avance diario dentro de una estructura semanal débil no tiene la misma implicación que un avance que prolonga una tendencia semanal y mensual; la misma diferencia existe en los movimientos bajistas.",
        "Una noticia adquiere relevancia analítica cuando deja una huella medible en {underlying}: aceptación del spot, volumen, interés abierto, volatilidad implícita o profundidad cotizada. Sin esa huella, permanece como contexto. La separación es especialmente importante en opciones, donde una narrativa intensa puede coexistir con inventario y precio sin cambios duraderos.",
        "La calidad de la señal depende del acuerdo entre observaciones independientes. Persistencia del precio, participación mediante volumen, cambios en OI y una superficie cotizada negociable describen partes diferentes del estado. Repetir una observación antigua no aporta la misma información que una confirmación nueva por otro canal.",
        "El entorno macro entra en el análisis de {underlying} mediante liquidez, tipos, dólar y apetito de riesgo. Puede cambiar la velocidad del movimiento y el precio de la protección, pero no elimina la estructura visible en spot y opciones. La diferencia está entre un impulso macro que cambia la cinta y una narrativa que aún no llega a ella.",
        "El mapa actual es probabilístico. El soporte cercano a {support} y la resistencia cercana a {resistance} son zonas de referencia, mientras que los muros put y call muestran inventario visible. Una zona informa más cuando el precio permanece allí y los datos son coherentes; un toque intradía breve tiene menor valor probatorio.",
        "En {underlying}, el caso de invalidación tiene el mismo peso que la lectura preferida. La pérdida de soporte con participación, un repricing de volatilidad sin profundidad utilizable o un cambio material del inventario pueden debilitar la interpretación inicial. El resultado es un cambio en el mapa de probabilidades que debe reflejarse en la conclusión.",
        "La conclusión sobre {underlying} se apoya en la coherencia entre precio, derivados y liquidez. Cuando una sola fuente contradice a las demás, el desacuerdo reduce la confianza de la lectura, aunque el movimiento intradía parezca convincente. Esa diferencia entre movimiento y confirmación permite separar una reacción transitoria de una modificación más estable de la estructura.",
    ],
    "fr": [
        "{underlying} évolue dans un marché où la position du prix et la surface options décrivent des dimensions différentes du même état. La variation spot indique la direction immédiate, tandis que les horizons hebdomadaire et mensuel montrent si cette direction s'inscrit dans une tendance plus large. Un mouvement vers {support} ou {resistance} est plus informatif lorsque la participation et l'inventaire évoluent aussi.",
        "La relation entre SMA20 à {sma20} et SMA50 à {sma50} fournit une référence lente pour {underlying}. Elle décrit la trajectoire récente et la mémoire plus longue du marché, sans constituer une prévision. Lorsque prix, moyennes et murs options convergent, la lecture est plus nette; lorsqu'ils divergent, cette divergence devient une information du jour.",
        "L'inventaire options autour de {underlying} montre une concentration, non l'intention de chaque intervenant. Les murs put et call à {put} et {call} peuvent influencer les couvertures et les rolls lorsque le prix s'en approche. Leur portée augmente avec un volume récent et des cotations stables, et diminue lorsque la chaîne est ancienne ou isolée du sous-jacent.",
        "L'IV ATM de {iv} et la concentration de l'échéance proche à {front} décrivent le coût et le calendrier du transfert de risque. Une IV élevée peut refléter une demande de protection, une incertitude d'événement ou une revalorisation de la prime. La distinction vient de sa relation avec le réalisé, la participation spot et la profondeur cotée.",
        "Les variations jour, semaine et mois de {underlying} sont {day}, {week} et {month}. Leur lecture conjointe évite de surpondérer une seule séance. Une hausse quotidienne dans une structure hebdomadaire faible ne porte pas la même information qu'une hausse qui prolonge une tendance hebdomadaire et mensuelle; la même distinction vaut à la baisse.",
        "Une actualité devient pertinente lorsqu'elle laisse une trace mesurable sur {underlying}: acceptation du spot, volume, intérêt ouvert, volatilité implicite ou profondeur cotée. Sans cette trace, elle reste du contexte. Cette séparation est importante en options, où un récit marquant peut coexister avec un inventaire et un prix inchangés.",
        "La qualité du signal dépend de l'accord entre observations indépendantes. Persistance du prix, participation du volume, évolution de l'OI et surface cotée négociable décrivent des dimensions différentes. La répétition d'une observation ancienne n'apporte pas la même information qu'une confirmation nouvelle par un autre canal.",
        "Le contexte macro entre dans l'analyse de {underlying} par la liquidité, les taux, le dollar et l'appétit pour le risque. Il peut modifier la vitesse d'un mouvement et le prix de la protection, sans effacer la structure visible dans le spot et les options. La différence oppose une impulsion qui change le marché à un récit qui ne l'a pas encore fait.",
        "La carte actuelle reste probabiliste. Le support proche de {support} et la résistance proche de {resistance} sont des zones de référence, tandis que les murs put et call montrent l'inventaire visible. Une zone est plus informative lorsque le prix y persiste et que les données restent cohérentes; un bref contact intraday l'est moins.",
        "Pour {underlying}, l'invalidation compte autant que la lecture privilégiée. Une perte du support avec participation, un repricing de volatilité sans profondeur utilisable ou une évolution importante de l'inventaire peuvent affaiblir l'interprétation initiale. Le résultat est une modification de la carte des probabilités à intégrer à la conclusion.",
        "La conclusion sur {underlying} repose sur la cohérence entre prix, dérivés et liquidité. Lorsqu'une seule source contredit les autres, ce désaccord réduit la confiance dans la lecture, même si le mouvement intraday semble convaincant. Cette distinction entre mouvement et confirmation sépare une réaction transitoire d'une modification durable de la structure.",
    ],
    "ru": [
        "{underlying} находится в рынке, где положение цены и опционная поверхность описывают разные стороны одного состояния. Дневное изменение показывает ближайшее направление, а недельный и месячный горизонты показывают его место в более широком тренде. Движение к {support} или {resistance} информативнее, если вместе с ним меняются участие и инвентарь.",
        "Соотношение SMA20 на {sma20} и SMA50 на {sma50} дает медленный ориентир для {underlying}. Оно описывает недавнюю траекторию и более длинную память рынка, но не является прогнозом. Совпадение цены, средних и опционных стен упрощает классификацию; расхождение само становится частью дневного результата.",
        "Опционный инвентарь вокруг {underlying} показывает концентрацию, а не намерение каждого участника. Put- и call-стены на {put} и {call} могут влиять на хеджирование и роллы при приближении цены. Их значение выше при свежем обороте и стабильных котировках и ниже у устаревшей цепочки.",
        "ATM IV на уровне {iv} и концентрация ближайшей экспирации {front} описывают стоимость и сроки передачи риска. Высокая IV может отражать спрос на защиту, неопределенность события или переоценку премии. Различие видно при сравнении с реализованным движением, участием спота и глубиной котировок.",
        "Дневное, недельное и месячное изменения {underlying} составляют {day}, {week} и {month}. Совместное чтение не позволяет одной сессии получить чрезмерный вес. Положительный день внутри слабой недельной структуры отличается от продолжения недельного и месячного тренда; то же относится к снижению.",
        "Новость становится аналитически значимой, когда оставляет измеримый след в {underlying}: принятие спота, объем, OI, IV или котируемая глубина. Без такого следа это остается контекстом. В опционах яркий сюжет может сосуществовать с неизменным инвентарем и отсутствием устойчивой реакции цены.",
        "Качество сигнала зависит от согласия независимых наблюдений. Устойчивость цены, объем, изменение OI и торгуемая поверхность котировок описывают разные стороны состояния. Повторение старого наблюдения не равно новому подтверждению через другой канал.",
        "Макроконтекст входит в анализ {underlying} через ликвидность, ставки, доллар и общий аппетит к риску. Он может изменить скорость движения и стоимость защиты, но не стирает структуру спота и опционов. Важно отличать импульс, изменивший ленту, от сюжета, который еще не изменил ее.",
        "Текущая карта вероятностна. Поддержка около {support} и сопротивление около {resistance} являются зонами ориентира, а put- и call-стены показывают видимый инвентарь. Зона информативнее при устойчивости цены и согласованных данных; короткое касание имеет меньший вес.",
        "Для {underlying} условие инвалидации столь же важно, как исходный взгляд. Потеря поддержки с участием, переоценка волатильности без доступной глубины или заметное изменение инвентаря ослабляют первоначальную трактовку. Это изменение карты вероятностей, которое отражается в выводе.",
        "Вывод по {underlying} опирается на согласованность цены, деривативов и ликвидности. Если один источник противоречит остальным, это снижает уверенность, даже когда внутридневное движение выглядит убедительно. Различие между движением и подтверждением помогает отделить временную реакцию от устойчивого изменения структуры.",
        "Качество доказательств зависит и от времени. Данные, сохраняющиеся на нескольких интервалах, отличаются от единичного изменения ближайшей экспирации. В дневном обзоре постоянство цены, участие объема и стабильность котировок дают более полный результат, чем одна метрика.",
        "Связь цены с инвентарем важнее абсолютной величины отдельной стены. Рост OI при устойчивой цене может описывать накопление риска, а изменение OI вместе с движением и IV дает более содержательный контекст. Именно сочетание признаков определяет силу наблюдения.",
        "Для {underlying} расхождение между спотом и опционами не является ошибкой данных само по себе. Оно может обозначать переходный этап, когда участники еще не согласовали цену риска. До появления устойчивого подтверждения такое расхождение остается самостоятельным результатом анализа.",
        "Макроимпульс становится частью структуры только после передачи в ликвидность и цену. Между заголовком и изменением котировок может пройти время, а иногда передача не происходит вовсе. Поэтому дневной вывод отделяет внешний контекст от наблюдаемого эффекта.",
        "Опционная премия отражает не только ожидание направления. Она включает стоимость ликвидности, срок, спрос на защиту и риск события. Сравнение IV с реализованным движением помогает определить, является ли изменение цены премии самостоятельным событием или частью более широкого движения.",
        "Ценовые зоны сохраняют аналитическое значение при повторной реакции рынка и согласованном поведении деривативов. Однократный прокол без продолжения дает более слабое свидетельство. Это различие отражается в вероятностной оценке и в степени уверенности итогового вывода.",
        "Итоговая оценка {underlying} не зависит от одного яркого сигнала. Более устойчивый вывод формируется из нескольких независимых признаков, наблюдаемых в сопоставимые моменты времени. Когда эти признаки расходятся, неопределенность является частью результата, а не недостатком формулировки.",
        "В этом контексте уровни {support} и {resistance} не следует воспринимать как обещание траектории. Они задают координаты, в которых особенно важны реакция цены, объем и поведение опционной поверхности. Такой подход сохраняет аналитическую точность: рынок может подтвердить исходную гипотезу, изменить ее или остаться в переходном состоянии без искусственного выбора одного сценария.",
    ],
    "pt": [
        "{underlying} está em um mercado onde a posição do preço e a superfície de opções descrevem dimensões diferentes do mesmo estado. A variação do spot indica a direção imediata, enquanto os horizontes semanal e mensal mostram se ela pertence a uma tendência maior. Um movimento para {support} ou {resistance} é mais informativo quando participação e inventário também mudam.",
        "A relação entre SMA20 em {sma20} e SMA50 em {sma50} oferece uma referência lenta para {underlying}. Ela descreve a trajetória recente e a memória mais longa do mercado, mas não é uma previsão. Quando preço, médias e paredes de opções convergem, a leitura fica mais clara; quando divergem, a divergência é parte relevante do resultado diário.",
        "O inventário de opções em torno de {underlying} mostra concentração, não a intenção de cada participante. As paredes put e call em {put} e {call} podem influenciar hedges e rolagens quando o preço se aproxima. A importância aumenta com volume recente e cotações estáveis, e diminui quando a cadeia está atrasada ou isolada do ativo.",
        "A IV ATM de {iv} e a concentração do vencimento próximo em {front} descrevem o custo e o momento da transferência de risco. Uma IV alta pode refletir demanda por proteção, incerteza de evento ou reprecificação do prêmio. A distinção aparece na relação com o movimento realizado, a participação do spot e a profundidade cotada.",
        "As variações diária, semanal e mensal de {underlying} são {day}, {week} e {month}. A leitura conjunta evita atribuir peso excessivo a uma única sessão. Uma alta diária dentro de uma estrutura semanal fraca difere de uma alta que prolonga uma tendência semanal e mensal; a mesma diferença vale para movimentos de baixa.",
        "Uma notícia ganha relevância analítica quando deixa uma marca mensurável em {underlying}: aceitação do spot, volume, open interest, volatilidade implícita ou profundidade cotada. Sem essa marca, permanece como contexto. Em opções, uma narrativa forte pode coexistir com inventário inalterado e sem mudança duradoura no preço.",
        "A qualidade do sinal depende da concordância entre observações independentes. Persistência do preço, participação do volume, mudança no OI e uma superfície cotada negociável descrevem dimensões distintas. Repetir uma observação antiga não equivale a uma confirmação nova por outro canal.",
        "O contexto macro entra na análise de {underlying} por meio de liquidez, juros, dólar e apetite por risco. Pode alterar a velocidade do movimento e o preço da proteção, mas não apaga a estrutura visível no spot e nas opções. A distinção útil é entre um impulso que muda o mercado e uma narrativa que ainda não o mudou.",
        "O mapa atual é probabilístico. O suporte perto de {support} e a resistência perto de {resistance} são zonas de referência, enquanto as paredes put e call mostram o inventário visível. Uma zona informa mais quando o preço permanece ali e os dados são coerentes; um toque intradiário breve tem menor valor probatório.",
        "Para {underlying}, o caso de invalidação tem o mesmo peso que a leitura preferida. Perda do suporte com participação, reprecificação de volatilidade sem profundidade utilizável ou mudança material no inventário podem enfraquecer a interpretação inicial. O resultado é uma mudança no mapa de probabilidades refletida na conclusão.",
        "A conclusão sobre {underlying} depende da coerência entre preço, derivativos e liquidez. Quando uma fonte contradiz as demais, o desacordo reduz a confiança da leitura, mesmo que o movimento intradiário pareça convincente. Essa diferença entre movimento e confirmação separa uma reação transitória de uma mudança mais estável na estrutura.",
        "A qualidade da evidência também depende do tempo. Um dado que persiste em mais de um intervalo tem significado diferente de uma alteração isolada no vencimento próximo. Para a leitura diária, a combinação entre permanência do preço, participação e estabilidade das cotações oferece um quadro mais completo do que qualquer métrica única.",
    ],
}


def _report_stance(report: DailyProtectionReport) -> tuple[str, int]:
    average_week = sum(item.week_change_pct or 0 for item in report.snapshots) / len(report.snapshots)
    average_day = sum(item.day_change_pct or 0 for item in report.snapshots) / len(report.snapshots)
    average_risk = sum(item.tail_risk_score for item in report.snapshots) / len(report.snapshots)
    bull_score = (1.0 if average_week > 2 else 0.0) + (1.0 if average_day > 0.5 else 0.0) + (1.0 if average_risk < 55 else 0.0)
    bear_score = (1.0 if average_week < -2 else 0.0) + (1.0 if average_day < -0.5 else 0.0) + (1.0 if average_risk >= 65 else 0.0)
    stance = stance_from_scores(bull_score, bear_score)
    confidence = int(round(min(95.0, 50.0 + abs(bull_score - bear_score) * 15.0 + abs(average_week) * 2.0)))
    return stance, confidence


def _execution_summary(report: DailyProtectionReport, locale: SupportedContentLocale) -> str:
    stance, confidence = _report_stance(report)
    copy = STANCE_COPY[locale]
    btc, eth = (_report_snapshot(report, "BTC"), _report_snapshot(report, "ETH"))
    templates = {
        "en": "Executive view: the current stance is {stance}, with {confidence}% confidence. BTC is {btc_change} over the week and trades between {btc_support} support and {btc_resistance} resistance; ETH is {eth_change} with {eth_support} / {eth_resistance}. Macro pressure is {macro_score}/100, while option tail-risk scores are BTC {btc_risk}/100 and ETH {eth_risk}/100. The directional view remains conditional on spot acceptance, volume, fresh open interest and executable quotes confirming the level.",
        "zh": "执行摘要：当前判断为{stance}，置信度 {confidence}%。BTC 周度变化 {btc_change}，运行在 {btc_support} 支撑与 {btc_resistance} 阻力之间；ETH 周度变化 {eth_change}，对应区间为 {eth_support} / {eth_resistance}。宏观压力分数为 {macro_score}/100，期权尾部风险评分为 BTC {btc_risk}/100、ETH {eth_risk}/100。方向判断仍取决于现货接受度、成交量、增量未平仓量和可执行报价是否共同确认该价位。",
        "ko": "실행 요약: 현재 판단은 {stance}이며 신뢰도는 {confidence}%입니다. BTC 주간 변화는 {btc_change}이고 {btc_support} 지지와 {btc_resistance} 저항 사이에 있으며, ETH는 {eth_change}로 {eth_support} / {eth_resistance} 구간에 있습니다. 매크로 압력 점수는 {macro_score}/100, 옵션 꼬리위험 점수는 BTC {btc_risk}/100, ETH {eth_risk}/100입니다. 이는 조건부 방향 판단이며 현물 수용, 거래량, 신규 미결제약정과 실행 가능한 호가가 함께 확인될 때만 노출을 늘립니다.",
        "ja": "エグゼクティブ・サマリー：現在の判断は{stance}、確信度は{confidence}%です。BTC の週間変化は {btc_change} で、{btc_support} のサポートと {btc_resistance} のレジスタンスの間にあります。ETH は {eth_change}、水準は {eth_support} / {eth_resistance} です。マクロ圧力は {macro_score}/100、オプションのテールリスクは BTC {btc_risk}/100、ETH {eth_risk}/100 です。これは条件付きの方向判断であり、スポットの受容、出来高、新規建玉、執行可能なクオートが同時に確認された場合だけエクスポージャーを増やします。",
        "es": "Resumen ejecutivo: la postura actual es {stance}, con una confianza del {confidence}%. BTC cambia {btc_change} en la semana y opera entre el soporte {btc_support} y la resistencia {btc_resistance}; ETH cambia {eth_change} y usa {eth_support} / {eth_resistance}. La presión macro es {macro_score}/100 y el riesgo de cola de opciones es BTC {btc_risk}/100 y ETH {eth_risk}/100. Es una lectura direccional condicional: solo se permite aumentar exposición con aceptación del contado, volumen, interés abierto nuevo y cotizaciones ejecutables.",
        "fr": "Résumé exécutif : le biais actuel est {stance}, avec une confiance de {confidence} %. BTC varie de {btc_change} sur la semaine et se situe entre le support {btc_support} et la résistance {btc_resistance} ; ETH varie de {eth_change}, avec {eth_support} / {eth_resistance}. La pression macro est de {macro_score}/100 et le risque de queue options de BTC {btc_risk}/100, ETH {eth_risk}/100. Cette lecture directionnelle est conditionnelle : l'exposition n'augmente qu'après confirmation du spot, du volume, des nouveaux intérêts ouverts et de cotations exécutables.",
        "ru": "Исполнительное резюме: текущий взгляд — {stance}, уверенность {confidence}%. Недельное изменение BTC составляет {btc_change}, диапазон проходит между поддержкой {btc_support} и сопротивлением {btc_resistance}; ETH изменился на {eth_change}, уровни {eth_support} / {eth_resistance}. Макродавление равно {macro_score}/100, риск хвоста по опционам — BTC {btc_risk}/100 и ETH {eth_risk}/100. Это условный направленный взгляд: экспозиция увеличивается только после подтверждения спотом, объемом, новым открытым интересом и исполнимыми котировками.",
        "pt": "Resumo executivo: a postura atual é {stance}, com confiança de {confidence}%. O BTC varia {btc_change} na semana e negocia entre suporte {btc_support} e resistência {btc_resistance}; o ETH varia {eth_change}, com {eth_support} / {eth_resistance}. A pressão macro é {macro_score}/100 e o risco de cauda nas opções é BTC {btc_risk}/100 e ETH {eth_risk}/100. É uma leitura direcional condicional: a exposição só aumenta após confirmação do spot, volume, novo open interest e cotações executáveis.",
    }
    return templates[locale].format(
        stance=copy[stance], confidence=confidence, btc_change=_fmt_pct(btc.week_change_pct),
        btc_support=_fmt_money(btc.support_level), btc_resistance=_fmt_money(btc.resistance_level),
        eth_change=_fmt_pct(eth.week_change_pct), eth_support=_fmt_money(eth.support_level),
        eth_resistance=_fmt_money(eth.resistance_level), macro_score=f"{report.macro_context.score:.0f}",
        btc_risk=f"{btc.tail_risk_score:.0f}", eth_risk=f"{eth.tail_risk_score:.0f}",
    )


def _depth_sections(report: DailyProtectionReport, locale: SupportedContentLocale) -> list[dict[str, Any]]:
    sentences = DEPTH_SENTENCES[locale]
    paragraphs: list[str] = []
    detail_templates = {
        "en": (
            " Spot {spot}; the one-day, one-week and one-month changes are {day} / {week} / {month}.",
            " SMA20/SMA50 are {sma20} / {sma50}; ATM IV is {iv}, with {front} of visible open interest in the front expiry.",
            " Nearby put and call walls are {put} / {call}; the tail-risk score is {risk}/100."
        ),
        "zh": (
            "现价为 {spot}；日、周、月变化分别为 {day} / {week} / {month}。",
            "SMA20/SMA50 为 {sma20} / {sma50}；ATM IV 为 {iv}，近月到期占可见未平仓量 {front}。",
            "现价附近 Put 墙和 Call 墙分别为 {put} / {call}；尾部风险评分为 {risk}/100。"
        ),
        "ko": (
            "현물은 {spot}이며 일간·주간·월간 변화는 {day} / {week} / {month}입니다.",
            "SMA20/SMA50은 {sma20} / {sma50}이고 ATM IV는 {iv}, 근월 만기 비중은 {front}입니다.",
            "현물 인근 풋·콜 월은 {put} / {call}이며 꼬리위험 점수는 {risk}/100입니다."
        ),
        "ja": (
            "スポットは {spot}、日次・週次・月次の変化は {day} / {week} / {month} です。",
            "SMA20/SMA50 は {sma20} / {sma50}、ATM IV は {iv}、フロント満期の可視建玉比率は {front} です。",
            "スポット近辺の put・call ウォールは {put} / {call}、テールリスクスコアは {risk}/100 です。"
        ),
        "es": (
            " El contado está en {spot}; las variaciones diaria, semanal y mensual son {day} / {week} / {month}.",
            " SMA20/SMA50 están en {sma20} / {sma50}; la IV ATM es {iv} y el vencimiento próximo concentra {front} del OI visible.",
            " Los muros put y call cercanos están en {put} / {call}; el riesgo de cola es {risk}/100."
        ),
        "fr": (
            " Le spot est à {spot}; les variations jour, semaine et mois sont de {day} / {week} / {month}.",
            " Les SMA20/SMA50 sont à {sma20} / {sma50}; l'IV ATM est de {iv} et l'échéance proche concentre {front} de l'OI visible.",
            " Les murs put et call proches se situent à {put} / {call}; le risque de queue est de {risk}/100."
        ),
        "ru": (
            " Спот находится на уровне {spot}; дневное, недельное и месячное изменения составляют {day} / {week} / {month}.",
            " SMA20/SMA50 равны {sma20} / {sma50}; ATM IV составляет {iv}, а ближайшая экспирация содержит {front} видимого OI.",
            " Ближайшие put- и call-стены находятся на {put} / {call}; риск хвоста равен {risk}/100."
        ),
        "pt": (
            " O spot está em {spot}; as variações diária, semanal e mensal são {day} / {week} / {month}.",
            " SMA20/SMA50 estão em {sma20} / {sma50}; a IV ATM é {iv}, e o vencimento próximo concentra {front} do OI visível.",
            " As paredes put e call próximas estão em {put} / {call}; o risco de cauda é {risk}/100."
        ),
    }
    for item in report.snapshots:
        nearest_put = _nearest_wall(item.liquidity_walls, item.spot, "P")
        nearest_call = _nearest_wall(item.liquidity_walls, item.spot, "C")
        values = dict(
            spot=_fmt_money(item.spot), day=_fmt_pct(item.day_change_pct), week=_fmt_pct(item.week_change_pct),
            month=_fmt_pct(item.month_change_pct), sma20=_fmt_money(item.sma20), sma50=_fmt_money(item.sma50),
            iv=_fmt_plain_pct(item.atm_iv), front=_fmt_plain_pct(item.front_expiry_share),
            put=_fmt_money(nearest_put.strike if nearest_put else None),
            call=_fmt_money(nearest_call.strike if nearest_call else None), risk=f"{item.tail_risk_score:.0f}",
        )
        chunks = (sentences[:4], sentences[4:7], sentences[7:])
        for pass_index, (context, chunk) in enumerate(zip(DEPTH_PASS_CONTEXT[locale], chunks)):
            detail = detail_templates[locale][pass_index].format(**values)
            paragraphs.append(f"{item.underlying} {context} {' '.join(chunk)}{detail}")
        if locale in DEPTH_SUPPLEMENT:
            extended_values = {
                **values,
                "underlying": item.underlying,
                "support": _fmt_money(item.support_level),
                "resistance": _fmt_money(item.resistance_level),
            }
            paragraphs.extend(template.format(**extended_values) for template in DEPTH_SUPPLEMENT[locale])
    return [{"heading": "Signal quality, multi-horizon confirmation and execution map" if locale == "en" else {
        "zh": "信号质量、多周期确认与执行地图", "ko": "신호 품질, 다중 주기 확인과 실행 지도", "ja": "シグナル品質、複数時間軸の確認と執行マップ", "es": "Calidad de señal, confirmación multihorizonte y mapa de ejecución", "fr": "Qualité du signal, confirmation multi-horizon et carte d'exécution", "ru": "Качество сигнала, подтверждение на горизонтах и карта исполнения", "pt": "Qualidade do sinal, confirmação em múltiplos horizontes e mapa de execução"
    }[locale], "paragraphs": paragraphs}]


INSTITUTIONAL_RESEARCH_COPY: dict[SupportedContentLocale, dict[str, Any]] = {
    "en": {
        "heading": "Objective market view and options scenarios",
        "purpose": "The analysis sets out the conditions under which hedge, upside or premium-exposure decisions would change.",
        "tape": {
            "downside": "a downside-confirmation tape",
            "upside": "an upside-confirmation tape",
            "range": "a range-management tape",
        },
        "market_view": "The current setup is best treated as {tape}, not a standalone directional call. Average 24h spot change is {avg_change:+.1f}%, average options risk score is {avg_risk:.0f}/100, and macro-volatility context is {regime} with a {macro_score:.0f}/100 pressure score. BTC is near {btc_spot} with support / resistance at {btc_support} / {btc_resistance}; ETH is near {eth_spot} with support / resistance at {eth_support} / {eth_resistance}.",
        "no_wall": "no clean visible wall",
        "wall": "{label} near {strike} with OI {open_interest}",
        "put_wall": "put wall",
        "call_wall": "call wall",
        "no_put_ref": "no liquid put reference row is available",
        "put_ref": "{expiry} {underlying} put around {strike}, premium {premium} of spot, liquidity score {liquidity}/100",
        "selloff": "In a selloff, the first confirmation variable is spot acceptance below support accompanied by volume and quote deterioration. The information content increases if put-side OI expands around BTC {btc_put_wall} and ETH {eth_put_wall}, ATM IV rises faster than realized movement, and protection remains executable without stale or wide rows. Liquid protection rows such as {btc_put_ref} provide the clearest downside reference.",
        "rally": "In a rally, the first confirmation variable is spot acceptance above resistance rather than a single wick through the level. The upside case strengthens if call-side positioning absorbs BTC {btc_call_wall} and ETH {eth_call_wall}, new call OI appears with 24h volume confirmation, and IV remains orderly. Risk-defined call exposure or a call spread then provides a more transparent upside expression.",
        "range": "In a range, the useful variable is not direction but premium discipline. Repeated rejection at support and resistance, compression in ATM IV, and OI remaining near visible walls describe a range-management regime. In that setting, liquid strikes and measured execution carry more information than headline levels or urgent market orders.",
        "invalid": "The view is invalidated by a level touch without volume, a volatility move without executable depth, or an options row with stale quotes; none of these observations alone confirms a new regime.",
        "external_heading": "External macro, policy and capital-flow context",
        "external_para": "The following public signals are included as context inputs rather than standalone trade signals. The options view is interpreted alongside spot acceptance, OI, volume, IV behavior and executable spread quality.",
        "external_methodology": "External macro, policy, capital-flow and media signals are collected from public RSS / API-accessible sources and cited as context inputs. Their relevance is assessed against spot acceptance, OI, volume, IV behavior and executable spread quality.",
        "playbook_methodology": "Options scenarios are expressed conditionally. Downside, upside and range cases are tied to observable variables such as spot acceptance, volume, fresh OI, IV behavior and executable spread quality.",
    },
    "zh": {
        "heading": "客观市场观点与期权情景",
        "purpose": "这部分分析描述保护、上行表达或权利金敞口可能发生变化的条件。",
        "tape": {"downside": "下行确认盘面", "upside": "上行确认盘面", "range": "区间管理盘面"},
        "market_view": "当前结构更适合作为{tape}处理，而不是独立方向判断。24 小时现货平均变化为 {avg_change:+.1f}%，期权平均风险评分为 {avg_risk:.0f}/100，宏观波动环境为 {regime}，压力分数 {macro_score:.0f}/100。BTC 位于 {btc_spot} 附近，支撑/阻力为 {btc_support} / {btc_resistance}；ETH 位于 {eth_spot} 附近，支撑/阻力为 {eth_support} / {eth_resistance}。",
        "no_wall": "没有干净的可见流动性墙",
        "wall": "{label}约在 {strike}，OI {open_interest}",
        "put_wall": "Put 墙",
        "call_wall": "Call 墙",
        "no_put_ref": "当前没有可用的高流动性 Put 参考行",
        "put_ref": "{expiry} {underlying} put，行权价约 {strike}，权利金约为现货 {premium}，流动性评分 {liquidity}/100",
        "selloff": "如果市场下跌，第一确认变量是现货在支撑下方被接受，同时成交量放大且报价质量恶化。若 Put 侧 OI 在 BTC {btc_put_wall} 和 ETH {eth_put_wall} 附近扩张，ATM IV 快于实际波动上升，且保护仍能在不跨过陈旧或宽价差报价的情况下执行，下行结构的证据强度会提高；{btc_put_ref} 可作为流动性保护参考。",
        "rally": "如果市场上涨，第一确认变量是现货在阻力上方被接受，而不是单根影线穿越。若 Call 侧仓位吸收 BTC {btc_call_wall} 和 ETH {eth_call_wall}，新的 Call OI 配合 24 小时成交量出现，且 IV 保持有序，上行结构的证据强度会提高；风险定义的 Call 或 Call spread 提供了更透明的表达方式。",
        "range": "如果市场维持区间，核心变量不是方向，而是权利金纪律。现货持续拒绝支撑和阻力两端、ATM IV 压缩、OI 锚定在可见流动性墙附近，共同描述区间管理环境；在这种环境中，高流动性行权价和有节制的执行比新闻价位更具信息量。",
        "invalid": "失效标准需要明确：没有成交量的触价、没有可执行深度的波动率变化，或陈旧期权报价，都不能被视为确认。",
        "external_heading": "外部宏观、政策与资金上下文",
        "external_para": "以下公开信号仅作为上下文输入，不作为独立交易信号。期权观点仍需要现货接受度、OI、成交量、IV 行为和可执行价差质量确认。",
        "external_methodology": "外部宏观、政策、资金流和媒体信号来自公开 RSS / API 可访问来源，并作为上下文引用。其相关性通过现货接受度、OI、成交量、IV 行为和可执行价差质量进行评估。",
        "playbook_methodology": "期权情景采用条件化表达。下行、上行或区间判断均连接到现货接受度、成交量、新增 OI、IV 行为和可执行价差质量等可观察变量。",
    },
    "ko": {
        "heading": "객관적 시장 관점과 옵션 시나리오",
        "purpose": "이 분석은 옵션 데스크의 헤지, 상방 표현, 프리미엄 노출이 바뀌는 조건을 정리합니다.",
        "tape": {"downside": "하방 확인 테이프", "upside": "상방 확인 테이프", "range": "박스권 관리 테이프"},
        "market_view": "현재 구도는 독립적 방향 콜보다 {tape}로 보는 것이 적절합니다. 24시간 평균 현물 변화는 {avg_change:+.1f}%, 평균 옵션 리스크 점수는 {avg_risk:.0f}/100, 매크로 변동성 맥락은 {regime}이며 압력 점수는 {macro_score:.0f}/100입니다. BTC는 {btc_spot} 부근이며 지지/저항은 {btc_support} / {btc_resistance}; ETH는 {eth_spot} 부근이며 지지/저항은 {eth_support} / {eth_resistance}입니다.",
        "no_wall": "명확한 가시 유동성 벽 없음",
        "wall": "{label} {strike} 부근, OI {open_interest}",
        "put_wall": "put 벽",
        "call_wall": "call 벽",
        "no_put_ref": "유동성 있는 put 참고 행 없음",
        "put_ref": "{expiry} {underlying} put {strike} 부근, 프리미엄은 현물의 {premium}, 유동성 점수 {liquidity}/100",
        "selloff": "시장이 하락하면 첫 확인 변수는 거래량과 호가 악화를 동반한 지지 아래 현물 수용입니다. BTC {btc_put_wall} 및 ETH {eth_put_wall} 주변 put-side OI 확대, ATM IV의 실현 움직임 대비 상승 속도, 헤지의 실행 가능성이 함께 나타날 때 하방 구조의 근거가 강해집니다. {btc_put_ref}는 유동적 보호 행의 참고점입니다.",
        "rally": "시장이 상승하면 첫 확인 변수는 단일 윅이 아니라 저항 위 현물 수용입니다. BTC {btc_call_wall} 및 ETH {eth_call_wall}를 call-side 포지셔닝이 흡수하고 신규 call OI와 거래량이 나타나며 IV가 질서 있게 유지될 때 상방 구조의 근거가 강해집니다. 위험이 정의된 call 또는 call spread는 투명한 표현입니다.",
        "range": "시장이 박스권이면 유용한 변수는 방향이 아니라 프리미엄 규율입니다. 지지와 저항 양쪽의 반복적인 거부, ATM IV 압축, 가시 유동성 벽 주변의 OI 고정은 구간 관리 환경을 설명합니다. 이 환경에서는 유동적 행사가와 절제된 실행이 뉴스성 가격대보다 많은 정보를 제공합니다.",
        "invalid": "무효화 기준은 명확합니다. 거래량 없는 레벨 터치, 실행 가능한 깊이 없는 변동성 움직임, 오래된 옵션 호가는 새로운 국면을 확인하지 않습니다.",
        "external_heading": "외부 매크로, 정책 및 자본 흐름 맥락",
        "external_para": "아래 공개 신호는 맥락 입력입니다. 독립 거래 신호가 아니며 옵션 관점은 여전히 현물 수용, OI, 거래량, IV 행동, 실행 가능한 스프레드 품질 확인을 요구합니다.",
        "external_methodology": "외부 매크로, 정책, 자본 흐름 및 미디어 신호는 공개 RSS / API 접근 가능 소스에서 수집됩니다. 이는 맥락 입력으로 인용되며 옵션 구조에 반영되기 전 현물 수용, OI, 거래량, IV 행동, 실행 가능한 스프레드 품질로 확인되어야 합니다.",
        "playbook_methodology": "옵션 플레이북 표현은 조건부입니다. 하방, 상방, 박스권 대응은 현물 수용, 거래량, 신규 OI, IV 행동, 실행 가능한 스프레드 품질 같은 명시적 확인 변수 뒤에만 제시됩니다.",
    },
    "ja": {
        "heading": "客観的な市場見解とオプション・シナリオ",
        "purpose": "この分析は、デスクのヘッジ、上方エクスポージャー、プレミアムエクスポージャーが変化する条件を整理します。",
        "tape": {"downside": "下方確認テープ", "upside": "上方確認テープ", "range": "レンジ管理テープ"},
        "market_view": "現在のセットアップは単独の方向判断ではなく、{tape}として扱うのが適切です。24時間スポット平均変化は {avg_change:+.1f}%、平均オプションリスクスコアは {avg_risk:.0f}/100、マクロ・ボラティリティ環境は {regime}、圧力スコアは {macro_score:.0f}/100 です。BTC は {btc_spot} 付近でサポート/レジスタンスは {btc_support} / {btc_resistance}；ETH は {eth_spot} 付近でサポート/レジスタンスは {eth_support} / {eth_resistance} です。",
        "no_wall": "明確な可視流動性ウォールなし",
        "wall": "{label} は {strike} 付近、OI {open_interest}",
        "put_wall": "put ウォール",
        "call_wall": "call ウォール",
        "no_put_ref": "流動性ある put 参考行はありません",
        "put_ref": "{expiry} {underlying} put、権利行使価格 {strike} 付近、プレミアムはスポットの {premium}、流動性スコア {liquidity}/100",
        "selloff": "市場が下落する場合、最初の確認変数は出来高とクオート悪化を伴うサポート下方でのスポット受容です。BTC {btc_put_wall} と ETH {eth_put_wall} 周辺の put 側 OI 拡大、ATM IV の上昇、ヘッジの執行可能性が重なると、下方構造の根拠は強まります。{btc_put_ref} は流動的な保護行の参考です。",
        "rally": "市場が上昇する場合、最初の確認変数は単一のヒゲではなくレジスタンス上方でのスポット受容です。call 側ポジションが BTC {btc_call_wall} と ETH {eth_call_wall} を吸収し、新規 call OI と出来高が現れ、IV が秩序を保つとき、上方構造の根拠は強まります。リスク定義済み call または call spread は透明な表現です。",
        "range": "市場がレンジ内なら、有用な変数は方向ではなくプレミアム規律です。両側での反復的な拒否、ATM IV の圧縮、可視ウォール付近の OI 固定はレンジ環境を示します。この環境では、流動的なストライクと節度ある執行がニュース性のある水準より多くの情報を持ちます。",
        "invalid": "無効化基準は明示的です。出来高のないレベル接触、実行可能な深さのないボラティリティ変化、古いオプション行は確認として扱いません。",
        "external_heading": "外部マクロ、政策、資本フローの文脈",
        "external_para": "以下の公開シグナルは文脈入力です。単独の取引シグナルではなく、オプション見解にはスポット受容、OI、出来高、IV 挙動、実行可能なスプレッド品質の確認が必要です。",
        "external_methodology": "外部マクロ、政策、資本フロー、メディアシグナルは公開 RSS / API アクセス可能なソースから収集されます。文脈入力として引用され、オプション構造に反映する前にスポット受容、OI、出来高、IV 挙動、実行可能なスプレッド品質で確認される必要があります。",
        "playbook_methodology": "オプション・プレイブックの表現は条件付きです。下方、上方、レンジ対応は、スポット受容、出来高、新規 OI、IV 挙動、実行可能なスプレッド品質といった明示的確認変数の後にのみ示します。",
    },
    "es": {
        "heading": "Vista objetiva de mercado y playbook de opciones",
        "purpose": "El análisis resume las condiciones que pueden cambiar la cobertura, la exposición alcista o la exposición a prima de una mesa.",
        "tape": {"downside": "una cinta de confirmación bajista", "upside": "una cinta de confirmación alcista", "range": "una cinta de gestión de rango"},
        "market_view": "El setup actual debe tratarse como {tape}, no como una llamada direccional aislada. El cambio spot medio de 24h es {avg_change:+.1f}%, la puntuación media de riesgo de opciones es {avg_risk:.0f}/100 y el contexto macro-volatilidad es {regime} con presión {macro_score:.0f}/100. BTC está cerca de {btc_spot}, soporte/resistencia {btc_support} / {btc_resistance}; ETH está cerca de {eth_spot}, soporte/resistencia {eth_support} / {eth_resistance}.",
        "no_wall": "sin muro visible limpio",
        "wall": "{label} cerca de {strike} con OI {open_interest}",
        "put_wall": "muro put",
        "call_wall": "muro call",
        "no_put_ref": "no hay fila put líquida de referencia",
        "put_ref": "put {underlying} {expiry} cerca de {strike}, prima {premium} del spot, liquidez {liquidity}/100",
        "selloff": "Si el mercado cae, la primera variable es aceptación spot bajo soporte con volumen y deterioro de cotizaciones. La expansión del OI put alrededor de BTC {btc_put_wall} y ETH {eth_put_wall}, junto con un alza de ATM IV y cobertura ejecutable, refuerza el caso bajista. {btc_put_ref} ofrece una referencia de protección líquida.",
        "rally": "Si el mercado sube, la primera variable es aceptación spot sobre resistencia, no una sola mecha. La absorción de BTC {btc_call_wall} y ETH {eth_call_wall} por el posicionamiento call, junto con nuevo OI y volumen, refuerza el caso alcista si la IV permanece ordenada. Un call o call spread de riesgo definido ofrece una expresión transparente.",
        "range": "Si el mercado permanece en rango, la variable útil no es dirección sino disciplina de prima. El rechazo repetido de ambos extremos, la compresión de ATM IV y el OI anclado cerca de muros visibles describen un régimen de rango, donde los strikes líquidos aportan más información que la urgencia de mercado.",
        "invalid": "La invalidación es explícita: un toque de nivel sin volumen, un movimiento de volatilidad sin profundidad ejecutable o una fila de opciones obsoleta no son confirmación.",
        "external_heading": "Contexto externo macro, político y de flujos de capital",
        "external_para": "Las siguientes señales públicas se incluyen como contexto. No son señales de trading independientes; la vista de opciones requiere confirmación de aceptación spot, OI, volumen, comportamiento de IV y calidad de spread ejecutable.",
        "external_methodology": "Las señales externas macro, políticas, de flujos de capital y medios se recopilan desde fuentes públicas RSS / API. Se citan como contexto y deben confirmarse con aceptación spot, OI, volumen, IV y calidad de spread ejecutable antes de influir en una estructura de opciones.",
        "playbook_methodology": "El lenguaje del playbook de opciones es condicional. Una respuesta bajista, alcista o de rango solo se formula tras variables explícitas como aceptación spot, volumen, nuevo OI, comportamiento de IV y calidad de spread ejecutable.",
    },
    "fr": {
        "heading": "Vue de marché objective et playbook options",
        "purpose": "L'analyse résume les conditions susceptibles de modifier le hedge, l'exposition haussière ou l'exposition à la prime d'un desk.",
        "tape": {"downside": "un tape de confirmation baissière", "upside": "un tape de confirmation haussière", "range": "un tape de gestion de range"},
        "market_view": "Le setup actuel doit être traité comme {tape}, pas comme un appel directionnel isolé. La variation spot moyenne 24h est {avg_change:+.1f}%, le score moyen de risque options est {avg_risk:.0f}/100 et le contexte macro-volatilité est {regime} avec une pression {macro_score:.0f}/100. BTC est près de {btc_spot}, support/résistance {btc_support} / {btc_resistance}; ETH est près de {eth_spot}, support/résistance {eth_support} / {eth_resistance}.",
        "no_wall": "aucun mur visible propre",
        "wall": "{label} près de {strike} avec OI {open_interest}",
        "put_wall": "mur put",
        "call_wall": "mur call",
        "no_put_ref": "aucune ligne put liquide de référence",
        "put_ref": "put {underlying} {expiry} autour de {strike}, prime {premium} du spot, score de liquidité {liquidity}/100",
        "selloff": "Si le marché baisse, la première variable est l'acceptation spot sous support avec volume et détérioration des quotes. L'expansion de l'OI put autour de BTC {btc_put_wall} et ETH {eth_put_wall}, avec une hausse de l'ATM IV et un hedge exécutable, renforce le cas baissier. {btc_put_ref} offre un repère de protection liquide.",
        "rally": "Si le marché monte, la première variable est l'acceptation spot au-dessus de la résistance, pas une simple mèche. L'absorption de BTC {btc_call_wall} et ETH {eth_call_wall} par le positionnement call, avec nouvel OI et volume, renforce le cas haussier si l'IV reste ordonnée. Un call ou call spread à risque défini offre une expression transparente.",
        "range": "Si le marché reste en range, la variable utile n'est pas la direction mais la discipline de prime. Le rejet répété des deux bornes, la compression de l'ATM IV et l'OI ancré près des murs visibles décrivent un régime de range, où les strikes liquides sont plus informatifs que l'urgence de marché.",
        "invalid": "Les critères d'invalidation sont explicites : un simple toucher sans volume, un mouvement de volatilité sans profondeur exécutable ou une ligne d'options stale ne vaut pas confirmation.",
        "external_heading": "Contexte externe macro, politique et flux de capitaux",
        "external_para": "Les signaux publics ci-dessous sont des entrées de contexte. Ils ne sont pas des signaux de trading autonomes ; la vue options exige confirmation par acceptation spot, OI, volume, comportement IV et qualité de spread exécutable.",
        "external_methodology": "Les signaux externes macro, politiques, flux de capitaux et médias sont collectés depuis des sources publiques RSS / API. Ils sont cités comme contexte et doivent être confirmés par spot, OI, volume, IV et qualité de spread avant d'informer une structure options.",
        "playbook_methodology": "Le langage du playbook options est conditionnel. Une réponse baissière, haussière ou range n'est formulée qu'après variables explicites : acceptation spot, volume, nouvel OI, comportement IV et qualité de spread exécutable.",
    },
    "ru": {
        "heading": "Объективный взгляд на рынок и опционный playbook",
        "purpose": "Анализ описывает условия, при которых меняются хедж, upside-экспозиция или премиальный риск.",
        "tape": {"downside": "ленту подтверждения снижения", "upside": "ленту подтверждения роста", "range": "ленту управления диапазоном"},
        "market_view": "Текущую структуру лучше считать как {tape}, а не самостоятельный directional call. Среднее 24ч изменение спота {avg_change:+.1f}%, средний риск-скор опционов {avg_risk:.0f}/100, макро-волатильностный режим {regime} с давлением {macro_score:.0f}/100. BTC около {btc_spot}, поддержка/сопротивление {btc_support} / {btc_resistance}; ETH около {eth_spot}, поддержка/сопротивление {eth_support} / {eth_resistance}.",
        "no_wall": "нет чистой видимой стены",
        "wall": "{label} около {strike}, OI {open_interest}",
        "put_wall": "put-стена",
        "call_wall": "call-стена",
        "no_put_ref": "нет ликвидной put-строки для ориентира",
        "put_ref": "{expiry} {underlying} put около {strike}, премия {premium} от спота, ликвидность {liquidity}/100",
        "selloff": "Если рынок снижается, первая переменная подтверждения - принятие спота ниже поддержки с объемом и ухудшением котировок. Расширение put-side OI около BTC {btc_put_wall} и ETH {eth_put_wall}, рост ATM IV и сохраняющаяся исполнимость хеджа усиливают сценарий снижения. {btc_put_ref} служит ориентиром ликвидной защиты.",
        "rally": "Если рынок растет, первая переменная - принятие спота выше сопротивления, а не одна тень. Поглощение BTC {btc_call_wall} и ETH {eth_call_wall} call-позиционированием вместе с новым OI и объемом усиливает сценарий роста, если IV остается упорядоченной. Risk-defined call или call spread дают прозрачное выражение.",
        "range": "Если рынок остается в диапазоне, полезная переменная - не направление, а премиальная дисциплина. Повторное отклонение обеих границ, сжатие ATM IV и OI у видимых стен описывают диапазонный режим, где ликвидные страйки информативнее рыночной срочности.",
        "invalid": "Критерии инвалидации явные: касание уровня без объема, движение волатильности без исполнимой глубины или stale-строка опционов не являются подтверждением.",
        "external_heading": "Внешний макро-, политический и capital-flow контекст",
        "external_para": "Следующие публичные сигналы включены как контекст. Это не самостоятельные торговые сигналы; опционный взгляд требует подтверждения спотом, OI, объемом, поведением IV и качеством исполнимого спреда.",
        "external_methodology": "Внешние макро-, политические, capital-flow и медиа-сигналы собираются из публичных RSS / API-источников и цитируются как контекст. Их релевантность оценивается через spot acceptance, OI, объем, поведение IV и качество исполнимого спреда.",
        "playbook_methodology": "Язык опционного playbook условный. Downside, upside или range-ответ формулируется только после явных переменных: spot acceptance, объем, новый OI, поведение IV и качество исполнимого спреда.",
    },
    "pt": {
        "heading": "Visão objetiva de mercado e playbook de opções",
        "purpose": "A análise resume as condições que podem alterar o hedge, a exposição de alta ou a exposição a prêmio da mesa.",
        "tape": {"downside": "uma fita de confirmação de baixa", "upside": "uma fita de confirmação de alta", "range": "uma fita de gestão de faixa"},
        "market_view": "O setup atual deve ser tratado como {tape}, não como chamada direcional isolada. A variação média 24h do spot é {avg_change:+.1f}%, o risco médio de opções é {avg_risk:.0f}/100 e o contexto macro-volatilidade é {regime} com pressão {macro_score:.0f}/100. BTC está perto de {btc_spot}, suporte/resistência {btc_support} / {btc_resistance}; ETH está perto de {eth_spot}, suporte/resistência {eth_support} / {eth_resistance}.",
        "no_wall": "sem parede visível limpa",
        "wall": "{label} perto de {strike} com OI {open_interest}",
        "put_wall": "parede put",
        "call_wall": "parede call",
        "no_put_ref": "nenhuma linha put líquida de referência",
        "put_ref": "put {underlying} {expiry} perto de {strike}, prêmio {premium} do spot, liquidez {liquidity}/100",
        "selloff": "Se o mercado cair, a primeira variável é aceitação spot abaixo do suporte com volume e deterioração de cotações. A expansão do OI put em torno de BTC {btc_put_wall} e ETH {eth_put_wall}, com alta da ATM IV e hedge executável, reforça o cenário de baixa. {btc_put_ref} oferece uma referência de proteção líquida.",
        "rally": "Se o mercado subir, a primeira variável é aceitação spot acima da resistência, não uma única sombra. A absorção de BTC {btc_call_wall} e ETH {eth_call_wall} pelo posicionamento call, com novo OI e volume, reforça o cenário de alta quando a IV permanece ordenada. Call ou call spread de risco definido oferecem uma expressão transparente.",
        "range": "Se o mercado ficar em faixa, a variável útil não é direção, mas disciplina de prêmio. A rejeição repetida dos dois extremos, a compressão da ATM IV e o OI perto de paredes visíveis descrevem um regime de faixa, no qual strikes líquidos são mais informativos que a urgência de mercado.",
        "invalid": "Os critérios de invalidação são explícitos: toque de nível sem volume, movimento de volatilidade sem profundidade executável ou linha de opções obsoleta não contam como confirmação.",
        "external_heading": "Contexto externo macro, político e de fluxos de capital",
        "external_para": "Os sinais públicos abaixo entram como contexto. Não são sinais de trading isolados; a visão de opções exige confirmação por aceitação spot, OI, volume, comportamento de IV e qualidade de spread executável.",
        "external_methodology": "Sinais externos macro, políticos, de fluxos de capital e mídia são coletados de fontes públicas RSS / API. São citados como contexto e devem ser confirmados por spot, OI, volume, IV e qualidade de spread antes de influenciar estruturas de opções.",
        "playbook_methodology": "A linguagem do playbook de opções é condicional. Respostas de baixa, alta ou faixa só são formuladas após variáveis explícitas como aceitação spot, volume, novo OI, comportamento de IV e qualidade de spread executável.",
    },
}


def _institutional_copy(locale: SupportedContentLocale = "en") -> dict[str, Any]:
    return INSTITUTIONAL_RESEARCH_COPY.get(locale, INSTITUTIONAL_RESEARCH_COPY["en"])


def _research_news_limit() -> int:
    return max(1, min(settings.PUBLIC_RESEARCH_NEWS_MAX_ITEMS, 12))


def _report_snapshot(report: DailyProtectionReport, underlying: str) -> ProtectionSnapshot:
    return next(item for item in report.snapshots if item.underlying == underlying)


def _wall_text(item: ProtectionSnapshot, option_type: str, locale: SupportedContentLocale = "en") -> str:
    copy = _institutional_copy(locale)
    wall = _nearest_wall(item.liquidity_walls, item.spot, option_type)
    if wall is None:
        return cast(str, copy["no_wall"])
    label = cast(str, copy["put_wall"] if option_type == "P" else copy["call_wall"])
    return cast(str, copy["wall"]).format(
        label=label,
        strike=_fmt_money(wall.strike),
        open_interest=_fmt_money(wall.open_interest),
    )


def _liquid_put_reference(item: ProtectionSnapshot, locale: SupportedContentLocale = "en") -> str:
    copy = _institutional_copy(locale)
    if not item.legs:
        return cast(str, copy["no_put_ref"])
    leg = max(item.legs, key=lambda candidate: candidate.liquidity_score)
    if leg.strike is None:
        return cast(str, copy["no_put_ref"])
    return cast(str, copy["put_ref"]).format(
        expiry=leg.expiry,
        underlying=item.underlying,
        strike=_fmt_money(leg.strike),
        premium=_fmt_plain_pct(leg.premium_pct, 2),
        liquidity=f"{leg.liquidity_score:.0f}",
    )


def _average_day_change(report: DailyProtectionReport) -> float:
    return _mean_optional([item.day_change_pct for item in report.snapshots]) or 0.0


def _institutional_market_view(report: DailyProtectionReport, locale: SupportedContentLocale = "en") -> str:
    copy = _institutional_copy(locale)
    btc = _report_snapshot(report, "BTC")
    eth = _report_snapshot(report, "ETH")
    avg_change = _average_day_change(report)
    avg_risk = statistics.mean(item.tail_risk_score for item in report.snapshots)
    if avg_change <= -2.0:
        tape = cast(dict[str, str], copy["tape"])["downside"]
    elif avg_change >= 2.0:
        tape = cast(dict[str, str], copy["tape"])["upside"]
    else:
        tape = cast(dict[str, str], copy["tape"])["range"]
    return cast(str, copy["market_view"]).format(
        tape=tape,
        avg_change=avg_change,
        avg_risk=avg_risk,
        regime=report.macro_context.regime,
        macro_score=report.macro_context.score,
        btc_spot=_fmt_money(btc.spot),
        btc_support=_fmt_money(btc.support_level),
        btc_resistance=_fmt_money(btc.resistance_level),
        eth_spot=_fmt_money(eth.spot),
        eth_support=_fmt_money(eth.support_level),
        eth_resistance=_fmt_money(eth.resistance_level),
    )


def _institutional_options_playbook(report: DailyProtectionReport, locale: SupportedContentLocale = "en") -> list[str]:
    copy = _institutional_copy(locale)
    btc = _report_snapshot(report, "BTC")
    eth = _report_snapshot(report, "ETH")
    values = {
        "btc_put_wall": _wall_text(btc, "P", locale),
        "eth_put_wall": _wall_text(eth, "P", locale),
        "btc_call_wall": _wall_text(btc, "C", locale),
        "eth_call_wall": _wall_text(eth, "C", locale),
        "btc_put_ref": _liquid_put_reference(btc, locale),
    }
    return [
        cast(str, copy["selloff"]).format(**values),
        cast(str, copy["rally"]).format(**values),
        cast(str, copy["range"]),
        cast(str, copy["invalid"]),
    ]


def _institutional_research_sections(report: DailyProtectionReport, locale: SupportedContentLocale = "en") -> list[dict[str, Any]]:
    copy = _institutional_copy(locale)
    return [
        {
            "heading": cast(str, copy["heading"]),
            "paragraphs": [
                _institutional_market_view(report, locale),
                cast(str, copy["purpose"]),
            ],
            "bullets": _institutional_options_playbook(report, locale),
        }
    ]


def _external_signal_line(signal: ExternalResearchSignal) -> str:
    published = f" ({signal.published_at[:10]})" if signal.published_at else ""
    return f"{signal.category.title()} / {signal.source}: {signal.title}{published}."


def _external_citation_label(signal: ExternalResearchSignal) -> str:
    label = _clean_external_text(f"{signal.source}: {signal.title}", max_chars=190)
    return label or signal.source[:190] or "Public source"


def _external_research_sections(report: DailyProtectionReport, locale: SupportedContentLocale = "en") -> list[dict[str, Any]]:
    signals = report.macro_context.external_signals[: _research_news_limit()]
    if not signals:
        return []
    copy = _institutional_copy(locale)
    return [
        {
            "heading": cast(str, copy["external_heading"]),
            "paragraphs": [
                cast(str, copy["external_para"]),
            ],
            "bullets": [_external_signal_line(signal) for signal in signals],
        }
    ]


def _article_sections(report: DailyProtectionReport, locale: SupportedContentLocale = "en") -> list[dict[str, Any]]:
    copy = _article_copy(locale)
    sections: list[dict[str, Any]] = []
    for item in report.snapshots:
        best_leg = max(item.legs, key=lambda leg: leg.liquidity_score, default=None)
        nearest_put = _nearest_wall(item.liquidity_walls, item.spot, "P")
        nearest_call = _nearest_wall(item.liquidity_walls, item.spot, "C")
        pcr_bullet = (
            cast(str, copy["pcr"]).format(pcr=item.put_call_ratio)
            if item.put_call_ratio is not None
            else cast(str, copy["pcr_na"])
        )
        option_ref = (
            cast(str, copy["option_ref"]).format(
                expiry=best_leg.expiry,
                underlying=item.underlying,
                strike=_fmt_money(best_leg.strike),
                premium=_fmt_plain_pct(best_leg.premium_pct, 2),
            )
            if best_leg
            else cast(str, copy["option_ref_na"])
        )
        sections.append(
            {
                "heading": cast(str, copy["structure_heading"]).format(underlying=item.underlying),
                "paragraphs": [
                    cast(str, copy["structure_para"]).format(
                        underlying=item.underlying,
                        spot=_fmt_money(item.spot),
                        market_bias=_market_bias(item, locale),
                        support=_fmt_money(item.support_level),
                        resistance=_fmt_money(item.resistance_level),
                        put_wall=_fmt_money(nearest_put.strike if nearest_put else None),
                        call_wall=_fmt_money(nearest_call.strike if nearest_call else None),
                    ),
                    cast(str, copy["vol_para"]).format(
                        atm_iv=_fmt_plain_pct(item.atm_iv),
                        forecast_rv=_fmt_plain_pct(item.forecast_rv),
                        iv_rv=_fmt_pct(item.iv_rv_spread),
                        risk_score=f"{item.tail_risk_score:.0f}",
                        front_expiry=_fmt_plain_pct(item.front_expiry_share),
                    ),
                ],
                "bullets": [
                    cast(str, copy["wall_focus"]).format(
                        put_wall=_fmt_money(nearest_put.strike if nearest_put else None),
                        call_wall=_fmt_money(nearest_call.strike if nearest_call else None),
                    ),
                    pcr_bullet,
                    option_ref,
                ],
            }
        )
    sections.append(
        {
            "heading": cast(str, copy["macro_heading"]),
            "paragraphs": _macro_context_paragraphs(report, locale),
            "bullets": _macro_context_bullets(report, locale),
        }
    )
    sections.extend(_external_research_sections(report, locale))
    sections.extend(_institutional_research_sections(report, locale))
    sections.append(
        {
            "heading": cast(str, copy["risk_heading"]),
            "paragraphs": [
                cast(str, copy["risk_para_1"]),
                cast(str, copy["risk_para_2"]),
            ],
            "bullets": [
                *_risk_points(report, locale),
                *_response_points(report, locale),
            ],
        }
    )
    return sections


def build_article_from_report(
    report: DailyProtectionReport,
    status: str = "published",
    locale: SupportedContentLocale = "en",
) -> ManagedInsightArticlePayload:
    as_of = report.as_of.isoformat()
    slug = f"crypto-options-market-structure-{as_of}"
    btc = next(item for item in report.snapshots if item.underlying == "BTC")
    eth = next(item for item in report.snapshots if item.underlying == "ETH")
    template = _article_template_for_date(report.as_of, locale)
    copy = _article_copy(locale)
    reviewed_at = utc_now_iso()
    support_line = cast(str, copy["support_line"]).format(
        btc_spot=_fmt_money(btc.spot),
        btc_support=_fmt_money(btc.support_level),
        btc_resistance=_fmt_money(btc.resistance_level),
        eth_spot=_fmt_money(eth.spot),
        eth_support=_fmt_money(eth.support_level),
        eth_resistance=_fmt_money(eth.resistance_level),
    )
    intro_variants = cast(dict[str, list[str]], copy["intro"])
    intro = [
        item.format(
            support_line=support_line,
            btc_iv_rv=_fmt_pct(btc.iv_rv_spread),
            eth_iv_rv=_fmt_pct(eth.iv_rv_spread),
            btc_risk=f"{btc.tail_risk_score:.0f}",
            eth_risk=f"{eth.tail_risk_score:.0f}",
            btc_atm_iv=_fmt_plain_pct(btc.atm_iv),
            eth_atm_iv=_fmt_plain_pct(eth.atm_iv),
        )
        for item in intro_variants.get(template["intro_style"], intro_variants["desk"])
    ]
    chart_copy = cast(list[Any], copy["charts"])
    chart_specs = [
        (template["chart_title"], template["chart_description"], f"{template['chart_title']} ({as_of})", report.chart_url),
        (*cast(tuple[str, str, str], chart_copy[1]), report.liquidity_wall_chart_url),
        (*cast(tuple[str, str, str], chart_copy[2]), report.risk_gate_chart_url),
        (*cast(tuple[str, str, str], chart_copy[3]), report.entry_band_chart_url),
        (*cast(tuple[str, str, str], chart_copy[4]), report.execution_discipline_chart_url),
    ]
    citations = [
        ("https://www.okx.com/markets/options", "OKX"),
        ("https://www.deribit.com/options/BTC", "Deribit"),
        ("https://www.binance.com/en/markets/overview", "Binance"),
    ]
    citation_labels = list(cast(list[str], copy["citation_labels"]))
    if report.macro_context.source_status in {MACRO_SOURCE_LIVE_DERIBIT, MACRO_SOURCE_CACHED_DERIBIT}:
        citations.append(("https://www.deribit.com/statistics/BTC/volatility-index", "Deribit Volatility Index"))
        citation_labels.append(_macro_citation_label(locale))
    for signal in report.macro_context.external_signals[: _research_news_limit()]:
        citations.append((signal.url, signal.source))
        citation_labels.append(_external_citation_label(signal))
    methodology = [
        *cast(list[str], copy["methodology"]),
        _macro_methodology_line(locale),
    ]
    playbook_methodology = cast(str, _institutional_copy(locale)["playbook_methodology"])
    if playbook_methodology not in methodology:
        methodology.append(playbook_methodology)
    if report.macro_context.external_signals:
        external_methodology = cast(str, _institutional_copy(locale)["external_methodology"])
        if external_methodology not in methodology:
            methodology.append(external_methodology)
    stance, stance_confidence = _report_stance(report)
    sections = _article_sections(report, locale)
    sections.extend(_depth_sections(report, locale))
    article_intro = [_execution_summary(report, locale), *intro]
    article_takeaways = [
        cast(str, copy["takeaway_levels"]).format(
            btc_support=_fmt_money(btc.support_level),
            btc_resistance=_fmt_money(btc.resistance_level),
            eth_support=_fmt_money(eth.support_level),
            eth_resistance=_fmt_money(eth.resistance_level),
        ),
        *cast(list[str], copy["takeaways"]),
    ]
    body_parts = [*article_intro, *[paragraph for section in sections for paragraph in section["paragraphs"]], *[bullet for section in sections for bullet in (section.get("bullets") or [])], *article_takeaways, *methodology]
    article = ManagedInsightArticlePayload(
        slug=slug,
        title=f"{template['title']}: {copy['pair_label']} ({as_of})",
        description=cast(str, copy["description"]),
        publishedAt=as_of,
        updatedAt=as_of,
        author=cast(str, copy["author"]),
        authorSlug=daily_author_slug(report.as_of),
        category=template["category"],
        readTime=research_read_time(body_parts, locale),
        heroEyebrow=template["eyebrow"],
        intro=article_intro,
        marketStance=stance,
        stanceConfidence=stance_confidence,
        sections=sections,
        takeawayTitle=template["takeaway_title"],
        takeaways=article_takeaways,
        relatedPages=[
            {"title": title, "href": href}
            for title, href in cast(list[tuple[str, str]], copy["related_pages"])
        ],
        pillar="daily_research",
        reportType=cast(str, copy["report_type"]),
        primaryTopicCluster="crypto-options",
        topicClusters=["crypto-options", "bitcoin-options", "ethereum-options", "institutional-crypto-options"],
        topicalKeywords=cast(list[str], copy["topical_keywords"]),
        sourceLanguage="en",
        translationStatus="original" if locale == "en" else "localized",
        reviewStatus="approved",
        reviewedBy="Daily Protection Automation" if locale == "en" else "Daily Protection Code Localization",
        reviewedAt=reviewed_at,
        approvalNotes=cast(str, copy["approval_notes"]),
        methodologyTitle=cast(str, copy["methodology_title"]),
        methodology=methodology,
        citationsTitle=cast(str, copy["citations_title"]),
        citations=[
            {"label": citation_labels[index], "href": href}
            for index, (href, _source) in enumerate(citations)
        ],
        disclaimerTitle=cast(str, copy["disclaimer_title"]),
        disclaimer=cast(list[str], copy["disclaimer"]),
        charts=[
            {
                "title": title,
                "description": description,
                "imageUrl": image_url,
                "alt": alt.format(as_of=as_of),
            }
            for title, description, alt, image_url in chart_specs
        ],
        locale=locale,
        status=status,  # type: ignore[arg-type]
    )
    assert_minimum_research_length(body_parts, locale)
    return article


def render_markdown(article: ManagedInsightArticlePayload) -> str:
    lines = [
        f"# {article.title}",
        "",
        article.description,
        "",
    ]
    for chart in article.charts:
        lines.extend([
            f"![{chart.alt}]({chart.imageUrl})",
            f"*{chart.title}: {chart.description}*",
            "",
        ])
    for paragraph in article.intro:
        lines.extend([paragraph, ""])
    for section in article.sections:
        lines.extend([f"## {section.heading}", ""])
        for paragraph in section.paragraphs:
            lines.extend([paragraph, ""])
        for bullet in section.bullets or []:
            lines.append(f"- {bullet}")
        lines.append("")
    lines.extend([f"## {article.takeawayTitle}", ""])
    for takeaway in article.takeaways:
        lines.append(f"- {takeaway}")
    lines.append("")
    return "\n".join(line for line in lines if line is not None)


async def build_articles_from_report(
    report: DailyProtectionReport,
    status: str = "published",
    locales: list[str] | tuple[str, ...] = ("en",),
) -> tuple[list[ManagedInsightArticlePayload], dict[str, str]]:
    articles: list[ManagedInsightArticlePayload] = []

    for locale in locales:
        if locale not in SUPPORTED_LOCALIZATION_LOCALES:
            supported = ", ".join(SUPPORTED_LOCALIZATION_LOCALES)
            raise ValueError(f"Unsupported content locale '{locale}'. Supported locales: {supported}")
        articles.append(build_article_from_report(report, status=status, locale=cast(SupportedContentLocale, locale)))

    return articles, {}


def _generated_article_stem(article: ManagedInsightArticlePayload) -> str:
    return article.slug if article.locale == "en" else f"{article.slug}.{article.locale}"


async def persist_daily_protection_report(
    report: DailyProtectionReport,
    status: str = "published",
    locales: list[str] | tuple[str, ...] = ("en",),
    prebuilt_articles: list[ManagedInsightArticlePayload] | None = None,
    prebuilt_localization_errors: dict[str, str] | None = None,
) -> dict[str, Any]:
    if prebuilt_articles is None:
        articles, localization_errors = await build_articles_from_report(
            report,
            status=status,
            locales=locales,
        )
    else:
        articles = prebuilt_articles
        localization_errors = prebuilt_localization_errors or {}

    generated_root = content_store.path.parent / "generated_articles"
    generated_root.mkdir(parents=True, exist_ok=True)
    saved_articles: list[dict[str, Any]] = []
    for article in articles:
        saved = await content_store.upsert_article(article)
        markdown = render_markdown(article)
        stem = _generated_article_stem(article)
        (generated_root / f"{stem}.md").write_text(markdown, encoding="utf-8")
        (generated_root / f"{stem}.json").write_text(
            json.dumps(article.model_dump(), ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        saved_articles.append(
            {
                "slug": article.slug,
                "title": article.title,
                "locale": article.locale,
                "translationStatus": article.translationStatus,
                "status": status,
                "savedAt": saved.get("savedAt"),
                "markdownPath": str(generated_root / f"{stem}.md"),
                "jsonPath": str(generated_root / f"{stem}.json"),
            }
        )

    english_article = next((article for article in articles if article.locale == "en"), articles[0])
    return {
        "slug": english_article.slug,
        "title": english_article.title,
        "status": status,
        "locales": [article.locale for article in articles],
        "localizedArticles": saved_articles,
        "localizationErrors": localization_errors,
        "chartUrl": report.chart_url,
        "chartPath": str(report.chart_path),
        "liquidityWallChartUrl": report.liquidity_wall_chart_url,
        "liquidityWallChartPath": str(report.liquidity_wall_chart_path),
        "riskGateChartUrl": report.risk_gate_chart_url,
        "riskGateChartPath": str(report.risk_gate_chart_path),
        "entryBandChartUrl": report.entry_band_chart_url,
        "entryBandChartPath": str(report.entry_band_chart_path),
        "executionDisciplineChartUrl": report.execution_discipline_chart_url,
        "executionDisciplineChartPath": str(report.execution_discipline_chart_path),
        "savedAt": saved_articles[0].get("savedAt") if saved_articles else None,
    }
