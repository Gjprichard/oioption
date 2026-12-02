'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import type { ReactNode } from 'react'
import { Activity, BarChart3, Clock, LineChart, RefreshCw, SlidersHorizontal, TrendingDown, TrendingUp } from 'lucide-react'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import { usePublicKline } from '@/lib/hooks/usePublicKline'
import { getEquityOptionUniverse } from '@/lib/market-api'
import { useI18n } from '@/lib/i18n'
import type { Locale } from '@/lib/locales/config'
import type { KlineCandle } from '@/lib/types/market'

const CRYPTO_SYMBOLS = ['BTC', 'ETH', 'SOL']
const TIMEFRAMES = ['15m', '1h', '4h', '1d']
const EQUITY_TIMEFRAMES = ['15m', '1h', '1d']
const LIMIT = 120

type KlineCopy = {
  eyebrow: string
  title: string
  delayed: string
  symbol: string
  timeframe: string
  currentPrice: string
  change: string
  highLow: string
  volume: string
  volumeShort: string
  bullish: string
  bearish: string
  chartTitle: string
  orderBook: string
  recentCandles: string
  marketState: string
  rising: string
  falling: string
  balanced: string
  loading: string
  unavailable: string
  stale: string
  live: string
  updated: string
  open: string
  high: string
  low: string
  close: string
  chartStack: string
  last: string
  closeLocation: string
  volumeBalance: string
  lastRange: string
  candleBody: string
  trendQuality: string
  yellow: string
  green: string
  red: string
}

const copy: Record<Locale, KlineCopy> = {
  en: {
    eyebrow: 'Public Market Terminal',
    title: 'Perpetuals-CFD',
    delayed: 'Public delayed market view',
    symbol: 'Symbol',
    timeframe: 'Timeframe',
    currentPrice: 'Last Price',
    change: 'Window Change',
    highLow: 'High / Low',
    volume: 'Volume',
    volumeShort: 'Vol',
    bullish: 'Bullish Sequences',
    bearish: 'Bearish Sequences',
    chartTitle: 'Price Action',
    orderBook: 'Execution Context',
    recentCandles: 'Recent Candles',
    marketState: 'Market State',
    rising: 'Upside sequence active',
    falling: 'Downside sequence active',
    balanced: 'No clean sequence',
    loading: 'Loading K-line data...',
    unavailable: 'K-line data is temporarily unavailable.',
    stale: 'Serving cached data',
    live: 'Live',
    updated: 'Updated',
    open: 'O',
    high: 'H',
    low: 'L',
    close: 'C',
    chartStack: 'Candles / Volume / MA',
    last: 'Last',
    closeLocation: 'Close Location',
    volumeBalance: 'Volume Balance',
    lastRange: 'Last Range',
    candleBody: 'Body Share',
    trendQuality: 'Structure Quality',
    yellow: 'yellow',
    green: 'green',
    red: 'red',
  },
  zh: {
    eyebrow: '公开行情终端',
    title: '永续合约-CFD',
    delayed: '公开延迟行情视图',
    symbol: '标的',
    timeframe: '周期',
    currentPrice: '最新价',
    change: '区间涨跌',
    highLow: '高 / 低',
    volume: '成交量',
    volumeShort: '量',
    bullish: '多头序列',
    bearish: '空头序列',
    chartTitle: '价格行为',
    orderBook: '执行上下文',
    recentCandles: '近期K线',
    marketState: '市场状态',
    rising: '上行序列有效',
    falling: '下行序列有效',
    balanced: '暂无清晰序列',
    loading: 'K线数据加载中...',
    unavailable: 'K线数据暂时不可用。',
    stale: '当前展示缓存数据',
    live: '实时',
    updated: '更新时间',
    open: '开',
    high: '高',
    low: '低',
    close: '收',
    chartStack: 'K线 / 成交量 / MA',
    last: '最新',
    closeLocation: '收盘位置',
    volumeBalance: '量能平衡',
    lastRange: '末根振幅',
    candleBody: '实体占比',
    trendQuality: '结构强度',
    yellow: '黄线',
    green: '绿色',
    red: '红色',
  },
  ko: {
    eyebrow: '공개 시장 터미널',
    title: '무기한 계약-CFD',
    delayed: '공개 지연 시장 보기',
    symbol: '종목',
    timeframe: '주기',
    currentPrice: '최근 가격',
    change: '구간 변동',
    highLow: '고가 / 저가',
    volume: '거래량',
    volumeShort: '거래량',
    bullish: '상승 시퀀스',
    bearish: '하락 시퀀스',
    chartTitle: '가격 행동',
    orderBook: '실행 컨텍스트',
    recentCandles: '최근 캔들',
    marketState: '시장 상태',
    rising: '상승 구조 유효',
    falling: '하락 구조 유효',
    balanced: '뚜렷한 구조 없음',
    loading: 'K라인 데이터 로딩 중...',
    unavailable: 'K라인 데이터를 일시적으로 사용할 수 없습니다.',
    stale: '캐시 데이터 표시 중',
    live: '실시간',
    updated: '업데이트',
    open: '시',
    high: '고',
    low: '저',
    close: '종',
    chartStack: '캔들 / 거래량 / MA',
    last: '최근',
    closeLocation: '종가 위치',
    volumeBalance: '거래량 균형',
    lastRange: '최근 변동폭',
    candleBody: '몸통 비중',
    trendQuality: '구조 강도',
    yellow: '노란색',
    green: '녹색',
    red: '빨간색',
  },
  ja: {
    eyebrow: '公開マーケット端末',
    title: '無期限契約-CFD',
    delayed: '公開遅延マーケットビュー',
    symbol: '銘柄',
    timeframe: '時間軸',
    currentPrice: '直近価格',
    change: '期間変化',
    highLow: '高値 / 安値',
    volume: '出来高',
    volumeShort: '出来高',
    bullish: '上昇シーケンス',
    bearish: '下落シーケンス',
    chartTitle: '価格行動',
    orderBook: '執行コンテキスト',
    recentCandles: '直近ローソク足',
    marketState: '市場状態',
    rising: '上昇構造が有効',
    falling: '下落構造が有効',
    balanced: '明確な構造なし',
    loading: 'Kラインデータを読み込み中...',
    unavailable: 'Kラインデータは一時的に利用できません。',
    stale: 'キャッシュデータを表示中',
    live: 'リアルタイム',
    updated: '更新時刻',
    open: '始',
    high: '高',
    low: '安',
    close: '終',
    chartStack: 'ローソク足 / 出来高 / MA',
    last: '直近',
    closeLocation: '終値位置',
    volumeBalance: '出来高バランス',
    lastRange: '直近レンジ',
    candleBody: '実体比率',
    trendQuality: '構造強度',
    yellow: '黄色',
    green: '緑',
    red: '赤',
  },
  es: {
    eyebrow: 'Terminal público de mercado',
    title: 'Perpetuos-CFD',
    delayed: 'Vista pública con retraso',
    symbol: 'Activo',
    timeframe: 'Periodo',
    currentPrice: 'Último precio',
    change: 'Cambio del tramo',
    highLow: 'Máximo / Mínimo',
    volume: 'Volumen',
    volumeShort: 'Vol.',
    bullish: 'Secuencias alcistas',
    bearish: 'Secuencias bajistas',
    chartTitle: 'Acción del precio',
    orderBook: 'Contexto de ejecución',
    recentCandles: 'Velas recientes',
    marketState: 'Estado del mercado',
    rising: 'Estructura alcista activa',
    falling: 'Estructura bajista activa',
    balanced: 'Sin estructura clara',
    loading: 'Cargando datos K-line...',
    unavailable: 'Los datos K-line no están disponibles temporalmente.',
    stale: 'Mostrando datos en caché',
    live: 'En vivo',
    updated: 'Actualizado',
    open: 'A',
    high: 'M',
    low: 'm',
    close: 'C',
    chartStack: 'Velas / Volumen / MA',
    last: 'Último',
    closeLocation: 'Ubicación del cierre',
    volumeBalance: 'Balance de volumen',
    lastRange: 'Rango final',
    candleBody: 'Cuerpo de vela',
    trendQuality: 'Calidad estructural',
    yellow: 'amarillo',
    green: 'verde',
    red: 'rojo',
  },
  fr: {
    eyebrow: 'Terminal marché public',
    title: 'Perpétuels-CFD',
    delayed: 'Vue de marché publique différée',
    symbol: 'Actif',
    timeframe: 'Période',
    currentPrice: 'Dernier prix',
    change: 'Variation fenêtre',
    highLow: 'Haut / Bas',
    volume: 'Volume',
    volumeShort: 'Vol.',
    bullish: 'Séquences haussières',
    bearish: 'Séquences baissières',
    chartTitle: 'Action du prix',
    orderBook: 'Contexte d’exécution',
    recentCandles: 'Bougies récentes',
    marketState: 'État du marché',
    rising: 'Structure haussière active',
    falling: 'Structure baissière active',
    balanced: 'Pas de structure nette',
    loading: 'Chargement des données K-line...',
    unavailable: 'Les données K-line sont temporairement indisponibles.',
    stale: 'Données en cache affichées',
    live: 'Direct',
    updated: 'Mis à jour',
    open: 'O',
    high: 'H',
    low: 'B',
    close: 'C',
    chartStack: 'Bougies / Volume / MA',
    last: 'Dernier',
    closeLocation: 'Position de clôture',
    volumeBalance: 'Équilibre volume',
    lastRange: 'Amplitude finale',
    candleBody: 'Corps bougie',
    trendQuality: 'Qualité structurelle',
    yellow: 'jaune',
    green: 'vert',
    red: 'rouge',
  },
  ru: {
    eyebrow: 'Публичный рыночный терминал',
    title: 'Бессрочные CFD',
    delayed: 'Публичный рыночный вид с задержкой',
    symbol: 'Инструмент',
    timeframe: 'Период',
    currentPrice: 'Последняя цена',
    change: 'Изменение окна',
    highLow: 'Макс. / Мин.',
    volume: 'Объем',
    volumeShort: 'Объем',
    bullish: 'Бычьи последовательности',
    bearish: 'Медвежьи последовательности',
    chartTitle: 'Price action',
    orderBook: 'Контекст исполнения',
    recentCandles: 'Последние свечи',
    marketState: 'Состояние рынка',
    rising: 'Восходящая структура активна',
    falling: 'Нисходящая структура активна',
    balanced: 'Нет четкой структуры',
    loading: 'Загрузка K-line данных...',
    unavailable: 'K-line данные временно недоступны.',
    stale: 'Показаны данные из кэша',
    live: 'Онлайн',
    updated: 'Обновлено',
    open: 'O',
    high: 'H',
    low: 'L',
    close: 'C',
    chartStack: 'Свечи / Объем / MA',
    last: 'Последняя',
    closeLocation: 'Позиция закрытия',
    volumeBalance: 'Баланс объема',
    lastRange: 'Последний диапазон',
    candleBody: 'Тело свечи',
    trendQuality: 'Качество структуры',
    yellow: 'желтый',
    green: 'зеленый',
    red: 'красный',
  },
  pt: {
    eyebrow: 'Terminal público de mercado',
    title: 'Perpétuos-CFD',
    delayed: 'Visão pública com atraso',
    symbol: 'Ativo',
    timeframe: 'Período',
    currentPrice: 'Último preço',
    change: 'Variação da janela',
    highLow: 'Máxima / Mínima',
    volume: 'Volume',
    volumeShort: 'Vol.',
    bullish: 'Sequências de alta',
    bearish: 'Sequências de baixa',
    chartTitle: 'Ação do preço',
    orderBook: 'Contexto de execução',
    recentCandles: 'Candles recentes',
    marketState: 'Estado do mercado',
    rising: 'Estrutura de alta ativa',
    falling: 'Estrutura de baixa ativa',
    balanced: 'Sem estrutura clara',
    loading: 'Carregando dados K-line...',
    unavailable: 'Dados K-line temporariamente indisponíveis.',
    stale: 'Exibindo dados em cache',
    live: 'Ao vivo',
    updated: 'Atualizado',
    open: 'A',
    high: 'M',
    low: 'm',
    close: 'F',
    chartStack: 'Candles / Volume / MA',
    last: 'Último',
    closeLocation: 'Posição do fechamento',
    volumeBalance: 'Balanço de volume',
    lastRange: 'Amplitude final',
    candleBody: 'Corpo do candle',
    trendQuality: 'Qualidade estrutural',
    yellow: 'amarelo',
    green: 'verde',
    red: 'vermelho',
  },
}

function formatUsd(value: number) {
  if (!Number.isFinite(value) || value <= 0) return '-'
  const maximumFractionDigits = value >= 1000 ? 1 : 3
  return `$${value.toLocaleString(undefined, { maximumFractionDigits })}`
}

function formatPct(value: number) {
  if (!Number.isFinite(value)) return '-'
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`
}

function formatUnsignedPct(value: number) {
  if (!Number.isFinite(value)) return '-'
  return `${value.toFixed(2)}%`
}

function formatCompact(value: number) {
  if (!Number.isFinite(value)) return '-'
  if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`
  return value.toFixed(0)
}

function formatTime(timestamp: number, localeTag: string) {
  return new Intl.DateTimeFormat(localeTag, {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp))
}

function movingAvg(values: number[], window: number) {
  return values.map((_, index) => {
    if (index < window - 1) return null
    let sum = 0
    for (let i = index - window + 1; i <= index; i++) {
      sum += values[i]
    }
    return sum / window
  })
}

function pathFromPoints(points: Array<{ x: number; y: number } | null>) {
  let path = ''
  let open = false
  for (const point of points) {
    if (!point) {
      open = false
      continue
    }
    path += `${open ? 'L' : 'M'}${point.x.toFixed(2)} ${point.y.toFixed(2)} `
    open = true
  }
  return path.trim()
}

function priceDomain(candles: KlineCandle[]) {
  const lows = candles.map((candle) => candle.low)
  const highs = candles.map((candle) => candle.high)
  const min = Math.min(...lows)
  const max = Math.max(...highs)
  const pad = Math.max((max - min) * 0.08, max * 0.001)
  return { min: min - pad, max: max + pad }
}

function KlineChart({
  candles,
  symbol,
  instrumentLabel,
  lastPrice,
  text,
  localeTag,
  controls,
}: {
  candles: KlineCandle[]
  symbol: string
  instrumentLabel: string
  lastPrice: number
  text: typeof copy.en
  localeTag: string
  controls: ReactNode
}) {
  const [hovered, setHovered] = useState<KlineCandle | null>(null)
  const width = 1120
  const height = 590
  const left = 58
  const right = 86
  const top = 28
  const priceBottom = 405
  const volumeTop = 448
  const volumeBottom = 548
  const plotWidth = width - left - right
  const step = candles.length > 0 ? plotWidth / candles.length : plotWidth
  const bodyWidth = Math.max(3, Math.min(12, step * 0.58))
  const domain = priceDomain(candles)
  const maxVolume = Math.max(...candles.map((candle) => candle.volume), 1)
  const maWindow = Math.min(20, Math.max(5, Math.floor(candles.length / 6)))
  const closeMa = movingAvg(candles.map((candle) => candle.close), maWindow)

  const xFor = (index: number) => left + step * index + step / 2
  const yForPrice = (value: number) =>
    priceBottom - ((value - domain.min) / Math.max(domain.max - domain.min, 1)) * (priceBottom - top)
  const yForVolume = (value: number) =>
    volumeBottom - (value / maxVolume) * (volumeBottom - volumeTop)
  const gridLines = Array.from({ length: 6 }, (_, index) => {
    const ratio = index / 5
    const price = domain.max - (domain.max - domain.min) * ratio
    const y = top + (priceBottom - top) * ratio
    return { price, y }
  })
  const maPath = pathFromPoints(
    closeMa.map((value, index) => (value == null ? null : { x: xFor(index), y: yForPrice(value) }))
  )

  return (
    <div className="relative overflow-hidden rounded-[24px] border border-white/10 bg-[#050806] shadow-[0_26px_80px_rgba(0,0,0,0.45)]">
      <div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <div className="text-sm font-semibold text-white">{instrumentLabel}</div>
          <div className="text-xs text-white/45">{text.chartStack}({maWindow})</div>
        </div>
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          {controls}
          <div className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-200">
            {text.last} {formatUsd(lastPrice)}
          </div>
        </div>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[430px] w-full md:h-[590px]" role="img">
        <defs>
          <linearGradient id="klineGridFade" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="rgba(255,255,255,0.02)" />
            <stop offset="50%" stopColor="rgba(255,255,255,0.08)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.02)" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width={width} height={height} fill="#050806" />
        {gridLines.map((line) => (
          <g key={line.y}>
            <line x1={left} x2={width - right} y1={line.y} y2={line.y} stroke="url(#klineGridFade)" />
            <text x={width - right + 12} y={line.y + 4} fill="rgba(255,255,255,0.48)" fontSize="12">
              {formatUsd(line.price)}
            </text>
          </g>
        ))}

        <line x1={left} x2={width - right} y1={volumeTop - 20} y2={volumeTop - 20} stroke="rgba(255,255,255,0.1)" />
        <text x={left} y={volumeTop - 28} fill="rgba(255,255,255,0.45)" fontSize="12">
          {text.volume}
        </text>

        {candles.map((candle, index) => {
          const rising = candle.close >= candle.open
          const x = xFor(index)
          const openY = yForPrice(candle.open)
          const closeY = yForPrice(candle.close)
          const highY = yForPrice(candle.high)
          const lowY = yForPrice(candle.low)
          const bodyY = Math.min(openY, closeY)
          const bodyH = Math.max(Math.abs(closeY - openY), 1.5)
          const color = rising ? '#22c55e' : '#ef4444'
          const volumeY = yForVolume(candle.volume)
          const signalY = candle.signal === 'bullish' ? yForPrice(candle.low) + 18 : yForPrice(candle.high) - 18
          return (
            <g key={`${candle.timestamp}-${index}`} onMouseEnter={() => setHovered(candle)} onMouseLeave={() => setHovered(null)}>
              <line x1={x} x2={x} y1={highY} y2={lowY} stroke={color} strokeWidth="1.4" opacity="0.9" />
              <rect x={x - bodyWidth / 2} y={bodyY} width={bodyWidth} height={bodyH} rx="1" fill={color} opacity="0.88" />
              <rect
                x={x - bodyWidth / 2}
                y={volumeY}
                width={bodyWidth}
                height={volumeBottom - volumeY}
                rx="1"
                fill={color}
                opacity="0.32"
              />
              {candle.signal ? (
                <path
                  d={
                    candle.signal === 'bullish'
                      ? `M${x} ${signalY - 9} L${x - 6} ${signalY + 5} L${x + 6} ${signalY + 5} Z`
                      : `M${x} ${signalY + 9} L${x - 6} ${signalY - 5} L${x + 6} ${signalY - 5} Z`
                  }
                  fill={candle.signal === 'bullish' ? '#86efac' : '#fca5a5'}
                  opacity="0.9"
                />
              ) : null}
              <rect x={x - step / 2} y={top} width={step} height={volumeBottom - top} fill="transparent" />
            </g>
          )
        })}

        {maPath ? <path d={maPath} fill="none" stroke="#f59e0b" strokeWidth="1.8" opacity="0.92" /> : null}
        {lastPrice > 0 ? (
          <g>
            <line
              x1={left}
              x2={width - right}
              y1={yForPrice(lastPrice)}
              y2={yForPrice(lastPrice)}
              stroke="#facc15"
              strokeDasharray="7 7"
              strokeWidth="1"
              opacity="0.85"
            />
            <rect x={width - right + 6} y={yForPrice(lastPrice) - 11} width="72" height="22" rx="7" fill="#facc15" />
            <text x={width - right + 42} y={yForPrice(lastPrice) + 4} fill="#111827" fontSize="11" textAnchor="middle" fontWeight="700">
              {formatUsd(lastPrice)}
            </text>
          </g>
        ) : null}
      </svg>

      <div className="absolute left-4 top-[70px] rounded-2xl border border-white/10 bg-black/60 px-3 py-2 text-xs text-white/65 backdrop-blur">
        MA({maWindow}) <span className="text-amber-300">{text.yellow}</span> / {text.bullish} <span className="text-emerald-300">{text.green}</span> / {text.bearish}{' '}
        <span className="text-red-300">{text.red}</span>
      </div>

      {hovered ? (
        <div className="absolute right-4 top-[70px] w-[220px] rounded-2xl border border-white/10 bg-black/80 p-3 text-xs text-white/70 shadow-2xl backdrop-blur">
          <div className="mb-2 font-semibold text-white">{formatTime(hovered.timestamp, localeTag)}</div>
          <div className="grid grid-cols-2 gap-2">
            <span>{text.open}</span>
            <span className="text-right text-white">{formatUsd(hovered.open)}</span>
            <span>{text.high}</span>
            <span className="text-right text-emerald-200">{formatUsd(hovered.high)}</span>
            <span>{text.low}</span>
            <span className="text-right text-red-200">{formatUsd(hovered.low)}</span>
            <span>{text.close}</span>
            <span className="text-right text-white">{formatUsd(hovered.close)}</span>
            <span>{text.volumeShort}</span>
            <span className="text-right text-white">{formatCompact(hovered.volume)}</span>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default function KlineAnalysisPage() {
  const searchParams = useSearchParams()
  const { locale, localeTag } = useI18n()
  const text = copy[locale]
  const requestedSymbol = searchParams.get('symbol')?.toUpperCase() || ''
  const [symbols, setSymbols] = useState(CRYPTO_SYMBOLS)
  const [equitySymbols, setEquitySymbols] = useState<string[]>([])
  const [symbol, setSymbol] = useState(() => {
    return CRYPTO_SYMBOLS.includes(requestedSymbol) ? requestedSymbol : 'BTC'
  })
  const [timeframe, setTimeframe] = useState('1h')
  const isEquity = equitySymbols.includes(symbol)
  const availableTimeframes = isEquity ? EQUITY_TIMEFRAMES : TIMEFRAMES
  const { data, isLoading, error } = usePublicKline(symbol, timeframe, LIMIT, isEquity ? 'yahoo' : 'okx')

  function handleSymbolChange(nextSymbol: string) {
    if (equitySymbols.includes(nextSymbol) && timeframe === '4h') {
      setTimeframe('1h')
    }
    setSymbol(nextSymbol)
  }

  useEffect(() => {
    let cancelled = false
    getEquityOptionUniverse()
      .then((universe) => {
        if (cancelled) return
        const equitySymbols = universe.data
          .filter((item) => item.kline_available === true)
          .map((item) => item.symbol)
        const available = [...CRYPTO_SYMBOLS, ...equitySymbols]
        setEquitySymbols(equitySymbols)
        setSymbols(available)
        setSymbol((current) => requestedSymbol && available.includes(requestedSymbol)
          ? requestedSymbol
          : available.includes(current) ? current : available[0] || 'BTC')
      })
      .catch(() => {
        setSymbols(CRYPTO_SYMBOLS)
        setEquitySymbols([])
      })
    return () => { cancelled = true }
  }, [requestedSymbol])

  useEffect(() => {
    if (!availableTimeframes.includes(timeframe)) {
      setTimeframe('1h')
    }
  }, [availableTimeframes, timeframe])

  const candles = data?.data ?? []
  const latest = candles[candles.length - 1] ?? null
  const first = candles[0] ?? null
  const lastPrice = latest?.close ?? 0
  const windowChange = first && first.open > 0 ? ((lastPrice - first.open) / first.open) * 100 : 0
  const bullish = candles.filter((candle) => candle.signal === 'bullish')
  const bearish = candles.filter((candle) => candle.signal === 'bearish')
  const totalVolume = candles.reduce((sum, candle) => sum + candle.volume, 0)
  const upVolume = candles.reduce((sum, candle) => sum + (candle.close >= candle.open ? candle.volume : 0), 0)
  const downVolume = Math.max(totalVolume - upVolume, 0)
  const volumeBalance = totalVolume > 0 ? ((upVolume - downVolume) / totalVolume) * 100 : 0
  const high = candles.length ? Math.max(...candles.map((candle) => candle.high)) : 0
  const low = candles.length ? Math.min(...candles.map((candle) => candle.low)) : 0
  const closeLocation = high > low ? ((lastPrice - low) / (high - low)) * 100 : 50
  const lastRangePct = latest && latest.open > 0 ? ((latest.high - latest.low) / latest.open) * 100 : 0
  const candleBodyPct =
    latest && latest.high > latest.low ? (Math.abs(latest.close - latest.open) / (latest.high - latest.low)) * 100 : 0
  const trendQuality = candles.length ? (Math.abs(bullish.length - bearish.length) / candles.length) * 100 : 0
  const latestSignal = [...candles].reverse().find((candle) => candle.signal)
  const stateLabel =
    latestSignal?.signal === 'bullish' ? text.rising : latestSignal?.signal === 'bearish' ? text.falling : text.balanced

  const recentCandles = useMemo(() => candles.slice(-8).reverse(), [candles])
  const chartControls = (
    <ChartFilters
      text={text}
      symbols={symbols}
      symbol={symbol}
      timeframe={timeframe}
      timeframes={availableTimeframes}
      onSymbolChange={handleSymbolChange}
      onTimeframeChange={setTimeframe}
    />
  )

  return (
    <main className="min-h-screen bg-[#030603] text-white">
      <Header />
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(34,197,94,0.14),transparent_28%),radial-gradient(circle_at_80%_10%,rgba(245,158,11,0.12),transparent_24%),linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,0.56))]" />

      <section className="relative pt-24 pb-10">
        <div className="container-main">
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="rounded-[30px] border border-white/10 bg-black/35 p-4 shadow-[0_28px_90px_rgba(0,0,0,0.42)] backdrop-blur-xl md:p-6">
              <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-200">
                      {text.eyebrow}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-white/45">
                      {text.delayed}
                    </span>
                  </div>
                  <h1 className="mt-4 text-3xl font-bold tracking-[-0.04em] text-white md:text-5xl">{text.title}</h1>
                </div>
              </div>

              <div className="mb-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <MetricCard icon={<LineChart size={16} />} label={text.currentPrice} value={formatUsd(lastPrice)} />
                <MetricCard
                  icon={windowChange >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                  label={text.change}
                  value={formatPct(windowChange)}
                  tone={windowChange >= 0 ? 'positive' : 'negative'}
                />
                <MetricCard icon={<Activity size={16} />} label={text.highLow} value={`${formatUsd(high)} / ${formatUsd(low)}`} />
                <MetricCard icon={<BarChart3 size={16} />} label={text.volume} value={formatCompact(totalVolume)} />
              </div>

              {error ? (
                <div className="rounded-2xl border border-red-400/25 bg-red-500/10 px-4 py-3 text-sm text-red-100">{text.unavailable}</div>
              ) : null}

              {isLoading && candles.length === 0 ? (
                <div className="overflow-hidden rounded-[24px] border border-white/10 bg-[#050806] shadow-[0_26px_80px_rgba(0,0,0,0.45)]">
                  <div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 xl:flex-row xl:items-center xl:justify-between">
                    <div>
                      <div className="text-sm font-semibold text-white">{isEquity ? `${symbol} / US` : `${symbol}/USDT`}</div>
                      <div className="text-xs text-white/45">{text.chartStack}</div>
                    </div>
                    {chartControls}
                  </div>
                  <div className="flex h-[520px] items-center justify-center text-sm text-white/50">
                    <RefreshCw className="mr-2 animate-spin" size={16} />
                    {text.loading}
                  </div>
                </div>
              ) : candles.length ? (
                <KlineChart
                  candles={candles}
                  symbol={symbol}
                  instrumentLabel={isEquity ? `${symbol} / US` : `${symbol}/USDT`}
                  lastPrice={lastPrice}
                  text={text}
                  localeTag={localeTag}
                  controls={chartControls}
                />
              ) : null}
            </div>

            <aside className="space-y-4">
              <div className="rounded-[30px] border border-white/10 bg-[#050806]/90 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.4)]">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-white/35">{text.orderBook}</p>
                    <h2 className="mt-2 text-xl font-bold text-white">{isEquity ? `${symbol} / US` : `${symbol}/USDT`}</h2>
                  </div>
                  <div className={`rounded-full px-3 py-1 text-xs ${data?.stale ? 'bg-amber-400/10 text-amber-200' : 'bg-emerald-400/10 text-emerald-200'}`}>
                    {data?.stale ? text.stale : text.live}
                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="text-xs text-white/45">{text.marketState}</div>
                  <div className="mt-2 flex items-center gap-2 text-lg font-semibold text-white">
                    {latestSignal?.signal === 'bearish' ? (
                      <TrendingDown className="text-red-300" size={20} />
                    ) : latestSignal?.signal === 'bullish' ? (
                      <TrendingUp className="text-emerald-300" size={20} />
                    ) : (
                      <Activity className="text-white/45" size={20} />
                    )}
                    {stateLabel}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <SignalCard label={text.bullish} value={bullish.length} tone="positive" />
                  <SignalCard label={text.bearish} value={bearish.length} tone="negative" />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <ContextStat label={text.closeLocation} value={`${Math.round(Math.min(Math.max(closeLocation, 0), 100))}%`} />
                  <ContextStat label={text.volumeBalance} value={formatPct(volumeBalance)} tone={volumeBalance >= 0 ? 'positive' : 'negative'} />
                  <ContextStat label={text.lastRange} value={formatUnsignedPct(lastRangePct)} />
                  <ContextStat label={text.candleBody} value={`${Math.round(candleBodyPct)}%`} />
                </div>

                <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.025] px-4 py-3">
                  <div className="flex items-center justify-between text-xs text-white/45">
                    <span>{text.trendQuality}</span>
                    <span className="font-semibold text-white">{Math.round(trendQuality)}%</span>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-amber-300"
                      style={{ width: `${Math.min(Math.max(trendQuality, 0), 100)}%` }}
                    />
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 text-xs text-white/42">
                  <Clock size={14} />
                  <span>
                    {text.updated}: {data?.asOf ? new Date(data.asOf).toLocaleString(localeTag) : '-'}
                  </span>
                </div>
              </div>

              <div className="rounded-[30px] border border-white/10 bg-[#050806]/90 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.4)]">
                <h3 className="text-sm font-semibold text-white">{text.recentCandles}</h3>
                <div className="mt-4 space-y-2">
                  {recentCandles.map((candle) => {
                    const rising = candle.close >= candle.open
                    return (
                      <div key={candle.timestamp} className="grid grid-cols-[86px_1fr_70px] items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.025] px-3 py-2 text-xs">
                        <span className="text-white/45">{formatTime(candle.timestamp, localeTag)}</span>
                        <span className={rising ? 'text-emerald-200' : 'text-red-200'}>{formatUsd(candle.close)}</span>
                        <span className="text-right text-white/45">{formatCompact(candle.volume)}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  )
}

function ChartFilters({
  text,
  symbols,
  symbol,
  timeframe,
  timeframes,
  onSymbolChange,
  onTimeframeChange,
}: {
  text: typeof copy.en
  symbols: string[]
  symbol: string
  timeframe: string
  timeframes: string[]
  onSymbolChange: (value: string) => void
  onTimeframeChange: (value: string) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SelectFilter label={text.symbol} value={symbol} values={symbols} onChange={onSymbolChange} />
      <SelectFilter label={text.timeframe} value={timeframe} values={timeframes} onChange={onTimeframeChange} />
    </div>
  )
}

function SelectFilter({
  label,
  values,
  value,
  onChange,
}: {
  label: string
  values: string[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="flex h-9 items-center gap-2 border border-white/10 bg-white/[0.035] px-3 text-xs text-white/55 transition-colors hover:border-white/20">
      <SlidersHorizontal size={14} className="text-emerald-200" aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="max-w-[128px] appearance-none bg-transparent pr-4 font-semibold uppercase text-white outline-none"
      >
        {values.map((item) => <option key={item} value={item} className="bg-[#0a100c] text-white">{item}</option>)}
      </select>
    </label>
  )
}

function ContextStat({
  label,
  value,
  tone = 'neutral',
}: {
  label: string
  value: string
  tone?: 'neutral' | 'positive' | 'negative'
}) {
  const toneClass =
    tone === 'positive' ? 'text-emerald-200' : tone === 'negative' ? 'text-red-200' : 'text-white'
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-3">
      <div className="text-[11px] text-white/42">{label}</div>
      <div className={`mt-1 text-sm font-bold ${toneClass}`}>{value}</div>
    </div>
  )
}

function MetricCard({
  icon,
  label,
  value,
  tone = 'neutral',
}: {
  icon: ReactNode
  label: string
  value: string
  tone?: 'neutral' | 'positive' | 'negative'
}) {
  const toneClass =
    tone === 'positive' ? 'text-emerald-200' : tone === 'negative' ? 'text-red-200' : 'text-white'
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
      <div className="flex items-center gap-2 text-xs text-white/45">
        {icon}
        {label}
      </div>
      <div className={`mt-2 text-lg font-bold ${toneClass}`}>{value}</div>
    </div>
  )
}

function SignalCard({ label, value, tone }: { label: string; value: number; tone: 'positive' | 'negative' }) {
  return (
    <div className={`rounded-2xl border p-4 ${tone === 'positive' ? 'border-emerald-400/20 bg-emerald-400/10' : 'border-red-400/20 bg-red-400/10'}`}>
      <div className="text-xs text-white/45">{label}</div>
      <div className={`mt-2 text-2xl font-bold ${tone === 'positive' ? 'text-emerald-200' : 'text-red-200'}`}>{value}</div>
    </div>
  )
}
