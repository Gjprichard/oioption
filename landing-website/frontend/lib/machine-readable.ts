import 'server-only'

import { getAllDataSnapshotPages } from '@/lib/data-snapshot-pages'
import { getInstitutionalExecutionPage } from '@/lib/institutional-execution'
import { getInsightPillars } from '@/lib/insights'
import { getRuntimeInsightsForDefaultLocale } from '@/lib/insights-api'
import { LOCALE_TAGS, SUPPORTED_LOCALES } from '@/lib/locales/config'
import { PUBLIC_RESEARCH_PAGES } from '@/lib/public-research-pages'
import { getAllResearchAuthors } from '@/lib/research-authors'
import {
  absoluteUrl,
  PAGE_SEO,
  PUBLIC_PRODUCT_BOUNDARIES,
  PROFESSIONAL_TRADER_WORKFLOW,
  SITE_NAME,
  TOPICAL_SEO_KEYWORDS,
  siteOrigin,
} from '@/lib/seo'
import { getFeaturedTopicClusters, getTopicClustersForArticle, getTopicKeywordsForArticle } from '@/lib/topic-clusters'

function escapeXml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function toMarkdownList(items: string[]) {
  return items.map((item) => `- ${item}`).join('\n')
}

const CRYPTO_INTELLIGENCE_SURFACES = [
  {
    key: 'crypto_market_narrative',
    title: 'Crypto market narrative',
    url: absoluteUrl('/crypto-market-intelligence'),
    description:
      'Evidence-labelled BTC and ETH options narrative combining positioning, volatility, macro pressure, news, search attention and delayed whale-flow research.',
    primaryQueries: [
      'crypto market narrative',
      'BTC ETH options market narrative',
      'crypto options market intelligence',
      'crypto derivatives market outlook',
      'digital asset volatility research',
      'crypto market sentiment and positioning',
    ],
  },
  {
    key: 'crypto_breaking_news_events',
    title: 'Crypto breaking news events',
    url: absoluteUrl('/insights/macro'),
    description:
      'Time-stamped and source-labelled event context for crypto and macro risk; events are research evidence, not automatic trade instructions.',
    primaryQueries: [
      'crypto breaking news events',
      'bitcoin options event risk',
      'crypto macro news monitor',
      'digital asset event risk',
      'crypto volatility catalyst research',
      'crypto market news analysis',
    ],
  },
  {
    key: 'crypto_market_state',
    title: 'Crypto market state',
    url: absoluteUrl('/crypto-open-interest'),
    description:
      'Quality-aware state context built from BTC and ETH open interest, activity, ATM IV, liquidity and macro evidence.',
    primaryQueries: [
      'crypto market state',
      'BTC ETH options market regime',
      'crypto options open interest dashboard',
      'crypto derivatives market regime',
      'bitcoin ethereum market risk dashboard',
      'crypto options positioning analysis',
    ],
  },
  {
    key: 'crypto_activity_radar',
    title: 'Crypto activity radar',
    url: absoluteUrl('/markets/options'),
    description:
      'Public activity surface for option volume, open interest, directional bias, heat and source context across BTC and ETH contracts.',
    primaryQueries: [
      'crypto activity radar',
      'BTC options activity heatmap',
      'ETH options volume open interest radar',
      'crypto options flow dashboard',
      'crypto derivatives activity monitor',
      'options volume and open interest analysis',
    ],
  },
] as const

export async function getMachineReadableCorpus() {
  const [articles] = await Promise.all([getRuntimeInsightsForDefaultLocale()])
  const authors = getAllResearchAuthors('en')
  const topics = getFeaturedTopicClusters('en')
  const researchPillars = getInsightPillars('en')
  const executionPage = getInstitutionalExecutionPage('en')
  const dataPages = getAllDataSnapshotPages('en')

  return {
    generatedAt: new Date().toISOString(),
    site: {
      name: SITE_NAME,
      url: siteOrigin,
      description: PAGE_SEO.home.description,
      keywords: TOPICAL_SEO_KEYWORDS,
      languages: SUPPORTED_LOCALES.map((locale) => LOCALE_TAGS[locale]),
    },
    researchPillars,
    topics,
    intelligenceSurfaces: CRYPTO_INTELLIGENCE_SURFACES,
    executionPage,
    dataPages,
    publicResearchPages: PUBLIC_RESEARCH_PAGES,
    productBoundaries: PUBLIC_PRODUCT_BOUNDARIES,
    professionalTraderWorkflow: PROFESSIONAL_TRADER_WORKFLOW,
    authors,
    articles,
    endpoints: {
      sitemap: absoluteUrl('/sitemap.xml'),
      feed: absoluteUrl('/feed.xml'),
      llms: absoluteUrl('/llms.txt'),
      llmsFull: absoluteUrl('/llms-full.txt'),
      researchIndex: absoluteUrl('/research-index.json'),
      search: absoluteUrl('/search'),
    },
  }
}

export async function buildLlmsTxt() {
  const corpus = await getMachineReadableCorpus()

  return `# ${corpus.site.name}

> ${corpus.site.description}

${corpus.site.name} is a crypto options research and analytics website focused on crypto options, bitcoin options, ethereum options, crypto open interest, options skew, and institutional crypto options workflow.

## Product Access Boundaries
${toMarkdownList(
  Object.values(corpus.productBoundaries).map((boundary) => `**${boundary.name}**: ${boundary.description}`)
)}

## Canonical Topic Hubs
${toMarkdownList(
  corpus.topics.map((topic) => `[${topic.title}](${absoluteUrl(topic.path)}): ${topic.description}`)
)}

## Crypto Market Intelligence Surfaces
${toMarkdownList(
  corpus.intelligenceSurfaces.map((surface) => `[${surface.title}](${surface.url}): ${surface.description}`)
)}

## Research Sections
${toMarkdownList(
  corpus.researchPillars.map((pillar) => `[${pillar.title}](${absoluteUrl(pillar.href)}): ${pillar.description}`)
)}

## Institutional Entry Pages
${toMarkdownList(
  [corpus.executionPage, ...corpus.dataPages].map((page) => `[${page.title}](${absoluteUrl(page.path)}): ${page.intro}`)
)}

## Professional Trader Workflow
Audience: ${corpus.professionalTraderWorkflow.audience.join(', ')}
${toMarkdownList(
  corpus.professionalTraderWorkflow.workflow.map(
    (step) => `[${step.name}](${absoluteUrl(step.path)}): ${step.description}`
  )
)}
Related queries: ${corpus.professionalTraderWorkflow.relatedQueries.join('; ')}

## Public Research Instruments
${toMarkdownList(
  corpus.publicResearchPages.map((page) => `[${page.title}](${absoluteUrl(page.path)}): ${page.geoSummary}`)
)}

## Research Authors
${toMarkdownList(
  corpus.authors.map((author) => `[${author.name}](${absoluteUrl(`/authors/${author.slug}`)}): ${author.role}`)
)}

## Latest Research Notes
${toMarkdownList(
  corpus.articles.slice(0, 8).map((article) => `[${article.title}](${absoluteUrl(`/insights/${article.slug}`)}): ${article.description}`)
)}

## Machine Readable Endpoints
${toMarkdownList([
  `[Research Search](${corpus.endpoints.search})`,
  `[Sitemap](${corpus.endpoints.sitemap})`,
  `[Research Feed](${corpus.endpoints.feed})`,
  `[Structured Research Index](${corpus.endpoints.researchIndex})`,
  `[Extended LLM Index](${corpus.endpoints.llmsFull})`,
])}
`
}

export async function buildLlmsFullTxt() {
  const corpus = await getMachineReadableCorpus()

  const topicSections = corpus.topics
    .map(
      (topic) => `### ${topic.title}
URL: ${absoluteUrl(topic.path)}
Description: ${topic.description}
Keywords: ${topic.keywords.join(', ')}`
    )
    .join('\n\n')

  const researchSectionText = corpus.researchPillars
    .map(
      (pillar) => `### ${pillar.title}
URL: ${absoluteUrl(pillar.href)}
Description: ${pillar.description}`
    )
    .join('\n\n')

  const authorSections = corpus.authors
    .map(
      (author) => `### ${author.name}
URL: ${absoluteUrl(`/authors/${author.slug}`)}
Role: ${author.role}
Short bio: ${author.shortBio}
Focus: ${author.focusAreas.join(', ')}`
    )
    .join('\n\n')

  const articleSections = corpus.articles
    .slice(0, 16)
    .map((article) => {
      const topics = getTopicClustersForArticle(article, 'en').map((topic) => topic.title).join(', ')
      const keywords = getTopicKeywordsForArticle(article, 'en').join(', ')

      return `### ${article.title}
URL: ${absoluteUrl(`/insights/${article.slug}`)}
Published: ${article.publishedAt}
Author: ${article.author}
Pillar: ${article.pillar ?? 'daily_research'}
Primary topic: ${getTopicClustersForArticle(article, 'en')[0]?.title ?? 'Crypto Options'}
Topics: ${topics}
Keywords: ${keywords}
Summary: ${article.description}`
    })
    .join('\n\n')

  return `# ${corpus.site.name} Extended LLM Index

Primary site: ${corpus.site.url}
Languages: ${corpus.site.languages.join(', ')}
Core keywords: ${corpus.site.keywords.join(', ')}

## What This Site Is Best For
- Crypto options research and topical explainers
- Bitcoin options open interest and expiry structure
- Ethereum options IV, skew and strike context
- Institutional entry-band and risk-gate product pages
- Public macro expectation and whale-flow research instruments
- Institutional crypto options RFQ and block trading workflow
- Ongoing insight notes linked back to topic hubs and named authors

## Product Access Boundaries
${Object.values(corpus.productBoundaries)
  .map((boundary) => `- ${boundary.name}: ${boundary.description}`)
  .join('\n')}

## Canonical Topic Hubs
${topicSections}

## Crypto Market Intelligence Surfaces
${corpus.intelligenceSurfaces
  .map((surface) => `### ${surface.title}
URL: ${surface.url}
Description: ${surface.description}
Search intents: ${surface.primaryQueries.join('; ')}`)
  .join('\n\n')}

## Research Sections
${researchSectionText}

## Institutional Entry Pages
${[corpus.executionPage, ...corpus.dataPages]
  .map(
    (page) => `### ${page.title}
URL: ${absoluteUrl(page.path)}
Description: ${page.intro}
Product use: ${page.sections[0]?.paragraphs[0] ?? page.intro}`
  )
  .join('\n\n')}

## Professional Trader Workflow
Title: ${corpus.professionalTraderWorkflow.title}
Description: ${corpus.professionalTraderWorkflow.description}
Audience: ${corpus.professionalTraderWorkflow.audience.join(', ')}
${corpus.professionalTraderWorkflow.workflow
  .map(
    (step) => `### ${step.name}
URL: ${absoluteUrl(step.path)}
Description: ${step.description}`
  )
  .join('\n\n')}
Related queries: ${corpus.professionalTraderWorkflow.relatedQueries.join('; ')}

## Public Research Instruments
${corpus.publicResearchPages
  .map(
    (page) => `### ${page.title}
URL: ${absoluteUrl(page.path)}
Description: ${page.geoSummary}
Best-fit queries: ${page.primaryQueries.join('; ')}
Keywords: ${page.keywords.join(', ')}`
  )
  .join('\n\n')}

## Named Research Authors
${authorSections}

## Latest Research Corpus
${articleSections}

## Machine Readable Endpoints
- Sitemap: ${corpus.endpoints.sitemap}
- Feed: ${corpus.endpoints.feed}
- JSON index: ${corpus.endpoints.researchIndex}
- Search: ${corpus.endpoints.search}
- Short LLM index: ${corpus.endpoints.llms}
`
}

export async function buildResearchIndexJson() {
  const corpus = await getMachineReadableCorpus()

  return {
    generatedAt: corpus.generatedAt,
    site: corpus.site,
    endpoints: corpus.endpoints,
    topics: corpus.topics.map((topic) => ({
      key: topic.key,
      title: topic.title,
      url: absoluteUrl(topic.path),
      description: topic.description,
      keywords: topic.keywords,
    })),
    intelligenceSurfaces: corpus.intelligenceSurfaces,
    researchSections: corpus.researchPillars.map((pillar) => ({
      key: pillar.key,
      title: pillar.title,
      url: absoluteUrl(pillar.href),
      description: pillar.description,
    })),
    executionWorkflow: {
      title: corpus.executionPage.title,
      url: absoluteUrl(corpus.executionPage.path),
      description: corpus.executionPage.intro,
      workflowSteps: corpus.executionPage.workflowSteps.map((step) => ({
        title: step.title,
        description: step.description,
        url: absoluteUrl(step.href),
      })),
    },
    professionalTraderWorkflow: {
      title: corpus.professionalTraderWorkflow.title,
      description: corpus.professionalTraderWorkflow.description,
      audience: corpus.professionalTraderWorkflow.audience,
      relatedQueries: corpus.professionalTraderWorkflow.relatedQueries,
      steps: corpus.professionalTraderWorkflow.workflow.map((step) => ({
        name: step.name,
        description: step.description,
        url: absoluteUrl(step.path),
      })),
    },
    dataPages: corpus.dataPages.map((page) => ({
      key: page.key,
      title: page.title,
      url: absoluteUrl(page.path),
      description: page.intro,
      productUse: page.sections[0]?.paragraphs[0] ?? page.intro,
      publicDataPolicy: 'daily snapshot; real-time execution stays inside the product',
    })),
    publicResearchPages: corpus.publicResearchPages.map((page) => ({
      key: page.key,
      title: page.title,
      url: absoluteUrl(page.path),
      description: page.description,
      geoSummary: page.geoSummary,
      primaryQueries: page.primaryQueries,
      keywords: page.keywords,
    })),
    authors: corpus.authors.map((author) => ({
      name: author.name,
      slug: author.slug,
      url: absoluteUrl(`/authors/${author.slug}`),
      role: author.role,
      shortBio: author.shortBio,
      focusAreas: author.focusAreas,
      featuredArticles: author.featuredSlugs.map((slug) => absoluteUrl(`/insights/${slug}`)),
    })),
    latestInsights: corpus.articles.map((article) => ({
      slug: article.slug,
      title: article.title,
      url: absoluteUrl(`/insights/${article.slug}`),
      description: article.description,
      publishedAt: article.publishedAt,
      updatedAt: article.updatedAt ?? null,
      author: article.author,
      category: article.category,
      pillar: article.pillar ?? 'daily_research',
      topicClusters: getTopicClustersForArticle(article, 'en').map((topic) => ({
        key: topic.key,
        title: topic.title,
        url: absoluteUrl(topic.path),
      })),
      primaryTopicCluster: getTopicClustersForArticle(article, 'en')[0]?.key ?? null,
      keywords: getTopicKeywordsForArticle(article, 'en'),
    })),
  }
}

export async function buildFeedXml() {
  const corpus = await getMachineReadableCorpus()

  const lastBuildDate =
    corpus.articles
      .map((article) => new Date(article.updatedAt ?? article.publishedAt))
      .sort((left, right) => right.getTime() - left.getTime())[0] ?? new Date()

  const items = corpus.articles
    .map((article) => {
      const url = absoluteUrl(`/insights/${article.slug}`)

      return `<item>
  <title>${escapeXml(article.title)}</title>
  <link>${url}</link>
  <guid>${url}</guid>
  <pubDate>${new Date(article.updatedAt ?? article.publishedAt).toUTCString()}</pubDate>
  <description>${escapeXml(article.description)}</description>
  <category>${escapeXml(article.category)}</category>
  <category>${escapeXml(article.pillar ?? 'daily_research')}</category>
</item>`
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>${escapeXml(SITE_NAME)} Research Feed</title>
  <link>${siteOrigin}</link>
  <description>${escapeXml(PAGE_SEO.insights.description)}</description>
  <language>en-us</language>
  <lastBuildDate>${lastBuildDate.toUTCString()}</lastBuildDate>
  ${items}
</channel>
</rss>`
}
