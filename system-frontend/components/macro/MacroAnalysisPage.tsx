'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Brain,
  Gauge,
  RefreshCw,
  Thermometer,
  TrendingUp,
} from 'lucide-react'
import { PageMetaStrip } from '@/components/layout/PageMetaStrip'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import { useTranslation, type Locale } from '@/lib/i18n'
import { useMarketFilters } from '@/lib/market-filters'
import {
  getMacroDashboard,
  type MacroAssetSignal,
  type MacroCentralBankCommunication,
  type MacroDashboardResponse,
  type MacroExpectationEvent,
  type MacroOfficialIndicator,
  type MacroOfficialRelease,
  type MacroOfficialSourceStatus,
  type MacroTradeSetup,
} from '@/lib/macro-api'
import EquityMacroContext from '@/components/macro/EquityMacroContext'

type Mode = 'monitoring' | 'calculation' | 'trading'

type MacroUiCopy = {
  modelName: string
  refresh: string
  loading: string
  empty: string
  sourcePrefix: string
  sourceFallback: string
  disclaimer: string
  officialSourceAccessLimited: string
  updatedAt: string
  guidance: string
  modes: Record<Mode, { title: string; subtitle: string; tag: string }>
  categories: Record<string, string>
  metrics: {
    macroTemperature: string
    policySurpriseRisk: string
    inflationPressure: string
    energyGeopolitics: string
    eventCount: string
    officialDataQuality: string
    easingProbability: string
    crossAssetPressure: string
  }
  panels: {
    officialMacroData: string
    reactionFunction: string
    officialCalendar: string
    centralBankCommunications: string
    tradeConclusion: string
    assetPricingPressure: string
  }
  labels: {
    easingProbability: string
    surpriseRisk: string
    confidence: string
    calendarStatus: string
    consensusStatus: string
    releaseCount: string
    event: string
    marketConsensus: string
    volume24h: string
    acceleration: string
    quality: string
    shock: string
    temperature: string
    totalEvScore: string
    macroRegime: string
    actual: string
    prior: string
    releaseTime: string
    releaseStatus: string
    consensusValue: string
    consensusSource: string
    marketProbability: string
    marketProbabilityShort: string
    modelProbability: string
    expectationGap: string
    evScore: string
    impliedValue: string
    volatilityPressure: string
    volume: string
    liquidity: string
    marketDetails: string
    marketBook: string
    marketQuestion: string
    marketCount: string
    marketGroup: string
    metric: string
    window: string
    liquidityTier: string
    history24h: string
    historyPoints: string
    gapNote: string
    yes: string
    no: string
    bid: string
    ask: string
    spread: string
    assetTransmission: string
    noAssetTransmission: string
    drivers: string
    noMarketLines: string
    decisionCut: string
    decisionHike: string
    decisionHold: string
    priceThreshold: string
    outcomeUnavailable: string
  }
}

const categories = ['all', 'monetary_policy', 'inflation', 'growth', 'energy', 'geopolitics', 'crypto_macro']

const enCopy: MacroUiCopy = {
  modelName: 'Macro Expectation Model',
  refresh: 'Refresh',
  loading: 'Loading macro expectation data',
  empty: 'No macro expectations match the current filter',
  sourcePrefix: 'Research feed',
  sourceFallback: 'market-implied macro feed',
  disclaimer:
    'Prediction-market prices are market-implied probabilities, not official probabilities or trading advice. This page is for macro expectation monitoring and research analysis; execution remains gated by independent risk controls.',
  officialSourceAccessLimited:
    'BLS official calendar blocks automated access at the moment. The desk falls back to stored calendar data, other public official sources, and market event windows; the macro model is not blocked.',
  updatedAt: 'Updated at',
  guidance: 'guidance',
  modes: {
    monitoring: {
      title: 'Macro Data Monitoring',
      subtitle:
        'Monitor high-volume macro and breaking-event expectation markets across probability, liquidity, temperature, and event urgency.',
      tag: 'Macro Monitor',
    },
    calculation: {
      title: 'Macro Data Calculation',
      subtitle:
        'Place market-implied probability, event quality, macro shock pressure, and upcoming official data windows on one calculation layer.',
      tag: 'Macro Calculation',
    },
    trading: {
      title: 'Macro Trade Analysis',
      subtitle:
        'Start with expectation gaps and asset repricing pressure, then evaluate direction, odds quality, and no-trade conditions.',
      tag: 'Macro Trade',
    },
  },
  categories: {
    all: 'All',
    monetary_policy: 'Central banks',
    inflation: 'Inflation',
    growth: 'Growth',
    labor: 'Labor',
    energy: 'Energy',
    geopolitics: 'Geopolitics',
    trade_policy: 'Trade',
    crypto_macro: 'Crypto macro',
    financial_stability: 'Financial stability',
    breaking_event: 'Breaking events',
  },
  metrics: {
    macroTemperature: 'Macro Temperature',
    policySurpriseRisk: 'Policy Surprise Risk',
    inflationPressure: 'Inflation Pressure',
    energyGeopolitics: 'Energy / Geopolitics',
    eventCount: 'Event Count',
    officialDataQuality: 'Official Data Quality',
    easingProbability: 'Central-Bank Easing Probability',
    crossAssetPressure: 'Cross-Asset Pressure',
  },
  panels: {
    officialMacroData: 'Official Macro Data',
    reactionFunction: 'Central-Bank Reaction Function',
    officialCalendar: 'Official Calendar',
    centralBankCommunications: 'Central-Bank Statements / Minutes / Speeches',
    tradeConclusion: 'Trade Conclusion',
    assetPricingPressure: 'Asset Pricing Pressure',
  },
  labels: {
    easingProbability: 'Easing Probability',
    surpriseRisk: 'Surprise Risk',
    confidence: 'Confidence',
    calendarStatus: 'Calendar Status',
    consensusStatus: 'Consensus Status',
    releaseCount: 'Release Count',
    event: 'Event',
    marketConsensus: 'Market Consensus',
    volume24h: '24H',
    acceleration: 'Acceleration',
    quality: 'Quality',
    shock: 'Shock',
    temperature: 'Temperature',
    totalEvScore: 'Total EV Score',
    macroRegime: 'Macro Regime',
    actual: 'actual',
    prior: 'prior',
    releaseTime: 'release time',
    releaseStatus: 'release status',
    consensusValue: 'consensus value',
    consensusSource: 'consensus source',
    marketProbability: 'Market Probability',
    marketProbabilityShort: 'mkt prob',
    modelProbability: 'Model Probability',
    expectationGap: 'Expectation Gap',
    evScore: 'EV Score',
    impliedValue: 'implied value',
    volatilityPressure: 'Volatility Pressure',
    volume: 'Volume',
    liquidity: 'Liquidity',
    marketDetails: 'Market Detail',
    marketBook: 'Market Lines',
    marketQuestion: 'Market question',
    marketCount: 'Lines',
    marketGroup: 'Group',
    metric: 'Metric',
    window: 'Window',
    liquidityTier: 'Liquidity Tier',
    history24h: '24H Change',
    historyPoints: 'History Points',
    gapNote: 'Gap Note',
    yes: 'Yes',
    no: 'No',
    bid: 'Bid',
    ask: 'Ask',
    spread: 'Spread',
    assetTransmission: 'Asset Transmission',
    noAssetTransmission: 'No selected-symbol transmission evidence is available.',
    drivers: 'Drivers',
    noMarketLines: 'No market lines are available for this event yet.',
    decisionCut: 'Rate cut',
    decisionHike: 'Rate hike',
    decisionHold: 'Hold / no change',
    priceThreshold: 'Price threshold',
    outcomeUnavailable: 'Not shown in top markets',
  },
}

const zhCopy: MacroUiCopy = {
  modelName: '宏观预期模型',
  refresh: '刷新',
  loading: '正在加载宏观预期数据',
  empty: '暂无符合条件的宏观预期',
  sourcePrefix: '研究数据流',
  sourceFallback: '市场隐含宏观预期',
  disclaimer:
    '预测市场价格是市场隐含概率，不是官方概率，也不构成交易建议。当前阶段用于宏观预期监控和研究分析，交易执行仍由独立风险门控制。',
  officialSourceAccessLimited:
    'BLS 官方日历源当前限制自动访问，系统已降级使用已落库日历、其他官方公开源和市场事件窗口；这不是宏观模型失败。',
  updatedAt: '更新时间',
  guidance: '指引',
  modes: {
    monitoring: {
      title: '宏观数据监控',
      subtitle: '监控高成交额宏观与突发事件预期市场，观察概率、流动性、温度和事件紧迫度。',
      tag: 'Macro Monitor',
    },
    calculation: {
      title: '宏观数据计算',
      subtitle: '把预测市场概率、事件质量、宏观冲击和未来官方数据窗口放在同一张计算表中。',
      tag: 'Macro Calculation',
    },
    trading: {
      title: '宏观交易分析',
      subtitle: '先看预期差和资产重定价压力，再判断交易方向、赔率质量和不交易条件。',
      tag: 'Macro Trade',
    },
  },
  categories: {
    all: '全部',
    monetary_policy: '央行',
    inflation: '通胀',
    growth: '增长',
    labor: '就业',
    energy: '能源',
    geopolitics: '地缘',
    trade_policy: '贸易',
    crypto_macro: '加密宏观',
    financial_stability: '金融稳定',
    breaking_event: '突发',
  },
  metrics: {
    macroTemperature: '宏观温度',
    policySurpriseRisk: '政策意外风险',
    inflationPressure: '通胀压力',
    energyGeopolitics: '能源/地缘',
    eventCount: '事件数量',
    officialDataQuality: '官方数据质量',
    easingProbability: '央行宽松概率',
    crossAssetPressure: '跨资产压力',
  },
  panels: {
    officialMacroData: '官方宏观数据',
    reactionFunction: '央行反应函数',
    officialCalendar: '官方日历',
    centralBankCommunications: '央行声明/纪要/讲话',
    tradeConclusion: '交易结论',
    assetPricingPressure: '资产定价压力',
  },
  labels: {
    easingProbability: '宽松概率',
    surpriseRisk: '意外风险',
    confidence: '置信度',
    calendarStatus: '日历状态',
    consensusStatus: '共识状态',
    releaseCount: '发布数',
    event: '事件',
    marketConsensus: '市场共识',
    volume24h: '24H',
    acceleration: '加速度',
    quality: '质量',
    shock: '冲击',
    temperature: '温度',
    totalEvScore: 'EV总分',
    macroRegime: '宏观状态',
    actual: '实际值',
    prior: '前值',
    releaseTime: '发布时间',
    releaseStatus: '发布状态',
    consensusValue: '共识值',
    consensusSource: '共识来源',
    marketProbability: '市场概率',
    marketProbabilityShort: '市场概率',
    modelProbability: '模型概率',
    expectationGap: '预期差',
    evScore: 'EV分',
    impliedValue: '隐含值',
    volatilityPressure: '波动压力',
    volume: '成交',
    liquidity: '流动性',
    marketDetails: '市场细节',
    marketBook: '盘口结构',
    marketQuestion: '市场问题',
    marketCount: '盘口数',
    marketGroup: '事件分组',
    metric: '指标',
    window: '窗口',
    liquidityTier: '流动性档位',
    history24h: '24H变化',
    historyPoints: '历史点',
    gapNote: '预期差解释',
    yes: '是',
    no: '否',
    bid: '买价',
    ask: '卖价',
    spread: '价差',
    assetTransmission: '资产传导',
    noAssetTransmission: '暂无选中标的的资产传导证据。',
    drivers: '驱动因素',
    noMarketLines: '该事件暂未返回可展示盘口。',
    decisionCut: '降息',
    decisionHike: '加息',
    decisionHold: '维持不变',
    priceThreshold: '价格阈值',
    outcomeUnavailable: '未进入高流动性子市场',
  },
}

type MacroCopyOverrides = Partial<Omit<MacroUiCopy, 'modes' | 'categories' | 'metrics' | 'panels' | 'labels'>> & {
  modes?: Partial<Record<Mode, { title: string; subtitle: string; tag: string }>>
  categories?: Partial<Record<string, string>>
  metrics?: Partial<MacroUiCopy['metrics']>
  panels?: Partial<MacroUiCopy['panels']>
  labels?: Partial<MacroUiCopy['labels']>
}

function withMacroCopy(base: MacroUiCopy, overrides: MacroCopyOverrides): MacroUiCopy {
  return {
    ...base,
    ...overrides,
    modes: { ...base.modes, ...(overrides.modes ?? {}) } as MacroUiCopy['modes'],
    categories: { ...base.categories, ...(overrides.categories ?? {}) } as MacroUiCopy['categories'],
    metrics: { ...base.metrics, ...(overrides.metrics ?? {}) } as MacroUiCopy['metrics'],
    panels: { ...base.panels, ...(overrides.panels ?? {}) } as MacroUiCopy['panels'],
    labels: { ...base.labels, ...(overrides.labels ?? {}) } as MacroUiCopy['labels'],
  }
}

const macroCopy: Record<Locale, MacroUiCopy> = {
  en: enCopy,
  zh: zhCopy,
  ko: withMacroCopy(enCopy, {
    modelName: '매크로 기대 모델',
    refresh: '새로고침',
    loading: '매크로 기대 데이터를 불러오는 중',
    empty: '현재 필터에 맞는 매크로 기대가 없습니다',
    sourcePrefix: '리서치 피드',
    sourceFallback: '시장 내재 매크로 기대',
    officialSourceAccessLimited: 'BLS 공식 일정 소스가 현재 자동 접근을 제한하고 있습니다. 데스크는 저장된 일정 데이터, 다른 공개 공식 소스, 시장 이벤트 창으로 대체하며 매크로 모델은 차단되지 않습니다.',
    modes: {
      monitoring: { title: '매크로 데이터 모니터링', subtitle: '거시 및 돌발 이벤트 기대 시장의 확률, 유동성, 온도, 긴급도를 모니터링합니다.', tag: 'Macro Monitor' },
      calculation: { title: '매크로 데이터 계산', subtitle: '시장 기대, 이벤트 품질, 거시 충격, 공식 데이터 창을 하나의 계산 계층에 배치합니다.', tag: 'Macro Calculation' },
      trading: { title: '매크로 거래 분석', subtitle: '기대 차이와 자산 재평가 압력을 본 뒤 방향, 배당 품질, 비거래 조건을 평가합니다.', tag: 'Macro Trade' },
    },
    categories: { all: '전체', monetary_policy: '중앙은행', inflation: '인플레이션', growth: '성장', labor: '고용', energy: '에너지', geopolitics: '지정학', trade_policy: '무역', crypto_macro: '크립토 매크로', financial_stability: '금융 안정', breaking_event: '돌발 이벤트' },
    metrics: { macroTemperature: '매크로 온도', policySurpriseRisk: '정책 서프라이즈 위험', inflationPressure: '인플레이션 압력', energyGeopolitics: '에너지 / 지정학', eventCount: '이벤트 수', officialDataQuality: '공식 데이터 품질', easingProbability: '완화 확률', crossAssetPressure: '크로스에셋 압력' },
    panels: { officialMacroData: '공식 매크로 데이터', reactionFunction: '중앙은행 반응 함수', officialCalendar: '공식 일정', centralBankCommunications: '중앙은행 성명 / 의사록 / 연설', tradeConclusion: '거래 결론', assetPricingPressure: '자산 가격 압력' },
    labels: { easingProbability: '완화 확률', surpriseRisk: '서프라이즈 위험', confidence: '신뢰도', calendarStatus: '일정 상태', consensusStatus: '컨센서스 상태', releaseCount: '발표 수', event: '이벤트', marketConsensus: '시장 컨센서스', acceleration: '가속도', quality: '품질', shock: '충격', temperature: '온도', totalEvScore: '총 EV 점수', macroRegime: '매크로 국면', actual: '실제', consensusValue: '컨센서스', marketProbability: '시장 확률', marketProbabilityShort: '시장 확률', modelProbability: '모델 확률', expectationGap: '기대 차이', evScore: 'EV 점수', impliedValue: '내재값', volatilityPressure: '변동성 압력', volume: '거래', liquidity: '유동성', marketDetails: '시장 세부', marketBook: '시장 라인', marketQuestion: '시장 질문', marketCount: '라인 수', yes: '예', no: '아니오', bid: '매수', ask: '매도', spread: '스프레드', assetTransmission: '자산 전이', drivers: '동인', noMarketLines: '표시 가능한 시장 라인이 아직 없습니다.', decisionCut: '금리 인하', decisionHike: '금리 인상', decisionHold: '동결', priceThreshold: '가격 기준', outcomeUnavailable: '상위 유동성 시장에 없음' },
  }),
  ja: withMacroCopy(enCopy, {
    modelName: 'マクロ期待モデル',
    refresh: '更新',
    loading: 'マクロ期待データを読み込み中',
    empty: '現在の条件に一致するマクロ期待はありません',
    sourcePrefix: 'リサーチフィード',
    sourceFallback: '市場インプライドのマクロ期待',
    officialSourceAccessLimited: 'BLS 公式カレンダーは現在、自動アクセスを制限しています。デスクは保存済みカレンダー、他の公開公式ソース、市場イベントウィンドウへフォールバックしており、マクロモデル自体は停止していません。',
    modes: {
      monitoring: { title: 'マクロデータ監視', subtitle: 'マクロと突発イベントの期待市場について、確率、流動性、温度、緊急度を監視します。', tag: 'Macro Monitor' },
      calculation: { title: 'マクロデータ計算', subtitle: '市場期待、イベント品質、マクロショック、公式データの窓を同じ計算レイヤーに置きます。', tag: 'Macro Calculation' },
      trading: { title: 'マクロ取引分析', subtitle: '期待ギャップと資産再評価圧力を確認し、方向、オッズ品質、ノートレード条件を評価します。', tag: 'Macro Trade' },
    },
    categories: { all: 'すべて', monetary_policy: '中央銀行', inflation: 'インフレ', growth: '成長', labor: '雇用', energy: 'エネルギー', geopolitics: '地政学', trade_policy: '貿易', crypto_macro: '暗号資産マクロ', financial_stability: '金融安定', breaking_event: '突発イベント' },
    metrics: { macroTemperature: 'マクロ温度', policySurpriseRisk: '政策サプライズリスク', inflationPressure: 'インフレ圧力', energyGeopolitics: 'エネルギー / 地政学', eventCount: 'イベント数', officialDataQuality: '公式データ品質', easingProbability: '緩和確率', crossAssetPressure: 'クロスアセット圧力' },
    panels: { officialMacroData: '公式マクロデータ', reactionFunction: '中央銀行反応関数', officialCalendar: '公式カレンダー', centralBankCommunications: '中央銀行声明 / 議事要旨 / 発言', tradeConclusion: '取引結論', assetPricingPressure: '資産価格圧力' },
    labels: { easingProbability: '緩和確率', surpriseRisk: 'サプライズリスク', confidence: '信頼度', calendarStatus: 'カレンダー状態', consensusStatus: 'コンセンサス状態', releaseCount: '発表数', event: 'イベント', marketConsensus: '市場コンセンサス', acceleration: '加速度', quality: '品質', shock: 'ショック', temperature: '温度', totalEvScore: '総EVスコア', macroRegime: 'マクロ局面', actual: '実績', consensusValue: 'コンセンサス', marketProbability: '市場確率', marketProbabilityShort: '市場確率', modelProbability: 'モデル確率', expectationGap: '期待ギャップ', evScore: 'EVスコア', impliedValue: 'インプライド値', volatilityPressure: 'ボラティリティ圧力', volume: '出来高', liquidity: '流動性', marketDetails: '市場詳細', marketBook: '市場ライン', marketQuestion: '市場の質問', marketCount: 'ライン数', yes: 'はい', no: 'いいえ', bid: 'ビッド', ask: 'アスク', spread: 'スプレッド', assetTransmission: '資産伝播', drivers: 'ドライバー', noMarketLines: '表示可能な市場ラインはまだありません。', decisionCut: '利下げ', decisionHike: '利上げ', decisionHold: '据え置き', priceThreshold: '価格しきい値', outcomeUnavailable: '上位流動性市場に未表示' },
  }),
  es: withMacroCopy(enCopy, {
    modelName: 'Modelo de expectativas macro',
    refresh: 'Actualizar',
    loading: 'Cargando datos de expectativas macro',
    empty: 'No hay expectativas macro para el filtro actual',
    sourcePrefix: 'Feed de investigación',
    sourceFallback: 'expectativas macro implícitas de mercado',
    officialSourceAccessLimited: 'El calendario oficial de BLS limita actualmente el acceso automatizado. El desk recurre a datos de calendario ya almacenados, otras fuentes oficiales públicas y ventanas de eventos de mercado; el modelo macro no queda bloqueado.',
    modes: {
      monitoring: { title: 'Monitoreo de datos macro', subtitle: 'Monitorea mercados de expectativas macro y eventos de ruptura por probabilidad, liquidez, temperatura y urgencia.', tag: 'Macro Monitor' },
      calculation: { title: 'Cálculo de datos macro', subtitle: 'Une expectativa de mercado, calidad del evento, presión macro y ventanas de datos oficiales en una capa de cálculo.', tag: 'Macro Calculation' },
      trading: { title: 'Análisis de trading macro', subtitle: 'Evalúa brechas de expectativa, presión de repricing, dirección, calidad de odds y condiciones para no operar.', tag: 'Macro Trade' },
    },
    categories: { all: 'Todo', monetary_policy: 'Bancos centrales', inflation: 'Inflación', growth: 'Crecimiento', labor: 'Empleo', energy: 'Energía', geopolitics: 'Geopolítica', trade_policy: 'Comercio', crypto_macro: 'Cripto macro', financial_stability: 'Estabilidad financiera', breaking_event: 'Eventos de ruptura' },
    metrics: { macroTemperature: 'Temperatura macro', policySurpriseRisk: 'Riesgo de sorpresa política', inflationPressure: 'Presión inflacionaria', energyGeopolitics: 'Energía / geopolítica', eventCount: 'Eventos', officialDataQuality: 'Calidad de datos oficiales', easingProbability: 'Prob. de relajación', crossAssetPressure: 'Presión cross-asset' },
    panels: { officialMacroData: 'Datos macro oficiales', reactionFunction: 'Función de reacción del banco central', officialCalendar: 'Calendario oficial', centralBankCommunications: 'Comunicados / actas / discursos', tradeConclusion: 'Conclusión de trading', assetPricingPressure: 'Presión de valoración de activos' },
    labels: { easingProbability: 'Prob. de relajación', surpriseRisk: 'Riesgo de sorpresa', confidence: 'Confianza', calendarStatus: 'Estado del calendario', consensusStatus: 'Estado de consenso', releaseCount: 'Publicaciones', event: 'Evento', marketConsensus: 'Consenso de mercado', acceleration: 'Aceleración', quality: 'Calidad', shock: 'Choque', temperature: 'Temperatura', totalEvScore: 'EV total', macroRegime: 'Régimen macro', actual: 'real', consensusValue: 'consenso', marketProbability: 'Probabilidad de mercado', marketProbabilityShort: 'prob. mercado', modelProbability: 'Probabilidad del modelo', expectationGap: 'Brecha de expectativa', evScore: 'EV', impliedValue: 'valor implícito', volatilityPressure: 'Presión de volatilidad', volume: 'Volumen', liquidity: 'Liquidez', marketDetails: 'Detalle del mercado', marketBook: 'Líneas de mercado', marketQuestion: 'Pregunta del mercado', marketCount: 'Líneas', yes: 'Sí', no: 'No', bid: 'Compra', ask: 'Venta', spread: 'Spread', assetTransmission: 'Transmisión a activos', drivers: 'Motores', noMarketLines: 'Aún no hay líneas de mercado disponibles.', decisionCut: 'Recorte de tasas', decisionHike: 'Subida de tasas', decisionHold: 'Sin cambios', priceThreshold: 'Umbral de precio', outcomeUnavailable: 'No aparece en mercados principales' },
  }),
  fr: withMacroCopy(enCopy, {
    modelName: 'Modèle d’anticipations macro',
    refresh: 'Actualiser',
    loading: 'Chargement des données macro',
    empty: 'Aucune anticipation macro ne correspond au filtre actuel',
    sourcePrefix: 'Flux de recherche',
    sourceFallback: 'anticipations macro implicites du marché',
    officialSourceAccessLimited: 'Le calendrier officiel du BLS limite actuellement l’accès automatisé. Le desk se rabat sur le calendrier déjà stocké, d’autres sources officielles publiques et les fenêtres d’événements de marché ; le modèle macro n’est pas bloqué.',
    modes: {
      monitoring: { title: 'Suivi des données macro', subtitle: 'Suivre les marchés d’anticipations macro et événements de rupture par probabilité, liquidité, température et urgence.', tag: 'Macro Monitor' },
      calculation: { title: 'Calcul des données macro', subtitle: 'Mettre attentes de marché, qualité d’événement, pression macro et fenêtres officielles dans une même couche de calcul.', tag: 'Macro Calculation' },
      trading: { title: 'Analyse de trading macro', subtitle: 'Évaluer les écarts d’anticipation, la pression de repricing, la direction, la qualité des cotes et les conditions de non-trade.', tag: 'Macro Trade' },
    },
    categories: { all: 'Tout', monetary_policy: 'Banques centrales', inflation: 'Inflation', growth: 'Croissance', labor: 'Emploi', energy: 'Énergie', geopolitics: 'Géopolitique', trade_policy: 'Commerce', crypto_macro: 'Crypto macro', financial_stability: 'Stabilité financière', breaking_event: 'Événements de rupture' },
    metrics: { macroTemperature: 'Température macro', policySurpriseRisk: 'Risque de surprise politique', inflationPressure: 'Pression inflationniste', energyGeopolitics: 'Énergie / géopolitique', eventCount: 'Événements', officialDataQuality: 'Qualité des données officielles', easingProbability: 'Prob. d’assouplissement', crossAssetPressure: 'Pression cross-asset' },
    panels: { officialMacroData: 'Données macro officielles', reactionFunction: 'Fonction de réaction de la banque centrale', officialCalendar: 'Calendrier officiel', centralBankCommunications: 'Communiqués / minutes / discours', tradeConclusion: 'Conclusion de trading', assetPricingPressure: 'Pression de valorisation d’actifs' },
    labels: { easingProbability: 'Prob. d’assouplissement', surpriseRisk: 'Risque de surprise', confidence: 'Confiance', calendarStatus: 'État du calendrier', consensusStatus: 'État du consensus', releaseCount: 'Publications', event: 'Événement', marketConsensus: 'Consensus de marché', acceleration: 'Accélération', quality: 'Qualité', shock: 'Choc', temperature: 'Température', totalEvScore: 'Score EV total', macroRegime: 'Régime macro', actual: 'réel', consensusValue: 'consensus', marketProbability: 'Probabilité de marché', marketProbabilityShort: 'prob. marché', modelProbability: 'Probabilité modèle', expectationGap: 'Écart d’anticipation', evScore: 'Score EV', impliedValue: 'valeur implicite', volatilityPressure: 'Pression de volatilité', volume: 'Volume', liquidity: 'Liquidité', marketDetails: 'Détail du marché', marketBook: 'Lignes de marché', marketQuestion: 'Question du marché', marketCount: 'Lignes', yes: 'Oui', no: 'Non', bid: 'Bid', ask: 'Ask', spread: 'Spread', assetTransmission: 'Transmission aux actifs', drivers: 'Moteurs', noMarketLines: 'Aucune ligne de marché disponible pour le moment.', decisionCut: 'Baisse de taux', decisionHike: 'Hausse de taux', decisionHold: 'Maintien', priceThreshold: 'Seuil de prix', outcomeUnavailable: 'Absent des principaux marchés' },
  }),
  ru: withMacroCopy(enCopy, {
    modelName: 'Модель макроожиданий',
    refresh: 'Обновить',
    loading: 'Загрузка данных макроожиданий',
    empty: 'Нет макроожиданий для текущего фильтра',
    sourcePrefix: 'Исследовательский поток',
    sourceFallback: 'рыночные макроожидания',
    officialSourceAccessLimited: 'Официальный календарь BLS сейчас ограничивает автоматический доступ. Терминал использует сохраненные календарные данные, другие публичные официальные источники и рыночные окна событий; макромодель не заблокирована.',
    modes: {
      monitoring: { title: 'Мониторинг макроданных', subtitle: 'Мониторинг рынков макроожиданий и экстренных событий по вероятности, ликвидности, температуре и срочности.', tag: 'Macro Monitor' },
      calculation: { title: 'Расчет макроданных', subtitle: 'Объединяем рыночные ожидания, качество события, макрошок и окна официальных данных в одном расчетном слое.', tag: 'Macro Calculation' },
      trading: { title: 'Макроанализ сделок', subtitle: 'Оцениваем разрыв ожиданий, давление переоценки активов, направление, качество коэффициентов и условия отказа от сделки.', tag: 'Macro Trade' },
    },
    categories: { all: 'Все', monetary_policy: 'Центробанки', inflation: 'Инфляция', growth: 'Рост', labor: 'Занятость', energy: 'Энергия', geopolitics: 'Геополитика', trade_policy: 'Торговля', crypto_macro: 'Крипто-макро', financial_stability: 'Финансовая стабильность', breaking_event: 'Экстренные события' },
    metrics: { macroTemperature: 'Макротемпература', policySurpriseRisk: 'Риск сюрприза политики', inflationPressure: 'Инфляционное давление', energyGeopolitics: 'Энергия / геополитика', eventCount: 'События', officialDataQuality: 'Качество официальных данных', easingProbability: 'Вероятность смягчения', crossAssetPressure: 'Давление по активам' },
    panels: { officialMacroData: 'Официальные макроданные', reactionFunction: 'Функция реакции центробанка', officialCalendar: 'Официальный календарь', centralBankCommunications: 'Заявления / протоколы / выступления', tradeConclusion: 'Вывод по сделке', assetPricingPressure: 'Давление оценки активов' },
    labels: { easingProbability: 'Вероятность смягчения', surpriseRisk: 'Риск сюрприза', confidence: 'Уверенность', calendarStatus: 'Статус календаря', consensusStatus: 'Статус консенсуса', releaseCount: 'Публикации', event: 'Событие', marketConsensus: 'Рыночный консенсус', acceleration: 'Ускорение', quality: 'Качество', shock: 'Шок', temperature: 'Температура', totalEvScore: 'Общий EV', macroRegime: 'Макрорежим', actual: 'факт', consensusValue: 'консенсус', marketProbability: 'Рыночная вероятность', marketProbabilityShort: 'рыночн. вер.', modelProbability: 'Вероятность модели', expectationGap: 'Разрыв ожиданий', evScore: 'EV', impliedValue: 'импл. значение', volatilityPressure: 'Давление волатильности', volume: 'Объем', liquidity: 'Ликвидность', marketDetails: 'Детали рынка', marketBook: 'Рыночные линии', marketQuestion: 'Вопрос рынка', marketCount: 'Линии', yes: 'Да', no: 'Нет', bid: 'Bid', ask: 'Ask', spread: 'Спред', assetTransmission: 'Передача в активы', drivers: 'Драйверы', noMarketLines: 'Рыночные линии пока недоступны.', decisionCut: 'Снижение ставки', decisionHike: 'Повышение ставки', decisionHold: 'Без изменений', priceThreshold: 'Ценовой порог', outcomeUnavailable: 'Нет в топ-рынках' },
  }),
  pt: withMacroCopy(enCopy, {
    modelName: 'Modelo de expectativas macro',
    refresh: 'Atualizar',
    loading: 'Carregando dados de expectativas macro',
    empty: 'Nenhuma expectativa macro corresponde ao filtro atual',
    sourcePrefix: 'Feed de pesquisa',
    sourceFallback: 'expectativas macro implícitas de mercado',
    officialSourceAccessLimited: 'O calendário oficial do BLS limita atualmente o acesso automatizado. O desk usa como fallback o calendário já armazenado, outras fontes oficiais públicas e janelas de eventos de mercado; o modelo macro não fica bloqueado.',
    modes: {
      monitoring: { title: 'Monitoramento de dados macro', subtitle: 'Monitora mercados de expectativas macro e eventos de ruptura por probabilidade, liquidez, temperatura e urgência.', tag: 'Macro Monitor' },
      calculation: { title: 'Cálculo de dados macro', subtitle: 'Une expectativa de mercado, qualidade do evento, pressão macro e janelas oficiais em uma camada de cálculo.', tag: 'Macro Calculation' },
      trading: { title: 'Análise de trading macro', subtitle: 'Avalia diferenças de expectativa, pressão de repricing, direção, qualidade das odds e condições para não operar.', tag: 'Macro Trade' },
    },
    categories: { all: 'Tudo', monetary_policy: 'Bancos centrais', inflation: 'Inflação', growth: 'Crescimento', labor: 'Emprego', energy: 'Energia', geopolitics: 'Geopolítica', trade_policy: 'Comércio', crypto_macro: 'Cripto macro', financial_stability: 'Estabilidade financeira', breaking_event: 'Eventos de ruptura' },
    metrics: { macroTemperature: 'Temperatura macro', policySurpriseRisk: 'Risco de surpresa política', inflationPressure: 'Pressão inflacionária', energyGeopolitics: 'Energia / geopolítica', eventCount: 'Eventos', officialDataQuality: 'Qualidade de dados oficiais', easingProbability: 'Prob. de afrouxamento', crossAssetPressure: 'Pressão cross-asset' },
    panels: { officialMacroData: 'Dados macro oficiais', reactionFunction: 'Função de reação do banco central', officialCalendar: 'Calendário oficial', centralBankCommunications: 'Comunicados / atas / discursos', tradeConclusion: 'Conclusão de trading', assetPricingPressure: 'Pressão de precificação de ativos' },
    labels: { easingProbability: 'Prob. de afrouxamento', surpriseRisk: 'Risco de surpresa', confidence: 'Confiança', calendarStatus: 'Estado do calendário', consensusStatus: 'Estado do consenso', releaseCount: 'Publicações', event: 'Evento', marketConsensus: 'Consenso de mercado', acceleration: 'Aceleração', quality: 'Qualidade', shock: 'Choque', temperature: 'Temperatura', totalEvScore: 'EV total', macroRegime: 'Regime macro', actual: 'real', consensusValue: 'consenso', marketProbability: 'Probabilidade de mercado', marketProbabilityShort: 'prob. mercado', modelProbability: 'Probabilidade do modelo', expectationGap: 'Diferença de expectativa', evScore: 'EV', impliedValue: 'valor implícito', volatilityPressure: 'Pressão de volatilidade', volume: 'Volume', liquidity: 'Liquidez', marketDetails: 'Detalhe do mercado', marketBook: 'Linhas de mercado', marketQuestion: 'Pergunta do mercado', marketCount: 'Linhas', yes: 'Sim', no: 'Não', bid: 'Compra', ask: 'Venda', spread: 'Spread', assetTransmission: 'Transmissão para ativos', drivers: 'Drivers', noMarketLines: 'Ainda não há linhas de mercado disponíveis.', decisionCut: 'Corte de juros', decisionHike: 'Alta de juros', decisionHold: 'Manutenção', priceThreshold: 'Limite de preço', outcomeUnavailable: 'Fora dos principais mercados' },
  }),
}

function isBlsAccessLimitedMessage(value: string | undefined | null): boolean {
  if (!value) return false
  return /bls/i.test(value) && /(403|forbidden|unavailable|blocked|access)/i.test(value)
}

function normalizeMacroWarning(value: string, ui: MacroUiCopy): string {
  return isBlsAccessLimitedMessage(value) ? ui.officialSourceAccessLimited : value
}

function normalizeMacroWarnings(values: string[] | undefined, ui: MacroUiCopy): string[] {
  const normalized = (values ?? [])
    .map((value) => normalizeMacroWarning(value, ui).trim())
    .filter(Boolean)
  return Array.from(new Set(normalized))
}

export default function MacroAnalysisPage({ mode }: { mode: Mode }) {
  const { locale } = useTranslation()
  const { market, underlying } = useMarketFilters()
  const ui = macroCopy[locale] ?? macroCopy.en
  const [data, setData] = useState<MacroDashboardResponse | null>(null)
  const [category, setCategory] = useState('all')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setIsLoading(true)
      setError(null)
      const result = await getMacroDashboard({ limit: 60, category, refresh: refreshKey > 0 })
      if (cancelled) return
      if (result.error) {
        setError(result.error)
      } else if (result.data) {
        setData(result.data)
      }
      setIsLoading(false)
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [category, refreshKey])

  const copy = ui.modes[mode]
  const events = data?.events ?? []
  const topEvents = useMemo(() => events.slice(0, mode === 'monitoring' ? 18 : 12), [events, mode])
  const warnings = useMemo(() => normalizeMacroWarnings(data?.warnings, ui), [data?.warnings, ui])
  const visibleCategories = useMemo(
    () => market === 'us_equity' ? categories.filter((item) => item !== 'crypto_macro') : categories,
    [market],
  )
  const scopedEvents = useMemo(() => topEvents.map((event) => ({
    ...event,
    assetPressure: market === 'us_equity'
      ? event.assetPressure.filter((pressure) => pressure.asset.toUpperCase() === underlying.toUpperCase())
      : event.assetPressure,
  })), [market, topEvents, underlying])

  useEffect(() => {
    if (market === 'us_equity' && category === 'crypto_macro') setCategory('all')
  }, [category, market])

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <PageMetaStrip tag={copy.tag} />
      <MarketScopeBar capability="research" />

      <section className="rounded-xl border border-border-primary bg-bg-card/80 p-5 shadow-panel">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-primary-light">
              <Thermometer size={17} />
              <span>{ui.modelName}</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold text-text-primary md:text-3xl">{copy.title}</h1>
            <p className="mt-2 max-w-4xl text-sm leading-6 text-text-secondary">{copy.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => setRefreshKey((value) => value + 1)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-4 text-sm font-semibold text-primary-light transition-colors hover:border-primary hover:text-white"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            {ui.refresh}
          </button>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <Metric label={ui.metrics.macroTemperature} value={formatScore(data?.aggregate?.macroTemperature)} icon={<Gauge size={18} />} />
          <Metric label={ui.metrics.policySurpriseRisk} value={formatScore(data?.aggregate?.policySurpriseRisk)} icon={<Brain size={18} />} />
          <Metric label={ui.metrics.inflationPressure} value={formatScore(data?.aggregate?.inflationPressure)} icon={<TrendingUp size={18} />} />
          <Metric label={ui.metrics.energyGeopolitics} value={formatScore(data?.aggregate?.energyGeopoliticalRisk)} icon={<AlertTriangle size={18} />} />
          <Metric label={ui.metrics.eventCount} value={data ? String(data.displayedEvents) : '-'} icon={<BarChart3 size={18} />} />
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {visibleCategories.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`h-9 rounded-lg border px-3 text-sm font-semibold transition-colors ${
                category === item
                  ? 'border-primary bg-primary/15 text-primary-light'
                  : 'border-border-secondary bg-bg-secondary text-text-secondary hover:border-primary/50 hover:text-text-primary'
              }`}
            >
              {ui.categories[item] ?? item}
            </button>
          ))}
        </div>
      </section>

      {error ? (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      ) : null}

      {warnings.length ? (
        <div className="rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
          {warnings.join(locale === 'zh' ? '；' : '; ')}
        </div>
      ) : null}

      <EquityMacroContext aggregate={data?.aggregate} />

      {mode === 'monitoring' ? <MonitoringView data={data} events={scopedEvents} loading={isLoading} ui={ui} /> : null}
      {mode === 'calculation' ? <CalculationView data={data} events={scopedEvents} loading={isLoading} ui={ui} /> : null}
      {mode === 'trading' ? <TradingView data={data} events={scopedEvents} loading={isLoading} ui={ui} market={market} underlying={underlying} /> : null}

      <section className="rounded-xl border border-border-primary bg-bg-card/70 p-4 text-xs leading-6 text-text-muted">
        {ui.sourcePrefix}: {ui.sourceFallback}. {ui.disclaimer}
        {data?.asOf ? <span className="ml-2">{ui.updatedAt}: {formatDate(data.asOf)}</span> : null}
      </section>
    </div>
  )
}

function MonitoringView({
  data,
  events,
  loading,
  ui,
}: {
  data: MacroDashboardResponse | null
  events: MacroExpectationEvent[]
  loading: boolean
  ui: MacroUiCopy
}) {
  if (loading && events.length === 0) return <LoadingPanel ui={ui} />
  if (events.length === 0) return <EmptyPanel ui={ui} />
  return (
    <div className="space-y-4">
      <section className="grid gap-3 md:grid-cols-3">
        <Metric label={ui.metrics.officialDataQuality} value={formatRatio(data?.officialData?.dataQualityScore)} icon={<Activity size={18} />} />
        <Metric label={ui.metrics.easingProbability} value={formatProbability(data?.reactionFunction?.easingProbability)} icon={<Brain size={18} />} />
        <Metric label={ui.metrics.crossAssetPressure} value={formatScore(data?.assetPricing?.crossAssetScore)} icon={<BarChart3 size={18} />} />
      </section>
      <section className="grid gap-4 xl:grid-cols-2">
        {events.map((event) => (
          <EventThermometer key={event.id} event={event} ui={ui} />
        ))}
      </section>
    </div>
  )
}

function CalculationView({
  data,
  events,
  loading,
  ui,
}: {
  data: MacroDashboardResponse | null
  events: MacroExpectationEvent[]
  loading: boolean
  ui: MacroUiCopy
}) {
  if (loading && events.length === 0) return <LoadingPanel ui={ui} />
  if (events.length === 0) return <EmptyPanel ui={ui} />
  return (
    <div className="space-y-4">
      <section className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Panel title={ui.panels.officialMacroData} subtitle={data?.officialData?.provider ?? 'FRED/St. Louis Fed'}>
          <div className="grid gap-2 md:grid-cols-2">
            {(data?.officialData?.indicators ?? []).map((indicator) => (
              <OfficialIndicatorRow key={indicator.key} indicator={indicator} ui={ui} />
            ))}
          </div>
        </Panel>

        <Panel title={ui.panels.reactionFunction} subtitle={data?.reactionFunction?.policyStance ?? 'data_unavailable'}>
          <div className="grid gap-3 sm:grid-cols-3">
            <MiniStat label={ui.labels.easingProbability} value={formatProbability(data?.reactionFunction?.easingProbability)} />
            <MiniStat label={ui.labels.surpriseRisk} value={formatScore(data?.reactionFunction?.surpriseRiskScore)} />
            <MiniStat label={ui.labels.confidence} value={formatRatio(data?.reactionFunction?.confidence)} />
          </div>
          <div className="mt-4 space-y-2">
            {(data?.reactionFunction?.inputs ?? []).map((input) => (
              <div key={input.key} className="rounded-lg border border-border-secondary bg-bg-secondary px-3 py-2">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-text-primary">{input.key}</span>
                  <span className={input.contribution >= 0 ? 'text-primary-light' : 'text-warning'}>
                    {formatSigned(input.contribution)}
                  </span>
                </div>
                <div className="mt-1 text-xs leading-5 text-text-muted">{input.note}</div>
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Panel title={ui.panels.officialCalendar} subtitle={data?.officialContext?.calendarProvider ?? 'official public sources'}>
          <div className="grid gap-3 sm:grid-cols-3">
            <MiniStat label={ui.labels.calendarStatus} value={data?.officialContext?.status ?? '-'} />
            <MiniStat label={ui.labels.consensusStatus} value={data?.officialContext?.consensusStatus ?? '-'} />
            <MiniStat label={ui.labels.releaseCount} value={String(data?.officialContext?.releaseCalendar?.length ?? 0)} />
          </div>
          <div className="mt-4 space-y-2">
            {(data?.officialContext?.releaseCalendar ?? []).slice(0, 7).map((release) => (
              <OfficialReleaseRow key={release.id} release={release} ui={ui} />
            ))}
          </div>
        </Panel>

        <Panel title={ui.panels.centralBankCommunications} subtitle={`${ui.guidance} ${formatSigned(data?.officialContext?.centralBankGuidanceScore ?? 0)}`}>
          <div className="space-y-2">
            {(data?.officialContext?.communications ?? []).slice(0, 7).map((item) => (
              <CentralBankCommunicationRow key={item.id} item={item} ui={ui} />
            ))}
          </div>
          {data?.officialContext?.sources?.length ? (
            <div className="mt-4 grid gap-2">
              {data.officialContext.sources.map((source) => (
                <OfficialSourceRow key={source.url} source={source} ui={ui} />
              ))}
            </div>
          ) : null}
        </Panel>
      </section>

      <section className="overflow-hidden rounded-xl border border-border-primary bg-bg-card/80">
        <div className="overflow-x-auto">
          <div className="min-w-[880px]">
            <div className="grid min-h-[44px] grid-cols-[minmax(260px,1.4fr)_96px_96px_96px_96px_96px_96px] items-center border-b border-border-secondary px-4 text-xs font-semibold uppercase text-text-muted">
              <span>{ui.labels.event}</span>
              <span>{ui.labels.marketConsensus}</span>
              <span>{ui.labels.volume24h}</span>
              <span>{ui.labels.acceleration}</span>
              <span>{ui.labels.quality}</span>
              <span>{ui.labels.shock}</span>
              <span>{ui.labels.temperature}</span>
            </div>
            {events.map((event) => (
              <div
                key={event.id}
                className="grid min-h-[74px] grid-cols-[minmax(260px,1.4fr)_96px_96px_96px_96px_96px_96px] items-center border-b border-border-secondary px-4 text-sm last:border-b-0"
              >
                <div className="min-w-0 pr-4">
                  <div className="truncate font-semibold text-text-primary">{event.title}</div>
                  <div className="mt-1 truncate text-xs text-text-muted">{event.matchedKeywords.slice(0, 4).join(' · ')}</div>
                </div>
                <span className="font-semibold text-primary-light">{formatProbability(event.probability)}</span>
                <span>{formatSignedPct(event.probability24hChange)}</span>
                <span>{formatSignedPct(event.probabilityAcceleration)}</span>
                <span>{formatRatio(event.eventQualityScore)}</span>
                <span>{formatRatio(event.macroImpactScore)}</span>
                <span>{formatScore(event.temperatureScore)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

function TradingView({
  data,
  events,
  loading,
  ui,
  market,
  underlying,
}: {
  data: MacroDashboardResponse | null
  events: MacroExpectationEvent[]
  loading: boolean
  ui: MacroUiCopy
  market: 'crypto' | 'us_equity'
  underlying: string
}) {
  const scopedEventIds = new Set(events.filter((event) => event.assetPressure.length > 0).map((event) => event.id))
  const setups = (data?.tradeAnalysis?.topSetups ?? []).filter((setup) => market === 'crypto' || scopedEventIds.has(setup.eventId))
  const assets = (data?.assetPricing?.assets ?? []).filter((asset) => (
    market === 'crypto'
      ? true
      : asset.asset.toUpperCase() === underlying.toUpperCase()
  ))
  if (loading && setups.length === 0) return <LoadingPanel ui={ui} />
  if (!data || setups.length === 0) return <EmptyPanel ui={ui} />
  return (
    <div className="space-y-4">
      <section className="grid gap-4 xl:grid-cols-[360px_1fr]">
        <Panel title={ui.panels.tradeConclusion} subtitle={data.tradeAnalysis.status}>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            <MiniStat label={ui.labels.totalEvScore} value={formatScore(data.tradeAnalysis.overallScore)} />
            <MiniStat label={ui.labels.macroRegime} value={data.tradeAnalysis.regime} />
            <MiniStat label={ui.metrics.crossAssetPressure} value={formatScore(data.assetPricing.crossAssetScore)} />
          </div>
          <p className="mt-4 text-sm leading-6 text-text-secondary">{data.tradeAnalysis.baseCase}</p>
          {data.tradeAnalysis.noTradeReasons.length ? (
            <div className="mt-4 space-y-2">
              {data.tradeAnalysis.noTradeReasons.map((reason) => (
                <div key={reason} className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs leading-5 text-warning">
                  {reason}
                </div>
              ))}
            </div>
          ) : null}
        </Panel>

        <Panel title={ui.panels.assetPricingPressure} subtitle={data.assetPricing.regime}>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {assets.map((asset) => (
              <AssetSignalCard key={asset.asset} asset={asset} ui={ui} />
            ))}
          </div>
        </Panel>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        {setups.map((setup) => (
          <TradeSetupCard key={setup.eventId} setup={setup} ui={ui} />
        ))}
      </section>
    </div>
  )
}

function Panel({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-xl border border-border-primary bg-bg-card/80 p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-text-primary">{title}</h2>
          {subtitle ? <div className="mt-1 text-xs text-text-muted">{subtitle}</div> : null}
        </div>
      </div>
      {children}
    </section>
  )
}

function OfficialIndicatorRow({ indicator, ui }: { indicator: MacroOfficialIndicator; ui: MacroUiCopy }) {
  return (
    <div className="rounded-lg border border-border-secondary bg-bg-secondary px-3 py-2">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-text-primary">{indicator.label}</div>
          <div className="mt-1 truncate text-xs text-text-muted">{indicator.source} · {indicator.period ?? '-'}</div>
        </div>
        <div className="text-right">
          <div className="text-sm font-semibold text-primary-light">
            {indicator.value == null ? '-' : `${formatNumber(indicator.value)} ${indicator.unit}`}
          </div>
          <div className={indicator.status === 'live' ? 'mt-1 text-xs text-success' : 'mt-1 text-xs text-warning'}>
            {indicator.status}
          </div>
        </div>
      </div>
      <div className="mt-2 grid gap-2 text-xs text-text-muted sm:grid-cols-2">
        <span>{ui.labels.prior} {formatOptionalNumber(indicator.priorValue)} {indicator.priorPeriod ? `· ${indicator.priorPeriod}` : ''}</span>
        <span>{ui.labels.releaseStatus} {indicator.releaseTimeStatus}</span>
        <span>{ui.labels.consensusSource} {indicator.consensusStatus}</span>
        <span className="truncate">{indicator.sourceUrl}</span>
      </div>
    </div>
  )
}

function OfficialReleaseRow({ release, ui }: { release: MacroOfficialRelease; ui: MacroUiCopy }) {
  return (
    <div className="rounded-lg border border-border-secondary bg-bg-secondary px-3 py-2">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-text-primary">{release.metricName}</div>
          <div className="mt-1 text-xs text-text-muted">
            {release.source} · {release.importance} · {release.dataStatus}
          </div>
        </div>
        <div className="shrink-0 text-right text-xs text-primary-light">
          {release.releaseTime ? formatDate(release.releaseTime) : release.period ?? '-'}
        </div>
      </div>
      <div className="mt-2 grid gap-2 text-xs text-text-muted sm:grid-cols-2 2xl:grid-cols-4">
        <span>{ui.labels.actual} {formatOptionalNumber(release.actualValue)}</span>
        <span>{ui.labels.prior} {formatOptionalNumber(release.revisedPriorValue ?? release.priorValue)}</span>
        <span>{ui.labels.consensusValue} {formatOptionalNumber(release.consensusValue)}</span>
        <span>{ui.labels.marketProbabilityShort} {formatProbability(release.marketImpliedProbability)}</span>
        <span>{ui.labels.releaseTime} {release.releaseTimeStatus}</span>
        <span>{ui.labels.consensusSource} {release.consensusStatus}</span>
        <span>{ui.labels.impliedValue} {formatOptionalNumber(release.marketImpliedValue)}</span>
      </div>
    </div>
  )
}

function CentralBankCommunicationRow({ item, ui }: { item: MacroCentralBankCommunication; ui: MacroUiCopy }) {
  return (
    <div className="rounded-lg border border-border-secondary bg-bg-secondary px-3 py-2">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="line-clamp-1 text-sm font-semibold text-text-primary">{item.title}</div>
          <div className="mt-1 text-xs text-text-muted">
            {item.centralBank} · {item.parsedCommunicationType || item.communicationType} · {item.publishedAt ? formatDate(item.publishedAt) : '-'}
          </div>
        </div>
        <div className={item.guidanceScore >= 0 ? 'shrink-0 text-xs font-semibold text-primary-light' : 'shrink-0 text-xs font-semibold text-warning'}>
          {item.guidanceBias}
        </div>
      </div>
      <div className="mt-2 grid gap-2 text-xs text-text-muted sm:grid-cols-2">
        <span>{ui.labels.confidence} {formatRatio(item.confidence)}</span>
        <span>{ui.labels.event} {item.speaker ?? item.source}</span>
        <span>{ui.metrics.inflationPressure} {item.inflationBias}</span>
        <span>{ui.labels.shock} {item.laborBias} · {item.growthBias}</span>
      </div>
      {item.keyThemes?.length ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {item.keyThemes.slice(0, 5).map((theme) => (
            <span key={`${item.id}-${theme}`} className="rounded-md border border-border-secondary px-2 py-1 text-[11px] text-text-secondary">
              {theme}
            </span>
          ))}
        </div>
      ) : null}
      {item.structuredSummary ? <div className="mt-2 line-clamp-2 text-xs leading-5 text-text-muted">{item.structuredSummary}</div> : null}
      {item.excerpt ? <div className="mt-2 line-clamp-2 text-xs leading-5 text-text-muted">{item.excerpt}</div> : null}
    </div>
  )
}

function OfficialSourceRow({ source, ui }: { source: MacroOfficialSourceStatus; ui: MacroUiCopy }) {
  const sourceNote = normalizeMacroWarning(source.note, ui)
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border-secondary bg-bg-secondary px-3 py-2 text-xs">
      <div className="min-w-0">
        <div className="truncate font-semibold text-text-primary">{source.name}</div>
        <div className="mt-1 truncate text-text-muted">{sourceNote}</div>
      </div>
      <div className={source.status === 'live' ? 'shrink-0 text-success' : 'shrink-0 text-warning'}>
        {source.status} · {source.items}
      </div>
    </div>
  )
}

function AssetSignalCard({ asset, ui }: { asset: MacroAssetSignal; ui: MacroUiCopy }) {
  return (
    <article className="rounded-lg border border-border-secondary bg-bg-secondary p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">{asset.asset}</h3>
          <div className="mt-1 text-xs text-primary-light">{asset.directionalBias}</div>
        </div>
        <div className="rounded-lg border border-primary/30 bg-primary/10 px-2 py-1 text-xs font-semibold text-primary-light">
          {formatScore(asset.impactScore)}
        </div>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-bg-card">
        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(asset.impactScore, 100)}%` }} />
      </div>
      <div className="mt-3 text-xs text-text-muted">{ui.labels.volatilityPressure} {formatScore(asset.volatilityPressure)}</div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {asset.drivers.slice(0, 3).map((driver) => (
          <span key={driver} className="rounded-md border border-border-secondary px-2 py-1 text-[11px] text-text-secondary">
            {driver}
          </span>
        ))}
      </div>
    </article>
  )
}

function TradeSetupCard({ setup, ui }: { setup: MacroTradeSetup; ui: MacroUiCopy }) {
  return (
    <article className="rounded-xl border border-border-primary bg-bg-card/80 p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase text-primary-light">
            {ui.categories[setup.category] ?? setup.category}
          </div>
          <h2 className="mt-2 line-clamp-2 text-base font-semibold text-text-primary">{setup.title}</h2>
        </div>
        <div className={`rounded-lg border px-3 py-1 text-xs font-semibold ${riskStateClass(setup.riskState)}`}>
          {setup.riskState}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <MiniStat label={ui.labels.marketProbability} value={formatProbability(setup.marketProbability)} />
        <MiniStat label={ui.labels.modelProbability} value={formatProbability(setup.modelProbability)} />
        <MiniStat label={ui.labels.expectationGap} value={formatSignedPct(setup.expectationGap)} />
        <MiniStat label={ui.labels.evScore} value={formatScore(setup.expectedValueScore)} />
      </div>

      <div className="mt-4 rounded-lg border border-border-secondary bg-bg-secondary px-3 py-2 text-xs font-semibold text-text-secondary">
        {setup.tradeDirection}
      </div>
      <p className="mt-4 text-sm leading-6 text-text-secondary">{setup.rationale}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {setup.requiredConfirmations.map((item) => (
          <span key={item} className="rounded-lg border border-border-secondary bg-bg-secondary px-2.5 py-1 text-xs text-text-secondary">
            {item}
          </span>
        ))}
      </div>
    </article>
  )
}

function EventThermometer({ event, ui }: { event: MacroExpectationEvent; ui: MacroUiCopy }) {
  const temperature = Math.min(Math.max(event.temperatureScore, 0), 100)
  const policyOutcomes = getPolicyOutcomeRows(event, ui)
  const marketRows = getMarketRows(event, ui)
  return (
    <article className="rounded-xl border border-border-primary bg-bg-card/80 p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase text-primary-light">
            {ui.categories[event.category] ?? event.category}
          </div>
          <h2 className="mt-2 line-clamp-2 text-base font-semibold text-text-primary">{event.title}</h2>
        </div>
        <div className="shrink-0 rounded-lg border border-primary/30 bg-primary/10 px-3 py-1 text-sm font-bold text-primary-light">
          {formatProbability(event.probability)}
        </div>
      </div>

      <div className="mt-4 h-3 overflow-hidden rounded-full bg-bg-secondary">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${temperature}%`, background: thermometerColor(temperature) }}
        />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-text-muted">
        <span>{ui.labels.temperature} {formatScore(event.temperatureScore)}</span>
        <span>{ui.labels.volume} {formatCompact(event.volume24h)}</span>
        <span>{ui.labels.liquidity} {formatCompact(event.liquidity)}</span>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-4">
        <MiniStat label={ui.labels.marketCount} value={String(event.marketCount ?? event.topMarkets?.length ?? 0)} />
        <MiniStat label={ui.labels.quality} value={formatRatio(event.eventQualityScore)} />
        <MiniStat label={ui.labels.shock} value={formatRatio(event.macroImpactScore)} />
        <MiniStat label={ui.labels.volume24h} value={formatSignedPct(event.probability24hChange)} />
      </div>

      {policyOutcomes.length ? (
        <div className="mt-4 rounded-lg border border-border-secondary bg-bg-secondary/70 p-3">
          <div className="text-xs font-semibold uppercase text-primary-light">{ui.labels.marketDetails}</div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {policyOutcomes.map((detail) => (
              <MiniStat key={detail.label} label={detail.label} value={detail.value} />
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-4 rounded-lg border border-border-secondary bg-bg-secondary/70 p-3">
        <div className="text-xs font-semibold uppercase text-primary-light">{ui.labels.assetTransmission}</div>
        {event.assetPressure.length === 0 ? (
          <p className="mt-3 text-xs text-text-muted">{ui.labels.noAssetTransmission}</p>
        ) : <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {event.assetPressure.slice(0, 6).map((pressure) => (
            <div key={`${event.id}-${pressure.asset}`} className="rounded-lg border border-border-secondary bg-bg-card/50 px-3 py-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-text-primary">{pressure.asset}</span>
                <span className="text-primary-light">{formatRatio(pressure.score)}</span>
              </div>
              <div className="mt-1 line-clamp-1 text-[11px] text-text-muted">{pressure.direction}</div>
            </div>
          ))}
        </div>}
      </div>

      <MarketBook rows={marketRows} ui={ui} />

      <p className="mt-4 line-clamp-3 text-sm leading-6 text-text-secondary">{event.researchNote}</p>
    </article>
  )
}

function Metric({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border-secondary bg-bg-secondary p-4">
      <div className="flex items-center justify-between text-text-muted">
        <span className="text-xs font-semibold uppercase">{label}</span>
        <span className="text-primary-light">{icon}</span>
      </div>
      <div className="mt-3 text-2xl font-bold text-text-primary">{value}</div>
    </div>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border-secondary bg-bg-secondary px-3 py-2">
      <div className="text-xs text-text-muted">{label}</div>
      <div className="mt-1 text-sm font-semibold text-text-primary">{value}</div>
    </div>
  )
}

function LoadingPanel({ ui }: { ui: MacroUiCopy }) {
  return (
    <div className="flex h-52 items-center justify-center rounded-xl border border-border-primary bg-bg-card/80 text-sm text-text-muted">
      <RefreshCw className="mr-2 animate-spin text-primary-light" size={16} />
      {ui.loading}
    </div>
  )
}

function EmptyPanel({ ui }: { ui: MacroUiCopy }) {
  return (
    <div className="flex h-52 items-center justify-center rounded-xl border border-border-primary bg-bg-card/80 text-sm text-text-muted">
      <Activity className="mr-2 text-primary-light" size={16} />
      {ui.empty}
    </div>
  )
}

type PolicyOutcomeRow = {
  label: string
  value: string
}

type MarketLineRow = {
  id: string
  question: string
  metric: string
  window: string
  yes: string
  no: string
  bid: string
  ask: string
  spread: string
  volume: string
  liquidity: string
  liquidityTier: string
  history24h: string
  historySamples: string
  expectationGap: string
  gapNote: string
  threshold?: string
}

function MarketBook({ rows, ui }: { rows: MarketLineRow[]; ui: MacroUiCopy }) {
  if (!rows.length) {
    return (
      <div className="mt-4 rounded-lg border border-border-secondary bg-bg-secondary/70 px-3 py-2 text-xs text-text-muted">
        {ui.labels.noMarketLines}
      </div>
    )
  }

  return (
    <div className="mt-4 overflow-hidden rounded-lg border border-border-secondary bg-bg-secondary/70">
      <div className="flex items-center justify-between gap-3 border-b border-border-secondary px-3 py-2">
        <div className="text-xs font-semibold uppercase text-primary-light">{ui.labels.marketBook}</div>
        <div className="text-xs text-text-muted">{rows.length}</div>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[1080px]">
          <div className="grid grid-cols-[minmax(280px,1fr)_110px_96px_72px_72px_64px_64px_64px_86px_96px_86px_92px] gap-2 border-b border-border-secondary px-3 py-2 text-[11px] font-semibold uppercase text-text-muted">
            <span>{ui.labels.marketQuestion}</span>
            <span>{ui.labels.metric}</span>
            <span>{ui.labels.window}</span>
            <span>{ui.labels.yes}</span>
            <span>{ui.labels.no}</span>
            <span>{ui.labels.bid}</span>
            <span>{ui.labels.ask}</span>
            <span>{ui.labels.spread}</span>
            <span>{ui.labels.volume}</span>
            <span>{ui.labels.liquidity}</span>
            <span>{ui.labels.history24h}</span>
            <span>{ui.labels.expectationGap}</span>
          </div>
          {rows.map((row) => (
            <div key={row.id} className="grid grid-cols-[minmax(280px,1fr)_110px_96px_72px_72px_64px_64px_64px_86px_96px_86px_92px] gap-2 border-b border-border-secondary px-3 py-2 text-xs last:border-b-0">
              <div className="min-w-0">
                <div className="line-clamp-2 font-semibold leading-5 text-text-primary">{row.question}</div>
                {row.threshold ? <div className="mt-1 text-[11px] text-primary-light">{ui.labels.priceThreshold}: {row.threshold}</div> : null}
                <div className="mt-1 line-clamp-1 text-[11px] text-text-muted">{ui.labels.gapNote}: {row.gapNote}</div>
                <div className="mt-1 text-[11px] text-text-muted">{row.historySamples}</div>
              </div>
              <span className="text-text-secondary">{row.metric}</span>
              <span className="text-text-secondary">{row.window}</span>
              <span className="font-semibold text-primary-light">{row.yes}</span>
              <span className="text-text-secondary">{row.no}</span>
              <span>{row.bid}</span>
              <span>{row.ask}</span>
              <span>{row.spread}</span>
              <span>{row.volume}</span>
              <div>{row.liquidity}<span className="mt-1 block text-[11px] text-primary-light">{row.liquidityTier}</span></div>
              <span>{row.history24h}</span>
              <span>{row.expectationGap}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function getPolicyOutcomeRows(event: MacroExpectationEvent, ui: MacroUiCopy): PolicyOutcomeRow[] {
  const markets = event.topMarkets ?? []
  const haystack = `${event.title} ${markets.map((market) => market.question).join(' ')}`.toLowerCase()
  if (!isFedDecisionMarket(haystack)) return []

  return [
    { label: ui.labels.decisionCut, market: findMarketByIntent(markets, ['cut', 'decrease', 'lower', '降息']) },
    { label: ui.labels.decisionHike, market: findMarketByIntent(markets, ['hike', 'increase', 'raise', '加息']) },
    { label: ui.labels.decisionHold, market: findMarketByIntent(markets, ['hold', 'no change', 'unchanged', 'pause', '维持']) },
  ].map(({ label, market }) => ({
    label,
    value: market ? formatProbability(market.yesProbability) : ui.labels.outcomeUnavailable,
  }))
}

function getMarketRows(event: MacroExpectationEvent, ui: MacroUiCopy): MarketLineRow[] {
  return (event.topMarkets ?? []).slice(0, 10).map((market, index) => {
    const yes = market.yesProbability
    const threshold = market.parsedThreshold ?? extractPrice(market.question)
    return {
      id: market.id || `${event.id}-${index}`,
      question: market.question,
      metric: market.parsedMetricName ?? '-',
      window: market.parsedWindow ?? '-',
      yes: formatProbability(yes),
      no: formatProbability(market.noProbability ?? (typeof yes === 'number' ? 1 - yes : null)),
      bid: formatProbability(market.bestBid),
      ask: formatProbability(market.bestAsk),
      spread: formatProbability(market.spread),
      volume: formatCompact(market.volume),
      liquidity: formatCompact(market.liquidity),
      liquidityTier: market.liquidityTier ?? '-',
      history24h: formatSignedPct(market.probability24hChange),
      historySamples: `${ui.labels.historyPoints}: ${market.historyPoints?.length ?? 0}`,
      expectationGap: formatSignedPct(market.expectationGap),
      gapNote: market.expectationGapExplanation ?? '-',
      threshold: threshold != null ? formatThreshold(threshold, market.thresholdUnit) : undefined,
    }
  })
}

function isFedDecisionMarket(value: string) {
  return value.includes('fed decision') || value.includes('fomc') || value.includes('federal reserve')
}

function findMarketByIntent(markets: MacroExpectationEvent['topMarkets'], keywords: string[]) {
  return markets.find((market) => {
    const question = market.question.toLowerCase()
    return keywords.some((keyword) => question.includes(keyword))
  })
}

function extractPrice(value: string) {
  const match = value.match(/(?:hit|above|over|reach|exceed|touch|at or above)\s+\$?\s*([0-9]+(?:\.[0-9]+)?)/i)
  return match?.[1] ?? null
}

function formatThreshold(value: number | string, unit?: string | null) {
  const numeric = typeof value === 'number' ? value : Number(value)
  const formatted = Number.isFinite(numeric) ? formatNumber(numeric) : String(value)
  if (unit === 'usd') return `$${formatted}`
  if (unit === 'percent') return `${formatted}%`
  if (unit === 'bps') return `${formatted}bps`
  return formatted
}

function formatScore(value?: number | null) {
  if (value == null || !Number.isFinite(value)) return '-'
  return Math.round(value).toString()
}

function formatRatio(value?: number | null) {
  if (value == null || !Number.isFinite(value)) return '-'
  return `${Math.round(value * 100)}%`
}

function formatProbability(value?: number | null) {
  if (value == null || !Number.isFinite(value)) return 'N/A'
  return `${(value * 100).toFixed(value < 0.1 ? 1 : 0)}%`
}

function formatSigned(value?: number | null) {
  if (value == null || !Number.isFinite(value)) return '-'
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toFixed(1)}`
}

function formatSignedPct(value?: number | null) {
  if (value == null || !Number.isFinite(value)) return '-'
  const sign = value > 0 ? '+' : ''
  return `${sign}${(value * 100).toFixed(1)}%`
}

function formatNumber(value: number) {
  if (!Number.isFinite(value)) return '-'
  if (Math.abs(value) >= 100) return value.toFixed(0)
  return value.toFixed(2)
}

function formatOptionalNumber(value?: number | null) {
  if (value == null || !Number.isFinite(value)) return '-'
  return formatNumber(value)
}

function formatCompact(value: number) {
  if (!Number.isFinite(value)) return '-'
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`
  return `$${value.toFixed(0)}`
}

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString()
}

function riskStateClass(state: string) {
  if (state === 'desk_candidate') return 'border-primary/40 bg-primary/10 text-primary-light'
  if (state === 'tail_risk') return 'border-warning/40 bg-warning/10 text-warning'
  if (state === 'data_limited') return 'border-danger/30 bg-danger/10 text-danger'
  return 'border-border-secondary bg-bg-secondary text-text-secondary'
}

function thermometerColor(value: number) {
  if (value >= 80) return '#dc2626'
  if (value >= 60) return '#f97316'
  if (value >= 40) return '#facc15'
  if (value >= 20) return '#22c55e'
  return '#38bdf8'
}
