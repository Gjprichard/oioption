'use client'

import { Fragment, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ChevronDown, RefreshCw, Signal, TrendingDown } from 'lucide-react'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import { getWhaleFlowRadar } from '@/lib/market-api'
import type { WhaleAssetRadar, WhalePublicResponse, WhaleTopMover } from '@/lib/types/market'
import { useI18n } from '@/lib/i18n'
import type { Locale } from '@/lib/locales/config'

type FlowRankMode = 'inflow' | 'outflow' | 'entered' | 'exited'

type WhaleRadarCopy = {
  eyebrow: string
  title: string
  subtitle: string
  delayed: string
  refresh: string
  loading: string
  unavailable: string
  stale: string
  rankMomentum: string
  exchangePressure: string
  custodyMigration: string
  confidence: string
  coverage: string
  indexed: string
  rankLimit: string
  topMovers: string
  flowRank: string
  netChange: string
  changeType: string
  enteredTop: string
  exitedTop: string
  unchanged: string
  baselineRank: string
  page: string
  previous: string
  next: string
  flowEdges: string
  inflow: string
  outflow: string
  counterparty: string
  amount: string
  tx: string
  noFlowEdges: string
  asset: string
  address: string
  label: string
  rank: string
  balance: string
  destination: string
  evidence: string
  noMovers: string
  source: string
  asOf: string
  ttl: string
  status: string
  rows: string
}

const copy: Record<Locale, WhaleRadarCopy> = {
  en: {
    eyebrow: 'Market Research',
    title: 'Whale Rank Flow Radar',
    subtitle: 'Track BTC and ETH large-address rank changes, daily balance deltas, exchange-inflow pressure, and custody migration signals.',
    delayed: 'Public delayed research view',
    refresh: 'Refresh',
    loading: 'Loading whale flow cache...',
    unavailable: 'Whale flow data is not available yet.',
    stale: 'Stale cache',
    rankMomentum: 'Rank Momentum',
    exchangePressure: 'Exchange Inflow Pressure',
    custodyMigration: 'Custody Migration',
    confidence: 'Confidence',
    coverage: 'Coverage',
    indexed: 'Indexed addresses',
    rankLimit: 'Rank limit',
    topMovers: 'Top Rank Movers',
    flowRank: 'Balance Change Rank',
    netChange: 'Net change',
    changeType: 'Change type',
    enteredTop: 'Entered Top',
    exitedTop: 'Exited Top',
    unchanged: 'Unchanged',
    baselineRank: 'Baseline rank',
    page: 'Page',
    previous: 'Previous',
    next: 'Next',
    flowEdges: 'Flow edges',
    inflow: 'Inflow',
    outflow: 'Outflow',
    counterparty: 'Counterparty',
    amount: 'Amount',
    tx: 'Tx',
    noFlowEdges: 'No indexed counterparty edges for this address.',
    asset: 'Asset',
    address: 'Address',
    label: 'Label',
    rank: 'Rank',
    balance: 'Balance / delta',
    destination: 'Destination class',
    evidence: 'Evidence',
    noMovers: 'No material movers are available in the current public cache.',
    source: 'Source mode',
    asOf: 'As of',
    ttl: 'TTL',
    status: 'Status',
    rows: 'rows',
  },
  zh: {
    eyebrow: '市场研究',
    title: '大户地址排行与资金流向雷达',
    subtitle: '追踪 BTC 与 ETH 大额地址排名变化、每日余额差分、交易所流入压力和托管迁移信号。',
    delayed: '公开延迟研究视图',
    refresh: '刷新',
    loading: '正在加载大户流向缓存...',
    unavailable: '大户流向数据暂时不可用。',
    stale: '缓存已过期',
    rankMomentum: '排名动量',
    exchangePressure: '交易所流入压力',
    custodyMigration: '托管迁移',
    confidence: '置信度',
    coverage: '覆盖',
    indexed: '索引地址',
    rankLimit: '排行上限',
    topMovers: '主要排名变化',
    flowRank: '余额变化榜',
    netChange: '净变化',
    changeType: '变动类型',
    enteredTop: '新进榜单',
    exitedTop: '跌出榜单',
    unchanged: '无变化',
    baselineRank: '基准排行',
    page: '分页',
    previous: '上一页',
    next: '下一页',
    flowEdges: '资金流向',
    inflow: '流入',
    outflow: '流出',
    counterparty: '对手方',
    amount: '数量',
    tx: '交易',
    noFlowEdges: '该地址暂无已索引的对手方流向。',
    asset: '资产',
    address: '地址',
    label: '标签',
    rank: '排名',
    balance: '余额 / 变化',
    destination: '目的地分类',
    evidence: '证据',
    noMovers: '当前公开缓存暂无重大地址变化。',
    source: '数据模式',
    asOf: '截至时间',
    ttl: '缓存周期',
    status: '状态',
    rows: '行',
  },
  ko: {
    eyebrow: '시장 리서치',
    title: '고래 주소 순위 및 자금 흐름 레이더',
    subtitle: 'BTC와 ETH 대형 주소의 순위 변화, 일별 잔고 변화, 거래소 유입 압력, 커스터디 이동 신호를 추적합니다.',
    delayed: '공개 지연 리서치 뷰',
    refresh: '새로고침',
    loading: '고래 흐름 캐시를 불러오는 중...',
    unavailable: '고래 흐름 데이터를 아직 사용할 수 없습니다.',
    stale: '만료된 캐시',
    rankMomentum: '순위 모멘텀',
    exchangePressure: '거래소 유입 압력',
    custodyMigration: '커스터디 이동',
    confidence: '신뢰도',
    coverage: '커버리지',
    indexed: '인덱싱 주소',
    rankLimit: '순위 한도',
    topMovers: '주요 순위 변화',
    flowRank: '잔고 변화 순위',
    netChange: '순 변화',
    changeType: '변동 유형',
    enteredTop: '신규 진입',
    exitedTop: '순위 이탈',
    unchanged: '변동 없음',
    baselineRank: '기준 순위',
    page: '페이지',
    previous: '이전',
    next: '다음',
    flowEdges: '자금 흐름',
    inflow: '유입',
    outflow: '유출',
    counterparty: '상대 주소',
    amount: '수량',
    tx: '거래',
    noFlowEdges: '이 주소에는 인덱싱된 상대 흐름이 없습니다.',
    asset: '자산',
    address: '주소',
    label: '라벨',
    rank: '순위',
    balance: '잔고 / 변화',
    destination: '목적지 분류',
    evidence: '근거',
    noMovers: '현재 공개 캐시에 유의미한 주소 변화가 없습니다.',
    source: '소스 모드',
    asOf: '기준 시간',
    ttl: 'TTL',
    status: '상태',
    rows: '행',
  },
  ja: {
    eyebrow: 'マーケットリサーチ',
    title: '大口アドレス順位・資金フローレーダー',
    subtitle: 'BTC と ETH の大口アドレス順位変化、日次残高差分、取引所流入圧力、カストディ移動シグナルを追跡します。',
    delayed: '公開遅延リサーチビュー',
    refresh: '更新',
    loading: '大口フローキャッシュを読み込み中...',
    unavailable: '大口フローデータはまだ利用できません。',
    stale: '古いキャッシュ',
    rankMomentum: '順位モメンタム',
    exchangePressure: '取引所流入圧力',
    custodyMigration: 'カストディ移動',
    confidence: '信頼度',
    coverage: 'カバレッジ',
    indexed: 'インデックス済みアドレス',
    rankLimit: '順位上限',
    topMovers: '主要順位変化',
    flowRank: '残高変化ランキング',
    netChange: '純変化',
    changeType: '変化タイプ',
    enteredTop: '新規ランクイン',
    exitedTop: 'ランク外',
    unchanged: '変化なし',
    baselineRank: '基準順位',
    page: 'ページ',
    previous: '前へ',
    next: '次へ',
    flowEdges: '資金フロー',
    inflow: '流入',
    outflow: '流出',
    counterparty: '相手先',
    amount: '数量',
    tx: '取引',
    noFlowEdges: 'このアドレスにインデックス済みの相手先フローはありません。',
    asset: '資産',
    address: 'アドレス',
    label: 'ラベル',
    rank: '順位',
    balance: '残高 / 変化',
    destination: '宛先分類',
    evidence: '根拠',
    noMovers: '現在の公開キャッシュに重要なアドレス変化はありません。',
    source: 'ソースモード',
    asOf: '基準時刻',
    ttl: 'TTL',
    status: '状態',
    rows: '行',
  },
  es: {
    eyebrow: 'Investigación de mercado',
    title: 'Radar de ranking y flujos de ballenas',
    subtitle: 'Sigue cambios de ranking de grandes direcciones BTC y ETH, variaciones diarias de saldo, presión de entrada a exchanges y señales de migración de custodia.',
    delayed: 'Vista pública de investigación con retraso',
    refresh: 'Actualizar',
    loading: 'Cargando caché de flujos de ballenas...',
    unavailable: 'Los datos de flujos de ballenas aún no están disponibles.',
    stale: 'Caché vencida',
    rankMomentum: 'Momentum de ranking',
    exchangePressure: 'Presión de entrada a exchanges',
    custodyMigration: 'Migración de custodia',
    confidence: 'Confianza',
    coverage: 'Cobertura',
    indexed: 'Direcciones indexadas',
    rankLimit: 'Límite de ranking',
    topMovers: 'Principales cambios de ranking',
    flowRank: 'Ranking de cambio de saldo',
    netChange: 'Cambio neto',
    changeType: 'Tipo de cambio',
    enteredTop: 'Entró al Top',
    exitedTop: 'Salió del Top',
    unchanged: 'Sin cambio',
    baselineRank: 'Ranking base',
    page: 'Página',
    previous: 'Anterior',
    next: 'Siguiente',
    flowEdges: 'Flujos',
    inflow: 'Entrada',
    outflow: 'Salida',
    counterparty: 'Contraparte',
    amount: 'Cantidad',
    tx: 'Tx',
    noFlowEdges: 'No hay flujos de contraparte indexados para esta dirección.',
    asset: 'Activo',
    address: 'Dirección',
    label: 'Etiqueta',
    rank: 'Ranking',
    balance: 'Saldo / cambio',
    destination: 'Clase de destino',
    evidence: 'Evidencia',
    noMovers: 'No hay cambios materiales disponibles en la caché pública actual.',
    source: 'Modo de fuente',
    asOf: 'Fecha',
    ttl: 'TTL',
    status: 'Estado',
    rows: 'filas',
  },
  fr: {
    eyebrow: 'Recherche de marché',
    title: 'Radar des rangs et flux de grandes adresses',
    subtitle: 'Suit les changements de rang des grandes adresses BTC et ETH, les variations quotidiennes de solde, la pression des flux vers exchanges et les migrations de conservation.',
    delayed: 'Vue publique de recherche différée',
    refresh: 'Actualiser',
    loading: 'Chargement du cache des flux...',
    unavailable: 'Les données de flux ne sont pas encore disponibles.',
    stale: 'Cache obsolète',
    rankMomentum: 'Momentum de rang',
    exchangePressure: 'Pression des entrées vers exchanges',
    custodyMigration: 'Migration de conservation',
    confidence: 'Confiance',
    coverage: 'Couverture',
    indexed: 'Adresses indexées',
    rankLimit: 'Limite de rang',
    topMovers: 'Principaux mouvements de rang',
    flowRank: 'Classement des variations de solde',
    netChange: 'Variation nette',
    changeType: 'Type de variation',
    enteredTop: 'Entrée dans le Top',
    exitedTop: 'Sortie du Top',
    unchanged: 'Inchangé',
    baselineRank: 'Rang de référence',
    page: 'Page',
    previous: 'Précédent',
    next: 'Suivant',
    flowEdges: 'Flux',
    inflow: 'Entrée',
    outflow: 'Sortie',
    counterparty: 'Contrepartie',
    amount: 'Montant',
    tx: 'Tx',
    noFlowEdges: 'Aucun flux de contrepartie indexé pour cette adresse.',
    asset: 'Actif',
    address: 'Adresse',
    label: 'Libellé',
    rank: 'Rang',
    balance: 'Solde / variation',
    destination: 'Classe de destination',
    evidence: 'Preuve',
    noMovers: 'Aucun mouvement significatif dans le cache public actuel.',
    source: 'Mode source',
    asOf: 'Horodatage',
    ttl: 'TTL',
    status: 'Statut',
    rows: 'lignes',
  },
  ru: {
    eyebrow: 'Рыночное исследование',
    title: 'Радар рангов и потоков крупных адресов',
    subtitle: 'Отслеживает изменения ранга крупных BTC и ETH адресов, дневные изменения баланса, давление притока на биржи и сигналы миграции хранения.',
    delayed: 'Публичный исследовательский вид с задержкой',
    refresh: 'Обновить',
    loading: 'Загрузка кеша потоков крупных адресов...',
    unavailable: 'Данные потоков крупных адресов пока недоступны.',
    stale: 'Устаревший кеш',
    rankMomentum: 'Импульс ранга',
    exchangePressure: 'Давление притока на биржи',
    custodyMigration: 'Миграция хранения',
    confidence: 'Уверенность',
    coverage: 'Покрытие',
    indexed: 'Проиндексированные адреса',
    rankLimit: 'Лимит ранга',
    topMovers: 'Главные изменения ранга',
    flowRank: 'Рейтинг изменения баланса',
    netChange: 'Чистое изменение',
    changeType: 'Тип изменения',
    enteredTop: 'Вошел в Top',
    exitedTop: 'Вышел из Top',
    unchanged: 'Без изменений',
    baselineRank: 'Базовый ранг',
    page: 'Страница',
    previous: 'Назад',
    next: 'Далее',
    flowEdges: 'Потоки',
    inflow: 'Приток',
    outflow: 'Отток',
    counterparty: 'Контрагент',
    amount: 'Количество',
    tx: 'Tx',
    noFlowEdges: 'Для этого адреса нет проиндексированных потоков контрагентов.',
    asset: 'Актив',
    address: 'Адрес',
    label: 'Метка',
    rank: 'Ранг',
    balance: 'Баланс / изменение',
    destination: 'Класс назначения',
    evidence: 'Доказательства',
    noMovers: 'В текущем публичном кеше нет существенных изменений адресов.',
    source: 'Режим источника',
    asOf: 'На момент',
    ttl: 'TTL',
    status: 'Статус',
    rows: 'строк',
  },
  pt: {
    eyebrow: 'Pesquisa de mercado',
    title: 'Radar de ranking e fluxos de grandes carteiras',
    subtitle: 'Acompanha mudanças de ranking de grandes endereços BTC e ETH, variações diárias de saldo, pressão de entrada em exchanges e sinais de migração de custódia.',
    delayed: 'Visão pública de pesquisa com atraso',
    refresh: 'Atualizar',
    loading: 'Carregando cache de fluxos...',
    unavailable: 'Os dados de fluxos ainda não estão disponíveis.',
    stale: 'Cache desatualizado',
    rankMomentum: 'Momentum de ranking',
    exchangePressure: 'Pressão de entrada em exchanges',
    custodyMigration: 'Migração de custódia',
    confidence: 'Confiança',
    coverage: 'Cobertura',
    indexed: 'Endereços indexados',
    rankLimit: 'Limite de ranking',
    topMovers: 'Principais mudanças de ranking',
    flowRank: 'Ranking de variação de saldo',
    netChange: 'Variação líquida',
    changeType: 'Tipo de mudança',
    enteredTop: 'Entrou no Top',
    exitedTop: 'Saiu do Top',
    unchanged: 'Sem mudança',
    baselineRank: 'Ranking base',
    page: 'Página',
    previous: 'Anterior',
    next: 'Próximo',
    flowEdges: 'Fluxos',
    inflow: 'Entrada',
    outflow: 'Saída',
    counterparty: 'Contraparte',
    amount: 'Quantidade',
    tx: 'Tx',
    noFlowEdges: 'Não há fluxos de contraparte indexados para este endereço.',
    asset: 'Ativo',
    address: 'Endereço',
    label: 'Rótulo',
    rank: 'Ranking',
    balance: 'Saldo / variação',
    destination: 'Classe de destino',
    evidence: 'Evidência',
    noMovers: 'Não há mudanças materiais no cache público atual.',
    source: 'Modo da fonte',
    asOf: 'Horário',
    ttl: 'TTL',
    status: 'Status',
    rows: 'linhas',
  },
}

function formatNumber(value: number | null | undefined, digits = 0) {
  if (value === null || value === undefined || Number.isNaN(value)) return '-'
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(value)
}

function formatUsd(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) return '-'
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs >= 1_000_000_000) return `${sign}$${formatNumber(abs / 1_000_000_000, 2)}B`
  if (abs >= 1_000_000) return `${sign}$${formatNumber(abs / 1_000_000, 2)}M`
  if (abs >= 1_000) return `${sign}$${formatNumber(abs / 1_000, 1)}K`
  return `${sign}$${formatNumber(abs, 0)}`
}

function formatNative(value: number | null | undefined, asset: string) {
  if (value === null || value === undefined || Number.isNaN(value)) return '-'
  return `${formatNumber(value, value >= 100 ? 2 : 4)} ${asset}`
}

function pct(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) return '-'
  return `${Math.round(value * 100)}%`
}

function changeTypeLabel(mover: WhaleTopMover, c: typeof copy.en) {
  if (mover.changeType === 'increase') return c.inflow
  if (mover.changeType === 'decrease') return c.outflow
  if (mover.changeType === 'entered_top') return c.enteredTop
  if (mover.changeType === 'exited_top') return c.exitedTop
  if (mover.changeType === 'unchanged') return c.unchanged
  return c.baselineRank
}

function changeTypeClass(mover: WhaleTopMover) {
  if (mover.changeType === 'increase' || mover.changeType === 'entered_top') return 'text-primary-light'
  if (mover.changeType === 'decrease' || mover.changeType === 'exited_top') return 'text-red-300'
  return 'text-text-muted'
}

function netInflowDisplay(mover: WhaleTopMover) {
  if (mover.changeType !== 'increase' || mover.balanceDelta === null) return '-'
  return formatNative(mover.balanceDelta, mover.asset)
}

function netOutflowDisplay(mover: WhaleTopMover) {
  if (mover.changeType !== 'decrease' || mover.balanceDelta === null) return '-'
  return formatNative(Math.abs(mover.balanceDelta), mover.asset)
}

function formatRankDelta(mover: WhaleTopMover) {
  if (mover.rankDelta === null) return '-'
  const displayDelta = -mover.rankDelta
  return displayDelta > 0 ? `+${displayDelta}` : String(displayDelta)
}

function rankDeltaClass(mover: WhaleTopMover) {
  if (mover.rankDelta === null || mover.rankDelta === 0) return 'text-text-muted'
  return mover.rankDelta < 0 ? 'text-primary-light' : 'text-red-300'
}

function BalanceCell({ mover, c }: { mover: WhaleTopMover; c: typeof copy.en }) {
  if (mover.balanceDelta !== null) {
    return (
      <>
        <span className={mover.balanceDelta > 0 ? 'text-primary-light' : mover.balanceDelta < 0 ? 'text-red-300' : 'text-text-primary'}>
          {mover.balanceDeltaUsd !== null && mover.balanceDeltaUsd !== undefined
            ? formatUsd(mover.balanceDeltaUsd)
            : formatNative(mover.balanceDelta, mover.asset)}
        </span>
        <span className="ml-2 text-text-muted">{pct(mover.balanceDeltaPct)}</span>
      </>
    )
  }

  const snapshotBalance = mover.currentBalance ?? mover.priorBalance
  const snapshotUsd = mover.currentBalanceUsd ?? mover.priorBalanceUsd
  if (snapshotBalance === null || snapshotBalance === undefined) {
    return <span className="text-text-muted">{c.baselineRank}</span>
  }
  return (
    <>
      <span className="text-text-primary">{formatNative(snapshotBalance, mover.asset)}</span>
      <span className="ml-2 text-text-muted">{formatUsd(snapshotUsd)}</span>
    </>
  )
}

function Meter({ value, tone = 'green' }: { value: number; tone?: 'green' | 'amber' | 'red' }) {
  const color = tone === 'red' ? 'bg-red-400' : tone === 'amber' ? 'bg-amber-300' : 'bg-primary-light'
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}

function AssetPanel({ title, asset, c }: { title: string; asset: WhaleAssetRadar; c: typeof copy.en }) {
  const cards = [
    { label: c.rankMomentum, value: asset.rankMomentumScore, tone: 'green' as const },
    { label: c.exchangePressure, value: asset.exchangeInflowPressure, tone: asset.exchangeInflowPressure > 65 ? 'red' as const : 'amber' as const },
    { label: c.custodyMigration, value: asset.custodyMigrationScore, tone: 'green' as const },
  ]
  return (
    <section className="rounded-xl border border-border-primary bg-black/20 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-sm text-text-secondary">{title}</div>
          <div className="mt-1 text-2xl font-semibold text-text-primary">
            {asset.available ? `${Math.round(asset.confidence * 100)}% ${c.confidence}` : c.unavailable}
          </div>
        </div>
        <div className="rounded-lg border border-border-secondary px-3 py-2 text-xs text-text-secondary">
          {c.indexed}: {formatNumber(asset.coverage.indexedAddresses)} / {c.rankLimit}: {asset.coverage.rankLimit}
        </div>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-lg border border-border-secondary bg-bg-card/40 p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-text-secondary">{card.label}</span>
              <span className="text-lg font-semibold text-text-primary">{card.value}</span>
            </div>
            <div className="mt-3">
              <Meter value={card.value} tone={card.tone} />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

const PAGE_SIZE = 50

function MoversTable({ movers, c }: { movers: WhaleTopMover[]; c: typeof copy.en }) {
  const [assetFilter, setAssetFilter] = useState<'BTC' | 'ETH'>('BTC')
  const [mode, setMode] = useState<FlowRankMode>('inflow')
  const [page, setPage] = useState(1)
  const [expanded, setExpanded] = useState<string | null>(null)
  const assetRows = movers.filter((mover) => mover.asset === assetFilter)
  const hasChangeRows = assetRows.some((mover) => mover.changeType !== 'baseline')
  const modeCounts = {
    inflow: assetRows.filter((mover) => mover.changeType === 'increase').length,
    outflow: assetRows.filter((mover) => mover.changeType === 'decrease').length,
    entered: assetRows.filter((mover) => mover.changeType === 'entered_top').length,
    exited: assetRows.filter((mover) => mover.changeType === 'exited_top').length,
  }
  const baseline = assetRows
    .filter((mover) => mover.changeType === 'baseline')
    .sort((a, b) => (a.currentRank ?? a.priorRank ?? 1_000_000) - (b.currentRank ?? b.priorRank ?? 1_000_000))
  const filtered = hasChangeRows
    ? assetRows
        .filter((mover) => {
          if (mode === 'inflow') return mover.changeType === 'increase'
          if (mode === 'outflow') return mover.changeType === 'decrease'
          if (mode === 'entered') return mover.changeType === 'entered_top'
          return mover.changeType === 'exited_top'
        })
        .sort((a, b) => {
          if (mode === 'entered') return (a.currentRank ?? 1_000_000) - (b.currentRank ?? 1_000_000)
          if (mode === 'exited') return (a.priorRank ?? 1_000_000) - (b.priorRank ?? 1_000_000)
          const left = a.balanceDeltaUsd ?? a.balanceDelta ?? 0
          const right = b.balanceDeltaUsd ?? b.balanceDelta ?? 0
          return mode === 'inflow' ? right - left : left - right
        })
    : baseline
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  useEffect(() => {
    setPage(1)
    setExpanded(null)
  }, [assetFilter, mode])

  useEffect(() => {
    if (!hasChangeRows || modeCounts[mode] > 0) return
    const nextMode = (['inflow', 'outflow', 'entered', 'exited'] as const).find((item) => modeCounts[item] > 0)
    if (nextMode) setMode(nextMode)
  }, [hasChangeRows, mode, modeCounts.inflow, modeCounts.outflow, modeCounts.entered, modeCounts.exited])

  return (
    <section className="rounded-xl border border-border-primary bg-black/20 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <TrendingDown size={18} className="text-primary-light" />
          <h2 className="text-xl font-semibold text-text-primary">
            {hasChangeRows ? c.flowRank : c.baselineRank}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasChangeRows && (
            <div className="flex rounded-lg border border-border-secondary bg-bg-card/30 p-1">
              {(['inflow', 'outflow', 'entered', 'exited'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setMode(item)
                    setPage(1)
                  }}
                  className={`rounded-md px-3 py-1.5 text-sm transition ${
                    mode === item ? 'bg-primary/20 text-primary-light' : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {item === 'inflow' ? c.inflow : item === 'outflow' ? c.outflow : item === 'entered' ? c.enteredTop : c.exitedTop}
                </button>
              ))}
            </div>
          )}
          <div className="flex rounded-lg border border-border-secondary bg-bg-card/30 p-1">
            {(['BTC', 'ETH'] as const).map((asset) => (
              <button
                key={asset}
                type="button"
                onClick={() => setAssetFilter(asset)}
                className={`rounded-md px-3 py-1.5 text-sm transition ${
                  assetFilter === asset ? 'bg-primary/20 text-primary-light' : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {asset}
              </button>
            ))}
          </div>
        </div>
      </div>
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-border-secondary bg-bg-card/30 p-5 text-sm text-text-secondary">{c.noMovers}</div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1320px] text-left text-sm">
              <thead className="text-xs uppercase text-text-muted">
                <tr className="border-b border-border-secondary">
                  <th className="py-3 pr-4"></th>
                  <th className="py-3 pr-4">{c.asset}</th>
                  <th className="py-3 pr-4">{c.address}</th>
                  <th className="py-3 pr-4">{c.label}</th>
                  <th className="py-3 pr-4">{c.rank}</th>
                  <th className="py-3 pr-4">{hasChangeRows ? c.netChange : c.balance}</th>
                  <th className="py-3 pr-4">{c.changeType}</th>
                  <th className="py-3 pr-4">{c.inflow}</th>
                  <th className="py-3 pr-4">{c.outflow}</th>
                  <th className="py-3 pr-4">{c.destination}</th>
                  <th className="py-3 pr-4">{c.confidence}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((mover) => {
                  const rowKey = `${mover.asset}-${mover.address}`
                  const isExpanded = expanded === rowKey
                  return (
                    <Fragment key={rowKey}>
                      <tr className="border-b border-border-secondary/70">
                        <td className="py-3 pr-4">
                          <button
                            type="button"
                            onClick={() => setExpanded(isExpanded ? null : rowKey)}
                            className="rounded-md border border-border-secondary p-1 text-text-secondary hover:border-primary/60 hover:text-primary-light"
                            aria-label={c.flowEdges}
                          >
                            <ChevronDown size={15} className={`transition ${isExpanded ? 'rotate-180' : ''}`} />
                          </button>
                        </td>
                        <td className="py-3 pr-4 font-medium text-text-primary">{mover.asset}</td>
                        <td className="max-w-[520px] py-3 pr-4 font-mono text-xs text-text-secondary">
                          <span className="block whitespace-normal break-all" title={mover.address}>
                            {mover.address}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-text-secondary">{mover.label || 'unknown'}</td>
                        <td className="py-3 pr-4 text-text-secondary">
                          {mover.priorRank ?? '-'} {'->'} {mover.currentRank ?? '-'}
                          <span className={`ml-2 ${rankDeltaClass(mover)}`}>({formatRankDelta(mover)})</span>
                        </td>
                        <td className="py-3 pr-4 text-text-primary">
                          <BalanceCell mover={mover} c={c} />
                        </td>
                        <td className={`py-3 pr-4 ${changeTypeClass(mover)}`}>{changeTypeLabel(mover, c)}</td>
                        <td className="py-3 pr-4 text-primary-light">{netInflowDisplay(mover)}</td>
                        <td className="py-3 pr-4 text-red-300">{netOutflowDisplay(mover)}</td>
                        <td className="py-3 pr-4 text-text-secondary">{mover.destinationClass}</td>
                        <td className="py-3 pr-4 text-text-secondary">{pct(mover.flowConfidence)}</td>
                      </tr>
                      {isExpanded && (
                        <tr key={`${rowKey}-edges`} className="border-b border-border-secondary/70 bg-black/20">
                          <td colSpan={11} className="px-4 py-4">
                            <div className="mb-3 text-sm font-semibold text-text-primary">{c.flowEdges}</div>
                            {mover.flowEdges.length === 0 ? (
                              <div className="text-sm text-text-secondary">{c.noFlowEdges}</div>
                            ) : (
                              <div className="grid gap-2">
                                {mover.flowEdges.slice(0, 20).map((edge, index) => (
                                  <div key={`${edge.txHash ?? edge.counterpartyAddress}-${index}`} className="grid gap-2 rounded-lg border border-border-secondary bg-bg-card/30 p-3 md:grid-cols-[90px_1fr_160px_90px]">
                                    <div className={edge.direction === 'inflow' ? 'text-primary-light' : 'text-red-300'}>
                                      {edge.direction === 'inflow' ? c.inflow : c.outflow}
                                    </div>
                                    <div className="font-mono text-xs text-text-secondary">
                                      {edge.counterpartyDisplay || edge.counterpartyAddress}
                                      <span className="ml-2 font-sans text-text-muted">{edge.counterpartyLabel}</span>
                                    </div>
                                    <div className="text-text-primary">
                                      {formatNative(edge.amountNative, mover.asset)}
                                      <span className="ml-2 text-text-muted">{formatUsd(edge.amountUsd)}</span>
                                    </div>
                                    <div className="truncate text-xs text-text-muted">{edge.txHash || '-'}</div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-text-secondary">
            <span>{c.page} {safePage} / {totalPages} · {formatNumber(filtered.length)} {c.rows}</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="rounded-lg border border-border-secondary px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {c.previous}
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                className="rounded-lg border border-border-secondary px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {c.next}
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  )
}

export default function WhaleFlowRadarPage() {
  const { locale } = useI18n()
  const c = copy[locale] ?? copy.en
  const [data, setData] = useState<WhalePublicResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await getWhaleFlowRadar()
      setData(response)
    } catch (err) {
      setError(err instanceof Error ? err.message : c.unavailable)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const movers = useMemo(() => [...(data?.btc.topMovers ?? []), ...(data?.eth.topMovers ?? [])], [data])

  return (
    <main className="min-h-screen bg-bg-primary text-text-primary">
      <Header />
      <section className="relative overflow-hidden pt-28">
        <div className="absolute inset-0 grid-bg opacity-70" />
        <div className="container-main relative z-10 pb-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-4xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border-primary bg-bg-card/60 px-4 py-2 text-sm text-primary-light">
                <Signal size={16} />
                {c.eyebrow} · {c.delayed}
              </div>
              <h1 className="text-4xl font-bold md:text-6xl">{c.title}</h1>
              <p className="mt-5 max-w-3xl text-lg leading-8 text-text-secondary">{c.subtitle}</p>
            </div>
            <button type="button" onClick={load} className="btn-secondary inline-flex items-center gap-2 px-4 py-2 text-sm">
              <RefreshCw size={16} />
              {c.refresh}
            </button>
          </div>
        </div>
      </section>

      <section className="container-main space-y-6 pb-20">
        {loading && <div className="rounded-xl border border-border-primary bg-bg-card/40 p-6 text-text-secondary">{c.loading}</div>}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-red-100">
            <AlertTriangle size={20} />
            <span>{error}</span>
          </div>
        )}
        {data && (
          <>
            <div className="grid gap-4 md:grid-cols-4">
              <div className="rounded-xl border border-border-primary bg-bg-card/40 p-4">
                <div className="text-xs uppercase text-text-muted">{c.source}</div>
                <div className="mt-2 text-sm text-text-primary">{data.sourceMode}</div>
              </div>
              <div className="rounded-xl border border-border-primary bg-bg-card/40 p-4">
                <div className="text-xs uppercase text-text-muted">{c.asOf}</div>
                <div className="mt-2 text-sm text-text-primary">{new Date(data.asOf).toLocaleString()}</div>
              </div>
              <div className="rounded-xl border border-border-primary bg-bg-card/40 p-4">
                <div className="text-xs uppercase text-text-muted">{c.ttl}</div>
                <div className="mt-2 text-sm text-text-primary">{data.cacheTtlSeconds}s</div>
              </div>
              <div className="rounded-xl border border-border-primary bg-bg-card/40 p-4">
                <div className="text-xs uppercase text-text-muted">{c.status}</div>
                <div className="mt-2 text-sm text-text-primary">{data.stale ? c.stale : c.delayed}</div>
              </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
              <AssetPanel title="BTC" asset={data.btc} c={c} />
              <AssetPanel title="ETH" asset={data.eth} c={c} />
            </div>

            <MoversTable movers={movers} c={c} />
          </>
        )}
      </section>
      <Footer />
    </main>
  )
}
