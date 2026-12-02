import type { Locale } from '@/lib/locales/config'

export type TopicClusterKey =
  | 'crypto-options'
  | 'bitcoin-options'
  | 'ethereum-options'
  | 'us-equity-options'
  | 'institutional-crypto-execution'
  | 'institutional-crypto-options'

export interface TopicClusterEntry {
  key: TopicClusterKey
  path: string
  title: string
  description: string
  keywords: string[]
}

interface TopicAwareResource {
  slug: string
  category?: string
  primaryTopicCluster?: TopicClusterKey
  topicClusters?: TopicClusterKey[]
  topicalKeywords?: string[]
}

const TOPIC_CLUSTER_ORDER: TopicClusterKey[] = [
  'crypto-options',
  'bitcoin-options',
  'ethereum-options',
  'us-equity-options',
  'institutional-crypto-execution',
  'institutional-crypto-options',
]

const TOPIC_CLUSTER_PATHS: Record<TopicClusterKey, string> = {
  'crypto-options': '/crypto-options',
  'bitcoin-options': '/bitcoin-options',
  'ethereum-options': '/ethereum-options',
  'us-equity-options': '/us-equity-options',
  'institutional-crypto-execution': '/institutional-crypto-execution',
  'institutional-crypto-options': '/institutional-crypto-options',
}

const TOPIC_CLUSTERS_EN: Record<TopicClusterKey, Omit<TopicClusterEntry, 'key' | 'path'>> = {
  'crypto-options': {
    title: 'Crypto Options',
    description: 'Core coverage for crypto options, open interest, IV, skew and expiry structure.',
    keywords: ['crypto options', 'digital asset options', 'crypto options analytics', 'crypto options guide'],
  },
  'bitcoin-options': {
    title: 'Bitcoin Options',
    description: 'Focused BTC options coverage on open interest, IV and front-expiry pressure.',
    keywords: ['bitcoin options', 'btc options', 'bitcoin options open interest', 'btc iv surface'],
  },
  'ethereum-options': {
    title: 'Ethereum Options',
    description: 'Focused ETH options coverage on IV, skew, active strikes and expiry structure.',
    keywords: ['ethereum options', 'eth options', 'ethereum options skew', 'eth iv surface'],
  },
  'us-equity-options': {
    title: 'US Equity Options',
    description: 'US equity price action, index volatility, rates and option-chain structure in one research workflow.',
    keywords: ['US equity options', 'equity options structure', 'index volatility', 'Treasury yields and equities'],
  },
  'institutional-crypto-execution': {
    title: 'Institutional Options Execution',
    description: 'Institutional RFQ, risk-gate and opening-price control workflow for options desks.',
    keywords: [
      'institutional options execution',
      'options execution workflow',
      'options risk gate',
      'options entry bands',
      'opening price control',
    ],
  },
  'institutional-crypto-options': {
    title: 'Institutional Crypto Options',
    description: 'Institutional RFQ, block trading and multi-leg crypto options execution workflow.',
    keywords: ['institutional crypto options', 'crypto options rfq', 'crypto options block trading', 'multi-leg options rfq'],
  },
}

const TOPIC_CLUSTERS_ZH: Record<TopicClusterKey, Omit<TopicClusterEntry, 'key' | 'path'>> = {
  'crypto-options': {
    title: '数字货币期权',
    description: '覆盖数字货币期权、OI、IV、Skew 和到期结构的核心内容。',
    keywords: ['数字货币期权', '加密期权', '期权分析', '数字资产期权'],
  },
  'bitcoin-options': {
    title: '比特币期权',
    description: '聚焦 BTC 期权 OI、IV 和近端到期压力的专题页。',
    keywords: ['比特币期权', 'BTC期权', '比特币期权持仓', 'BTC隐含波动率'],
  },
  'ethereum-options': {
    title: '以太坊期权',
    description: '聚焦 ETH 期权 IV、Skew、活跃 Strike 和期限结构的专题页。',
    keywords: ['以太坊期权', 'ETH期权', 'ETH期权偏斜', 'ETH隐含波动率'],
  },
  'us-equity-options': {
    title: '美股期权',
    description: '把美股价格行为、指数波动率、利率与期权链结构放在同一研究工作流中审视。',
    keywords: ['美股期权', '股票期权结构', '指数波动率', '美债收益率与美股'],
  },
  'institutional-crypto-execution': {
    title: '机构期权执行',
    description: '围绕询价、风控门和入场价格带的机构期权执行工作流。',
    keywords: ['机构期权执行', '期权执行工作流', '期权风控门', '爆仓价格带', '开仓价格控制'],
  },
  'institutional-crypto-options': {
    title: '机构数字货币期权',
    description: '围绕 RFQ、大宗执行和多腿结构的机构级数字货币期权工作流。',
    keywords: ['机构数字货币期权', '期权RFQ', '期权大宗交易', '多腿期权询价'],
  },
}

const ARTICLE_TOPIC_ASSIGNMENTS: Record<string, TopicClusterKey[]> = {
  'how-to-read-btc-options-open-interest-before-expiry': ['bitcoin-options', 'crypto-options'],
  'what-eth-open-interest-actually-tells-you': ['ethereum-options', 'crypto-options'],
  'open-interest-volume-and-iv-reading-the-same-move-from-three-angles': ['crypto-options', 'ethereum-options'],
  'crypto-options-outlook-april-17-2026': ['crypto-options', 'bitcoin-options', 'ethereum-options'],
}

const AUTHOR_TOPIC_ASSIGNMENTS: Record<string, TopicClusterKey[]> = {
  richard_hardwell: ['crypto-options', 'bitcoin-options', 'institutional-crypto-options'],
  heidegger_softstrong: ['crypto-options', 'ethereum-options'],
}

function getClusterContent(locale: Locale) {
  return locale === 'zh' ? TOPIC_CLUSTERS_ZH : TOPIC_CLUSTERS_EN
}

function dedupeKeys(keys: TopicClusterKey[]) {
  return Array.from(new Set(keys))
}

function dedupeStrings(values: string[]) {
  const seen = new Set<string>()
  const ordered: string[] = []

  for (const value of values) {
    const trimmed = value.trim()
    if (!trimmed) {
      continue
    }

    const normalized = trimmed.toLowerCase()
    if (seen.has(normalized)) {
      continue
    }

    seen.add(normalized)
    ordered.push(trimmed)
  }

  return ordered
}

export function isTopicClusterKey(value: string | null | undefined): value is TopicClusterKey {
  return value === 'crypto-options'
    || value === 'bitcoin-options'
    || value === 'ethereum-options'
    || value === 'us-equity-options'
    || value === 'institutional-crypto-execution'
    || value === 'institutional-crypto-options'
}

function resolveExplicitTopicKeys(article: TopicAwareResource | string): TopicClusterKey[] {
  if (typeof article === 'string') {
    return []
  }

  const primary = isTopicClusterKey(article.primaryTopicCluster) ? [article.primaryTopicCluster] : []
  const clusters = (article.topicClusters ?? []).filter((key): key is TopicClusterKey => isTopicClusterKey(key))
  return dedupeKeys([...primary, ...clusters])
}

function inferTopicKeysFromCategory(category: string | undefined): TopicClusterKey[] {
  if (!category) {
    return ['crypto-options']
  }

  const normalized = category.toLowerCase()

  if (normalized.includes('btc') || normalized.includes('bitcoin') || normalized.includes('比特币')) {
    return ['bitcoin-options', 'crypto-options']
  }

  if (normalized.includes('eth') || normalized.includes('ethereum') || normalized.includes('以太坊')) {
    return ['ethereum-options', 'crypto-options']
  }

  if (normalized.includes('execution') || normalized.includes('risk gate') || normalized.includes('执行') || normalized.includes('风控门')) {
    return ['institutional-crypto-execution', 'crypto-options']
  }

  if (normalized.includes('institutional') || normalized.includes('rfq') || normalized.includes('机构')) {
    return ['institutional-crypto-options', 'crypto-options']
  }

  return ['crypto-options']
}

function buildCluster(locale: Locale, key: TopicClusterKey): TopicClusterEntry {
  const content = getClusterContent(locale)[key]

  return {
    key,
    path: TOPIC_CLUSTER_PATHS[key],
    title: content.title,
    description: content.description,
    keywords: content.keywords,
  }
}

export function getTopicCluster(locale: Locale, key: TopicClusterKey): TopicClusterEntry {
  return buildCluster(locale, key)
}

export function getFeaturedTopicClusters(locale: Locale): TopicClusterEntry[] {
  return TOPIC_CLUSTER_ORDER.map((key) => buildCluster(locale, key))
}

export function getTopicClustersForArticle(
  article: TopicAwareResource | string,
  locale: Locale
): TopicClusterEntry[] {
  const slug = typeof article === 'string' ? article : article.slug
  const category = typeof article === 'string' ? undefined : article.category
  const explicitKeys = resolveExplicitTopicKeys(article)
  const keys = explicitKeys.length ? explicitKeys : ARTICLE_TOPIC_ASSIGNMENTS[slug] ?? inferTopicKeysFromCategory(category)

  return dedupeKeys(keys).map((key) => buildCluster(locale, key))
}

export function getPrimaryTopicClusterForArticle(
  article: TopicAwareResource | string,
  locale: Locale
) {
  return getTopicClustersForArticle(article, locale)[0] ?? null
}

export function getTopicKeywordsForArticle(
  article: TopicAwareResource | string,
  locale: Locale
) {
  const explicitKeywords = typeof article === 'string' ? [] : article.topicalKeywords ?? []
  const articleKeywords = getTopicClustersForArticle(article, locale).flatMap((cluster) => cluster.keywords)
  return dedupeStrings([...explicitKeywords, ...articleKeywords])
}

export function getTopicClustersForAuthor(authorSlug: string, locale: Locale) {
  const keys = AUTHOR_TOPIC_ASSIGNMENTS[authorSlug] ?? ['crypto-options']
  return dedupeKeys(keys).map((key) => buildCluster(locale, key))
}
