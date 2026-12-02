import type { InsightArticle } from '@/lib/insights'
import { DEFAULT_LOCALE, type Locale } from '@/lib/locales/config'
import { localizePath } from '@/lib/locale-routing'
import { getAllResearchAuthors, getResearchAuthorProfilePath } from '@/lib/research-authors'
import { getFeaturedTopicClusters, getTopicClustersForArticle, getTopicKeywordsForArticle, type TopicClusterEntry } from '@/lib/topic-clusters'

export const SEARCH_PAGE_LOCALES = ['en', 'zh'] as const
export type SearchPageLocale = (typeof SEARCH_PAGE_LOCALES)[number]

export interface ResearchSearchCopy {
  pageBadge: string
  pageTitle: string
  pageDescription: string
  searchLabel: string
  searchPlaceholder: string
  searchButton: string
  helperText: string
  exampleLabel: string
  resultsSummary: string
  emptyTitle: string
  emptyDescription: string
  topicsTitle: string
  authorsTitle: string
  articlesTitle: string
  latestState: string
  openResult: string
}

export interface ResearchSearchTopicResult extends TopicClusterEntry {
  href: string
  score: number
}

export interface ResearchSearchAuthorResult {
  slug: string
  name: string
  role: string
  shortBio: string
  href: string
  score: number
}

export interface ResearchSearchArticleResult {
  slug: string
  title: string
  description: string
  publishedAt: string
  author: string
  category: string
  topicTitles: string[]
  keywords: string[]
  href: string
  score: number
}

export interface ResearchSearchResults {
  query: string
  hasQuery: boolean
  topics: ResearchSearchTopicResult[]
  authors: ResearchSearchAuthorResult[]
  articles: ResearchSearchArticleResult[]
  total: number
}

const SEARCH_COPY: Record<SearchPageLocale, ResearchSearchCopy> = {
  en: {
    pageBadge: 'Research Search',
    pageTitle: 'Search Crypto Options Research',
    pageDescription:
      'Search crypto options research, market notes, and institutional workflow coverage across BTC, ETH, skew, and expiry structure.',
    searchLabel: 'Search',
    searchPlaceholder: 'Search BTC options, ETH skew, risk gate, entry bands...',
    searchButton: 'Search',
    helperText: 'Search across research notes, topic coverage, and author pages.',
    exampleLabel: 'Try',
    resultsSummary: 'results across research, topics, and authors',
    emptyTitle: 'No direct match',
    emptyDescription: 'Try broader option terms, a specific underlying, or a workflow phrase such as expiry, skew, risk gate, or entry bands.',
    topicsTitle: 'Topic Hubs',
    authorsTitle: 'Authors',
    articlesTitle: 'Research Notes',
    latestState: 'Latest coverage',
    openResult: 'Open',
  },
  zh: {
    pageBadge: '研究搜索',
    pageTitle: '搜索数字货币期权研究',
    pageDescription:
      '搜索数字货币期权研究稿、专题覆盖与机构执行工作流，覆盖 BTC、ETH、skew 与到期结构。',
    searchLabel: '搜索',
    searchPlaceholder: '搜索 BTC 期权、ETH skew、风控门、开仓价格带...',
    searchButton: '搜索',
    helperText: '可搜索研究稿、专题页与作者页。',
    exampleLabel: '试试',
    resultsSummary: '条搜索结果',
    emptyTitle: '没有直接匹配',
    emptyDescription: '可以换成更宽的期权词、具体标的，或使用到期、skew、风控门、开仓价格带这类工作流词。',
    topicsTitle: '主题入口',
    authorsTitle: '作者',
    articlesTitle: '研究稿',
    latestState: '最新覆盖',
    openResult: '打开',
  },
}

function normalizeQuery(raw: string) {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ')
}

function tokenizeQuery(query: string) {
  return normalizeQuery(query)
    .split(' ')
    .map((item) => item.trim())
    .filter(Boolean)
}

function scoreField(field: string | undefined, normalizedQuery: string, tokens: string[], weight: number) {
  if (!field || !normalizedQuery) {
    return 0
  }

  const normalizedField = normalizeQuery(field)
  if (!normalizedField) {
    return 0
  }

  let score = 0

  if (normalizedField.includes(normalizedQuery)) {
    score += weight * 5
  }

  for (const token of tokens) {
    if (normalizedField.includes(token)) {
      score += weight
    }
  }

  return score
}

function sortArticlesByDate(left: InsightArticle, right: InsightArticle) {
  return right.publishedAt.localeCompare(left.publishedAt) || right.slug.localeCompare(left.slug)
}

export function resolveSearchQuery(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return (value[0] ?? '').trim()
  }

  return (value ?? '').trim()
}

export function getSearchPageLocale(locale: Locale): SearchPageLocale {
  return locale === 'zh' ? 'zh' : 'en'
}

export function isSearchPageLocale(locale: string): locale is SearchPageLocale {
  return locale === 'en' || locale === 'zh'
}

export function getResearchSearchCopy(locale: Locale) {
  return SEARCH_COPY[getSearchPageLocale(locale)]
}

export function getResearchSearchExamples(locale: Locale) {
  return locale === 'zh'
    ? ['数字货币期权', 'BTC 到期', 'ETH skew', '风控门', '开仓价格带']
    : ['crypto options', 'BTC expiry', 'ETH skew', 'risk gate', 'entry bands']
}

export function searchResearchResources(input: {
  locale: Locale
  query: string
  articles: InsightArticle[]
}): ResearchSearchResults {
  const locale = getSearchPageLocale(input.locale)
  const query = input.query.trim()
  const normalizedQuery = normalizeQuery(query)
  const tokens = tokenizeQuery(query)
  const hasQuery = normalizedQuery.length > 0
  const authors = getAllResearchAuthors(locale)
  const topics = getFeaturedTopicClusters(locale)
  const sortedArticles = [...input.articles].sort(sortArticlesByDate)

  if (!hasQuery) {
    return {
      query,
      hasQuery: false,
      topics: topics.map((topic) => ({
        ...topic,
        href: localizePath(topic.path, locale),
        score: 0,
      })),
      authors: authors.map((author) => ({
        slug: author.slug,
        name: author.name,
        role: author.role,
        shortBio: author.shortBio,
        href: getResearchAuthorProfilePath(author.slug, locale),
        score: 0,
      })),
      articles: sortedArticles.slice(0, 8).map((article) => ({
        slug: article.slug,
        title: article.title,
        description: article.description,
        publishedAt: article.publishedAt,
        author: article.author,
        category: article.category,
        topicTitles: getTopicClustersForArticle(article, locale).map((topic) => topic.title),
        keywords: getTopicKeywordsForArticle(article, locale),
        href: localizePath(`/insights/${article.slug}`, locale),
        score: 0,
      })),
      total: Math.min(sortedArticles.length, 8) + authors.length + topics.length,
    }
  }

  const topicResults = topics
    .map((topic) => {
      const score =
        scoreField(topic.title, normalizedQuery, tokens, 4)
        + scoreField(topic.description, normalizedQuery, tokens, 2)
        + topic.keywords.reduce((sum, keyword) => sum + scoreField(keyword, normalizedQuery, tokens, 3), 0)

      return {
        ...topic,
        href: localizePath(topic.path, locale),
        score,
      }
    })
    .filter((topic) => topic.score > 0)
    .sort((left, right) => right.score - left.score || left.title.localeCompare(right.title))

  const authorResults = authors
    .map((author) => {
      const score =
        scoreField(author.name, normalizedQuery, tokens, 3)
        + scoreField(author.role, normalizedQuery, tokens, 3)
        + scoreField(author.shortBio, normalizedQuery, tokens, 2)
        + author.focusAreas.reduce((sum, area) => sum + scoreField(area, normalizedQuery, tokens, 2), 0)

      return {
        slug: author.slug,
        name: author.name,
        role: author.role,
        shortBio: author.shortBio,
        href: getResearchAuthorProfilePath(author.slug, locale),
        score,
      }
    })
    .filter((author) => author.score > 0)
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name))

  const articleResults = sortedArticles
    .map((article) => {
      const topicTitles = getTopicClustersForArticle(article, locale).map((topic) => topic.title)
      const keywords = getTopicKeywordsForArticle(article, locale)
      const score =
        scoreField(article.title, normalizedQuery, tokens, 5)
        + scoreField(article.description, normalizedQuery, tokens, 3)
        + scoreField(article.category, normalizedQuery, tokens, 2)
        + scoreField(article.author, normalizedQuery, tokens, 2)
        + topicTitles.reduce((sum, topic) => sum + scoreField(topic, normalizedQuery, tokens, 3), 0)
        + keywords.reduce((sum, keyword) => sum + scoreField(keyword, normalizedQuery, tokens, 2), 0)

      return {
        slug: article.slug,
        title: article.title,
        description: article.description,
        publishedAt: article.publishedAt,
        author: article.author,
        category: article.category,
        topicTitles,
        keywords,
        href: localizePath(`/insights/${article.slug}`, locale),
        score,
      }
    })
    .filter((article) => article.score > 0)
    .sort(
      (left, right) =>
        right.score - left.score
        || right.publishedAt.localeCompare(left.publishedAt)
        || left.title.localeCompare(right.title)
    )

  return {
    query,
    hasQuery: true,
    topics: topicResults.slice(0, 6),
    authors: authorResults.slice(0, 6),
    articles: articleResults.slice(0, 12),
    total: topicResults.length + authorResults.length + articleResults.length,
  }
}
