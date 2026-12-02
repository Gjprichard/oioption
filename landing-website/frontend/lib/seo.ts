import type { Metadata, MetadataRoute } from 'next'
import { LOCALE_TAGS, SUPPORTED_LOCALES, type Locale } from '@/lib/locales/config'

export const SITE_NAME = 'OIOption'
export const DEFAULT_SITE_URL = 'https://oioption.com'
const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim()
export const TOPICAL_SEO_KEYWORDS = [
  'crypto options',
  '数字货币期权',
  'bitcoin options',
  '比特币期权',
  'ethereum options',
  '以太坊期权',
  'crypto open interest',
  'crypto options skew',
  'crypto options analytics',
  'crypto market intelligence',
  'crypto market narrative',
  'crypto breaking news events',
  'crypto market state',
  'crypto activity radar',
  'crypto derivatives',
  'digital asset derivatives',
  'crypto options flow',
  'crypto options order flow',
  'crypto derivatives analytics',
  'crypto volatility analytics',
  'crypto implied volatility',
  'crypto volatility surface',
  'crypto options term structure',
  'crypto options chain',
  'crypto options expiry analysis',
  'crypto strike analysis',
  'crypto options positioning',
  'crypto options sentiment',
  'crypto options liquidity',
  'crypto options hedging',
  'crypto portfolio risk analytics',
  'crypto pre-trade analysis',
  'crypto market regime',
  'crypto risk management dashboard',
  'institutional crypto research',
  'institutional crypto derivatives',
  'OTC crypto options',
  'crypto options block trade',
  'crypto options RFQ',
  'crypto derivatives market data',
  'crypto market microstructure',
  'bitcoin derivatives analytics',
  'ethereum derivatives analytics',
  'altcoin options research',
  'perpetual futures market analysis',
  'crypto liquidation analysis',
  'crypto whale flow research',
  'crypto macro research',
  'crypto event risk monitor',
  '数字资产衍生品分析',
  '加密货币期权流',
  '加密货币波动率分析',
  '加密货币隐含波动率',
  '加密货币期权链',
  '加密货币期权持仓',
  '加密货币风险分析',
  '机构加密货币研究',
  'crypto liquidation heatmap',
  'crypto liquidation zones',
  'crypto options risk gate',
  'crypto k-line analysis',
  'crypto candlestick chart',
  'institutional options execution',
  'options execution workflow',
  'institutional crypto options',
  'crypto options rfq',
  'options desk workflow',
  'crypto options trading workflow',
  'crypto volatility trading',
  'options market maker tools',
  'options chain analytics',
  'pre-trade options analysis',
  'BTC options trader',
  'ETH options trader',
  'crypto options desk',
  'options block trading rfq',
  'options block trading',
  'institutional options rfq',
  'us equity options',
  'US stock options',
  'stock options chain',
  'us equity block trading rfq',
  'crypto and US equity options',
  '美股期权链',
  '机构期权执行',
  '期权大宗交易询价',

  // ✅ SEO优化2026-09: 新增交易意图关键词（高转化）
  'how to trade bitcoin options',
  'bitcoin options trading strategy',
  'crypto options calculator',
  'best crypto options platform 2026',
  'bitcoin options expiry calendar',
  'ethereum options strike price analysis',
  'crypto options trading guide for beginners',
  'learn crypto options trading',

  // ✅ SEO优化2026-09: 工具型关键词
  'live crypto options data feed',
  'real-time bitcoin IV surface tracker',
  'crypto options open interest tracker tool',
  'bitcoin options flow tracker dashboard',
  'crypto derivatives analytics dashboard',
  'bitcoin options chain live data',
  'ethereum options data api',

  // ✅ SEO优化2026-09: 比较型关键词
  'deribit vs binance options comparison',
  'crypto options vs futures trading',
  'bitcoin options vs stock options differences',
  'okx vs bybit options',

  // ✅ SEO优化2026-09: 地理关键词（GEO优化）
  'crypto options trading USA regulations',
  'bitcoin options trading Europe',
  'ethereum options trading Asia',
  'crypto options Singapore',
  'bitcoin options Japan',
  'ビットコインオプション取引プラットフォーム',
  '비트코인 옵션 거래 플랫폼',

  // ✅ SEO优化2026-09: 问题型关键词（Featured Snippets目标）
  'what is crypto options open interest explained',
  'why trade bitcoin options instead of spot',
  'how to read crypto IV surface',
  'what is options skew in cryptocurrency',
  'how does bitcoin options settlement work',
  'what are covered calls in crypto',

  // ✅ SEO优化2026-09: 长尾关键词（高精准流量）
  'bitcoin options expiring this week',
  'ethereum options max pain price today',
  'crypto options unusual activity alert',
  'bitcoin put call ratio real time',
  'btc options volume analysis',
  'eth options implied volatility surface',
  'crypto options gamma exposure',
]

export const PUBLIC_PRODUCT_BOUNDARIES = {
  public: {
    name: 'Public research pages',
    description:
      'Delayed market-structure research, educational explainers, and selected public snapshots. Public pages are read-only and are not an execution venue.',
  },
  authenticated: {
    name: 'Authenticated product access',
    description:
      'Subscription access to the OIOption workspace, analytics, risk context, alerts, and product workflows subject to the selected plan and jurisdiction.',
  },
  enterprise: {
    name: 'Enterprise custom delivery',
    description:
      'Private deployment, source-code delivery, custom integrations, and any exchange or trading API integration are enterprise-scoped services that require a separate commercial, security, and compliance review.',
  },
  api: {
    name: 'API boundary',
    description:
      'OIOption does not provide a public developer trading API. Trading API access, if approved, is limited to enterprise custom delivery under a written scope and is not included by default in public pages or standard subscriptions.',
  },
} as const

export const PROFESSIONAL_TRADER_WORKFLOW = {
  title: 'Professional Crypto Options Trading Workflow',
  description:
    'A desk-oriented workflow for professional options traders, volatility traders, market makers, OTC desks, and quantitative researchers to review chain structure before sizing risk.',
  audience: [
    'Professional crypto options traders',
    'Volatility traders',
    'Options market makers',
    'OTC and institutional execution desks',
    'Quantitative researchers',
  ],
  workflow: [
    {
      name: 'Chain and expiry review',
      description: 'Start with BTC and ETH options open interest by strike and expiry to identify where inventory is concentrated.',
      path: '/crypto-open-interest',
    },
    {
      name: 'Volatility confirmation',
      description: 'Compare IV surface and skew with spot behavior before treating a positioning cluster as actionable.',
      path: '/options-skew-analysis',
    },
    {
      name: 'Contract-level inspection',
      description: 'Drill into BTC or ETH chain rows, nearby expiries, quote quality, and active strikes before sizing.',
      path: '/crypto-options-analytics',
    },
    {
      name: 'Execution and risk review',
      description: 'Use risk-gate, entry-band, and institutional RFQ workflows when the structure requires controlled execution.',
      path: '/institutional-crypto-options',
    },
  ],
  relatedQueries: [
    'how professional crypto options traders read open interest',
    'crypto options volatility trading workflow',
    'options market maker chain analytics',
    'BTC and ETH options pre-trade analysis',
  ],
} as const

export const siteUrl =
  envSiteUrl && envSiteUrl.startsWith('http')
    ? envSiteUrl.replace(/\/+$/, '')
    : DEFAULT_SITE_URL

export const siteOrigin = new URL(siteUrl).origin
export const DEFAULT_OG_IMAGE = '/logo.png'

export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

export interface SeoPageConfig {
  path: string
  title: string
  description: string
  noindex?: boolean
  priority?: number
  changeFrequency?: MetadataRoute.Sitemap[number]['changeFrequency']
}

export const PAGE_SEO = {
  home: {
    path: '/',
    title: 'Crypto Options Analytics & Open Interest Tracker | OIOption',
    description:
      'Track live BTC & ETH options data, open interest, IV surface, and institutional flows. Real-time crypto derivatives analytics for traders. Updated daily.',
    priority: 1,
    changeFrequency: 'daily',
  },
  cryptoOpenInterest: {
    path: '/crypto-open-interest',
    title: 'Crypto Open Interest Tracker - Live BTC & ETH Options Data',
    description:
      'Monitor crypto options open interest across all strikes and expiries. See where institutions are positioned. Free tools + premium analytics.',
    priority: 0.98,
    changeFrequency: 'daily',
  },
  btcOpenInterest: {
    path: '/btc-open-interest',
    title: 'BTC Open Interest - Live Bitcoin Options Tracker',
    description:
      'Focus on Bitcoin options positioning with live BTC open interest, strike concentration, nearby expiries, and liquidity context. Updated every 5 minutes.',
    priority: 0.97,
    changeFrequency: 'daily',
  },
  ethOpenInterest: {
    path: '/eth-open-interest',
    title: 'ETH Open Interest Overview for Ethereum Options',
    description:
      'Focus on Ethereum options positioning with an ETH open interest overview built around strike concentration, nearby expiries, and liquidity context.',
    priority: 0.9,
    changeFrequency: 'weekly',
  },
  btcOptionsOpenInterest: {
    path: '/btc-options-open-interest',
    title: 'Bitcoin Options Open Interest by Strike and Expiry',
    description:
      'Read Bitcoin options open interest at the chain level with strike-by-strike rows, expiry structure, and contract-level workflow context.',
    priority: 0.86,
    changeFrequency: 'weekly',
  },
  ethOptionsOpenInterest: {
    path: '/eth-options-open-interest',
    title: 'Ethereum Options Open Interest by Strike and Expiry',
    description:
      'Read Ethereum options open interest at the chain level with strike-by-strike rows, expiry structure, and contract-level workflow context.',
    priority: 0.86,
    changeFrequency: 'weekly',
  },
  cryptoOptionsAnalytics: {
    path: '/crypto-options-analytics',
    title: 'Crypto Options Analytics Software for Professional Desks',
    description:
      'Evaluate crypto options analytics software with open interest, implied volatility, skew, strike structure, and desk workflow coverage.',
    priority: 0.84,
    changeFrequency: 'weekly',
  },
  cryptoMarketIntelligence: {
    path: '/crypto-market-intelligence',
    title: 'Crypto Market Intelligence: Narrative, Events, State & Activity Radar',
    description:
      'Explore OIOption crypto market intelligence for BTC and ETH options: market narrative, breaking news events, market state, activity radar, open interest and volatility context.',
    priority: 0.93,
    changeFrequency: 'daily',
  },
  btcOptionsDashboard: {
    path: '/btc-options-dashboard',
    title: 'BTC Options Chain Dashboard',
    description:
      'Use a BTC options chain dashboard to monitor live Bitcoin options rows, liquidity, expiries, and strike-level positioning context.',
    priority: 0.83,
    changeFrequency: 'weekly',
  },
  ethOptionsDashboard: {
    path: '/eth-options-dashboard',
    title: 'ETH Options Chain Dashboard',
    description:
      'Use an ETH options chain dashboard to monitor live Ethereum options rows, liquidity, expiries, and strike-level positioning context.',
    priority: 0.83,
    changeFrequency: 'weekly',
  },
  btcIvSurface: {
    path: '/btc-iv-surface',
    title: 'BTC IV Surface for Bitcoin Options',
    description:
      'Read the BTC IV surface across strikes and expiries with term-structure context, skew interpretation, and a desk-style Bitcoin options workflow.',
    priority: 0.8,
    changeFrequency: 'weekly',
  },
  ethIvSurface: {
    path: '/eth-iv-surface',
    title: 'ETH IV Surface for Ethereum Options',
    description:
      'Read the ETH IV surface across strikes and expiries with skew context, term structure, and a practical Ethereum options workflow.',
    priority: 0.8,
    changeFrequency: 'weekly',
  },
  optionsSkewAnalysis: {
    path: '/options-skew-analysis',
    title: 'Options Skew Analysis for Crypto Options',
    description:
      'Analyze crypto options skew with strike-by-strike context, wing pricing, IV surface shape, and practical BTC and ETH workflow notes.',
    priority: 0.79,
    changeFrequency: 'weekly',
  },
  cryptoLiquidationHeatmap: {
    path: '/crypto-liquidation-heatmap',
    title: 'Crypto Liquidation Heatmap for Institutional Entry Bands',
    description:
      'Use aggregated liquidation pressure as an institutional entry-band workflow for cleaner opening prices, execution discipline, and capital deployment.',
    priority: 0.77,
    changeFrequency: 'daily',
  },
  btcLiquidationZones: {
    path: '/btc-liquidation-zones',
    title: 'BTC Liquidation Zones for Opening Price Control',
    description:
      'Frame BTC liquidation zones as an institutional opening-price control layer for staged execution and better Bitcoin risk deployment.',
    priority: 0.76,
    changeFrequency: 'daily',
  },
  ethLiquidationZones: {
    path: '/eth-liquidation-zones',
    title: 'ETH Liquidation Zones for Opening Price Control',
    description:
      'Frame ETH liquidation zones as an institutional opening-price control layer for fast Ethereum liquidity and volatility conditions.',
    priority: 0.76,
    changeFrequency: 'daily',
  },
  cryptoOptionsRiskGate: {
    path: '/crypto-options-risk-gate',
    title: 'Crypto Options Risk Gate for Institutional Entry Permission',
    description:
      'Understand the institutional risk-gate workflow that decides whether a crypto options strategy should be allowed to open risk before execution.',
    priority: 0.75,
    changeFrequency: 'daily',
  },
  institutionalCryptoExecution: {
    path: '/institutional-crypto-execution',
    title: 'Institutional Options Execution',
    description:
      'Consolidated institutional options execution product covering RFQ intake, risk permission, liquidation entry bands, and execution context.',
    priority: 0.81,
    changeFrequency: 'weekly',
  },
  marketsOptions: {
    path: '/markets/options',
    title: 'Live Crypto Options Chain, IV & Open Interest Dashboard',
    description:
      'Monitor live aggregated BTC and ETH options chain data with implied volatility, liquidity, expiry filters, and open interest in one trading screen.',
    priority: 0.92,
    changeFrequency: 'daily',
  },
  usEquityOptions: {
    path: '/us-equity-options',
    title: 'US Equity Option Chain',
    description:
      'Read standardized US equity option chains with explicit source age, expiry filters, and strike-level positioning context.',
    priority: 0.81,
    changeFrequency: 'weekly',
  },
  cryptoKlineAnalysis: {
    path: '/crypto-kline-analysis',
    title: 'Perpetuals-CFD Market Terminal for BTC, ETH and SOL',
    description:
      'Use a public Perpetuals-CFD market terminal to read BTC, ETH and SOL price action, volume pressure and directional sequences in one market screen.',
    priority: 0.78,
    changeFrequency: 'daily',
  },
  features: {
    path: '/features',
    title: 'Options Analytics Features',
    description:
      'Explore the OIOption feature set for crypto open interest monitoring, risk analysis, signal workflows, data visualization, and execution support.',
    priority: 0.88,
    changeFrequency: 'weekly',
  },
  pricing: {
    path: '/pricing',
    title: 'Pricing for Crypto Options Analytics',
    description:
      'Compare OIOption plans for crypto open interest analytics, institutional options monitoring, and trading workflow support.',
    priority: 0.87,
    changeFrequency: 'weekly',
  },
  insights: {
    path: '/insights',
    title: 'Market Insights',
    description:
      'Read practical notes on crypto open interest, BTC and ETH options structure, and market workflow interpretation.',
    priority: 0.72,
    changeFrequency: 'weekly',
  },
  usEquityResearchInsights: {
    path: '/insights/us-equity',
    title: 'US Equity Options Research Notes',
    description:
      'Read daily research on the three most active verified US equity option underlyings, price structure, open interest, volatility and execution risk.',
    priority: 0.72,
    changeFrequency: 'daily',
  },
  macroInsights: {
    path: '/insights/macro',
    title: 'Crypto Macro Column',
    description:
      'Read crypto macro notes on liquidity, policy, volatility regimes, capital intent, and cross-asset market pressure.',
    priority: 0.7,
    changeFrequency: 'weekly',
  },
  macroExpectations: {
    path: '/macro-expectations',
    title: 'Macro Expectation Thermometer',
    description:
      'Track macro prediction-market probabilities, official-data pressure, and asset repricing risk before turning macro views into trade analysis.',
    priority: 0.76,
    changeFrequency: 'daily',
  },
  macroBreakingNews: {
    path: '/macro-breaking-news',
    title: 'Macro Breaking News Monitor',
    description:
      'Track confirmed regulatory and policy breaking events with source context, fact-inference separation, and macro impact analysis.',
    priority: 0.76,
    changeFrequency: 'hourly',
  },
  whaleFlowRadar: {
    path: '/market-research/whale-flow-radar',
    title: 'Whale Rank Flow Radar for BTC and ETH',
    description:
      'Track BTC and ETH large-address rank changes, balance deltas, exchange-inflow pressure, and custody migration signals through a delayed research cache.',
    priority: 0.74,
    changeFrequency: 'daily',
  },
  tradingCognitionInsights: {
    path: '/insights/trading-cognition',
    title: 'Trading Cognition, Science and Philosophy',
    description:
      'Read essays on trading psychology, decision discipline, cognition, execution behavior, and market philosophy.',
    priority: 0.7,
    changeFrequency: 'weekly',
  },
  cryptoOptions: {
    path: '/crypto-options',
    title: 'Crypto Options Guide for Open Interest, IV Surface and Skew',
    description:
      'Learn how professional desks read crypto options through open interest, implied volatility, skew, expiry structure and institutional execution workflow.',
    priority: 0.9,
    changeFrequency: 'weekly',
  },
  bitcoinOptions: {
    path: '/bitcoin-options',
    title: 'Bitcoin Options Guide for Open Interest, IV and Expiry Pressure',
    description:
      'Learn how professional desks read Bitcoin options through open interest concentration, implied volatility, expiry pressure and strike structure.',
    priority: 0.82,
    changeFrequency: 'weekly',
  },
  ethereumOptions: {
    path: '/ethereum-options',
    title: 'Ethereum Options Guide for ETH IV, Skew and Strike Structure',
    description:
      'Learn how professional desks read Ethereum options through ETH open interest, implied volatility, skew and active strike structure.',
    priority: 0.82,
    changeFrequency: 'weekly',
  },
  institutionalCryptoOptions: {
    path: '/institutional-crypto-options',
    title: 'Institutional Crypto Options RFQ and Block Trading Workflow',
    description:
      'Understand institutional crypto options RFQ, block trading, multi-leg execution and structure-aware desk workflow.',
    priority: 0.78,
    changeFrequency: 'weekly',
  },
  authors: {
    path: '/authors',
    title: 'Crypto Options Research Authors',
    description:
      'Meet the OIOption analysts covering crypto options structure, volatility, open interest and institutional execution workflow.',
    priority: 0.62,
    changeFrequency: 'monthly',
  },
  search: {
    path: '/search',
    title: 'Search Crypto Options Research',
    description:
      'Search crypto options research topics, author coverage, BTC and ETH market notes, and institutional execution workflow.',
    priority: 0.56,
    changeFrequency: 'weekly',
    noindex: true,
  },
  guide: {
    path: '/guide',
    title: 'OIOption User Guide',
    description:
      'Learn how to set up OIOption, read crypto options workflows, and navigate the platform for open interest and market structure analysis.',
    priority: 0.75,
    changeFrequency: 'monthly',
  },
  docs: {
    path: '/docs',
    title: 'OIOption API Documentation',
    description:
      'REST API reference for OIOption Eagle Eye: authentication, market data, signal intelligence, risk controls, trading execution, monitoring, and exchange API-key setup.',
    priority: 0.74,
    changeFrequency: 'monthly',
    noindex: true,
  },
  about: {
    path: '/about',
    title: 'About OIOption',
    description:
      'Read the brand story behind OIOption and how the platform approaches crypto open interest, risk structure, and institutional options workflows.',
    priority: 0.65,
    changeFrequency: 'monthly',
  },
  businessCooperation: {
    path: '/business-cooperation',
    title: 'Business Cooperation',
    description:
      'Review OIOption business cooperation options for exchange referrals, purchase referrals, eligibility, regional availability, and compliance review.',
    priority: 0.5,
    changeFrequency: 'monthly',
  },
  contact: {
    path: '/contact',
    title: 'Contact OIOption',
    description:
      'Contact OIOption for sales, onboarding, support, and enterprise questions about crypto open interest and options analytics workflows.',
    priority: 0.64,
    changeFrequency: 'monthly',
  },
  institutionalBlockTrading: {
    path: '/institutional/options-block-trading',
    title: 'Institutional Options Block Trading RFQ',
    description:
      'Structured institutional RFQ intake for crypto and US equity options block trading workflows.',
    priority: 0.7,
    changeFrequency: 'weekly',
  },
  changelog: {
    path: '/changelog',
    title: 'OIOption Changelog',
    description:
      'Review recent product changes, updates, and release notes across the OIOption crypto options analytics platform.',
    priority: 0.55,
    changeFrequency: 'weekly',
  },
  compliance: {
    path: '/compliance',
    title: 'Compliance',
    description:
      'Review the OIOption compliance disclosures, data-source notes, and service limitations for professional market users.',
    priority: 0.35,
    changeFrequency: 'yearly',
  },
  privacy: {
    path: '/privacy',
    title: 'Privacy Policy',
    description:
      'Review the OIOption privacy policy and how personal information is handled across the website and support workflows.',
    priority: 0.3,
    changeFrequency: 'yearly',
  },
  refund: {
    path: '/refund',
    title: 'Refund Policy',
    description:
      'Read the OIOption refund policy, timing windows, and fee schedule for subscription purchases and support requests.',
    priority: 0.3,
    changeFrequency: 'yearly',
  },
  terms: {
    path: '/terms',
    title: 'Terms of Service',
    description:
      'Read the OIOption terms of service, acceptable use conditions, and legal terms for access to the platform.',
    priority: 0.3,
    changeFrequency: 'yearly',
  },
  login: {
    path: '/login',
    title: 'Account Login',
    description: 'Secure sign-in for existing OIOption customers.',
    noindex: true,
  },
  checkout: {
    path: '/checkout',
    title: 'Checkout',
    description: 'Secure checkout for active OIOption orders.',
    noindex: true,
  },
  dashboard: {
    path: '/dashboard',
    title: 'Dashboard',
    description: 'Customer dashboard for active OIOption accounts.',
    noindex: true,
  },
  forgotPassword: {
    path: '/forgot-password',
    title: 'Forgot Password',
    description: 'Password recovery for existing OIOption accounts.',
    noindex: true,
  },
  resetPassword: {
    path: '/reset-password',
    title: 'Reset Password',
    description: 'Password reset page for existing OIOption accounts.',
    noindex: true,
  },
  adminFinance: {
    path: '/admin/finance',
    title: 'Finance Admin',
    description: 'Internal finance management page.',
    noindex: true,
  },
} satisfies Record<string, SeoPageConfig>

export const SITEMAP_ROUTES: SeoPageConfig[] = [
  PAGE_SEO.home,
  PAGE_SEO.cryptoMarketIntelligence,
  PAGE_SEO.cryptoOpenInterest,
  PAGE_SEO.btcOpenInterest,
  PAGE_SEO.ethOpenInterest,
  PAGE_SEO.btcOptionsOpenInterest,
  PAGE_SEO.ethOptionsOpenInterest,
  PAGE_SEO.cryptoOptionsAnalytics,
  PAGE_SEO.btcOptionsDashboard,
  PAGE_SEO.ethOptionsDashboard,
  PAGE_SEO.btcIvSurface,
  PAGE_SEO.ethIvSurface,
  PAGE_SEO.optionsSkewAnalysis,
  PAGE_SEO.cryptoLiquidationHeatmap,
  PAGE_SEO.btcLiquidationZones,
  PAGE_SEO.ethLiquidationZones,
  PAGE_SEO.cryptoOptionsRiskGate,
  PAGE_SEO.institutionalCryptoExecution,
  PAGE_SEO.marketsOptions,
  PAGE_SEO.usEquityOptions,
  PAGE_SEO.cryptoKlineAnalysis,
  PAGE_SEO.features,
  PAGE_SEO.pricing,
  PAGE_SEO.insights,
  PAGE_SEO.usEquityResearchInsights,
  PAGE_SEO.macroInsights,
  PAGE_SEO.macroExpectations,
  PAGE_SEO.macroBreakingNews,
  PAGE_SEO.whaleFlowRadar,
  PAGE_SEO.tradingCognitionInsights,
  PAGE_SEO.cryptoOptions,
  PAGE_SEO.bitcoinOptions,
  PAGE_SEO.ethereumOptions,
  PAGE_SEO.institutionalCryptoOptions,
  PAGE_SEO.authors,
  PAGE_SEO.guide,
  PAGE_SEO.about,
  PAGE_SEO.businessCooperation,
  PAGE_SEO.contact,
  PAGE_SEO.institutionalBlockTrading,
  PAGE_SEO.changelog,
  PAGE_SEO.compliance,
  PAGE_SEO.privacy,
  PAGE_SEO.refund,
  PAGE_SEO.terms,
]

export function absoluteUrl(path = '/') {
  return new URL(path, `${siteOrigin}/`).toString()
}

/**
 * ✅ SEO优化2026-09: 生成hreflang链接（国际SEO核心功能）
 * 告诉Google各语言版本的关系，避免多语言页面相互竞争排名
 */
export function buildHreflangLinks(path: string): Array<{ rel: string; hreflang: string; href: string }> {
  const links: Array<{ rel: string; hreflang: string; href: string }> = []

  // 为每种语言生成hreflang标签
  for (const locale of SUPPORTED_LOCALES) {
    const tag = LOCALE_TAGS[locale]
    const localizedPath = locale === 'en' ? path : `/${locale}${path}`
    links.push({
      rel: 'alternate',
      hreflang: tag,
      href: absoluteUrl(localizedPath),
    })
  }

  // x-default指向英文版本（默认语言）
  links.push({
    rel: 'alternate',
    hreflang: 'x-default',
    href: absoluteUrl(path),
  })

  return links
}

/**
 * ✅ SEO优化2026-09: 生成hreflang metadata（Next.js 13+ App Router）
 * 用于页面metadata的alternates字段
 */
export function generateHreflangMetadata(path: string): NonNullable<Metadata['alternates']> {
  const languages: Record<string, string> = {}

  // 为每种语言生成URL映射
  for (const locale of SUPPORTED_LOCALES) {
    const tag = LOCALE_TAGS[locale]
    const localizedPath = locale === 'en' ? path : `/${locale}${path}`
    languages[tag] = absoluteUrl(localizedPath)
  }

  return {
    canonical: absoluteUrl(path),
    languages: {
      ...languages,
      'x-default': absoluteUrl(path),
    },
  }
}

export function titleWithBrand(title: string) {
  return title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`
}

export function robotsContent(noindex = false) {
  return noindex
    ? 'noindex, nofollow, noarchive'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
}

export function buildPageMetadata(page: SeoPageConfig): Metadata {
  const pageTitle = titleWithBrand(page.title)
  const hreflangMeta = generateHreflangMetadata(page.path)

  return {
    title: pageTitle,
    description: page.description,
    alternates: {
      canonical: absoluteUrl(page.path),
      ...(hreflangMeta.languages ? { languages: hreflangMeta.languages } : {})
    },
    openGraph: {
      title: pageTitle,
      description: page.description,
      url: absoluteUrl(page.path),
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      title: pageTitle,
      description: page.description,
      images: [DEFAULT_OG_IMAGE],
    },
  }
}

export function buildOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: siteOrigin,
    logo: absoluteUrl(DEFAULT_OG_IMAGE),
    email: 'richard@oioption.com',
    description: PAGE_SEO.home.description,
    knowsAbout: TOPICAL_SEO_KEYWORDS,
    sameAs: [
      'https://x.com/OIOptions',
      'https://www.youtube.com/channel/UCK__-U7qpDxZG-vASPqKbhg',
      'https://www.reddit.com/user/OIOption/',
    ],
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'sales',
        email: 'richard@oioption.com',
        availableLanguage: Object.values(LOCALE_TAGS),
      },
    ],
  }
}

export function buildWebSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: siteOrigin,
    description: PAGE_SEO.home.description,
    keywords: TOPICAL_SEO_KEYWORDS.join(', '),
    inLanguage: Object.values(LOCALE_TAGS),
    potentialAction: {
      '@type': 'SearchAction',
      target: `${absoluteUrl('/search')}?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }
}

export function buildSoftwareApplicationJsonLd(
  page: SeoPageConfig = PAGE_SEO.cryptoOpenInterest
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    applicationCategory: 'FinanceApplication',
    applicationSubCategory: 'Market data and options analytics',
    operatingSystem: 'Web',
    description: page.description,
    featureList: [
      'Crypto options market structure research',
      'Bitcoin and Ethereum open interest context',
      'Risk and execution workflow analysis',
      'Enterprise-only private deployment and custom integrations',
    ],
    audience: {
      '@type': 'Audience',
      audienceType: 'Professional traders, research teams, and institutional desks',
    },
    url: absoluteUrl(page.path),
  }
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export function buildFaqJsonLd(items: Array<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  }
}

export function buildArticleJsonLd(article: {
  title: string
  description: string
  slug: string
  publishedAt: string
  updatedAt?: string
  author: string
  authorUrl?: string
  path?: string
  inLanguage?: string
  articleSection?: string
  keywords?: string[]
  about?: Array<{
    name: string
    path?: string
  }>
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt ?? article.publishedAt,
    ...(article.inLanguage ? { inLanguage: article.inLanguage } : {}),
    ...(article.articleSection ? { articleSection: article.articleSection } : {}),
    ...(article.keywords?.length ? { keywords: article.keywords } : {}),
    ...(article.about?.length
      ? {
          about: article.about.map((item) => ({
            '@type': 'Thing',
            name: item.name,
            ...(item.path ? { url: absoluteUrl(item.path) } : {}),
          })),
        }
      : {}),
    author: {
      '@type': 'Person',
      name: article.author,
      ...(article.authorUrl ? { url: absoluteUrl(article.authorUrl) } : {}),
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: {
        '@type': 'ImageObject',
        url: absoluteUrl(DEFAULT_OG_IMAGE),
      },
    },
    mainEntityOfPage: absoluteUrl(article.path ?? `/insights/${article.slug}`),
    image: absoluteUrl(DEFAULT_OG_IMAGE),
  }
}

export function buildProfilePageJsonLd(input: {
  path: string
  name: string
  description: string
  role: string
  focusAreas: string[]
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    mainEntity: {
      '@type': 'Person',
      name: input.name,
      description: input.description,
      jobTitle: input.role,
      knowsAbout: input.focusAreas,
      url: absoluteUrl(input.path),
    },
  }
}

export function buildCollectionPageJsonLd(input: {
  path: string
  name: string
  description: string
  inLanguage?: string
  about?: Array<{
    name: string
    path?: string
  }>
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: input.name,
    description: input.description,
    url: absoluteUrl(input.path),
    ...(input.inLanguage ? { inLanguage: input.inLanguage } : {}),
    ...(input.about?.length
      ? {
          about: input.about.map((item) => ({
            '@type': 'Thing',
            name: item.name,
            ...(item.path ? { url: absoluteUrl(item.path) } : {}),
          })),
        }
      : {}),
  }
}

export function buildWebPageJsonLd(input: {
  path: string
  name: string
  description: string
  inLanguage?: string
  about?: Array<{
    name: string
    path?: string
  }>
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: input.name,
    description: input.description,
    url: absoluteUrl(input.path),
    isPartOf: {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: siteOrigin,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: siteOrigin,
    },
    ...(input.inLanguage ? { inLanguage: input.inLanguage } : {}),
    ...(input.about?.length
      ? {
          about: input.about.map((item) => ({
            '@type': 'Thing',
            name: item.name,
            ...(item.path ? { url: absoluteUrl(item.path) } : {}),
          })),
        }
      : {}),
  }
}

export function buildItemListJsonLd(input: {
  items: Array<{
    name: string
    path: string
    type?: 'Article' | 'Person' | 'WebPage'
    description?: string
    datePublished?: string
    authorName?: string
  }>
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: input.items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': item.type ?? 'WebPage',
        name: item.name,
        url: absoluteUrl(item.path),
        ...(item.description ? { description: item.description } : {}),
        ...(item.datePublished ? { datePublished: item.datePublished } : {}),
        ...(item.authorName
          ? {
              author: {
                '@type': 'Person',
                name: item.authorName,
              },
            }
          : {}),
      },
    })),
  }
}
