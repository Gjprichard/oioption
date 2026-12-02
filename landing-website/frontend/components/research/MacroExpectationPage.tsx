'use client'

import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { AlertTriangle, BarChart3, ChevronDown, ChevronUp, ExternalLink, Globe2, Radio, RefreshCw, ShieldCheck, Thermometer, TrendingUp } from 'lucide-react'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import { useI18n } from '@/lib/i18n'
import type { Locale } from '@/lib/locales/config'
import { getPublicMacroBreakingNews } from '@/lib/market-api'
import type { PublicBreakingNews } from '@/lib/market-api'
import { useMacroStream } from '@/lib/macro-stream'

type MacroEvent = {
  id: string
  title: string
  category: string
  endTime?: string | null
  probability?: number | null
  marketImpliedProbability?: number | null
  probabilityLabel: string
  volume24h: number
  liquidity: number
  marketCount?: number
  temperatureScore: number
  riskTemperature: number
  assetPressure: Array<{ asset: string; direction: string; score: number }>
  topMarkets?: Array<{
    id: string
    question: string
    yesProbability?: number | null
    noProbability?: number | null
    bestBid?: number | null
    bestAsk?: number | null
    spread?: number | null
    volume: number
    liquidity: number
    probability24hChange?: number | null
    historyPoints?: Array<{ at: string; yesProbability: number }>
    parsedMetricName?: string | null
    parsedThreshold?: number | null
    parsedOperator?: string | null
    parsedWindow?: string | null
    thresholdUnit?: string | null
    liquidityTier?: string | null
    expectationGap?: number | null
    expectationGapExplanation?: string | null
  }>
  researchNote: string
  sourceUrl: string
}

type MacroDashboard = {
  status: string
  asOf: string
  sourceNote: string
  aggregate: {
    macroTemperature: number
    policySurpriseRisk: number
    inflationPressure: number
    growthStress: number
    energyGeopoliticalRisk: number
    cryptoLiquidityBias: number
  }
  officialData: {
    status: string
    configured: boolean
    dataQualityScore: number
    provider: string
  }
  reactionFunction: {
    status: string
    policyStance: string
    easingProbability?: number | null
    surpriseRiskScore: number
    confidence: number
  }
  assetPricing: {
    status: string
    regime: string
    crossAssetScore: number
    assets: Array<{ asset: string; directionalBias: string; impactScore: number }>
  }
  tradeAnalysis: {
    status: string
    overallScore: number
    regime: string
    baseCase: string
    noTradeReasons: string[]
  }
  events: MacroEvent[]
  warnings: string[]
}

const copy: Record<Locale, {
  eyebrow: string
  title: string
  subtitle: string
  delayed: string
  refresh: string
  loading: string
  unavailable: string
  macroTemp: string
  policyRisk: string
  inflation: string
  energyGeo: string
  officialQuality: string
  easingProbability: string
  evScore: string
  crossAsset: string
  chainTitle: string
  officialData: string
  reactionFunction: string
  assetPricing: string
  tradeValue: string
  volume: string
  liquidity: string
  probability: string
  risk: string
  methodologyTitle: string
  methodology: string[]
  marketDetails: string
  marketBook: string
  marketQuestion: string
  marketCount: string
  metric: string
  window: string
  liquidityTier: string
  history24h: string
  historyPoints: string
  expectationGap: string
  gapNote: string
  yes: string
  no: string
  bid: string
  ask: string
  spread: string
  unavailableLine: string
  decisionCut: string
  decisionHike: string
  decisionHold: string
  priceThreshold: string
  outcomeUnavailable: string
  disclaimer: string
}> = {
  en: {
    eyebrow: 'Market Research',
    title: 'Macro Expectation Thermometer',
    subtitle: 'Track prediction-market probabilities, official-data pressure, and asset repricing risk before turning macro views into trade analysis.',
    delayed: 'Public delayed research view',
    refresh: 'Refresh',
    loading: 'Loading macro expectations...',
    unavailable: 'Macro expectation data is temporarily unavailable.',
    macroTemp: 'Macro Temperature',
    policyRisk: 'Policy Surprise',
    inflation: 'Inflation Pressure',
    energyGeo: 'Energy / Geopolitics',
    officialQuality: 'Official Data',
    easingProbability: 'Easing Probability',
    evScore: 'EV Score',
    crossAsset: 'Cross-Asset Pressure',
    chainTitle: 'Macro Research Chain',
    officialData: 'Official Data',
    reactionFunction: 'Reaction Function',
    assetPricing: 'Asset Pricing',
    tradeValue: 'Trade Value',
    volume: '24h Volume',
    liquidity: 'Liquidity',
    probability: 'Probability',
    risk: 'Risk',
    methodologyTitle: 'Research Logic',
    methodology: [
      'Start with market-implied expectations for macro and breaking events, then keep only lines with enough liquidity, volume, and time relevance to study.',
      'Compare those expectations with official data, central-bank calendars, policy communications, and reaction-function pressure.',
      'Only then translate the gap into asset pricing, volatility, and trade expected value.',
    ],
    marketDetails: 'Market Detail',
    marketBook: 'Market Lines',
    marketQuestion: 'Market question',
    marketCount: 'Lines',
    metric: 'Metric',
    window: 'Window',
    liquidityTier: 'Liquidity tier',
    history24h: '24H change',
    historyPoints: 'History points',
    expectationGap: 'Gap',
    gapNote: 'Gap note',
    yes: 'Yes',
    no: 'No',
    bid: 'Bid',
    ask: 'Ask',
    spread: 'Spread',
    unavailableLine: 'Market lines are not available yet.',
    decisionCut: 'Rate cut',
    decisionHike: 'Rate hike',
    decisionHold: 'Hold / no change',
    priceThreshold: 'Price threshold',
    outcomeUnavailable: 'Not shown in top markets',
    disclaimer: 'This page is for market research and educational display only. Prediction-market prices are not official probabilities and do not constitute investment advice.',
  },
  zh: {
    eyebrow: '市场研究',
    title: '宏观预期温度计',
    subtitle: '先观察预测市场概率、官方数据压力和资产重定价风险，再判断宏观交易预期是否有赔率。',
    delayed: '公开延迟研究视图',
    refresh: '刷新',
    loading: '正在加载宏观预期...',
    unavailable: '宏观预期数据暂时不可用。',
    macroTemp: '宏观温度',
    policyRisk: '政策意外',
    inflation: '通胀压力',
    energyGeo: '能源 / 地缘',
    officialQuality: '官方数据',
    easingProbability: '宽松概率',
    evScore: 'EV分',
    crossAsset: '跨资产压力',
    chainTitle: '宏观研究链路',
    officialData: '官方数据',
    reactionFunction: '反应函数',
    assetPricing: '资产定价',
    tradeValue: '交易价值',
    volume: '24h成交额',
    liquidity: '流动性',
    probability: '概率',
    risk: '风险',
    methodologyTitle: '研究逻辑',
    methodology: [
      '先看宏观与突发事件的市场隐含预期，只保留流动性、成交额和时间窗口足够有解释力的盘口。',
      '再把这些预期与官方数据、央行日历、政策沟通和反应函数压力交叉验证。',
      '最后才映射到资产定价、波动率和交易期望值。',
    ],
    marketDetails: '市场细节',
    marketBook: '盘口结构',
    marketQuestion: '市场问题',
    marketCount: '盘口数',
    metric: '指标',
    window: '窗口',
    liquidityTier: '流动性档位',
    history24h: '24H变化',
    historyPoints: '历史点',
    expectationGap: '预期差',
    gapNote: '预期差解释',
    yes: '是',
    no: '否',
    bid: '买价',
    ask: '卖价',
    spread: '价差',
    unavailableLine: '盘口暂未公开。',
    decisionCut: '降息',
    decisionHike: '加息',
    decisionHold: '维持不变',
    priceThreshold: '价格阈值',
    outcomeUnavailable: '未进入高流动性子市场',
    disclaimer: '本页面仅用于市场研究与教育展示。预测市场价格不代表官方概率，不构成投资建议或交易建议。',
  },
  ko: {
    eyebrow: '시장 리서치',
    title: '매크로 기대 온도계',
    subtitle: '예측시장 확률, 공식 데이터 압력, 자산 재평가 위험을 먼저 본 뒤 매크로 거래 분석으로 연결합니다.',
    delayed: '공개 지연 리서치 화면',
    refresh: '새로고침',
    loading: '매크로 기대를 불러오는 중...',
    unavailable: '매크로 기대 데이터를 일시적으로 사용할 수 없습니다.',
    macroTemp: '매크로 온도',
    policyRisk: '정책 서프라이즈',
    inflation: '인플레이션 압력',
    energyGeo: '에너지 / 지정학',
    officialQuality: '공식 데이터',
    easingProbability: '완화 확률',
    evScore: 'EV 점수',
    crossAsset: '크로스에셋 압력',
    chainTitle: '매크로 리서치 체인',
    officialData: '공식 데이터',
    reactionFunction: '반응 함수',
    assetPricing: '자산 가격화',
    tradeValue: '거래 가치',
    volume: '24시간 거래대금',
    liquidity: '유동성',
    probability: '확률',
    risk: '위험',
    methodologyTitle: '리서치 논리',
    methodology: [
      '거시와 돌발 이벤트의 시장 내재 기대를 먼저 보고, 유동성, 거래대금, 시간 관련성이 충분한 라인만 분석합니다.',
      '그 기대를 공식 데이터, 중앙은행 일정, 정책 커뮤니케이션, 반응 함수 압력과 대조합니다.',
      '그다음에야 자산 가격, 변동성, 거래 기대값으로 연결합니다.',
    ],
    marketDetails: '시장 세부',
    marketBook: '시장 라인',
    marketQuestion: '시장 질문',
    marketCount: '라인 수',
    metric: '지표',
    window: '기간',
    liquidityTier: '유동성 등급',
    history24h: '24H 변화',
    historyPoints: '히스토리 포인트',
    expectationGap: '갭',
    gapNote: '갭 메모',
    yes: '예',
    no: '아니오',
    bid: '매수',
    ask: '매도',
    spread: '스프레드',
    unavailableLine: '시장 라인이 아직 제공되지 않았습니다.',
    decisionCut: '금리 인하',
    decisionHike: '금리 인상',
    decisionHold: '동결',
    priceThreshold: '가격 기준',
    outcomeUnavailable: '상위 유동성 시장에 없음',
    disclaimer: '이 페이지는 시장 리서치와 교육 목적의 표시입니다. 예측시장 가격은 공식 확률이 아니며 투자 조언이 아닙니다.',
  },
  ja: {
    eyebrow: 'マーケットリサーチ',
    title: 'マクロ期待温度計',
    subtitle: '予測市場の確率、公式データの圧力、資産再評価リスクを確認してから、マクロ取引分析へ進みます。',
    delayed: '公開向け遅延リサーチ表示',
    refresh: '更新',
    loading: 'マクロ期待を読み込み中...',
    unavailable: 'マクロ期待データは一時的に利用できません。',
    macroTemp: 'マクロ温度',
    policyRisk: '政策サプライズ',
    inflation: 'インフレ圧力',
    energyGeo: 'エネルギー / 地政学',
    officialQuality: '公式データ',
    easingProbability: '緩和確率',
    evScore: 'EVスコア',
    crossAsset: 'クロスアセット圧力',
    chainTitle: 'マクロリサーチ連鎖',
    officialData: '公式データ',
    reactionFunction: '反応関数',
    assetPricing: '資産価格評価',
    tradeValue: '取引価値',
    volume: '24時間出来高',
    liquidity: '流動性',
    probability: '確率',
    risk: 'リスク',
    methodologyTitle: 'リサーチロジック',
    methodology: [
      'まずマクロと突発イベントの市場インプライド期待を確認し、流動性、出来高、時間軸に説明力があるラインだけを扱います。',
      'その期待を公式データ、中央銀行カレンダー、政策コミュニケーション、反応関数の圧力と照合します。',
      'その後に初めて、資産価格、ボラティリティ、取引期待値へ写像します。',
    ],
    marketDetails: '市場詳細',
    marketBook: '市場ライン',
    marketQuestion: '市場の質問',
    marketCount: 'ライン数',
    metric: '指標',
    window: '期間',
    liquidityTier: '流動性階層',
    history24h: '24H変化',
    historyPoints: '履歴点',
    expectationGap: 'ギャップ',
    gapNote: 'ギャップ注記',
    yes: 'はい',
    no: 'いいえ',
    bid: 'ビッド',
    ask: 'アスク',
    spread: 'スプレッド',
    unavailableLine: '市場ラインはまだ利用できません。',
    decisionCut: '利下げ',
    decisionHike: '利上げ',
    decisionHold: '据え置き',
    priceThreshold: '価格しきい値',
    outcomeUnavailable: '上位流動性市場に未表示',
    disclaimer: 'このページは市場リサーチと教育表示のみを目的としています。予測市場価格は公式確率ではなく、投資助言ではありません。',
  },
  es: {
    eyebrow: 'Investigación de mercado',
    title: 'Termómetro de expectativas macro',
    subtitle: 'Observa probabilidades de mercados predictivos, presión de datos oficiales y riesgo de repricing antes del análisis de trading macro.',
    delayed: 'Vista pública de research con retraso',
    refresh: 'Actualizar',
    loading: 'Cargando expectativas macro...',
    unavailable: 'Los datos de expectativas macro no están disponibles temporalmente.',
    macroTemp: 'Temperatura macro',
    policyRisk: 'Sorpresa de política',
    inflation: 'Presión inflacionaria',
    energyGeo: 'Energía / geopolítica',
    officialQuality: 'Datos oficiales',
    easingProbability: 'Prob. de recorte',
    evScore: 'Puntaje EV',
    crossAsset: 'Presión cross-asset',
    chainTitle: 'Cadena de research macro',
    officialData: 'Datos oficiales',
    reactionFunction: 'Función de reacción',
    assetPricing: 'Valoración de activos',
    tradeValue: 'Valor de trading',
    volume: 'Volumen 24h',
    liquidity: 'Liquidez',
    probability: 'Probabilidad',
    risk: 'Riesgo',
    methodologyTitle: 'Lógica de investigación',
    methodology: [
      'Empezamos por las expectativas implícitas del mercado para eventos macro y de ruptura, filtrando líneas con liquidez, volumen y relevancia temporal suficientes.',
      'Después contrastamos esas expectativas con datos oficiales, calendarios de bancos centrales, comunicación de política y presión de función de reacción.',
      'Solo entonces traducimos la brecha a valoración de activos, volatilidad y valor esperado.',
    ],
    marketDetails: 'Detalle del mercado',
    marketBook: 'Líneas de mercado',
    marketQuestion: 'Pregunta del mercado',
    marketCount: 'Líneas',
    metric: 'Métrica',
    window: 'Ventana',
    liquidityTier: 'Nivel liquidez',
    history24h: 'Cambio 24H',
    historyPoints: 'Puntos históricos',
    expectationGap: 'Brecha',
    gapNote: 'Nota brecha',
    yes: 'Sí',
    no: 'No',
    bid: 'Compra',
    ask: 'Venta',
    spread: 'Spread',
    unavailableLine: 'Las líneas de mercado aún no están disponibles.',
    decisionCut: 'Recorte de tasas',
    decisionHike: 'Subida de tasas',
    decisionHold: 'Sin cambios',
    priceThreshold: 'Umbral de precio',
    outcomeUnavailable: 'No aparece en mercados principales',
    disclaimer: 'Esta página es solo para investigación de mercado y fines educativos. Los precios de mercados predictivos no son probabilidades oficiales ni asesoramiento de inversión.',
  },
  fr: {
    eyebrow: 'Recherche de marché',
    title: 'Thermomètre des anticipations macro',
    subtitle: 'Suivre les probabilités des marchés prédictifs, la pression des données officielles et le risque de repricing avant l’analyse de trading macro.',
    delayed: 'Vue publique de recherche différée',
    refresh: 'Actualiser',
    loading: 'Chargement des anticipations macro...',
    unavailable: 'Les données d’anticipations macro sont temporairement indisponibles.',
    macroTemp: 'Température macro',
    policyRisk: 'Surprise de politique',
    inflation: 'Pression inflationniste',
    energyGeo: 'Énergie / géopolitique',
    officialQuality: 'Données officielles',
    easingProbability: 'Prob. d’assouplissement',
    evScore: 'Score EV',
    crossAsset: 'Pression cross-asset',
    chainTitle: 'Chaîne de recherche macro',
    officialData: 'Données officielles',
    reactionFunction: 'Fonction de réaction',
    assetPricing: 'Valorisation d’actifs',
    tradeValue: 'Valeur de trading',
    volume: 'Volume 24h',
    liquidity: 'Liquidité',
    probability: 'Probabilité',
    risk: 'Risque',
    methodologyTitle: 'Logique de recherche',
    methodology: [
      'Nous partons des anticipations implicites du marché pour les événements macro et de rupture, en filtrant les lignes avec assez de liquidité, volume et pertinence temporelle.',
      'Ces anticipations sont ensuite comparées aux données officielles, calendriers des banques centrales, communications de politique et pression de fonction de réaction.',
      'Ce n’est qu’ensuite que l’écart est traduit en valorisation d’actifs, volatilité et espérance de trading.',
    ],
    marketDetails: 'Détail du marché',
    marketBook: 'Lignes de marché',
    marketQuestion: 'Question du marché',
    marketCount: 'Lignes',
    metric: 'Métrique',
    window: 'Fenêtre',
    liquidityTier: 'Niveau liquidité',
    history24h: 'Variation 24H',
    historyPoints: 'Points historiques',
    expectationGap: 'Écart',
    gapNote: 'Note écart',
    yes: 'Oui',
    no: 'Non',
    bid: 'Bid',
    ask: 'Ask',
    spread: 'Spread',
    unavailableLine: 'Les lignes de marché ne sont pas encore disponibles.',
    decisionCut: 'Baisse de taux',
    decisionHike: 'Hausse de taux',
    decisionHold: 'Maintien',
    priceThreshold: 'Seuil de prix',
    outcomeUnavailable: 'Absent des principaux marchés',
    disclaimer: 'Cette page est destinée à la recherche de marché et à l’affichage éducatif uniquement. Les prix des marchés prédictifs ne sont pas des probabilités officielles ni un conseil en investissement.',
  },
  ru: {
    eyebrow: 'Рыночные исследования',
    title: 'Термометр макроожиданий',
    subtitle: 'Сначала отслеживаем вероятности рынков прогнозов, давление официальных данных и риск переоценки активов, затем переходим к макроанализу сделок.',
    delayed: 'Публичный исследовательский вид с задержкой',
    refresh: 'Обновить',
    loading: 'Загрузка макроожиданий...',
    unavailable: 'Данные макроожиданий временно недоступны.',
    macroTemp: 'Макротемпература',
    policyRisk: 'Сюрприз политики',
    inflation: 'Инфляционное давление',
    energyGeo: 'Энергия / геополитика',
    officialQuality: 'Официальные данные',
    easingProbability: 'Вероятность смягчения',
    evScore: 'EV-балл',
    crossAsset: 'Давление по активам',
    chainTitle: 'Цепочка макроисследования',
    officialData: 'Официальные данные',
    reactionFunction: 'Функция реакции',
    assetPricing: 'Оценка активов',
    tradeValue: 'Ценность сделки',
    volume: 'Объем 24ч',
    liquidity: 'Ликвидность',
    probability: 'Вероятность',
    risk: 'Риск',
    methodologyTitle: 'Логика исследования',
    methodology: [
      'Сначала смотрим рыночные ожидания по макро- и экстренным событиям, оставляя линии с достаточной ликвидностью, объемом и временной релевантностью.',
      'Затем сопоставляем эти ожидания с официальными данными, календарями центробанков, политическими коммуникациями и давлением функции реакции.',
      'Только после этого переносим разрыв в оценку активов, волатильность и ожидаемую ценность сделки.',
    ],
    marketDetails: 'Детали рынка',
    marketBook: 'Рыночные линии',
    marketQuestion: 'Вопрос рынка',
    marketCount: 'Линии',
    metric: 'Метрика',
    window: 'Окно',
    liquidityTier: 'Уровень ликв.',
    history24h: 'Изм. 24H',
    historyPoints: 'Точки истории',
    expectationGap: 'Разрыв',
    gapNote: 'Комментарий',
    yes: 'Да',
    no: 'Нет',
    bid: 'Bid',
    ask: 'Ask',
    spread: 'Спред',
    unavailableLine: 'Рыночные линии пока недоступны.',
    decisionCut: 'Снижение ставки',
    decisionHike: 'Повышение ставки',
    decisionHold: 'Без изменений',
    priceThreshold: 'Ценовой порог',
    outcomeUnavailable: 'Нет в топ-рынках',
    disclaimer: 'Эта страница предназначена только для рыночного исследования и образовательного отображения. Цены рынков прогнозов не являются официальными вероятностями или инвестиционной рекомендацией.',
  },
  pt: {
    eyebrow: 'Pesquisa de mercado',
    title: 'Termômetro de expectativas macro',
    subtitle: 'Acompanhe probabilidades de mercados preditivos, pressão de dados oficiais e risco de repricing antes da análise de trading macro.',
    delayed: 'Visão pública de pesquisa com atraso',
    refresh: 'Atualizar',
    loading: 'Carregando expectativas macro...',
    unavailable: 'Os dados de expectativas macro estão temporariamente indisponíveis.',
    macroTemp: 'Temperatura macro',
    policyRisk: 'Surpresa de política',
    inflation: 'Pressão inflacionária',
    energyGeo: 'Energia / geopolítica',
    officialQuality: 'Dados oficiais',
    easingProbability: 'Prob. de afrouxamento',
    evScore: 'Pontuação EV',
    crossAsset: 'Pressão cross-asset',
    chainTitle: 'Cadeia de pesquisa macro',
    officialData: 'Dados oficiais',
    reactionFunction: 'Função de reação',
    assetPricing: 'Precificação de ativos',
    tradeValue: 'Valor de trading',
    volume: 'Volume 24h',
    liquidity: 'Liquidez',
    probability: 'Probabilidade',
    risk: 'Risco',
    methodologyTitle: 'Lógica de pesquisa',
    methodology: [
      'Começamos pelas expectativas implícitas de mercado para eventos macro e de ruptura, filtrando linhas com liquidez, volume e relevância temporal suficientes.',
      'Depois confrontamos essas expectativas com dados oficiais, calendários de bancos centrais, comunicação de política e pressão da função de reação.',
      'Só então levamos a diferença para precificação de ativos, volatilidade e valor esperado.',
    ],
    marketDetails: 'Detalhe do mercado',
    marketBook: 'Linhas de mercado',
    marketQuestion: 'Pergunta do mercado',
    marketCount: 'Linhas',
    metric: 'Métrica',
    window: 'Janela',
    liquidityTier: 'Nível liquidez',
    history24h: 'Variação 24H',
    historyPoints: 'Pontos históricos',
    expectationGap: 'Diferença',
    gapNote: 'Nota diferença',
    yes: 'Sim',
    no: 'Não',
    bid: 'Compra',
    ask: 'Venda',
    spread: 'Spread',
    unavailableLine: 'As linhas de mercado ainda não estão disponíveis.',
    decisionCut: 'Corte de juros',
    decisionHike: 'Alta de juros',
    decisionHold: 'Manutenção',
    priceThreshold: 'Limite de preço',
    outcomeUnavailable: 'Fora dos principais mercados',
    disclaimer: 'Esta página serve apenas para pesquisa de mercado e exibição educativa. Preços de mercados preditivos não são probabilidades oficiais nem recomendação de investimento.',
  },
}

export default function MacroExpectationPage() {
  const { locale } = useI18n()
  const text = copy[locale]
  const [data, setData] = useState<MacroDashboard | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [breakingNews, setBreakingNews] = useState<PublicBreakingNews[]>([])
  const [breakingUnavailable, setBreakingUnavailable] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setIsLoading(true)
      setError(null)
      try {
        const response = await fetch('/trading-api/public/macro/dashboard?limit=12', {
          headers: { Accept: 'application/json' },
          cache: 'no-store',
        })
        if (!response.ok) {
          throw new Error(`Macro API ${response.status}`)
        }
        const payload = (await response.json()) as MacroDashboard
        if (!cancelled) {
          setData(payload)
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err?.message || text.unavailable)
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }
    async function loadBreakingNews() {
      try {
        const response = await getPublicMacroBreakingNews({ limit: 10, severityMin: 55, timeRange: '7d' })
        if (cancelled) return
        if (response.status === 'available') {
          setBreakingNews(Array.isArray(response.data) ? response.data : [])
          setBreakingUnavailable(false)
        } else if (response.status === 'clear') {
          setBreakingNews([])
          setBreakingUnavailable(false)
        } else {
          setBreakingUnavailable(true)
        }
      } catch {
        if (!cancelled) setBreakingUnavailable(true)
      }
    }
    void Promise.all([load(), loadBreakingNews()])
    const refreshTimer = window.setInterval(() => {
      void Promise.all([load(), loadBreakingNews()])
    }, 60_000)
    return () => {
      cancelled = true
      window.clearInterval(refreshTimer)
    }
  }, [refreshKey, text.unavailable])

  const { data: streamedData, isConnected, lastUpdate } = useMacroStream<MacroEvent>(data)
  const displayData = streamedData ? { ...data, ...streamedData } : data
  const events = displayData?.events ?? []
  const topTemperature = useMemo(() => Math.round(displayData?.aggregate.macroTemperature ?? 0), [displayData])
  const breakingLabels = locale === 'zh'
    ? {
        title: '监管与政策突发事件', empty: '暂无已确认的重大监管事件', unavailable: '突发事件数据暂时不可用',
        source: '来源', confirmed: '已确认', expand: '展开分析', collapse: '收起分析', background: '事件背景',
        context: '制度含义', impact: '市场影响', facts: '已证实事实', inferences: '分析推断', macroImpact: '宏观影响评估',
        live: '实时连接', offline: '连接中断',
      }
    : {
        title: 'Regulatory and Policy Events', empty: 'No confirmed major regulatory events', unavailable: 'Breaking-news data is temporarily unavailable',
        source: 'Source', confirmed: 'Confirmed', expand: 'Expand analysis', collapse: 'Collapse analysis', background: 'Event background',
        context: 'Institutional context', impact: 'Market impact', facts: 'Verified facts', inferences: 'Analysis inferences', macroImpact: 'Macro impact',
        live: 'Live connection', offline: 'Connection interrupted',
      }

  return (
    <main className="min-h-screen bg-bg-primary text-text-primary">
      <Header />

      <section className="pt-28 pb-10 md:pt-32">
        <div className="container-main">
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-semibold uppercase text-primary-light">
              <Thermometer size={15} />
              <span>{text.eyebrow}</span>
            </div>
            <h1 className="mt-5 text-4xl font-bold text-gradient md:text-5xl">{text.title}</h1>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-text-secondary md:text-xl">{text.subtitle}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="rounded-lg border border-border-secondary bg-bg-card px-3 py-2 text-xs text-text-muted">
                {text.delayed}
              </span>
              <button
                type="button"
                onClick={() => setRefreshKey((value) => value + 1)}
                className="inline-flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary-light transition-colors hover:border-primary hover:text-white"
              >
                <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
                {text.refresh}
              </button>
              <span className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${isConnected ? 'border-emerald-400/30 text-emerald-300' : 'border-border-secondary text-text-muted'}`}>
                <span className={`h-2 w-2 rounded-full ${isConnected ? 'bg-emerald-300 animate-pulse' : 'bg-text-muted'}`} />
                {isConnected ? breakingLabels.live : breakingLabels.offline}
                {lastUpdate ? <span className="text-text-muted">{new Date(lastUpdate).toLocaleTimeString()}</span> : null}
              </span>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Metric icon={<GaugeIcon />} label={text.macroTemp} value={String(topTemperature)} />
            <Metric icon={<BarChart3 size={18} />} label={text.officialQuality} value={percent(data?.officialData.dataQualityScore)} />
            <Metric icon={<TrendingUp size={18} />} label={text.easingProbability} value={percent(data?.reactionFunction.easingProbability)} />
            <Metric icon={<AlertTriangle size={18} />} label={text.evScore} value={score(data?.tradeAnalysis.overallScore)} />
          </div>
        </div>
      </section>

      {data ? (
        <section className="pb-10">
          <div className="container-main">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase text-primary-light">
              <Globe2 size={17} />
              <span>{text.chainTitle}</span>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <ChainStep
                label={text.officialData}
                value={data.officialData.status}
                detail={`${text.officialQuality}: ${percent(data.officialData.dataQualityScore)}`}
              />
              <ChainStep
                label={text.reactionFunction}
                value={data.reactionFunction.policyStance}
                detail={`${text.easingProbability}: ${percent(data.reactionFunction.easingProbability)}`}
              />
              <ChainStep
                label={text.assetPricing}
                value={data.assetPricing.regime}
                detail={`${text.crossAsset}: ${score(data.assetPricing.crossAssetScore)}`}
              />
              <ChainStep
                label={text.tradeValue}
                value={data.tradeAnalysis.status}
                detail={`${text.evScore}: ${score(data.tradeAnalysis.overallScore)}`}
              />
            </div>
          </div>
        </section>
      ) : null}

      <section className="pb-12">
        <div className="container-main">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase text-primary-light">
            <Radio size={17} />
            <span>{breakingLabels.title}</span>
          </div>
          {breakingNews.length === 0 ? (
            <div className="rounded-lg border border-border-primary bg-bg-card px-5 py-6 text-sm text-text-muted">
              {breakingUnavailable ? breakingLabels.unavailable : breakingLabels.empty}
            </div>
          ) : (
            <div className="space-y-4">
              {breakingNews.map((news) => (
                <MacroBreakingNewsCard key={news.eventId} news={news} labels={breakingLabels} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="pb-16">
        <div className="container-main">
          {error ? (
            <div className="mb-5 rounded-lg border border-red-400/25 bg-red-500/10 px-4 py-3 text-sm text-red-100">
              {text.unavailable}
            </div>
          ) : null}

          {isLoading && events.length === 0 ? (
            <div className="flex h-56 items-center justify-center rounded-lg border border-border-primary bg-bg-card text-sm text-text-muted">
              <RefreshCw className="mr-2 animate-spin text-primary-light" size={16} />
              {text.loading}
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {events.map((event) => (
                <MacroEventCard key={event.id} event={event} text={text} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="pb-20">
        <div className="container-main">
          <div className="grid gap-6 rounded-lg border border-border-primary bg-bg-secondary/60 p-6 md:grid-cols-[minmax(0,1fr)_340px] md:p-7">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold uppercase text-primary-light">
                <Globe2 size={17} />
                <span>{text.methodologyTitle}</span>
              </div>
              <ul className="mt-5 space-y-3">
                {text.methodology.map((item) => (
                  <li key={item} className="flex gap-3 text-sm leading-7 text-text-secondary">
                    <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-primary-light" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-sm leading-7 text-text-muted md:border-l md:border-border-secondary md:pl-6">
              {text.disclaimer}
              {data?.asOf ? <span className="mt-4 block">Updated: {new Date(data.asOf).toLocaleString()}</span> : null}
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  )
}

function MacroBreakingNewsCard({
  news,
  labels,
}: {
  news: PublicBreakingNews
  labels: Record<string, string>
}) {
  const [expanded, setExpanded] = useState(false)
  const explanation = news.explanation
  const severityTone = news.severity >= 75 ? 'text-red-300 border-red-300/30' : news.severity >= 60 ? 'text-amber-300 border-amber-300/30' : 'text-sky-300 border-sky-300/30'
  return (
    <article className="border border-border-primary bg-bg-card px-5 py-5 md:px-6">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-text-muted">
            <span className={`rounded border px-2 py-1 ${severityTone}`}>Severity {Math.round(news.severity)}</span>
            <span className="rounded border border-emerald-300/25 px-2 py-1 text-emerald-300">{labels.confirmed}</span>
            <span>{news.category.replaceAll('_', ' ')}</span>
          </div>
          <h3 className="mt-3 text-base font-semibold leading-7 text-text-primary">{news.title}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-text-muted">
            <span>{labels.source}: {news.source}</span>
            <span>{new Date(news.observedAt).toLocaleString()}</span>
            {news.sourceUrl ? (
              <a href={news.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary-light hover:text-white">
                <ExternalLink size={13} />
                {news.source}
              </a>
            ) : null}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-label={expanded ? labels.collapse : labels.expand}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-border-secondary text-text-muted transition-colors hover:border-primary/50 hover:text-primary-light"
        >
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>
      {expanded ? (
        <div className="mt-5 space-y-5 border-t border-border-secondary pt-5">
          {explanation ? (
            <>
              <NewsDetail label={labels.background} value={explanation.eventBackground} />
              <NewsDetail label={labels.context} value={explanation.institutionalContext} />
              <NewsDetail label={labels.impact} value={explanation.marketImpactAnalysis} />
              <div className="grid gap-4 md:grid-cols-2">
                <NewsList label={labels.facts} items={explanation.factInferenceSplit.facts} tone="emerald" />
                <NewsList label={labels.inferences} items={explanation.factInferenceSplit.inferences} tone="amber" />
              </div>
            </>
          ) : <p className="text-sm text-text-muted">{labels.impact}: unavailable</p>}
          {news.macroImpact ? (
            <div className="border border-primary/20 bg-primary/5 px-4 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-light">{labels.macroImpact}</p>
              <div className="mt-3 grid gap-3 text-sm text-text-secondary md:grid-cols-3">
                <span>Direction: {news.macroImpact.direction.replaceAll('_', ' ')}</span>
                <span>Policy surprise: {news.macroImpact.policySurpriseContribution.toFixed(1)}</span>
                <span>Crypto liquidity: {news.macroImpact.cryptoLiquidityBiasShift >= 0 ? '+' : ''}{news.macroImpact.cryptoLiquidityBiasShift.toFixed(1)}</span>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}

function NewsDetail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-light">{label}</p>
      <p className="mt-2 text-sm leading-7 text-text-secondary">{value}</p>
    </div>
  )
}

function NewsList({ label, items, tone }: { label: string; items: string[]; tone: 'emerald' | 'amber' }) {
  return (
    <div className={`border px-4 py-4 ${tone === 'emerald' ? 'border-emerald-300/20 bg-emerald-300/[0.04]' : 'border-amber-300/20 bg-amber-300/[0.04]'}`}>
      <p className={`text-xs font-semibold uppercase tracking-[0.14em] ${tone === 'emerald' ? 'text-emerald-300' : 'text-amber-300'}`}>{label}</p>
      <ul className="mt-3 space-y-2 text-sm leading-6 text-text-secondary">
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  )
}

function MacroEventCard({ event, text }: { event: MacroEvent; text: typeof copy.en }) {
  const temperature = Math.min(Math.max(event.temperatureScore, 0), 100)
  const policyOutcomes = getPolicyOutcomeRows(event, text)
  const marketRows = getMarketRows(event, text)
  return (
    <article className="rounded-lg border border-border-primary bg-bg-card/80 p-5 shadow-[0_20px_70px_rgba(0,0,0,0.18)]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase text-primary-light">{event.category.replace(/_/g, ' ')}</div>
          <h2 className="mt-2 line-clamp-2 text-lg font-bold text-text-primary">{event.title}</h2>
        </div>
        <div className="shrink-0 rounded-lg border border-primary/30 bg-primary/10 px-3 py-1 text-sm font-bold text-primary-light">
          {event.probabilityLabel}
        </div>
      </div>

      <div className="mt-5 h-3 overflow-hidden rounded-full bg-bg-secondary">
        <div className="h-full rounded-full" style={{ width: `${temperature}%`, background: thermometerColor(temperature) }} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
        <InlineStat label={text.probability} value={event.probabilityLabel} />
        <InlineStat label={text.risk} value={Math.round(event.riskTemperature).toString()} />
        <InlineStat label={text.volume} value={compactUsd(event.volume24h)} />
        <InlineStat label={text.liquidity} value={compactUsd(event.liquidity)} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
        <InlineStat label={text.marketCount} value={String(event.marketCount ?? event.topMarkets?.length ?? '-')} />
        {event.endTime ? <InlineStat label="End" value={formatShortDate(event.endTime)} /> : null}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {event.assetPressure.slice(0, 4).map((pressure) => (
          <span key={`${event.id}-${pressure.asset}`} className="rounded-lg border border-border-secondary bg-bg-secondary px-2.5 py-1 text-xs text-text-secondary">
            {pressure.asset}
          </span>
        ))}
      </div>

      {policyOutcomes.length ? (
        <div className="mt-4 rounded-lg border border-border-secondary bg-bg-secondary/70 p-3">
          <div className="text-xs font-semibold uppercase text-primary-light">{text.marketDetails}</div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {policyOutcomes.map((outcome) => (
              <InlineStat key={outcome.label} label={outcome.label} value={outcome.value} />
            ))}
          </div>
        </div>
      ) : null}

      <MarketBook rows={marketRows} text={text} />

      <p className="mt-4 line-clamp-3 text-sm leading-7 text-text-secondary">{event.researchNote}</p>
    </article>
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

function MarketBook({ rows, text }: { rows: MarketLineRow[]; text: typeof copy.en }) {
  if (!rows.length) {
    return (
      <div className="mt-4 rounded-lg border border-border-secondary bg-bg-secondary/70 px-3 py-2 text-xs text-text-muted">
        {text.unavailableLine}
      </div>
    )
  }

  return (
    <div className="mt-4 overflow-hidden rounded-lg border border-border-secondary bg-bg-secondary/70">
      <div className="flex items-center justify-between gap-3 border-b border-border-secondary px-3 py-2">
        <div className="text-xs font-semibold uppercase text-primary-light">{text.marketBook}</div>
        <div className="text-xs text-text-muted">{rows.length}</div>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[1040px]">
          <div className="grid grid-cols-[minmax(260px,1fr)_106px_86px_70px_70px_64px_64px_64px_78px_92px_80px_84px] gap-2 border-b border-border-secondary px-3 py-2 text-[11px] font-semibold uppercase text-text-muted">
            <span>{text.marketQuestion}</span>
            <span>{text.metric}</span>
            <span>{text.window}</span>
            <span>{text.yes}</span>
            <span>{text.no}</span>
            <span>{text.bid}</span>
            <span>{text.ask}</span>
            <span>{text.spread}</span>
            <span>{text.volume}</span>
            <span>{text.liquidity}</span>
            <span>{text.history24h}</span>
            <span>{text.expectationGap}</span>
          </div>
          {rows.map((row) => (
            <div key={row.id} className="grid grid-cols-[minmax(260px,1fr)_106px_86px_70px_70px_64px_64px_64px_78px_92px_80px_84px] gap-2 border-b border-border-secondary px-3 py-2 text-xs last:border-b-0">
              <div className="min-w-0">
                <div className="line-clamp-2 font-semibold leading-5 text-text-primary">{row.question}</div>
                {row.threshold ? <div className="mt-1 text-[11px] text-primary-light">{text.priceThreshold}: {row.threshold}</div> : null}
                <div className="mt-1 line-clamp-1 text-[11px] text-text-muted">{text.gapNote}: {row.gapNote}</div>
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

function getPolicyOutcomeRows(event: MacroEvent, text: typeof copy.en): PolicyOutcomeRow[] {
  const markets = event.topMarkets ?? []
  const haystack = `${event.title} ${markets.map((market) => market.question).join(' ')}`.toLowerCase()
  if (!isFedDecisionMarket(haystack)) return []

  return [
    { label: text.decisionCut, market: findMarketByIntent(markets, ['cut', 'decrease', 'lower', '降息']) },
    { label: text.decisionHike, market: findMarketByIntent(markets, ['hike', 'increase', 'raise', '加息']) },
    { label: text.decisionHold, market: findMarketByIntent(markets, ['hold', 'no change', 'unchanged', 'pause', '维持']) },
  ].map(({ label, market }) => ({
    label,
    value: market ? percent(market.yesProbability) : text.outcomeUnavailable,
  }))
}

function getMarketRows(event: MacroEvent, text: typeof copy.en): MarketLineRow[] {
  return (event.topMarkets ?? []).slice(0, 8).map((market, index) => {
    const yes = market.yesProbability
    const threshold = market.parsedThreshold ?? extractPrice(market.question)
    return {
      id: market.id || `${event.id}-${index}`,
      question: market.question || text.marketQuestion,
      metric: market.parsedMetricName ?? '-',
      window: market.parsedWindow ?? '-',
      yes: percent(yes),
      no: percent(market.noProbability ?? (typeof yes === 'number' ? 1 - yes : null)),
      bid: percent(market.bestBid),
      ask: percent(market.bestAsk),
      spread: percent(market.spread),
      volume: compactUsd(market.volume),
      liquidity: compactUsd(market.liquidity),
      liquidityTier: market.liquidityTier ?? '-',
      history24h: signedPercent(market.probability24hChange),
      historySamples: `${text.historyPoints}: ${market.historyPoints?.length ?? 0}`,
      expectationGap: signedPercent(market.expectationGap),
      gapNote: market.expectationGapExplanation ?? '-',
      threshold: threshold != null ? formatThreshold(threshold, market.thresholdUnit) : undefined,
    }
  })
}

function isFedDecisionMarket(value: string) {
  return value.includes('fed decision') || value.includes('fomc') || value.includes('federal reserve')
}

function findMarketByIntent(markets: NonNullable<MacroEvent['topMarkets']>, keywords: string[]) {
  return markets.find((market) => {
    const question = market.question.toLowerCase()
    return keywords.some((keyword) => question.includes(keyword))
  })
}

function extractPrice(value: string) {
  const match = value.match(/(?:hit|above|over|reach|exceed|touch|at or above)\s+\$?\s*([0-9]+(?:\.[0-9]+)?)/i)
  return match?.[1] ?? null
}

function formatShortDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border-primary bg-bg-card/80 p-5">
      <div className="flex items-center justify-between text-text-muted">
        <span className="text-xs font-semibold uppercase">{label}</span>
        <span className="text-primary-light">{icon}</span>
      </div>
      <div className="mt-3 text-3xl font-bold text-text-primary">{value}</div>
    </div>
  )
}

function ChainStep({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-lg border border-border-primary bg-bg-card/80 p-5">
      <div className="text-xs font-semibold uppercase text-primary-light">{label}</div>
      <div className="mt-3 truncate text-lg font-bold text-text-primary">{value}</div>
      <div className="mt-2 text-sm text-text-muted">{detail}</div>
    </div>
  )
}

function InlineStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border-secondary bg-bg-secondary px-3 py-2">
      <div className="text-xs text-text-muted">{label}</div>
      <div className="mt-1 text-sm font-semibold text-text-primary">{value}</div>
    </div>
  )
}

function GaugeIcon() {
  return <Thermometer size={18} />
}

function score(value?: number) {
  if (value == null || !Number.isFinite(value)) return '-'
  return Math.round(value).toString()
}

function percent(value?: number | null) {
  if (value == null || !Number.isFinite(value)) return '-'
  return `${Math.round(value * 100)}%`
}

function signedPercent(value?: number | null) {
  if (value == null || !Number.isFinite(value)) return '-'
  const sign = value > 0 ? '+' : ''
  return `${sign}${(value * 100).toFixed(1)}%`
}

function formatThreshold(value: number | string, unit?: string | null) {
  const numeric = typeof value === 'number' ? value : Number(value)
  const formatted = Number.isFinite(numeric)
    ? Math.abs(numeric) >= 100
      ? numeric.toFixed(0)
      : numeric.toFixed(2)
    : String(value)
  if (unit === 'usd') return `$${formatted}`
  if (unit === 'percent') return `${formatted}%`
  if (unit === 'bps') return `${formatted}bps`
  return formatted
}

function compactUsd(value: number) {
  if (!Number.isFinite(value)) return '-'
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`
  return `$${value.toFixed(0)}`
}

function thermometerColor(value: number) {
  if (value >= 80) return '#dc2626'
  if (value >= 60) return '#f97316'
  if (value >= 40) return '#facc15'
  if (value >= 20) return '#22c55e'
  return '#38bdf8'
}
