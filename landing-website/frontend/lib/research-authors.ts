import { DEFAULT_LOCALE, type Locale } from '@/lib/locales/config'
import { localizePath } from '@/lib/locale-routing'
import { getSupportedLocalesForRoute } from '@/lib/public-locale-coverage'

export interface ResearchAuthorProfile {
  slug: string
  name: string
  role: string
  shortBio: string
  longBio: string
  focusAreas: string[]
  credentials: string[]
  featuredSlugs: string[]
}

interface ResearchAuthorsUiCopy {
  pageBadge: string
  pageTitle: string
  pageDescription: string
  profileBadge: string
  profileNotesTitle: string
  focusAreasTitle: string
  credentialsTitle: string
  coverageTitle: string
  openArticle: string
  backToAuthors: string
}

const AUTHOR_ASSIGNMENTS: Record<string, string> = {
  'how-to-read-btc-options-open-interest-before-expiry': 'richard_hardwell',
  'what-eth-open-interest-actually-tells-you': 'heidegger_softstrong',
  'open-interest-volume-and-iv-reading-the-same-move-from-three-angles': 'heidegger_softstrong',
  'crypto-options-outlook-april-17-2026': 'richard_hardwell',
  'trading-as-a-shura-game': 'heidegger_softstrong',
}

const AUTHORS_EN: ResearchAuthorProfile[] = [
  {
    slug: 'richard_hardwell',
    name: 'richard_hardwell',
    role: 'Head of Crypto Options Research',
    shortBio:
      'Focuses on crypto options positioning, expiry pressure and how institutional desks turn structure into executable workflow.',
    longBio:
      'richard_hardwell leads OIOption research coverage on crypto options market structure. The work centers on BTC and ETH positioning, expiry concentration, and translating derivatives structure into repeatable desk-side decision frameworks.',
    focusAreas: ['Crypto options market structure', 'Expiry positioning', 'Institutional desk workflow'],
    credentials: ['BTC and ETH options research', 'Cross-market positioning analysis', 'Expiry-driven structure analysis'],
    featuredSlugs: ['how-to-read-btc-options-open-interest-before-expiry', 'crypto-options-outlook-april-17-2026'],
  },
  {
    slug: 'heidegger_softstrong',
    name: 'heidegger_softstrong',
    role: 'Derivatives Structure and Volatility Analyst',
    shortBio:
      'Covers ETH options structure, volatility, skew and how flow, open interest and IV align across the same move.',
    longBio:
      'heidegger_softstrong covers derivatives structure with an emphasis on ETH options, volatility regime shifts, skew behavior, and the relationship between open interest, traded volume and implied volatility.',
    focusAreas: ['ETH options structure', 'Volatility and skew', 'Open interest and IV workflow'],
    credentials: ['Ethereum volatility analysis', 'IV and skew interpretation', 'Cross-signal structure reading'],
    featuredSlugs: [
      'what-eth-open-interest-actually-tells-you',
      'open-interest-volume-and-iv-reading-the-same-move-from-three-angles',
      'trading-as-a-shura-game',
    ],
  },
]

const AUTHORS_ZH: ResearchAuthorProfile[] = [
  {
    slug: 'richard_hardwell',
    name: 'richard_hardwell',
    role: '数字货币期权研究负责人',
    shortBio: '重点覆盖数字货币期权仓位、到期压力以及机构交易台如何把结构信号转成可执行工作流。',
    longBio:
      'richard_hardwell 负责 OIOption 的数字货币期权研究覆盖，核心关注 BTC 和 ETH 的仓位结构、到期集中度，以及如何把衍生品结构信息整理成专业交易台可以复用的判断框架。',
    focusAreas: ['数字货币期权结构', '到期仓位分布', '机构交易台工作流'],
    credentials: ['BTC / ETH 期权研究', '跨市场仓位分析', '到期结构分析'],
    featuredSlugs: ['how-to-read-btc-options-open-interest-before-expiry', 'crypto-options-outlook-april-17-2026'],
  },
  {
    slug: 'heidegger_softstrong',
    name: 'heidegger_softstrong',
    role: '衍生品结构与波动率分析师',
    shortBio: '重点覆盖 ETH 期权结构、波动率、skew，以及 OI、成交量和 IV 在同一波行情中的联动。',
    longBio:
      'heidegger_softstrong 负责衍生品结构与波动率研究，重点关注 ETH 期权、波动率切换、skew 变化，以及未平仓量、成交量和隐含波动率之间的联动关系。',
    focusAreas: ['ETH 期权结构', '波动率与 skew', 'OI 与 IV 联读'],
    credentials: ['以太坊波动率分析', 'IV 与 skew 解读', '跨信号结构判断'],
    featuredSlugs: [
      'what-eth-open-interest-actually-tells-you',
      'open-interest-volume-and-iv-reading-the-same-move-from-three-angles',
      'trading-as-a-shura-game',
    ],
  },
]

const AUTHORS_UI: Record<'en' | 'zh', ResearchAuthorsUiCopy> = {
  en: {
    pageBadge: 'Research Entity',
    pageTitle: 'Crypto Options Research Authors',
    pageDescription:
      'Meet the analysts behind OIOption research coverage on crypto options, open interest, volatility structure and institutional execution workflow.',
    profileBadge: 'Author Profile',
    profileNotesTitle: 'Published Notes',
    focusAreasTitle: 'Focus Areas',
    credentialsTitle: 'Coverage',
    coverageTitle: 'Research Coverage',
    openArticle: 'Open note',
    backToAuthors: 'Back to authors',
  },
  zh: {
    pageBadge: '研究实体',
    pageTitle: '数字货币期权研究作者',
    pageDescription: '查看 OIOption 围绕数字货币期权、持仓结构、波动率曲面与机构执行工作流的研究作者。',
    profileBadge: '作者档案',
    profileNotesTitle: '已发布研究稿',
    focusAreasTitle: '关注方向',
    credentialsTitle: '覆盖范围',
    coverageTitle: '研究覆盖',
    openArticle: '打开稿件',
    backToAuthors: '返回作者页',
  },
}

const ROTATING_AUTHOR_SLUGS = AUTHORS_EN.map((author) => author.slug)

function hashSeed(value: string) {
  let hash = 0

  for (const char of value) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  }

  return hash
}

function getRotatingAuthorSlug(seed: string) {
  return ROTATING_AUTHOR_SLUGS[hashSeed(seed) % ROTATING_AUTHOR_SLUGS.length]
}

function getAssignedAuthorSlug(articleSlug: string, seed?: string) {
  return AUTHOR_ASSIGNMENTS[articleSlug] ?? getRotatingAuthorSlug(seed ?? articleSlug)
}

function getAuthorsForLocale(locale: Locale) {
  return locale === 'zh' ? AUTHORS_ZH : AUTHORS_EN
}

export function getResearchAuthorsUi(locale: Locale) {
  return AUTHORS_UI[locale === 'zh' ? 'zh' : 'en']
}

export function getAllResearchAuthors(locale: Locale) {
  return getAuthorsForLocale(locale)
}

export function getResearchAuthor(slug: string, locale: Locale) {
  return getAuthorsForLocale(locale).find((author) => author.slug === slug) ?? AUTHORS_EN.find((author) => author.slug === slug) ?? null
}

export function getResearchAuthorByArticleSlug(articleSlug: string, locale: Locale) {
  const authorSlug = getAssignedAuthorSlug(articleSlug)
  return getResearchAuthor(authorSlug, locale)
}

export function attachResearchAuthor<T extends { slug: string; author: string; authorSlug?: string | null }>(
  article: T,
  locale: Locale = DEFAULT_LOCALE
): T & { authorSlug: string } {
  const explicitAuthorSlug = typeof article.authorSlug === 'string' ? article.authorSlug.trim() : ''
  const authorSlug = explicitAuthorSlug && getResearchAuthor(explicitAuthorSlug, locale)
    ? explicitAuthorSlug
    : getAssignedAuthorSlug(
        article.slug,
        `${'publishedAt' in article && typeof article.publishedAt === 'string' ? article.publishedAt : ''}:${article.slug}`
      )
  const author = getResearchAuthor(authorSlug, locale)

  if (!author) {
    return {
      ...article,
      authorSlug: ROTATING_AUTHOR_SLUGS[0],
    }
  }

  return {
    ...article,
    author: author.name,
    authorSlug: author.slug,
  }
}

export function getResearchAuthorProfilePath(slug: string, locale: Locale) {
  const supportedLocales = getSupportedLocalesForRoute('authors')
  const targetLocale = supportedLocales.includes(locale) ? locale : DEFAULT_LOCALE
  return localizePath(`/authors/${slug}`, targetLocale)
}

export function getResearchAuthorsIndexPath(locale: Locale) {
  const supportedLocales = getSupportedLocalesForRoute('authors')
  const targetLocale = supportedLocales.includes(locale) ? locale : DEFAULT_LOCALE
  return localizePath('/authors', targetLocale)
}
