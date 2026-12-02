import { notFound, permanentRedirect } from 'next/navigation'
import AboutPage from '@/app/about/page'
import BtcIvSurfacePage from '@/app/btc-iv-surface/page'
import BtcLiquidationZonesPage from '@/app/btc-liquidation-zones/page'
import BtcOpenInterestPage from '@/app/btc-open-interest/page'
import BtcOptionsDashboardPage from '@/app/btc-options-dashboard/page'
import BtcOptionsOpenInterestPage from '@/app/btc-options-open-interest/page'
import ChangelogPage from '@/app/changelog/page'
import CompliancePage from '@/app/compliance/page'
import ContactPage from '@/app/contact/page'
import CryptoOpenInterestPage from '@/app/crypto-open-interest/page'
import CryptoMarketIntelligencePage from '@/components/seo/CryptoMarketIntelligencePage'
import CryptoLiquidationHeatmapPage from '@/app/crypto-liquidation-heatmap/page'
import CryptoKlineAnalysisPage from '@/app/crypto-kline-analysis/page'
import CryptoOptionsRiskGatePage from '@/app/crypto-options-risk-gate/page'
import CryptoOptionsAnalyticsPage from '@/app/crypto-options-analytics/page'
import CheckoutPage from '@/app/checkout/page'
import DocsPage from '@/app/docs/page'
import EthIvSurfacePage from '@/app/eth-iv-surface/page'
import EthLiquidationZonesPage from '@/app/eth-liquidation-zones/page'
import EthOpenInterestPage from '@/app/eth-open-interest/page'
import EthOptionsDashboardPage from '@/app/eth-options-dashboard/page'
import EthOptionsOpenInterestPage from '@/app/eth-options-open-interest/page'
import FeaturesPage from '@/app/features/page'
import GuidePage from '@/app/guide/page'
import HomePage from '@/app/page'
import InstitutionalCryptoExecutionPage from '@/app/institutional-crypto-execution/page'
import InstitutionalOptionsBlockTradingPage from '@/app/institutional/options-block-trading/page'
import MacroExpectationsPage from '@/app/macro-expectations/page'
import MacroBreakingNewsPage from '@/app/macro-breaking-news/page'
import WhaleFlowRadarPage from '@/app/market-research/whale-flow-radar/page'
import OptionsMarketPage from '@/app/markets/options/page'
import UsEquityOptionsPage from '@/components/market/UsEquityOptionsPage'
import OptionsSkewAnalysisPage from '@/app/options-skew-analysis/page'
import PricingPage from '@/app/pricing/page'
import PrivacyPage from '@/app/privacy/page'
import RefundPage from '@/app/refund/page'
import TermsPage from '@/app/terms/page'
import BlockTradingPage from '@/components/block-trading/BlockTradingPage'
import BusinessCooperationPage from '@/components/business/BusinessCooperationPage'
import InsightArticleContent from '@/components/insights/InsightArticleContent'
import { renderInsightsRoutePage } from '@/components/insights/InsightsRoutePage'
import CryptoOptionsGuidePage from '@/components/research/CryptoOptionsGuidePage'
import IntentResearchPage from '@/components/research/IntentResearchPage'
import ResearchAuthorProfilePage from '@/components/research/ResearchAuthorProfilePage'
import ResearchAuthorsPage from '@/components/research/ResearchAuthorsPage'
import OpenInterestLanding from '@/components/seo/OpenInterestLanding'
import { getBlockTradingCopy } from '@/lib/block-trading-i18n'
import { getBusinessCooperationPage } from '@/lib/business-cooperation'
import { getLocalizedChangelog } from '@/lib/changelog-copy'
import { getCryptoOptionsGuide } from '@/lib/crypto-options-guide'
import { getDataSnapshotPage, type DataSnapshotPageKey } from '@/lib/data-snapshot-pages'
import { getInstitutionalExecutionPage } from '@/lib/institutional-execution'
import { getRuntimeInsightBySlug } from '@/lib/insights-api'
import { getInsightPillarFromRouteKey, getInsightPillarPage, getInsightsUi } from '@/lib/insights'
import { getIntentPage, isIntentPageKey } from '@/lib/intent-pages'
import { localizePath } from '@/lib/locale-routing'
import { DEFAULT_LOCALE, LOCALE_MESSAGES, LOCALE_TAGS, isSupportedLocale, type Locale } from '@/lib/locales/config'
import { getOpenInterestLandingPage, type OpenInterestLandingPageKey } from '@/lib/open-interest-pages'
import {
  getCanonicalLocaleForInsight,
  getCanonicalLocaleForRoute,
  getSupportedLocalesForInsight,
  getSupportedLocalesForRoute,
} from '@/lib/public-locale-coverage'
import {
  DEFAULT_OG_IMAGE,
  safeJsonLd,
  absoluteUrl,
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildFaqJsonLd,
  buildItemListJsonLd,
  buildProfilePageJsonLd,
  buildSoftwareApplicationJsonLd,
  PAGE_SEO,
  titleWithBrand,
} from '@/lib/seo'
import {
  getAllResearchAuthors,
  getResearchAuthor,
  getResearchAuthorByArticleSlug,
  getResearchAuthorProfilePath,
  getResearchAuthorsUi,
} from '@/lib/research-authors'
import {
  buildLocalizedPageMetadata,
  getLocalizedCanonicalUrl,
  getLocalizedLanguageAlternates,
} from '@/lib/seo-request'
import {
  getFeaturedTopicClusters,
  getPrimaryTopicClusterForArticle,
  getTopicClustersForArticle,
  getTopicKeywordsForArticle,
} from '@/lib/topic-clusters'

const STATIC_ROUTES = {
  '': { component: HomePage, seo: PAGE_SEO.home },
  about: { component: AboutPage, seo: PAGE_SEO.about },
  'business-cooperation': { component: BusinessCooperationPage, seo: PAGE_SEO.businessCooperation },
  changelog: { component: ChangelogPage, seo: PAGE_SEO.changelog },
  compliance: { component: CompliancePage, seo: PAGE_SEO.compliance },
  contact: { component: ContactPage, seo: PAGE_SEO.contact },
  checkout: { component: CheckoutPage, seo: PAGE_SEO.checkout },
  docs: { component: DocsPage, seo: PAGE_SEO.docs },
  features: { component: FeaturesPage, seo: PAGE_SEO.features },
  guide: { component: GuidePage, seo: PAGE_SEO.guide },
  'institutional/options-block-trading': {
    component: InstitutionalOptionsBlockTradingPage,
    seo: PAGE_SEO.institutionalBlockTrading,
  },
  'institutional-crypto-execution': {
    component: InstitutionalCryptoExecutionPage,
    seo: PAGE_SEO.institutionalCryptoExecution,
  },
  'markets/options': { component: OptionsMarketPage, seo: PAGE_SEO.marketsOptions },
  'us-equity-options': { component: UsEquityOptionsPage, seo: PAGE_SEO.usEquityOptions },
  'macro-expectations': { component: MacroExpectationsPage, seo: PAGE_SEO.macroExpectations },
  'macro-breaking-news': { component: MacroBreakingNewsPage, seo: PAGE_SEO.macroBreakingNews },
  'market-research/whale-flow-radar': { component: WhaleFlowRadarPage, seo: PAGE_SEO.whaleFlowRadar },
  'crypto-kline-analysis': { component: CryptoKlineAnalysisPage, seo: PAGE_SEO.cryptoKlineAnalysis },
  pricing: { component: PricingPage, seo: PAGE_SEO.pricing },
  privacy: { component: PrivacyPage, seo: PAGE_SEO.privacy },
  refund: { component: RefundPage, seo: PAGE_SEO.refund },
  terms: { component: TermsPage, seo: PAGE_SEO.terms },
  'crypto-open-interest': { component: CryptoOpenInterestPage, seo: PAGE_SEO.cryptoOpenInterest },
  'crypto-market-intelligence': {
    component: CryptoMarketIntelligencePage,
    seo: PAGE_SEO.cryptoMarketIntelligence,
  },
  'btc-open-interest': { component: BtcOpenInterestPage, seo: PAGE_SEO.btcOpenInterest },
  'eth-open-interest': { component: EthOpenInterestPage, seo: PAGE_SEO.ethOpenInterest },
  'btc-options-open-interest': {
    component: BtcOptionsOpenInterestPage,
    seo: PAGE_SEO.btcOptionsOpenInterest,
  },
  'eth-options-open-interest': {
    component: EthOptionsOpenInterestPage,
    seo: PAGE_SEO.ethOptionsOpenInterest,
  },
  'crypto-options-analytics': {
    component: CryptoOptionsAnalyticsPage,
    seo: PAGE_SEO.cryptoOptionsAnalytics,
  },
  'btc-options-dashboard': { component: BtcOptionsDashboardPage, seo: PAGE_SEO.btcOptionsDashboard },
  'eth-options-dashboard': { component: EthOptionsDashboardPage, seo: PAGE_SEO.ethOptionsDashboard },
  'btc-iv-surface': { component: BtcIvSurfacePage, seo: PAGE_SEO.btcIvSurface },
  'eth-iv-surface': { component: EthIvSurfacePage, seo: PAGE_SEO.ethIvSurface },
  'options-skew-analysis': { component: OptionsSkewAnalysisPage, seo: PAGE_SEO.optionsSkewAnalysis },
  'crypto-liquidation-heatmap': {
    component: CryptoLiquidationHeatmapPage,
    seo: PAGE_SEO.cryptoLiquidationHeatmap,
  },
  'btc-liquidation-zones': { component: BtcLiquidationZonesPage, seo: PAGE_SEO.btcLiquidationZones },
  'eth-liquidation-zones': { component: EthLiquidationZonesPage, seo: PAGE_SEO.ethLiquidationZones },
  'crypto-options-risk-gate': { component: CryptoOptionsRiskGatePage, seo: PAGE_SEO.cryptoOptionsRiskGate },
} as const

const OPEN_INTEREST_ROUTE_KEYS: Partial<Record<string, OpenInterestLandingPageKey>> = {
  'crypto-open-interest': 'crypto',
  'btc-open-interest': 'btc',
  'eth-open-interest': 'eth',
  'btc-options-open-interest': 'btcOptions',
  'eth-options-open-interest': 'ethOptions',
  'crypto-options-analytics': 'cryptoAnalytics',
  'btc-options-dashboard': 'btcDashboard',
  'eth-options-dashboard': 'ethDashboard',
  'btc-iv-surface': 'btcIvSurface',
  'eth-iv-surface': 'ethIvSurface',
  'options-skew-analysis': 'optionsSkewAnalysis',
}

const DATA_SNAPSHOT_ROUTE_KEYS: Partial<Record<string, DataSnapshotPageKey>> = {
  'crypto-liquidation-heatmap': 'cryptoLiquidationHeatmap',
  'btc-liquidation-zones': 'btcLiquidationZones',
  'eth-liquidation-zones': 'ethLiquidationZones',
  'crypto-options-risk-gate': 'cryptoOptionsRiskGate',
}

function normalizeRouteKey(slug: string[] | undefined) {
  return (slug || []).join('/')
}

function buildLocalizedMarketsSeo(locale: Locale) {
  const marketCopy = LOCALE_MESSAGES[locale].markets.options
  return {
    path: PAGE_SEO.marketsOptions.path,
    title: `${marketCopy.title} - ${marketCopy.eyebrow}`,
    description: marketCopy.subtitle.trim() || marketCopy.highlights.slice(0, 3).join(' | '),
  }
}

function clampDescription(value: string | undefined, fallback: string) {
  const source = (value || '').replace(/\s+/g, ' ').trim()
  if (!source) {
    return fallback
  }

  return source.length > 180 ? `${source.slice(0, 177).trim()}...` : source
}

function buildLocalizedStaticSeo(routeKey: string, locale: Locale) {
  const messages = LOCALE_MESSAGES[locale]

  switch (routeKey) {
    case '':
      return {
        path: PAGE_SEO.home.path,
        title: messages.meta.title,
        description: messages.meta.description,
      }
    case 'about':
      return {
        path: PAGE_SEO.about.path,
        title: messages.about.title,
        description: clampDescription(messages.about.origin.content, PAGE_SEO.about.description),
      }
    case 'business-cooperation': {
      const page = getBusinessCooperationPage(locale)
      return {
        path: PAGE_SEO.businessCooperation.path,
        title: page.title,
        description: clampDescription(page.subtitle, PAGE_SEO.businessCooperation.description),
      }
    }
    case 'changelog': {
      const changelog = getLocalizedChangelog(locale)
      return {
        path: PAGE_SEO.changelog.path,
        title: changelog.title,
        description: clampDescription(changelog.subtitle, PAGE_SEO.changelog.description),
      }
    }
    case 'compliance':
      return {
        path: PAGE_SEO.compliance.path,
        title: messages.compliance.title,
        description: clampDescription(messages.compliance.intro, PAGE_SEO.compliance.description),
      }
    case 'contact':
      return {
        path: PAGE_SEO.contact.path,
        title: messages.contact.title,
        description: clampDescription(messages.contact.subtitle, PAGE_SEO.contact.description),
      }
    case 'checkout':
      return {
        path: PAGE_SEO.checkout.path,
        title: messages.checkout.title,
        description: PAGE_SEO.checkout.description,
      }
    case 'docs':
      return {
        path: PAGE_SEO.docs.path,
        title: messages.docs.title,
        description: clampDescription(messages.docs.subtitle, PAGE_SEO.docs.description),
      }
    case 'features':
      return {
        path: PAGE_SEO.features.path,
        title: messages.home.features.title,
        description: clampDescription(messages.home.features.subtitle, PAGE_SEO.features.description),
      }
    case 'guide':
      return {
        path: PAGE_SEO.guide.path,
        title: messages.guide.title,
        description: clampDescription(messages.guide.faqSubtitle || messages.guide.subtitle, PAGE_SEO.guide.description),
      }
    case 'crypto-kline-analysis':
      return {
        path: PAGE_SEO.cryptoKlineAnalysis.path,
        title: messages.nav.perpetualCfd,
        description: clampDescription(messages.nav.perpetualCfdDesc, PAGE_SEO.cryptoKlineAnalysis.description),
      }
    case 'pricing':
      return {
        path: PAGE_SEO.pricing.path,
        title: messages.pricing.title,
        description: clampDescription(messages.pricing.subtitle, PAGE_SEO.pricing.description),
      }
    case 'privacy':
      return {
        path: PAGE_SEO.privacy.path,
        title: messages.privacy.title,
        description: clampDescription(messages.privacy.sections[0]?.content[0], PAGE_SEO.privacy.description),
      }
    case 'refund':
      return {
        path: PAGE_SEO.refund.path,
        title: messages.refund.title,
        description: clampDescription(messages.refund.intro, PAGE_SEO.refund.description),
      }
    case 'terms':
      return {
        path: PAGE_SEO.terms.path,
        title: messages.terms.title,
        description: clampDescription(messages.terms.sections[1]?.content[1], PAGE_SEO.terms.description),
      }
    default:
      return null
  }
}

function buildFilteredLanguageAlternates(path: string, locales: readonly Locale[]) {
  const alternates = Object.fromEntries(
    locales.map((locale) => [LOCALE_TAGS[locale], absoluteUrl(localizePath(path, locale))])
  )
  return {
    ...alternates,
    'x-default': absoluteUrl(localizePath(path, DEFAULT_LOCALE)),
  }
}

function getRuntimeArticleSupportedLocales(article: { slug: string; locale?: Locale | string | null }) {
  const locales = new Set<Locale>(getSupportedLocalesForInsight(article.slug))
  const runtimeLocale = article.locale || null
  if (isSupportedLocale(runtimeLocale)) {
    locales.add(runtimeLocale)
  }
  return Array.from(locales)
}

function buildCoverageAwarePageMetadata(
  page: { path: string; title: string; description: string; noindex?: boolean },
  locale: Locale,
  supportedLocales: readonly Locale[]
) {
  const canonicalLocale = supportedLocales.includes(locale) ? locale : DEFAULT_LOCALE
  const canonical = absoluteUrl(localizePath(page.path, canonicalLocale))
  const pageTitle = titleWithBrand(page.title)
  const indexable = supportedLocales.includes(locale) && !page.noindex
  const openGraphLocale = LOCALE_TAGS[canonicalLocale].replace('-', '_')
  const alternateOpenGraphLocales = supportedLocales
    .filter((supportedLocale) => supportedLocale !== canonicalLocale)
    .map((supportedLocale) => LOCALE_TAGS[supportedLocale].replace('-', '_'))

  return {
    title: pageTitle,
    description: page.description,
    robots: indexable
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
          },
        }
      : {
          index: false,
          follow: false,
          nocache: true,
          googleBot: {
            index: false,
            follow: false,
            noimageindex: true,
          },
        },
    alternates: {
      canonical,
      languages: buildFilteredLanguageAlternates(page.path, supportedLocales),
    },
    openGraph: {
      title: pageTitle,
      description: page.description,
      url: canonical,
      locale: openGraphLocale,
      alternateLocale: alternateOpenGraphLocales,
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      title: pageTitle,
      description: page.description,
      images: [DEFAULT_OG_IMAGE],
    },
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug?: string[] }>
}) {
  const resolvedParams = await params
  if (!isSupportedLocale(resolvedParams.locale)) {
    return {}
  }

  const locale = resolvedParams.locale as Locale
  const routeKey = normalizeRouteKey(resolvedParams.slug)

  const insightPillar = getInsightPillarFromRouteKey(routeKey)
  if (insightPillar) {
    return buildLocalizedPageMetadata(getInsightPillarPage(locale, insightPillar), locale)
  }

  if (resolvedParams.slug?.[0] === 'insights' && resolvedParams.slug.length === 2) {
    const article = await getRuntimeInsightBySlug(resolvedParams.slug[1], locale)
    if (!article) {
      return {}
    }

    const path = `/insights/${article.slug}`
    const supportedLocales = getRuntimeArticleSupportedLocales(article)
    const canonicalLocale = supportedLocales.includes(locale)
      ? locale
      : getCanonicalLocaleForInsight(article.slug, locale)
    const canonical = getLocalizedCanonicalUrl(path, canonicalLocale)
    const indexable = supportedLocales.includes(locale)
    const topicKeywords = getTopicKeywordsForArticle(article, locale)

    return {
      title: `${article.title} | OIOption`,
      description: article.description,
      keywords: topicKeywords,
      robots: indexable
        ? {
            index: true,
            follow: true,
            googleBot: {
              index: true,
              follow: true,
              'max-image-preview': 'large',
              'max-snippet': -1,
              'max-video-preview': -1,
            },
          }
        : {
            index: false,
            follow: false,
            nocache: true,
            googleBot: {
              index: false,
              follow: false,
              noimageindex: true,
            },
          },
      alternates: {
        canonical,
        languages: buildFilteredLanguageAlternates(path, supportedLocales),
      },
      openGraph: {
        title: article.title,
        description: article.description,
        url: canonical,
        type: 'article',
        images: ['/logo.png'],
      },
      twitter: {
        title: article.title,
        description: article.description,
        images: ['/logo.png'],
      },
    }
  }

  if (routeKey === 'crypto-options') {
    const page = getCryptoOptionsGuide(locale)
    return buildCoverageAwarePageMetadata(
      {
        path: PAGE_SEO.cryptoOptions.path,
        title: page.title,
        description: page.intro,
      },
      locale,
      getSupportedLocalesForRoute(routeKey)
    )
  }

  if (isIntentPageKey(routeKey)) {
    const page = getIntentPage(routeKey, locale)
    const seoPage =
      routeKey === 'bitcoin-options'
        ? PAGE_SEO.bitcoinOptions
        : routeKey === 'ethereum-options'
          ? PAGE_SEO.ethereumOptions
          : PAGE_SEO.institutionalCryptoOptions

    return buildCoverageAwarePageMetadata(
      {
        path: seoPage.path,
        title: page.title,
        description: page.intro,
      },
      locale,
      getSupportedLocalesForRoute(routeKey)
    )
  }

  if (routeKey === 'authors') {
    const copy = getResearchAuthorsUi(locale)
    return buildCoverageAwarePageMetadata(
      {
        path: PAGE_SEO.authors.path,
        title: copy.pageTitle,
        description: copy.pageDescription,
      },
      locale,
      getSupportedLocalesForRoute(routeKey)
    )
  }

  if (resolvedParams.slug?.[0] === 'authors' && resolvedParams.slug.length === 2) {
    const author = getResearchAuthor(resolvedParams.slug[1], locale)
    if (!author) {
      return {}
    }

    const path = `/authors/${author.slug}`
    const supportedLocales = getSupportedLocalesForRoute('authors')
    const canonicalLocale = supportedLocales.includes(locale) ? locale : DEFAULT_LOCALE
    const canonical = getLocalizedCanonicalUrl(path, canonicalLocale)
    const indexable = supportedLocales.includes(locale)

    return {
      title: `${author.name} | OIOption`,
      description: author.shortBio,
      robots: indexable
        ? {
            index: true,
            follow: true,
            googleBot: {
              index: true,
              follow: true,
              'max-image-preview': 'large',
              'max-snippet': -1,
              'max-video-preview': -1,
            },
          }
        : {
            index: false,
            follow: false,
            nocache: true,
            googleBot: {
              index: false,
              follow: false,
              noimageindex: true,
            },
          },
      alternates: {
        canonical,
        languages: buildFilteredLanguageAlternates(path, supportedLocales),
      },
      openGraph: {
        title: author.name,
        description: author.shortBio,
        url: canonical,
        type: 'profile',
        images: ['/logo.png'],
      },
      twitter: {
        title: author.name,
        description: author.shortBio,
        images: ['/logo.png'],
      },
    }
  }

  const staticRoute = STATIC_ROUTES[routeKey as keyof typeof STATIC_ROUTES]
  if (!staticRoute) {
    return {}
  }

  if (routeKey === 'institutional/options-block-trading') {
    const copy = getBlockTradingCopy(locale).seo
    return buildCoverageAwarePageMetadata(
      {
        path: staticRoute.seo.path,
        title: copy.title,
        description: copy.description,
      },
      locale,
      getSupportedLocalesForRoute(routeKey)
    )
  }

  if (routeKey === 'markets/options') {
    return buildCoverageAwarePageMetadata(buildLocalizedMarketsSeo(locale), locale, getSupportedLocalesForRoute(routeKey))
  }

  if (routeKey === 'us-equity-options') {
    const nav = LOCALE_MESSAGES[locale].nav
    return buildCoverageAwarePageMetadata(
      {
        path: PAGE_SEO.usEquityOptions.path,
        title: nav.usEquityOptions,
        description: nav.usEquityOptionsDesc,
      },
      locale,
      getSupportedLocalesForRoute(routeKey)
    )
  }

  if (routeKey === 'institutional-crypto-execution') {
    const page = getInstitutionalExecutionPage(locale)
    return buildCoverageAwarePageMetadata(
      {
        path: PAGE_SEO.institutionalCryptoExecution.path,
        title: page.title,
        description: page.intro,
      },
      locale,
      getSupportedLocalesForRoute(routeKey)
    )
  }

  const dataSnapshotRouteKey = DATA_SNAPSHOT_ROUTE_KEYS[routeKey]
  if (dataSnapshotRouteKey) {
    const page = getDataSnapshotPage(locale, dataSnapshotRouteKey)
    return buildCoverageAwarePageMetadata(
      {
        path: page.path,
        title: page.title,
        description: page.intro,
      },
      locale,
      getSupportedLocalesForRoute(routeKey)
    )
  }

  const localizedStaticSeo = buildLocalizedStaticSeo(routeKey, locale)
  if (localizedStaticSeo) {
    return buildCoverageAwarePageMetadata(localizedStaticSeo, locale, getSupportedLocalesForRoute(routeKey))
  }

  const openInterestRouteKey = OPEN_INTEREST_ROUTE_KEYS[routeKey]
  if (openInterestRouteKey) {
    const pageData = getOpenInterestLandingPage(locale, openInterestRouteKey)
    return buildCoverageAwarePageMetadata(
      {
        path: staticRoute.seo.path,
        title: pageData.title,
        description: pageData.intro,
      },
      locale,
      getSupportedLocalesForRoute(routeKey)
    )
  }

  return buildCoverageAwarePageMetadata(staticRoute.seo, locale, getSupportedLocalesForRoute(routeKey))
}

export default async function LocalizedPage({
  params,
}: {
  params: Promise<{ locale: string; slug?: string[] }>
}) {
  const resolvedParams = await params
  if (!isSupportedLocale(resolvedParams.locale)) {
    notFound()
  }

  const locale = resolvedParams.locale as Locale
  const routeKey = normalizeRouteKey(resolvedParams.slug)

  const insightPillar = getInsightPillarFromRouteKey(routeKey)
  if (insightPillar) {
    return renderInsightsRoutePage(locale, insightPillar)
  }

  if (resolvedParams.slug?.[0] === 'insights' && resolvedParams.slug.length === 2) {
    const article = await getRuntimeInsightBySlug(resolvedParams.slug[1], locale)

    if (!article) {
      notFound()
    }

    const supportedLocales = getRuntimeArticleSupportedLocales(article)
    if (!supportedLocales.includes(locale)) {
      permanentRedirect(localizePath(`/insights/${article.slug}`, getCanonicalLocaleForInsight(article.slug, locale)))
    }

    const copy = getInsightsUi(locale)
    const path = `/insights/${article.slug}`
    const structuredLocale = supportedLocales.includes(locale)
      ? locale
      : getCanonicalLocaleForInsight(article.slug, locale)
    const author = article.authorSlug
      ? getResearchAuthor(article.authorSlug, locale)
      : getResearchAuthorByArticleSlug(article.slug, locale)
    const authorUrl = author ? getResearchAuthorProfilePath(author.slug, locale) : undefined
    const topicClusters = getTopicClustersForArticle(article, locale)
    const primaryTopic = getPrimaryTopicClusterForArticle(article, locale)
    const articleJsonLd = buildArticleJsonLd({
      ...article,
      authorUrl,
      inLanguage: LOCALE_TAGS[structuredLocale],
      articleSection: primaryTopic?.title ?? article.category,
      keywords: getTopicKeywordsForArticle(article, locale),
      about: topicClusters.map((cluster) => ({
        name: cluster.title,
        path: cluster.path,
      })),
      path: getLocalizedCanonicalUrl(path, structuredLocale),
    })
    const breadcrumbJsonLd = buildBreadcrumbJsonLd([
      { name: LOCALE_MESSAGES[structuredLocale].nav.home, path: localizePath('/', structuredLocale) },
      { name: copy.pageTitle, path: localizePath('/insights', structuredLocale) },
      { name: article.title, path: localizePath(path, structuredLocale) },
    ])

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(articleJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
        />
        <InsightArticleContent slug={resolvedParams.slug[1]} initialArticle={article} />
      </>
    )
  }

  if (isIntentPageKey(routeKey)) {
    const supportedLocalesForRoute = getSupportedLocalesForRoute(routeKey)
    const seoPage =
      routeKey === 'bitcoin-options'
        ? PAGE_SEO.bitcoinOptions
        : routeKey === 'ethereum-options'
          ? PAGE_SEO.ethereumOptions
          : PAGE_SEO.institutionalCryptoOptions

    if (!supportedLocalesForRoute.includes(locale)) {
      permanentRedirect(localizePath(seoPage.path, getCanonicalLocaleForRoute(routeKey, locale)))
    }

    const page = getIntentPage(routeKey, locale)
    const structuredLocale = getCanonicalLocaleForRoute(routeKey, locale)
    const localizedPath = localizePath(seoPage.path, structuredLocale)
    const breadcrumbJsonLd = buildBreadcrumbJsonLd([
      { name: LOCALE_MESSAGES[structuredLocale].nav.home, path: localizePath('/', structuredLocale) },
      { name: page.title, path: localizedPath },
    ])
    const faqJsonLd = buildFaqJsonLd(page.faqs)

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }}
        />
        <IntentResearchPage locale={locale} pageKey={routeKey} />
      </>
    )
  }

  if (routeKey === 'crypto-options') {
    const supportedLocalesForRoute = getSupportedLocalesForRoute(routeKey)
    if (!supportedLocalesForRoute.includes(locale)) {
      permanentRedirect(localizePath(PAGE_SEO.cryptoOptions.path, getCanonicalLocaleForRoute(routeKey, locale)))
    }

    const page = getCryptoOptionsGuide(locale)
    const structuredLocale = getCanonicalLocaleForRoute(routeKey, locale)
    const localizedPath = localizePath(PAGE_SEO.cryptoOptions.path, structuredLocale)
    const breadcrumbJsonLd = buildBreadcrumbJsonLd([
      { name: LOCALE_MESSAGES[structuredLocale].nav.home, path: localizePath('/', structuredLocale) },
      { name: page.title, path: localizedPath },
    ])
    const faqJsonLd = buildFaqJsonLd(page.faqs)

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }}
        />
        <CryptoOptionsGuidePage locale={locale} />
      </>
    )
  }

  if (routeKey === 'authors') {
    const supportedLocalesForRoute = getSupportedLocalesForRoute(routeKey)
    if (!supportedLocalesForRoute.includes(locale)) {
      permanentRedirect(localizePath(PAGE_SEO.authors.path, getCanonicalLocaleForRoute(routeKey, locale)))
    }

    const structuredLocale = getCanonicalLocaleForRoute(routeKey, locale)
    const copy = getResearchAuthorsUi(structuredLocale)
    const localizedPath = localizePath(PAGE_SEO.authors.path, structuredLocale)
    const authors = getAllResearchAuthors(structuredLocale)
    const topicClusters = getFeaturedTopicClusters(structuredLocale)
    const breadcrumbJsonLd = buildBreadcrumbJsonLd([
      { name: LOCALE_MESSAGES[structuredLocale].nav.home, path: localizePath('/', structuredLocale) },
      { name: copy.pageTitle, path: localizedPath },
    ])
    const collectionJsonLd = buildCollectionPageJsonLd({
      path: localizedPath,
      name: copy.pageTitle,
      description: copy.pageDescription,
      inLanguage: LOCALE_TAGS[structuredLocale],
      about: topicClusters.map((cluster) => ({
        name: cluster.title,
        path: cluster.path,
      })),
    })
    const itemListJsonLd = buildItemListJsonLd({
      items: authors.map((author) => ({
        type: 'Person',
        name: author.name,
        path: localizePath(`/authors/${author.slug}`, structuredLocale),
        description: author.shortBio,
      })),
    })

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(collectionJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(itemListJsonLd) }}
        />
        <ResearchAuthorsPage locale={locale} />
      </>
    )
  }

  if (resolvedParams.slug?.[0] === 'authors' && resolvedParams.slug.length === 2) {
    const author = getResearchAuthor(resolvedParams.slug[1], locale)
    if (!author) {
      notFound()
    }

    const supportedLocalesForRoute = getSupportedLocalesForRoute('authors')
    if (!supportedLocalesForRoute.includes(locale)) {
      permanentRedirect(localizePath(`/authors/${author.slug}`, getCanonicalLocaleForRoute('authors', locale)))
    }

    const structuredLocale = getCanonicalLocaleForRoute('authors', locale)
    const path = `/authors/${author.slug}`
    const localizedPath = localizePath(path, structuredLocale)
    const copy = getResearchAuthorsUi(structuredLocale)
    const breadcrumbJsonLd = buildBreadcrumbJsonLd([
      { name: LOCALE_MESSAGES[structuredLocale].nav.home, path: localizePath('/', structuredLocale) },
      { name: copy.pageTitle, path: localizePath(PAGE_SEO.authors.path, structuredLocale) },
      { name: author.name, path: localizedPath },
    ])
    const profileJsonLd = buildProfilePageJsonLd({
      path: localizedPath,
      name: author.name,
      description: author.longBio,
      role: author.role,
      focusAreas: author.focusAreas,
    })

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(profileJsonLd) }}
        />
        <ResearchAuthorProfilePage locale={locale} author={author} />
      </>
    )
  }

  const staticRoute = STATIC_ROUTES[routeKey as keyof typeof STATIC_ROUTES]
  if (!staticRoute) {
    notFound()
  }

  const supportedLocalesForRoute = getSupportedLocalesForRoute(routeKey)
  if (!supportedLocalesForRoute.includes(locale)) {
    permanentRedirect(localizePath(staticRoute.seo.path, getCanonicalLocaleForRoute(routeKey, locale)))
  }

  const openInterestRouteKey = OPEN_INTEREST_ROUTE_KEYS[routeKey]
  if (openInterestRouteKey) {
    const pageData = getOpenInterestLandingPage(locale, openInterestRouteKey)
    const structuredLocale = getCanonicalLocaleForRoute(routeKey, locale)
    const localizedPath = localizePath(staticRoute.seo.path, structuredLocale)
    const softwareApplicationJsonLd = buildSoftwareApplicationJsonLd({
      ...staticRoute.seo,
      path: localizedPath,
      title: pageData.title,
      description: pageData.intro,
    })
    const breadcrumbJsonLd = buildBreadcrumbJsonLd([
      { name: LOCALE_MESSAGES[structuredLocale].nav.home, path: localizePath('/', structuredLocale) },
      { name: pageData.title, path: localizedPath },
    ])

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(softwareApplicationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
        />
        <OpenInterestLanding page={openInterestRouteKey} />
      </>
    )
  }

  if (routeKey === 'institutional/options-block-trading') {
    return <BlockTradingPage />
  }

  const Component = staticRoute.component
  return <Component />
}
