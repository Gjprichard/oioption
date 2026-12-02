import type { Locale } from '@/lib/locales/config'
import { PAGE_SEO } from '@/lib/seo'

/** Locales with complete, non-fallback landing-page body copy. */
export const OPEN_INTEREST_LOCALIZED_LOCALES = ['en', 'zh'] as const
/** Locales with complete body copy for the highest-value crypto/BTC/ETH hubs. */
export const OPEN_INTEREST_CORE_LOCALIZED_LOCALES = ['en', 'zh', 'ko', 'ja', 'es', 'fr', 'ru', 'pt'] as const

export interface OpenInterestLandingPageData {
  badge: string
  title: string
  intro: string
  summaryCards: Array<{
    label: string
    description: string
  }>
  definitionTitle: string
  definitionParagraphs: string[]
  useCasesTitle: string
  useCases: string[]
  signalsTitle: string
  signals: Array<{
    title: string
    description: string
  }>
  screenshotTitle: string
  screenshotDescription: string
  faqs: Array<{
    question: string
    answer: string
  }>
  nextStepTitle: string
  nextStepDescription: string
  primaryCtaLabel: string
  primaryCtaHref: string
  secondaryCtaLabel: string
  secondaryCtaHref: string
  relatedPages: Array<{
    title: string
    description: string
    href: string
  }>
}

export type OpenInterestLandingPageKey =
  | 'crypto'
  | 'btc'
  | 'eth'
  | 'btcOptions'
  | 'ethOptions'
  | 'cryptoAnalytics'
  | 'btcDashboard'
  | 'ethDashboard'
  | 'btcIvSurface'
  | 'ethIvSurface'
  | 'optionsSkewAnalysis'

export const OPEN_INTEREST_PAGES: Record<OpenInterestLandingPageKey, OpenInterestLandingPageData> = {
  crypto: {
    badge: 'Search Landing Page',
    title: 'Crypto Open Interest Dashboard for BTC and ETH Options',
    intro:
      'OIOption helps traders read crypto open interest with more context: aggregated options chains, strike-by-strike positioning, expiry structure, and the surrounding market workflow needed for institutional decision support.',
    summaryCards: [
      {
        label: 'BTC',
        description: 'Track front expiry and full-chain options positioning.',
      },
      {
        label: 'ETH',
        description: 'Compare live open interest structure across expiries and strikes.',
      },
      {
        label: 'Desk',
        description: 'Move from market structure to workflow without leaving the platform.',
      },
    ],
    definitionTitle: 'What crypto open interest tells you',
    definitionParagraphs: [
      'Crypto open interest measures how many derivative contracts remain open. In options markets, that number becomes more useful when you can break it down by strike, expiry, and live tradeability.',
      'That is the gap OIOption tries to close. Instead of treating open interest as a single headline number, the platform shows how positioning is arranged across the chain so traders can inspect structure before they make execution decisions.',
    ],
    useCasesTitle: 'What you can do with it',
    useCases: [
      'Monitor BTC and ETH options open interest in one place.',
      'Screen for contracts with real liquidity before moving into execution.',
      'Track how positioning shifts by strike and expiry as market structure changes.',
      'Move from market structure into pricing, features, and purchase flow without leaving the site.',
    ],
    signalsTitle: 'How OIOption frames open interest',
    signals: [
      {
        title: 'Strike-level positioning',
        description:
          'Read how open interest is distributed across strikes so you can see where positioning is concentrated instead of guessing from price alone.',
      },
      {
        title: 'Expiry structure',
        description:
          'Compare front expiry against the full curve to understand whether risk is clustering in the near term or building farther out.',
      },
      {
        title: 'Live market context',
        description:
          'Pair open interest with implied volatility, volume, stale-row detection, and liquidity checks so the signal stays actionable.',
      },
    ],
    screenshotTitle: 'A clearer market structure view',
    screenshotDescription:
      'The market page is designed to make crypto options open interest legible. It surfaces expiry selection, strike structure, and related workflow signals in one place instead of forcing users to jump between disconnected tools.',
    faqs: [
      {
        question: 'What is crypto open interest?',
        answer:
          'Crypto open interest is the total number of open derivative contracts that have not been closed or settled. In options markets, it helps show where positioning is building across strikes and expiries.',
      },
      {
        question: 'Why does open interest matter for options traders?',
        answer:
          'It helps traders gauge where liquidity, crowding, and potential risk concentrations may sit. Open interest becomes more useful when it is read together with volume, implied volatility, and price location.',
      },
      {
        question: 'What does OIOption add beyond a simple quote table?',
        answer:
          'OIOption frames crypto open interest inside a desk-style workflow. Instead of only listing quotes, it highlights contract quality, live-state filtering, expiry selection, and the surrounding analytics needed for decision support.',
      },
    ],
    nextStepTitle: 'See the product, then decide execution',
    nextStepDescription:
      'If you are searching for a crypto open interest dashboard, the practical next step is to inspect the live market page, compare the feature set, and decide whether the workflow fits your desk.',
    primaryCtaLabel: 'Inspect market structure',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: 'Explore features',
    secondaryCtaHref: '/features',
    relatedPages: [
      {
        title: 'BTC open interest',
        description: 'A landing page focused on Bitcoin options positioning and expiry structure.',
        href: PAGE_SEO.btcOpenInterest.path,
      },
      {
        title: 'ETH open interest',
        description: 'A landing page focused on Ethereum options positioning and liquidity structure.',
        href: PAGE_SEO.ethOpenInterest.path,
      },
      {
        title: 'BTC options open interest',
        description: 'A narrower page for users explicitly searching the Bitcoin options keyword.',
        href: PAGE_SEO.btcOptionsOpenInterest.path,
      },
      {
        title: 'ETH options open interest',
        description: 'A narrower page for users explicitly searching the Ethereum options keyword.',
        href: PAGE_SEO.ethOptionsOpenInterest.path,
      },
      {
        title: 'Crypto options analytics',
        description: 'A broader analytics landing page for users searching the product category.',
        href: PAGE_SEO.cryptoOptionsAnalytics.path,
      },
    ],
  },
  btc: {
    badge: 'Bitcoin Options',
    title: 'BTC Open Interest Dashboard for Bitcoin Options',
    intro:
      'This page is built for traders searching specifically for BTC open interest. OIOption helps turn Bitcoin options positioning into a readable workflow across strikes, expiries, liquidity, and live market context.',
    summaryCards: [
      {
        label: 'BTC',
        description: 'Track strike concentration around key Bitcoin price zones.',
      },
      {
        label: 'Expiry',
        description: 'Compare front expiry pressure against farther-dated positioning.',
      },
      {
        label: 'Flow',
        description: 'Read BTC options open interest beside volume and IV instead of in isolation.',
      },
    ],
    definitionTitle: 'Why BTC open interest matters',
    definitionParagraphs: [
      'BTC open interest gives a direct view into where Bitcoin options positioning is building. When concentration starts clustering near key strikes or near a major expiry, that structure often matters more than a single headline market move.',
      'A useful BTC open interest workflow is not only about totals. Traders also need to see the nearest active strikes, the quality of available quotes, and whether the visible rows are actually live and tradable.',
    ],
    useCasesTitle: 'BTC workflow use cases',
    useCases: [
      'Inspect Bitcoin options positioning around major strikes and nearby expiries.',
      'Compare visible BTC contracts by liquidity before placing risk.',
      'Spot where open interest, volume, and IV are reinforcing the same structure.',
      'Use a clean BTC-specific page as a search entry point into the broader platform.',
    ],
    signalsTitle: 'How the BTC page should be read',
    signals: [
      {
        title: 'Bitcoin strike map',
        description:
          'BTC options often trade around psychologically important strikes. A strike-aware open interest view helps traders see those areas before reacting to price alone.',
      },
      {
        title: 'Expiry pressure',
        description:
          'When BTC positioning becomes concentrated near the front expiry, the market can behave differently than when interest is spread farther out.',
      },
      {
        title: 'Execution context',
        description:
          'OIOption pairs BTC open interest with liquidity and stale-row filtering so the structure you see is closer to what you can actually trade.',
      },
    ],
    screenshotTitle: 'A BTC-focused open interest workflow',
    screenshotDescription:
      'The same desk-style market view can be used as a BTC open interest dashboard by keeping the focus on Bitcoin tabs, expiry selection, and strike-by-strike rows near the active reference price.',
    faqs: [
      {
        question: 'What is BTC open interest?',
        answer:
          'BTC open interest refers to the number of open Bitcoin derivative contracts that remain active. In Bitcoin options, traders often watch how that interest is distributed by strike and expiry rather than only looking at a single total.',
      },
      {
        question: 'Why not just read a total BTC OI number?',
        answer:
          'A total number hides where the positioning actually sits. Traders generally need strike-level and expiry-level context to understand whether the market structure is concentrated, balanced, or shifting.',
      },
      {
        question: 'How does OIOption help with BTC options analysis?',
        answer:
          'OIOption gives traders a desk-style environment for BTC options structure, pairing open interest with live chain rows, implied volatility, and workflow links into the broader product.',
      },
    ],
    nextStepTitle: 'Use BTC search traffic as a product entry point',
    nextStepDescription:
      'If the goal is to rank for BTC open interest, the page needs to answer the query clearly and then hand users into the live market workflow.',
    primaryCtaLabel: 'Open BTC market page',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: 'Compare pricing',
    secondaryCtaHref: '/features',
    relatedPages: [
      {
        title: 'Crypto open interest',
        description: 'Return to the broader BTC plus ETH overview page.',
        href: PAGE_SEO.cryptoOpenInterest.path,
      },
      {
        title: 'ETH open interest',
        description: 'Compare how the Ethereum-focused landing page is positioned.',
        href: PAGE_SEO.ethOpenInterest.path,
      },
      {
        title: 'BTC options open interest',
        description: 'Use the narrower Bitcoin options keyword page for more exact search intent.',
        href: PAGE_SEO.btcOptionsOpenInterest.path,
      },
      {
        title: 'BTC options dashboard',
        description: 'A dashboard-style entry page for Bitcoin options search intent.',
        href: PAGE_SEO.btcOptionsDashboard.path,
      },
    ],
  },
  eth: {
    badge: 'Ethereum Options',
    title: 'ETH Open Interest Dashboard for Ethereum Options',
    intro:
      'This page targets traders searching for ETH open interest. OIOption frames Ethereum options positioning inside a market workflow that combines strike structure, expiries, liquidity, and surrounding analytics.',
    summaryCards: [
      {
        label: 'ETH',
        description: 'Track positioning across Ethereum options strikes and expiries.',
      },
      {
        label: 'Skew',
        description: 'Use open interest together with IV and quote shape to read structure.',
      },
      {
        label: 'Context',
        description: 'Inspect ETH options positioning inside a full desk-style workflow.',
      },
    ],
    definitionTitle: 'Why ETH open interest deserves its own page',
    definitionParagraphs: [
      'ETH open interest is often searched separately because Ethereum options can develop a different expiry shape, skew profile, and trading rhythm from Bitcoin. A dedicated page helps search engines and users land on that intent directly.',
      'OIOption uses the same platform workflow but gives the query a cleaner entrance. Instead of landing on a generic site, traders get a page that speaks directly to Ethereum options structure and how to inspect it.',
    ],
    useCasesTitle: 'ETH workflow use cases',
    useCases: [
      'Review Ethereum options positioning by strike and expiry.',
      'Check whether visible ETH contracts are active enough to matter.',
      'Compare open interest with volatility structure before taking risk.',
      'Use ETH-specific search intent to enter the broader platform funnel.',
    ],
    signalsTitle: 'How the ETH page should be read',
    signals: [
      {
        title: 'Ethereum strike structure',
        description:
          'ETH options traders often need to read where open interest is sitting relative to current price, nearby strikes, and the volatility surface.',
      },
      {
        title: 'Expiry distribution',
        description:
          'The shape of ETH open interest across expiries helps frame whether positioning is concentrated in the near term or distributed farther out.',
      },
      {
        title: 'Tradeable rows',
        description:
          'Open interest is more useful when paired with visible quote quality, stale-row filtering, and a clean view of the active chain.',
      },
    ],
    screenshotTitle: 'An ETH-focused open interest workflow',
    screenshotDescription:
      'The live market page can also function as an ETH open interest dashboard when traders focus on Ethereum tabs, active expiries, and strike clusters around the current reference price.',
    faqs: [
      {
        question: 'What is ETH open interest?',
        answer:
          'ETH open interest refers to the number of active Ethereum derivative contracts that have not yet been closed or settled. For options users, it becomes more informative when broken down by strike and expiry.',
      },
      {
        question: 'Why create a separate ETH open interest page?',
        answer:
          'A separate page gives Google a clearer signal that the site can satisfy ETH-specific search intent, while also helping users land on a page that matches their exact query.',
      },
      {
        question: 'What does OIOption add for ETH options traders?',
        answer:
          'It combines ETH open interest with a desk-style analytics workflow so traders can inspect market structure, live rows, and related product paths from one place.',
      },
    ],
    nextStepTitle: 'Use ETH search intent to expand discovery',
    nextStepDescription:
      'An ETH open interest page is a practical long-tail SEO asset. It gives Google a focused page to rank and gives users a direct path into the live market view.',
    primaryCtaLabel: 'Open ETH market page',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: 'Explore features',
    secondaryCtaHref: '/features',
    relatedPages: [
      {
        title: 'Crypto open interest',
        description: 'Return to the broader BTC plus ETH overview page.',
        href: PAGE_SEO.cryptoOpenInterest.path,
      },
      {
        title: 'BTC open interest',
        description: 'Compare the Bitcoin-focused landing page and keyword angle.',
        href: PAGE_SEO.btcOpenInterest.path,
      },
      {
        title: 'ETH options open interest',
        description: 'Use the narrower Ethereum options keyword page for more exact search intent.',
        href: PAGE_SEO.ethOptionsOpenInterest.path,
      },
      {
        title: 'ETH options dashboard',
        description: 'A dashboard-style entry page for Ethereum options search intent.',
        href: PAGE_SEO.ethOptionsDashboard.path,
      },
    ],
  },
  btcOptions: {
    badge: 'Bitcoin Options Keyword',
    title: 'BTC Options Open Interest Dashboard',
    intro:
      'Users searching for BTC options open interest usually want the options chain itself, not a generic derivatives total. This page answers that narrower intent and routes traders into the live Bitcoin options workflow.',
    summaryCards: [
      {
        label: 'Chain',
        description: 'Focus on Bitcoin options rows, not all-market derivative totals.',
      },
      {
        label: 'Strike',
        description: 'Read where BTC options open interest is clustered across active strikes.',
      },
      {
        label: 'Expiry',
        description: 'Separate front expiry pressure from farther-dated positioning.',
      },
    ],
    definitionTitle: 'What BTC options open interest means in practice',
    definitionParagraphs: [
      'BTC options open interest is most useful when it is read at chain level. A single total can tell you whether positioning is rising or falling, but it does not tell you where traders are actually concentrated.',
      'For most practical workflows, Bitcoin options users want to know three things: which strikes matter now, which expiry carries the active pressure, and whether the visible contracts are liquid enough to trade.',
    ],
    useCasesTitle: 'When this page is useful',
    useCases: [
      'Match the exact BTC options open interest search query with a dedicated page.',
      'Explain the difference between Bitcoin options structure and broad OI headlines.',
      'Route users from search into the live options page and feature set.',
      'Build a tighter internal link cluster around Bitcoin options intent.',
    ],
    signalsTitle: 'How to read BTC options structure',
    signals: [
      {
        title: 'Strike concentration',
        description:
          'If BTC options open interest is tightly packed near active strikes, those areas usually matter more than isolated far OTM totals.',
      },
      {
        title: 'Expiry focus',
        description:
          'Bitcoin options can trade very differently when front-expiry interest dominates compared with a more distributed curve.',
      },
      {
        title: 'Quote quality',
        description:
          'A useful options dashboard has to show not just OI but also whether the contracts in view are still meaningfully tradeable.',
      },
    ],
    screenshotTitle: 'A narrower Bitcoin options search entry',
    screenshotDescription:
      'This keyword page is meant to be specific. It explains BTC options open interest clearly, then moves the user into the live market workflow where the same structure can be inspected in detail.',
    faqs: [
      {
        question: 'What is the difference between BTC open interest and BTC options open interest?',
        answer:
          'BTC open interest can refer broadly to Bitcoin derivatives, including futures. BTC options open interest is narrower: it refers specifically to active Bitcoin options contracts and how they are distributed across strikes and expiries.',
      },
      {
        question: 'Why build a separate BTC options page?',
        answer:
          'Because the search intent is different. A user typing BTC options open interest is usually looking for options structure, not a broad market summary.',
      },
      {
        question: 'How should traders use the page?',
        answer:
          'As an entry point. The page explains the query in plain terms, then links into the live options workflow where the structure can be inspected directly.',
      },
    ],
    nextStepTitle: 'Move from keyword page to live workflow',
    nextStepDescription:
      'A good Bitcoin options landing page should not stop at definitions. It should move the user from the exact search term into the page where the market can actually be inspected.',
    primaryCtaLabel: 'Open live BTC workflow',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: 'Read BTC note',
    secondaryCtaHref: '/insights/how-to-read-btc-options-open-interest-before-expiry',
    relatedPages: [
      {
        title: 'BTC open interest',
        description: 'The broader Bitcoin open interest landing page.',
        href: PAGE_SEO.btcOpenInterest.path,
      },
      {
        title: 'Crypto open interest',
        description: 'The broader BTC plus ETH overview page.',
        href: PAGE_SEO.cryptoOpenInterest.path,
      },
      {
        title: 'Insights',
        description: 'Read practical notes on how BTC options structure is usually interpreted.',
        href: PAGE_SEO.insights.path,
      },
      {
        title: 'BTC options dashboard',
        description: 'A dashboard-style page for Bitcoin options search intent.',
        href: PAGE_SEO.btcOptionsDashboard.path,
      },
    ],
  },
  ethOptions: {
    badge: 'Ethereum Options Keyword',
    title: 'ETH Options Open Interest Dashboard',
    intro:
      'Users searching for ETH options open interest usually want an Ethereum options-specific page, not a generic market explainer. This route gives Google and users that narrower target while still feeding into the live ETH workflow.',
    summaryCards: [
      {
        label: 'Chain',
        description: 'Keep the focus on Ethereum options rows and active expiries.',
      },
      {
        label: 'Surface',
        description: 'Read ETH options open interest alongside skew and IV context.',
      },
      {
        label: 'Flow',
        description: 'Separate tradable chain structure from background noise.',
      },
    ],
    definitionTitle: 'What ETH options open interest means in practice',
    definitionParagraphs: [
      'ETH options open interest is a narrower query than general Ethereum derivatives OI. Traders searching it are usually looking for options structure by strike and expiry, not a single market-wide headline.',
      'That matters because Ethereum options can develop a different shape from Bitcoin. The useful read is usually where the positioning sits, how it lines up with current price, and whether the chain still looks active enough to matter.',
    ],
    useCasesTitle: 'When this page is useful',
    useCases: [
      'Match the exact ETH options open interest search query with a dedicated landing page.',
      'Explain how Ethereum options structure should be read at strike and expiry level.',
      'Route users into the live market workflow and related research notes.',
      'Strengthen the site topic cluster around ETH options search intent.',
    ],
    signalsTitle: 'How to read ETH options structure',
    signals: [
      {
        title: 'Strike distribution',
        description:
          'ETH options users often need to know whether interest is building around a narrow band of strikes or spread across a wider part of the chain.',
      },
      {
        title: 'Expiry mix',
        description:
          'If ETH options interest is concentrated in the front expiry, market behavior can look very different from a more balanced curve.',
      },
      {
        title: 'Vol context',
        description:
          'Ethereum options structure is easier to read when open interest is viewed together with implied volatility and quote quality.',
      },
    ],
    screenshotTitle: 'A narrower Ethereum options search entry',
    screenshotDescription:
      'This keyword page is meant to satisfy ETH-specific search intent directly, then hand the user into the same live workflow used across the wider platform.',
    faqs: [
      {
        question: 'What is the difference between ETH open interest and ETH options open interest?',
        answer:
          'ETH open interest can refer to Ethereum derivatives broadly. ETH options open interest is the narrower options-only version, where strike and expiry structure matter much more than a single total.',
      },
      {
        question: 'Why build a separate ETH options page?',
        answer:
          'Because the search intent is narrower and more specific. A dedicated page gives Google a clearer target and gives users a page that matches what they typed.',
      },
      {
        question: 'How should traders use the page?',
        answer:
          'As a focused entry point. It answers the query directly and then routes traders into the live options page where Ethereum structure can be inspected in detail.',
      },
    ],
    nextStepTitle: 'Move from ETH query to live market structure',
    nextStepDescription:
      'A useful Ethereum options page should match the exact query, explain the structure clearly, and then connect the user to the live workflow.',
    primaryCtaLabel: 'Open live ETH workflow',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: 'Read ETH note',
    secondaryCtaHref: '/insights/what-eth-open-interest-actually-tells-you',
    relatedPages: [
      {
        title: 'ETH open interest',
        description: 'The broader Ethereum open interest landing page.',
        href: PAGE_SEO.ethOpenInterest.path,
      },
      {
        title: 'Crypto open interest',
        description: 'The broader BTC plus ETH overview page.',
        href: PAGE_SEO.cryptoOpenInterest.path,
      },
      {
        title: 'Insights',
        description: 'Read practical notes on how ETH options structure is usually interpreted.',
        href: PAGE_SEO.insights.path,
      },
      {
        title: 'ETH options dashboard',
        description: 'A dashboard-style page for Ethereum options search intent.',
        href: PAGE_SEO.ethOptionsDashboard.path,
      },
    ],
  },
  cryptoAnalytics: {
    badge: 'Category Landing Page',
    title: 'Crypto Options Analytics Platform',
    intro:
      'Users searching for crypto options analytics are usually looking for more than a quote table. They want a platform that can connect open interest, volume, implied volatility, strike structure, and workflow context in one place.',
    summaryCards: [
      {
        label: 'OI',
        description: 'Track positioning by strike and expiry instead of relying on one headline total.',
      },
      {
        label: 'IV',
        description: 'Read implied volatility next to the same contracts and maturities.',
      },
      {
        label: 'Workflow',
        description: 'Move from market structure into features, pricing, and platform actions without leaving the site.',
      },
    ],
    definitionTitle: 'What users usually mean by crypto options analytics',
    definitionParagraphs: [
      'The phrase crypto options analytics usually implies a workflow, not a single metric. Traders using that query are normally looking for a place where open interest, volume, implied volatility, and the live chain can be read together.',
      'That is why this page exists alongside the narrower open-interest pages. It addresses broader category intent while still routing users into the live options market page and product stack.',
    ],
    useCasesTitle: 'What this category page should do',
    useCases: [
      'Match broader category searches such as crypto options analytics.',
      'Explain how the platform connects chain data, OI, IV, and liquidity context.',
      'Route category traffic into the live market page and feature pages.',
      'Support the wider SEO cluster around crypto options workflows.',
    ],
    signalsTitle: 'What the platform needs to show',
    signals: [
      {
        title: 'Structure first',
        description:
          'A useful analytics page should show where the market is concentrated by strike and expiry before it asks the user to interpret anything else.',
      },
      {
        title: 'Context second',
        description:
          'Open interest becomes more useful when it is paired with volume, IV, and visible quote quality for the same part of the chain.',
      },
      {
        title: 'Workflow third',
        description:
          'A marketing page should not stop at explanation. It should lead into the actual product flow where users can inspect the market directly.',
      },
    ],
    screenshotTitle: 'A broader options analytics entry point',
    screenshotDescription:
      'This category page is built for broader discovery. It explains what crypto options analytics should look like, then hands the visitor into the live market workflow.',
    faqs: [
      {
        question: 'What is crypto options analytics?',
        answer:
          'It usually refers to tools that help traders interpret options structure using open interest, volume, implied volatility, expiry distribution, and strike-level context.',
      },
      {
        question: 'Why not just use a basic options table?',
        answer:
          'A basic table shows quotes, but it often does not frame the surrounding structure clearly. Most traders need more context to understand where the market is concentrated and which contracts are worth attention.',
      },
      {
        question: 'How does OIOption fit this category?',
        answer:
          'OIOption positions itself as a workflow-oriented analytics platform. The goal is to connect market structure, signal context, and the product funnel in one place.',
      },
    ],
    nextStepTitle: 'Move from category search to platform workflow',
    nextStepDescription:
      'A broad category page should help the site rank for general crypto options analytics intent, then move users into the live market and feature pages.',
    primaryCtaLabel: 'Open analytics workflow',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: 'Explore features',
    secondaryCtaHref: '/features',
    relatedPages: [
      {
        title: 'Crypto open interest',
        description: 'A narrower page focused on open interest as the main concept.',
        href: PAGE_SEO.cryptoOpenInterest.path,
      },
      {
        title: 'BTC options dashboard',
        description: 'A Bitcoin dashboard page aimed at dashboard-style search intent.',
        href: PAGE_SEO.btcOptionsDashboard.path,
      },
      {
        title: 'ETH options dashboard',
        description: 'An Ethereum dashboard page aimed at dashboard-style search intent.',
        href: PAGE_SEO.ethOptionsDashboard.path,
      },
      {
        title: 'Options skew analysis',
        description: 'A focused page for users trying to interpret skew rather than OI alone.',
        href: PAGE_SEO.optionsSkewAnalysis.path,
      },
    ],
  },
  btcDashboard: {
    badge: 'Bitcoin Dashboard Keyword',
    title: 'BTC Options Dashboard',
    intro:
      'People searching for a BTC options dashboard usually want a fast way to inspect Bitcoin options structure, not a long abstract explanation. This page is built to match that intent and route the user into the live market view.',
    summaryCards: [
      {
        label: 'BTC',
        description: 'Keep the focus on Bitcoin options structure and nearby strikes.',
      },
      {
        label: 'Rows',
        description: 'Use visible chain rows and expiry filters as the first read.',
      },
      {
        label: 'Context',
        description: 'Layer OI, IV, and liquidity around the same contracts.',
      },
    ],
    definitionTitle: 'What a BTC options dashboard should actually show',
    definitionParagraphs: [
      'A useful BTC options dashboard should do more than list contracts. Traders usually expect a clean read on active strikes, open interest concentration, expiry selection, and whether the visible rows still look live enough to matter.',
      'That expectation is closer to workflow than to static data. The value of the page is to make Bitcoin options structure legible quickly, then hand the user into deeper product pages if needed.',
    ],
    useCasesTitle: 'Why this dashboard page exists',
    useCases: [
      'Match the BTC options dashboard query directly.',
      'Explain what dashboard-style users normally expect to see.',
      'Push search traffic into the live market page instead of leaving it at a definition.',
      'Expand the Bitcoin options topic cluster beyond open-interest-only pages.',
    ],
    signalsTitle: 'How dashboard users usually read the page',
    signals: [
      {
        title: 'Price-adjacent strikes',
        description:
          'Dashboard users usually care first about strikes near the active market, not about the entire chain at once.',
      },
      {
        title: 'Expiry filters',
        description:
          'A BTC options dashboard needs to make front-expiry versus farther-dated structure readable at a glance.',
      },
      {
        title: 'Decision context',
        description:
          'A useful dashboard gives context around the chain instead of forcing the user to jump into separate tools for every question.',
      },
    ],
    screenshotTitle: 'A dashboard-style Bitcoin market entry',
    screenshotDescription:
      'This page uses the dashboard keyword to give Bitcoin options users a clearer search entry into the same live market workflow and broader platform.',
    faqs: [
      {
        question: 'What should a BTC options dashboard include?',
        answer:
          'At minimum, traders usually want strike visibility, expiry selection, open interest context, quote quality, and enough surrounding information to understand whether the visible part of the chain matters now.',
      },
      {
        question: 'Why build a separate dashboard page?',
        answer:
          'Because dashboard search intent is slightly different from analytics or open-interest intent. The user often wants a practical entry point into a live interface.',
      },
      {
        question: 'How does this relate to the BTC open interest page?',
        answer:
          'The BTC open interest page leans harder into structure and positioning. The dashboard page leans harder into the practical interface and workflow angle.',
      },
    ],
    nextStepTitle: 'Use dashboard intent as a search entrance',
    nextStepDescription:
      'A Bitcoin dashboard page should satisfy the query quickly, then move the user into the live market page where the dashboard behavior actually happens.',
    primaryCtaLabel: 'Open BTC dashboard workflow',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: 'Read BTC open interest',
    secondaryCtaHref: PAGE_SEO.btcOpenInterest.path,
    relatedPages: [
      {
        title: 'BTC open interest',
        description: 'The Bitcoin positioning page.',
        href: PAGE_SEO.btcOpenInterest.path,
      },
      {
        title: 'BTC options open interest',
        description: 'The narrower options-only Bitcoin keyword page.',
        href: PAGE_SEO.btcOptionsOpenInterest.path,
      },
      {
        title: 'Crypto options analytics',
        description: 'The broader category page for analytics intent.',
        href: PAGE_SEO.cryptoOptionsAnalytics.path,
      },
      {
        title: 'BTC IV surface',
        description: 'A volatility-surface page built around Bitcoin term structure and wing shape.',
        href: PAGE_SEO.btcIvSurface.path,
      },
    ],
  },
  ethDashboard: {
    badge: 'Ethereum Dashboard Keyword',
    title: 'ETH Options Dashboard',
    intro:
      'People searching for an ETH options dashboard usually want a practical Ethereum options interface, not a broad category page. This route gives that intent a direct landing spot and hands the visitor into the live ETH workflow.',
    summaryCards: [
      {
        label: 'ETH',
        description: 'Focus the search entry around Ethereum options structure.',
      },
      {
        label: 'Surface',
        description: 'Keep strike and expiry context visible alongside IV.',
      },
      {
        label: 'Flow',
        description: 'Turn dashboard intent into live product discovery.',
      },
    ],
    definitionTitle: 'What an ETH options dashboard should actually show',
    definitionParagraphs: [
      'An ETH options dashboard should make Ethereum structure readable without making the user dig through every contract manually. Traders usually want active strikes, expiry filters, open interest, IV context, and a clear sense of what part of the chain deserves attention.',
      'That makes the dashboard keyword useful for SEO. It captures a more interface-oriented query than a pure open-interest page, while still fitting the same product funnel.',
    ],
    useCasesTitle: 'Why this dashboard page exists',
    useCases: [
      'Match ETH options dashboard intent directly.',
      'Explain what a useful Ethereum dashboard should surface.',
      'Push users from search into the live market page and related feature pages.',
      'Broaden the Ethereum options keyword cluster beyond open-interest terms alone.',
    ],
    signalsTitle: 'How dashboard users usually read the page',
    signals: [
      {
        title: 'Current chain focus',
        description:
          'Most users want to start with the active part of the Ethereum chain, not an undifferentiated full dump of contracts.',
      },
      {
        title: 'Expiry clarity',
        description:
          'An ETH options dashboard should make it easy to compare near-dated and farther-dated positioning without hiding the relevant rows.',
      },
      {
        title: 'Volatility context',
        description:
          'Ethereum options users often need IV context close to the same strikes and maturities they are already inspecting.',
      },
    ],
    screenshotTitle: 'A dashboard-style Ethereum market entry',
    screenshotDescription:
      'This page uses the dashboard query to pull Ethereum search traffic into the same live market workflow, with a clearer explanation of what dashboard users usually want.',
    faqs: [
      {
        question: 'What should an ETH options dashboard include?',
        answer:
          'Most traders want strike visibility, expiry filters, open interest, volatility context, and enough live-chain information to judge whether the visible contracts matter right now.',
      },
      {
        question: 'Why build a separate ETH dashboard page?',
        answer:
          'Because dashboard search intent is more interface-oriented than analytics or open-interest intent. The page should therefore feel closer to a live product entry.',
      },
      {
        question: 'How does this differ from the ETH open interest page?',
        answer:
          'The ETH open interest page leans into positioning structure. The dashboard page leans into how the user approaches the interface and reads the chain in practice.',
      },
    ],
    nextStepTitle: 'Use dashboard intent as an Ethereum entry point',
    nextStepDescription:
      'A dashboard page should answer the query directly and then move the visitor into the live ETH workflow where the same structure can be inspected in detail.',
    primaryCtaLabel: 'Open ETH dashboard workflow',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: 'Read ETH open interest',
    secondaryCtaHref: PAGE_SEO.ethOpenInterest.path,
    relatedPages: [
      {
        title: 'ETH open interest',
        description: 'The Ethereum positioning page.',
        href: PAGE_SEO.ethOpenInterest.path,
      },
      {
        title: 'ETH options open interest',
        description: 'The narrower options-only Ethereum keyword page.',
        href: PAGE_SEO.ethOptionsOpenInterest.path,
      },
      {
        title: 'Crypto options analytics',
        description: 'The broader category page for analytics intent.',
        href: PAGE_SEO.cryptoOptionsAnalytics.path,
      },
      {
        title: 'ETH IV surface',
        description: 'A volatility-surface page focused on Ethereum skew and expiry shape.',
        href: PAGE_SEO.ethIvSurface.path,
      },
    ],
  },
  btcIvSurface: {
    badge: 'Bitcoin Volatility Surface',
    title: 'BTC IV Surface for Bitcoin Options',
    intro:
      'Traders searching for a BTC IV surface usually want more than a single ATM volatility print. They want to see how implied volatility is shaped across strikes and expiries, and whether that shape still lines up with the live Bitcoin options chain.',
    summaryCards: [
      {
        label: 'Surface',
        description: 'Read IV across strikes and expiries instead of relying on one headline number.',
      },
      {
        label: 'Term',
        description: 'Compare front-end event pricing with farther-dated volatility structure.',
      },
      {
        label: 'Skew',
        description: 'Check whether downside or upside wings are carrying the richer premium.',
      },
    ],
    definitionTitle: 'How to read a BTC IV surface',
    definitionParagraphs: [
      'A BTC IV surface shows how implied volatility changes across both strike and expiry. That matters because Bitcoin options rarely trade on a flat line. Short-dated event risk, deep OTM wings, and shifts in dealer positioning all leave a visible shape on the surface.',
      'For practical trading, the surface is most useful when it is tied back to live chain rows. A nice-looking surface alone is not enough if the contracts behind it are stale, thin, or disconnected from where open interest is actually sitting.',
    ],
    useCasesTitle: 'Where a BTC IV surface helps',
    useCases: [
      'Check whether near-dated BTC volatility is bid into a known event.',
      'Compare ATM levels with put and call wings instead of reading IV as one number.',
      'Use surface shape together with open interest to see whether the market is leaning in one direction.',
      'Move from a volatility read into the live Bitcoin chain without changing tools.',
    ],
    signalsTitle: 'What usually matters on the surface',
    signals: [
      {
        title: 'Term structure first',
        description:
          'Start by separating front-expiry pricing from the rest of the curve. A steep front end often says more about current positioning than a single spot IV quote.',
      },
      {
        title: 'Wing shape second',
        description:
          'The distance between downside puts, ATM strikes, and upside calls helps show whether the market is paying more for protection or upside convexity.',
      },
      {
        title: 'Chain quality third',
        description:
          'Surface analysis is stronger when you can cross-check the same expiries and strikes against visible quotes, open interest, and current chain activity.',
      },
    ],
    screenshotTitle: 'Use the live market page as a BTC IV surface workflow',
    screenshotDescription:
      'The OIOption interface keeps strike, expiry, IV, and positioning close together, which makes the BTC IV surface easier to interpret in context rather than as a detached chart.',
    faqs: [
      {
        question: 'What is a BTC IV surface?',
        answer:
          'It is the implied volatility surface for Bitcoin options, showing how IV changes across strike and expiry instead of only at one maturity or one reference strike.',
      },
      {
        question: 'Why is a BTC IV surface better than a single ATM IV number?',
        answer:
          'A single ATM number hides term structure and wing pricing. The surface shows whether the market is steep, flat, bid for downside protection, or rich in a specific expiry bucket.',
      },
      {
        question: 'How does OIOption help with BTC IV surface analysis?',
        answer:
          'It puts IV next to strike rows, expiries, and open interest so the volatility surface can be read against the actual chain structure traders care about.',
      },
    ],
    nextStepTitle: 'Use surface search intent to bring in Bitcoin options traffic',
    nextStepDescription:
      'The BTC IV surface page should answer the query clearly, then hand the visitor into the live market page where surface shape, skew, and chain rows can be checked together.',
    primaryCtaLabel: 'Open BTC surface workflow',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: 'Read BTC dashboard',
    secondaryCtaHref: PAGE_SEO.btcOptionsDashboard.path,
    relatedPages: [
      {
        title: 'BTC options dashboard',
        description: 'The Bitcoin dashboard entry page for interface-oriented search intent.',
        href: PAGE_SEO.btcOptionsDashboard.path,
      },
      {
        title: 'BTC open interest',
        description: 'The positioning page focused on where Bitcoin contracts are concentrated.',
        href: PAGE_SEO.btcOpenInterest.path,
      },
      {
        title: 'Crypto options analytics',
        description: 'The broader analytics category page.',
        href: PAGE_SEO.cryptoOptionsAnalytics.path,
      },
      {
        title: 'Options skew analysis',
        description: 'A related page focused on how wing pricing and directional bias should be read.',
        href: PAGE_SEO.optionsSkewAnalysis.path,
      },
    ],
  },
  ethIvSurface: {
    badge: 'Ethereum Volatility Surface',
    title: 'ETH IV Surface for Ethereum Options',
    intro:
      'The ETH IV surface is often read differently from BTC because Ethereum can carry its own skew, term structure, and relative-event pricing. This page gives that query a direct landing page and ties it back to the live ETH chain.',
    summaryCards: [
      {
        label: 'ETH',
        description: 'Focus on Ethereum expiries and strike clusters instead of a generic vol screen.',
      },
      {
        label: 'Shape',
        description: 'Read how IV bends across the curve and how that differs from a flat quote view.',
      },
      {
        label: 'Context',
        description: 'Cross-check surface moves against liquidity, OI, and the active chain.',
      },
    ],
    definitionTitle: 'Why the ETH IV surface deserves its own page',
    definitionParagraphs: [
      'Ethereum options can develop a different surface shape from Bitcoin. Traders often watch ETH for how quickly front expiries reprice, how wings behave around catalysts, and whether skew is moving with or against broader crypto positioning.',
      'That makes the keyword worth isolating. A separate page helps search engines understand the site covers ETH-specific volatility structure, and it gives users a cleaner path into the product section where the same expiries and strikes can be inspected directly.',
    ],
    useCasesTitle: 'Practical ETH surface use cases',
    useCases: [
      'Compare front-end ETH volatility against the back end of the curve.',
      'Check whether skew is shifting alongside changes in the active Ethereum chain.',
      'Use surface shape to frame where options look relatively rich or cheap by strike.',
      'Route ETH-specific search intent into the broader analytics workflow.',
    ],
    signalsTitle: 'How traders usually read the ETH surface',
    signals: [
      {
        title: 'Expiry bends',
        description:
          'Watch whether short-dated ETH IV is lifting faster than the rest of the curve or whether the entire surface is repricing together.',
      },
      {
        title: 'Skew profile',
        description:
          'ETH often needs a closer read on relative put and call pricing, especially when the market is rotating between directional trades and event-driven setups.',
      },
      {
        title: 'Execution reality',
        description:
          'The surface becomes more useful when it can be checked against live quotes and visible chain activity, not just a detached model view.',
      },
    ],
    screenshotTitle: 'Use the market page as an ETH IV surface monitor',
    screenshotDescription:
      'The current marketing-site flow already points into a live options page where traders can keep ETH strike, expiry, IV, and positioning in one read instead of bouncing between separate tools.',
    faqs: [
      {
        question: 'What is an ETH IV surface?',
        answer:
          'It is the implied volatility surface for Ethereum options, showing how IV changes by strike and maturity rather than at one isolated point.',
      },
      {
        question: 'Why separate ETH IV surface from BTC IV surface?',
        answer:
          'Because Ethereum options can trade with different skew and curve behavior from Bitcoin. A separate page matches that search intent and gives users a cleaner ETH-specific entry.',
      },
      {
        question: 'How does OIOption help with ETH volatility analysis?',
        answer:
          'It keeps IV, strikes, expiries, and chain context together so traders can read the ETH surface against the contracts that are actually active.',
      },
    ],
    nextStepTitle: 'Use ETH surface searches to widen Ethereum discovery',
    nextStepDescription:
      'This page is meant to rank for ETH IV surface intent and then move users into the product flow where surface shape, skew, and tradable rows can be checked together.',
    primaryCtaLabel: 'Open ETH surface workflow',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: 'Read ETH dashboard',
    secondaryCtaHref: PAGE_SEO.ethOptionsDashboard.path,
    relatedPages: [
      {
        title: 'ETH options dashboard',
        description: 'The Ethereum dashboard page for interface-first search intent.',
        href: PAGE_SEO.ethOptionsDashboard.path,
      },
      {
        title: 'ETH open interest',
        description: 'The Ethereum positioning page focused on strike and expiry concentration.',
        href: PAGE_SEO.ethOpenInterest.path,
      },
      {
        title: 'Crypto options analytics',
        description: 'The broader analytics page connecting OI, IV, and liquidity context.',
        href: PAGE_SEO.cryptoOptionsAnalytics.path,
      },
      {
        title: 'Options skew analysis',
        description: 'A related page focused on interpreting directional wing pricing.',
        href: PAGE_SEO.optionsSkewAnalysis.path,
      },
    ],
  },
  optionsSkewAnalysis: {
    badge: 'Volatility Structure',
    title: 'Options Skew Analysis for Crypto Options',
    intro:
      'Options skew analysis is usually about one question: where is the market paying up? Traders use skew to compare downside puts against upside calls, and to see whether that pricing lines up with the rest of the surface, the chain, and visible positioning.',
    summaryCards: [
      {
        label: 'Skew',
        description: 'Compare relative pricing across put wings, ATM strikes, and call wings.',
      },
      {
        label: 'Surface',
        description: 'Use skew as one slice of the broader IV surface instead of a standalone metric.',
      },
      {
        label: 'Positioning',
        description: 'Cross-check skew moves against OI, flow, and contract activity.',
      },
    ],
    definitionTitle: 'What options skew analysis actually tells you',
    definitionParagraphs: [
      'Skew analysis looks at how implied volatility differs across strikes. In practice, traders often use it to judge whether downside protection is expensive, whether upside calls are being chased, or whether the curve is flattening back toward neutral.',
      'That read becomes more useful when it is not isolated from the rest of the book. A skew move matters more when it happens alongside changes in open interest, volume, and visible chain behavior in the same expiries.',
    ],
    useCasesTitle: 'How skew analysis gets used',
    useCases: [
      'Check whether downside puts are trading richer than upside calls.',
      'Compare skew across BTC and ETH instead of assuming both surfaces behave the same way.',
      'Use skew changes together with OI and volume to spot where demand is actually building.',
      'Move from a skew read into the live chain where the relevant strikes can be checked directly.',
    ],
    signalsTitle: 'How to keep skew analysis practical',
    signals: [
      {
        title: 'Read the wings, not just the label',
        description:
          'A skew headline means very little without knowing which strikes are driving it and whether the move is concentrated in one expiry or visible across the curve.',
      },
      {
        title: 'Check surface context',
        description:
          'Skew sits inside the IV surface. A change in skew may reflect a broader vol repricing, a local wing bid, or a temporary distortion in one part of the chain.',
      },
      {
        title: 'Cross-check with positioning',
        description:
          'Skew is easier to trust when the same strikes and maturities also show meaningful open interest, volume, or repeatable contract activity.',
      },
    ],
    screenshotTitle: 'A workflow for reading skew inside the live chain',
    screenshotDescription:
      'OIOption keeps strikes, expiries, IV, and positioning in the same view, which makes skew analysis more grounded than reading it as a detached statistic.',
    faqs: [
      {
        question: 'What is options skew analysis?',
        answer:
          'It is the process of comparing implied volatility across strikes to understand whether puts or calls are relatively expensive and how that pricing changes across expiries.',
      },
      {
        question: 'Why does skew matter in crypto options?',
        answer:
          'Skew can show where the market is paying for protection or upside exposure. It is often one of the fastest ways to see directional demand that is not obvious from spot price alone.',
      },
      {
        question: 'How should skew be used with open interest?',
        answer:
          'Open interest shows where contracts are sitting, while skew shows how those strikes are priced. Reading both together gives a cleaner picture than using either one by itself.',
      },
    ],
    nextStepTitle: 'Turn skew searches into deeper product discovery',
    nextStepDescription:
      'A skew page should not stop at a definition. It should lead users into the live market workflow where surface shape, strike rows, and positioning can be compared in one place.',
    primaryCtaLabel: 'Open skew workflow',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: 'Explore analytics',
    secondaryCtaHref: PAGE_SEO.cryptoOptionsAnalytics.path,
    relatedPages: [
      {
        title: 'BTC IV surface',
        description: 'A Bitcoin-focused page for term structure and surface shape.',
        href: PAGE_SEO.btcIvSurface.path,
      },
      {
        title: 'ETH IV surface',
        description: 'An Ethereum-focused page for volatility shape and skew behavior.',
        href: PAGE_SEO.ethIvSurface.path,
      },
      {
        title: 'BTC options dashboard',
        description: 'A Bitcoin entry page for users who want the live interface angle.',
        href: PAGE_SEO.btcOptionsDashboard.path,
      },
      {
        title: 'ETH options dashboard',
        description: 'An Ethereum entry page for users who want the live interface angle.',
        href: PAGE_SEO.ethOptionsDashboard.path,
      },
    ],
  },
}

export interface OpenInterestLandingUiCopy {
  heroPrimary: string
  heroSecondary: string
  definitionLabel: string
  useCasesLabel: string
  platformViewLabel: string
  screenshotLabel: string
  livePageLink: string
  faqLabel: string
  commonQuestionsTitle: string
  relatedPagesLabel: string
  relatedPagesTitle: string
  nextStepLabel: string
}

const OPEN_INTEREST_LANDING_UI: Record<Locale, OpenInterestLandingUiCopy> = {
  en: {
    heroPrimary: 'Open live market page',
    heroSecondary: 'View plans',
    definitionLabel: 'Definition',
    useCasesLabel: 'Use Cases',
    platformViewLabel: 'Platform View',
    screenshotLabel: 'Screenshot',
    livePageLink: 'Go to the live options page',
    faqLabel: 'FAQ',
    commonQuestionsTitle: 'Common questions',
    relatedPagesLabel: 'Related Pages',
    relatedPagesTitle: 'Keep the topic cluster connected',
    nextStepLabel: 'Next Step',
  },
  zh: {
    heroPrimary: '打开实时市场页',
    heroSecondary: '查看方案',
    definitionLabel: '定义',
    useCasesLabel: '使用场景',
    platformViewLabel: '页面视角',
    screenshotLabel: '页面截图',
    livePageLink: '进入实时期权页面',
    faqLabel: '常见问题',
    commonQuestionsTitle: '常见问题',
    relatedPagesLabel: '相关页面',
    relatedPagesTitle: '让主题集群保持连通',
    nextStepLabel: '下一步',
  },
  es: {
    heroPrimary: 'Abrir mercado en vivo',
    heroSecondary: 'Ver planes',
    definitionLabel: 'Definicion',
    useCasesLabel: 'Casos de uso',
    platformViewLabel: 'Vista de plataforma',
    screenshotLabel: 'Captura',
    livePageLink: 'Ir a la pagina de opciones en vivo',
    faqLabel: 'FAQ',
    commonQuestionsTitle: 'Preguntas comunes',
    relatedPagesLabel: 'Paginas relacionadas',
    relatedPagesTitle: 'Mantener conectado el cluster tematico',
    nextStepLabel: 'Siguiente paso',
  },
  fr: {
    heroPrimary: 'Ouvrir le marche live',
    heroSecondary: 'Voir les plans',
    definitionLabel: 'Definition',
    useCasesLabel: "Cas d'usage",
    platformViewLabel: 'Vue plateforme',
    screenshotLabel: 'Capture',
    livePageLink: 'Aller a la page options live',
    faqLabel: 'FAQ',
    commonQuestionsTitle: 'Questions frequentes',
    relatedPagesLabel: 'Pages liees',
    relatedPagesTitle: 'Garder le cluster relie',
    nextStepLabel: 'Prochaine etape',
  },
  ja: {
    heroPrimary: 'ライブ市場を見る',
    heroSecondary: 'プランを見る',
    definitionLabel: '定義',
    useCasesLabel: '利用シーン',
    platformViewLabel: 'プラットフォーム視点',
    screenshotLabel: '画面イメージ',
    livePageLink: 'ライブオプションページへ',
    faqLabel: 'FAQ',
    commonQuestionsTitle: 'よくある質問',
    relatedPagesLabel: '関連ページ',
    relatedPagesTitle: 'トピッククラスターをつなぐ',
    nextStepLabel: '次の一手',
  },
  ko: {
    heroPrimary: '실시간 시장 열기',
    heroSecondary: '플랜 보기',
    definitionLabel: '정의',
    useCasesLabel: '사용 장면',
    platformViewLabel: '플랫폼 시각',
    screenshotLabel: '스크린샷',
    livePageLink: '실시간 옵션 페이지로 이동',
    faqLabel: 'FAQ',
    commonQuestionsTitle: '자주 묻는 질문',
    relatedPagesLabel: '관련 페이지',
    relatedPagesTitle: '토픽 클러스터 연결 유지',
    nextStepLabel: '다음 단계',
  },
  pt: {
    heroPrimary: 'Abrir mercado ao vivo',
    heroSecondary: 'Ver planos',
    definitionLabel: 'Definicao',
    useCasesLabel: 'Casos de uso',
    platformViewLabel: 'Visao da plataforma',
    screenshotLabel: 'Captura',
    livePageLink: 'Ir para a pagina de opcoes ao vivo',
    faqLabel: 'FAQ',
    commonQuestionsTitle: 'Perguntas comuns',
    relatedPagesLabel: 'Paginas relacionadas',
    relatedPagesTitle: 'Manter o cluster conectado',
    nextStepLabel: 'Proximo passo',
  },
  ru: {
    heroPrimary: 'Открыть live market',
    heroSecondary: 'Посмотреть планы',
    definitionLabel: 'Определение',
    useCasesLabel: 'Сценарии',
    platformViewLabel: 'Взгляд платформы',
    screenshotLabel: 'Скриншот',
    livePageLink: 'Перейти на live options page',
    faqLabel: 'FAQ',
    commonQuestionsTitle: 'Частые вопросы',
    relatedPagesLabel: 'Связанные страницы',
    relatedPagesTitle: 'Держать кластер связанным',
    nextStepLabel: 'Следующий шаг',
  },
}

const OPEN_INTEREST_PAGES_ZH: Partial<Record<OpenInterestLandingPageKey, OpenInterestLandingPageData>> = {
  crypto: {
    badge: '搜索落地页',
    title: 'BTC 与 ETH 期权综合持仓页面',
    intro: 'OIOption 把加密期权持仓拆到 strike、expiry 和可交易行的层级，让用户不是只看一个总数，而是直接看到结构本身。',
    summaryCards: [
      { label: 'BTC', description: '看近月与全链路仓位分布。' },
      { label: 'ETH', description: '比较不同到期和行权价上的持仓形状。' },
      { label: 'Desk', description: '从结构判断直接进入产品工作流。' },
    ],
    definitionTitle: '什么是 crypto open interest',
    definitionParagraphs: [
      '在期权市场里，open interest 只有拆到行权价和到期结构之后才真正有用。用户关心的不只是总量，而是仓位是否堆在价格附近、是否集中在前端到期，以及这些合约是否仍然有活跃报价。',
    ],
    useCasesTitle: '用户通常会怎么用',
    useCases: [
      '在一个页面里同时看 BTC 和 ETH 的期权持仓。',
      '用行权价和到期结构判断市场压力位置。',
      '在看完结构后直接进入实时市场页和产品页。',
    ],
    signalsTitle: '页面上最值得看的信号',
    signals: [
      { title: 'Strike 分布', description: '先看仓位是否集中在当前价格带附近。' },
      { title: 'Expiry 结构', description: '比较近月压力和远月库存的区别。' },
      { title: '执行上下文', description: '把 OI、IV、成交量和活跃报价放在一起读。' },
    ],
    screenshotTitle: '一眼看懂结构，而不是只看总数',
    screenshotDescription: '市场页把到期切换、strike 分布、IV 和可交易行放到同一个视图里，更适合真正的 desk 工作流。',
    faqs: [
      { question: '为什么不能只看总 OI？', answer: '因为总量看不到仓位实际堆在哪里。真正有意义的是现价附近的 strike 和前端到期。' },
      { question: '这个页面和普通行情表有什么区别？', answer: '它不是单纯列报价，而是把持仓结构和执行相关信息放在同一流程里。' },
      { question: '这个入口适合谁？', answer: '适合先从结构判断，再进入实时链路和产品功能的期权用户。' },
    ],
    nextStepTitle: '先理解结构，再决定是否进入产品',
    nextStepDescription: '如果用户是从 crypto open interest 搜索进来，这个页面应该先把概念讲清楚，再把访问导向实时市场、功能和定价。',
    primaryCtaLabel: '查看实时市场',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: '浏览功能',
    secondaryCtaHref: '/features',
    relatedPages: [
      { title: 'BTC 持仓页面', description: '聚焦比特币期权持仓和到期结构。', href: PAGE_SEO.btcOpenInterest.path },
      { title: 'ETH 持仓页面', description: '聚焦以太坊期权持仓和流动性结构。', href: PAGE_SEO.ethOpenInterest.path },
      { title: '期权分析页', description: '面向更广泛的 crypto options analytics 搜索意图。', href: PAGE_SEO.cryptoOptionsAnalytics.path },
    ],
  },
  btc: {
    badge: '比特币期权',
    title: 'BTC 期权持仓分析页面',
    intro: '这页专门服务搜 BTC open interest 的用户，重点是把比特币期权仓位、关键 strike、到期压力和可交易链路放在同一视图里。',
    summaryCards: [
      { label: 'BTC', description: '观察关键价格带附近的持仓密度。' },
      { label: 'Expiry', description: '比较前端和远端到期结构。' },
      { label: 'Flow', description: '把 OI 与成交和 IV 一起读。' },
    ],
    definitionTitle: '如何读 BTC open interest',
    definitionParagraphs: ['真正有意义的 BTC OI 不是总量，而是仓位落在什么 strike、什么到期，以及这些行是否仍然活跃。'],
    useCasesTitle: '典型使用场景',
    useCases: ['看价格附近有没有明显的大仓位。', '判断压力是集中在近月还是更远期限。', '在读完结构后直接进入实时市场页。'],
    signalsTitle: '页面上最关键的三件事',
    signals: [
      { title: '关键 strike', description: '先看心理整数位和现价附近是否有明显堆积。' },
      { title: '前端压力', description: '近月过于拥挤时，市场行为会和远月分散时不同。' },
      { title: '可交易性', description: '只有报价和成交还活着，这个结构才更有执行价值。' },
    ],
    screenshotTitle: '围绕 BTC 工作流的持仓入口',
    screenshotDescription: '用户可以在同一屏里保持比特币标签、到期切换、strike 行和 IV/成交上下文，不需要反复跳页。',
    faqs: [
      { question: 'BTC open interest 最该先看什么？', answer: '先看现价附近的 strike 分布，再看这些仓位压在哪个到期。' },
      { question: '为什么要把 IV 和成交一起看？', answer: '因为 OI 只说明仓位在，不说明这些仓位今天是否仍然在被积极交易。' },
      { question: '这页适合哪类搜索意图？', answer: '适合想直接看比特币期权结构，而不是看泛化衍生品总量的用户。' },
    ],
    nextStepTitle: '把 BTC 搜索流量导向实时链路',
    nextStepDescription: '搜索 BTC open interest 的用户通常希望快速看到结构，因此页面要直接把他们导向可操作的市场视图。',
    primaryCtaLabel: '打开 BTC 市场页',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: '查看定价',
    secondaryCtaHref: '/features',
    relatedPages: [
      { title: '综合持仓页', description: '回到 BTC + ETH 的总览入口。', href: PAGE_SEO.cryptoOpenInterest.path },
      { title: 'BTC 期权持仓页', description: '更贴近关键词本身的 Bitcoin options 页面。', href: PAGE_SEO.btcOptionsOpenInterest.path },
      { title: 'BTC 仪表盘页', description: '更偏向 dashboard 搜索意图的入口。', href: PAGE_SEO.btcOptionsDashboard.path },
    ],
  },
  eth: {
    badge: '以太坊期权',
    title: 'ETH 期权持仓分析页面',
    intro: '这页面向搜索 ETH open interest 的用户，重点是把以太坊期权仓位、expiry 结构、skew/IV 背景和活跃链路放在一起。',
    summaryCards: [
      { label: 'ETH', description: '观察现价附近和远端 strike 的仓位。' },
      { label: 'Skew', description: '把 OI 放到 ETH 自己的波动率结构里看。' },
      { label: 'Context', description: '用更完整的 desk 视图读结构。' },
    ],
    definitionTitle: '如何读 ETH open interest',
    definitionParagraphs: ['ETH 的期权结构往往和 BTC 不同，因此更需要在 strike、expiry 和 IV 背景里一起读，而不是只看单一总量。'],
    useCasesTitle: '典型使用场景',
    useCases: ['判断 ETH 仓位是否堆在活跃价格带。', '确认真正承压的是前端还是更远期限。', '把持仓和波动率结构放到同一工作流里。'],
    signalsTitle: '页面上最关键的三件事',
    signals: [
      { title: 'Strike 位置', description: '仓位靠近现价时，结构意义通常更直接。' },
      { title: '到期分布', description: '前端和远端分布差异往往决定短期与中期节奏。' },
      { title: '报价状态', description: '先确认可见行仍然有成交和有效报价。' },
    ],
    screenshotTitle: '围绕 ETH 工作流的持仓入口',
    screenshotDescription: '用户可以围绕 Ethereum 选项卡、到期切换和活跃链路阅读结构，不用把持仓和波动率拆开看。',
    faqs: [
      { question: 'ETH OI 和 BTC OI 的读法一样吗？', answer: '不完全一样。ETH 更容易受到自身 skew、前端事件和到期分布变化的影响。' },
      { question: '为什么 ETH 页面要单独做？', answer: '因为 Google 和用户都需要一个更准确匹配 ETH 搜索意图的入口。' },
      { question: '这页最适合什么用户？', answer: '适合先看 ETH 期权结构，再决定是否继续看实时市场和产品功能的用户。' },
    ],
    nextStepTitle: '把 ETH 搜索意图引到产品工作流',
    nextStepDescription: 'ETH 搜索流量通常更关心结构和波动率背景，因此页面应该直接把这些核心信息展示出来。',
    primaryCtaLabel: '打开 ETH 市场页',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: '浏览功能',
    secondaryCtaHref: '/features',
    relatedPages: [
      { title: '综合持仓页', description: '回到 BTC + ETH 的总览入口。', href: PAGE_SEO.cryptoOpenInterest.path },
      { title: 'ETH 期权持仓页', description: '更贴近 Ethereum options 关键词本身。', href: PAGE_SEO.ethOptionsOpenInterest.path },
      { title: 'ETH 仪表盘页', description: '偏向 dashboard 搜索意图的入口。', href: PAGE_SEO.ethOptionsDashboard.path },
    ],
  },
  btcOptions: {
    badge: '比特币期权关键词',
    title: 'BTC Options Open Interest 页面',
    intro: '搜 BTC options open interest 的用户通常想直接看期权链本身，因此页面重点是 strike、expiry、OI 和可交易上下文。',
    summaryCards: [
      { label: 'Chain', description: '聚焦 Bitcoin options 链而不是泛化指标。' },
      { label: 'Strike', description: '看仓位集中在哪些关键价位。' },
      { label: 'Expiry', description: '看压力是否集中在临近到期。' },
    ],
    definitionTitle: '这类搜索意图真正想看什么',
    definitionParagraphs: ['大多数用户不是要一个总 OI 图表，而是要一个能直接阅读比特币期权链结构的页面。'],
    useCasesTitle: '典型使用场景',
    useCases: ['快速锁定最活跃的 BTC options 行。', '比较不同到期上的仓位密度。', '从关键词搜索直接进入实时链路。'],
    signalsTitle: '页面上最关键的三件事',
    signals: [
      { title: '链路优先', description: '让用户先看到最相关的期权行。' },
      { title: '结构优先', description: '把 strike 和 expiry 结构展示清楚。' },
      { title: '执行优先', description: '让用户可以直接过渡到市场页。' },
    ],
    screenshotTitle: '更贴近 Bitcoin options 链的入口',
    screenshotDescription: '这一页比单纯的 BTC OI 更窄，更适合明确搜 options 关键词的用户。',
    faqs: [
      { question: 'BTC open interest 和 BTC options open interest 有什么区别？', answer: '后者更强调期权链本身，而不是更泛的衍生品概念。' },
      { question: '为什么这个页面需要单独做？', answer: '因为搜索意图更精确，页面也需要更接近链路和期权结构。' },
      { question: '进入后下一步看哪里？', answer: '先看实时市场页，再继续看 dashboard 或 analytics 页面。' },
    ],
    nextStepTitle: '让精确关键词直接进入期权链工作流',
    nextStepDescription: '这类搜索用户已经很接近产品需求，因此页面应尽量少解释、多展示结构。',
    primaryCtaLabel: '查看 BTC 期权链',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: '看 BTC 仪表盘',
    secondaryCtaHref: PAGE_SEO.btcOptionsDashboard.path,
    relatedPages: [
      { title: 'BTC 持仓页', description: '更偏向整体持仓结构解读。', href: PAGE_SEO.btcOpenInterest.path },
      { title: 'BTC 仪表盘页', description: '更偏向 dashboard 搜索意图。', href: PAGE_SEO.btcOptionsDashboard.path },
      { title: '期权分析页', description: '更广的产品类目页面。', href: PAGE_SEO.cryptoOptionsAnalytics.path },
    ],
  },
  ethOptions: {
    badge: '以太坊期权关键词',
    title: 'ETH Options Open Interest 页面',
    intro: '搜 ETH options open interest 的用户通常希望直接进入 Ethereum options 链，因此页面重点是 strike、expiry、IV 和可交易上下文。',
    summaryCards: [
      { label: 'Chain', description: '聚焦 Ethereum options 链本身。' },
      { label: 'Strike', description: '看仓位是否贴近现价和关键价位。' },
      { label: 'Expiry', description: '看前端与远端的结构差异。' },
    ],
    definitionTitle: '这类搜索意图真正想看什么',
    definitionParagraphs: ['对 ETH options 用户来说，最有价值的是直接看到期权链的活跃部分，而不是停留在抽象总量。'],
    useCasesTitle: '典型使用场景',
    useCases: ['锁定最值得关注的 ETH options 行。', '比较到期结构与 IV 背景。', '从精确关键词直接进入市场页。'],
    signalsTitle: '页面上最关键的三件事',
    signals: [
      { title: '链路优先', description: '先把活跃的 options 行展示出来。' },
      { title: '结构优先', description: '把 strike 和 expiry 分布展示清楚。' },
      { title: '上下文优先', description: '让 IV 和报价状态紧贴同一链路。' },
    ],
    screenshotTitle: '更贴近 Ethereum options 链的入口',
    screenshotDescription: '这一页比泛化 ETH OI 更聚焦 options intent，适合想直接进链路的用户。',
    faqs: [
      { question: '为什么 ETH options 需要单独页面？', answer: '因为 ETH 期权用户的搜索意图通常更接近链路和具体执行。' },
      { question: '这页和 ETH OI 页差别在哪？', answer: 'ETH OI 页更偏结构解释，这一页更偏 options chain 本身。' },
      { question: '接下来应该看哪里？', answer: '通常先进入市场页，再继续看 dashboard 或 analytics。' },
    ],
    nextStepTitle: '让 ETH options 搜索流量直接进入链路',
    nextStepDescription: '越精确的关键词，越应该快速把用户带到可以继续判断和操作的位置。',
    primaryCtaLabel: '查看 ETH 期权链',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: '看 ETH 仪表盘',
    secondaryCtaHref: PAGE_SEO.ethOptionsDashboard.path,
    relatedPages: [
      { title: 'ETH 持仓页', description: '更偏向整体持仓结构解读。', href: PAGE_SEO.ethOpenInterest.path },
      { title: 'ETH 仪表盘页', description: '更偏向 dashboard 搜索意图。', href: PAGE_SEO.ethOptionsDashboard.path },
      { title: '期权分析页', description: '更广的产品类目页面。', href: PAGE_SEO.cryptoOptionsAnalytics.path },
    ],
  },
  cryptoAnalytics: {
    badge: '产品类目页',
    title: 'Crypto Options Analytics 产品页',
    intro: '这个页面面向搜 crypto options analytics 的用户，重点不是某一个指标，而是产品如何把 OI、成交、IV 和链路上下文拼成一个工作流。',
    summaryCards: [
      { label: 'OI', description: '看仓位分布与压力位置。' },
      { label: 'IV', description: '看同一条链路上的波动率结构。' },
      { label: 'Workflow', description: '从分析直接进入市场与功能页面。' },
    ],
    definitionTitle: '什么叫 crypto options analytics',
    definitionParagraphs: ['对多数用户来说，crypto options analytics 指的是把 OI、IV、volume 和 live chain 放到同一个能做判断的界面里。'],
    useCasesTitle: '这个类目页的作用',
    useCases: ['承接更广泛的 options analytics 搜索词。', '解释产品类目，而不是只解释单一指标。', '把类目流量引向市场页、功能页和定价页。'],
    signalsTitle: '用户真正会看什么',
    signals: [
      { title: '结构优先', description: '先看 strike 和 expiry 上的集中度。' },
      { title: '上下文优先', description: '再看 volume、IV 和报价质量。' },
      { title: '流程优先', description: '最后进入实时市场和功能页面。' },
    ],
    screenshotTitle: '更广的产品入口，而不是单一指标页',
    screenshotDescription: '这页更适合承接类目型搜索，再把访问导向实际产品工作流。',
    faqs: [
      { question: '为什么要单独做 analytics 页面？', answer: '因为不少用户搜的是产品类目，而不是某一个具体指标。' },
      { question: '它和 open interest 页面有什么不同？', answer: 'OI 页面更窄，这一页更强调整体分析工作流。' },
      { question: '下一步会被导到哪里？', answer: '通常是实时市场页、功能页和相关长尾页面。' },
    ],
    nextStepTitle: '把类目搜索流量导向真实产品路径',
    nextStepDescription: '类目页的任务是把产品说清楚，再把用户带到更高意图的页面。',
    primaryCtaLabel: '进入分析工作流',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: '浏览功能',
    secondaryCtaHref: '/features',
    relatedPages: [
      { title: '综合持仓页', description: '更偏向 open interest 概念。', href: PAGE_SEO.cryptoOpenInterest.path },
      { title: 'BTC 仪表盘页', description: '更偏向 Bitcoin dashboard 搜索意图。', href: PAGE_SEO.btcOptionsDashboard.path },
      { title: 'ETH 仪表盘页', description: '更偏向 Ethereum dashboard 搜索意图。', href: PAGE_SEO.ethOptionsDashboard.path },
    ],
  },
  btcDashboard: {
    badge: '比特币仪表盘关键词',
    title: 'BTC Options Dashboard 页面',
    intro: '搜 BTC options dashboard 的用户通常不是来读定义，而是想快速看一个能直接工作的 Bitcoin options 界面。',
    summaryCards: [
      { label: 'BTC', description: '先看接近现价的关键 strike。' },
      { label: 'Rows', description: '把最相关的链路行放到前面。' },
      { label: 'Context', description: '让 OI、IV 和流动性紧贴同一页面。' },
    ],
    definitionTitle: '一个 BTC dashboard 应该展示什么',
    definitionParagraphs: ['有用的 BTC dashboard 应该能快速回答三件事：哪些 strike 重要、哪些到期有压力、当前链路是否足够活跃。'],
    useCasesTitle: '这个页面为什么存在',
    useCases: ['精准匹配 dashboard 类搜索意图。', '让用户更快进入实时市场页。', '把 Bitcoin 关键词流量留在产品集群里。'],
    signalsTitle: 'dashboard 用户通常会先看什么',
    signals: [
      { title: '现价附近 strike', description: '优先看离市场最近的一圈价格。' },
      { title: '到期切换', description: '快速比较前端和远端结构。' },
      { title: '执行背景', description: '确认流动性、OI 和 IV 是否一致。' },
    ],
    screenshotTitle: '更偏操作界面的 Bitcoin 入口',
    screenshotDescription: '这个页面比纯解释型页面更接近一个 dashboard 搜索用户真正想看到的东西。',
    faqs: [
      { question: 'dashboard 页面和 BTC OI 页面有什么差别？', answer: 'BTC OI 更偏结构解释，dashboard 更偏界面和工作流入口。' },
      { question: '这里最重要的元素是什么？', answer: 'strike、expiry、OI、报价状态和 IV 的组合。' },
      { question: '用户下一步通常去哪里？', answer: '通常直接进入实时市场页。' },
    ],
    nextStepTitle: '把 dashboard 搜索意图变成产品入口',
    nextStepDescription: '如果用户搜的是 dashboard，就应该更快给到可操作视图，而不是长篇抽象说明。',
    primaryCtaLabel: '打开 BTC 仪表盘工作流',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: '阅读 BTC 持仓页',
    secondaryCtaHref: PAGE_SEO.btcOpenInterest.path,
    relatedPages: [
      { title: 'BTC 持仓页', description: '偏向结构和仓位解释。', href: PAGE_SEO.btcOpenInterest.path },
      { title: 'BTC 期权持仓页', description: '偏向更精确的 options 关键词。', href: PAGE_SEO.btcOptionsOpenInterest.path },
      { title: 'BTC IV Surface 页', description: '偏向波动率曲面与期限结构。', href: PAGE_SEO.btcIvSurface.path },
    ],
  },
  ethDashboard: {
    badge: '以太坊仪表盘关键词',
    title: 'ETH Options Dashboard 页面',
    intro: '搜 ETH options dashboard 的用户通常想直接看一个能阅读 Ethereum options 结构的界面，而不是泛泛的类目页。',
    summaryCards: [
      { label: 'ETH', description: '先聚焦活跃价格带的 ETH 链路。' },
      { label: 'Surface', description: '保持 IV、skew 和 expiry 上下文可见。' },
      { label: 'Flow', description: '让用户从搜索直接进入实时视图。' },
    ],
    definitionTitle: '一个 ETH dashboard 应该展示什么',
    definitionParagraphs: ['对 ETH 用户来说，dashboard 最重要的是把活跃行、到期切换、IV 背景和可交易上下文放到一个能快速判断的界面里。'],
    useCasesTitle: '这个页面为什么存在',
    useCases: ['精准匹配 Ethereum dashboard 搜索意图。', '更快把用户带入实时市场页。', '承接与 ETH 相关的高意图流量。'],
    signalsTitle: 'dashboard 用户通常会先看什么',
    signals: [
      { title: '活跃链路', description: '先看最接近现价和最活跃的那部分链。' },
      { title: '到期结构', description: '比较近月和更远期限之间的差异。' },
      { title: 'IV 背景', description: '确认波动率结构是否支撑同样的结论。' },
    ],
    screenshotTitle: '更偏操作界面的 Ethereum 入口',
    screenshotDescription: '这个页面更贴近 dashboard 搜索意图，也更适合把用户直接导入 ETH 相关工作流。',
    faqs: [
      { question: '为什么 ETH dashboard 要独立做？', answer: '因为很多用户搜的是界面和工作流，而不是抽象的 analytics 类目。' },
      { question: '这页和 ETH OI 页差别在哪？', answer: 'ETH OI 更偏仓位解释，这页更偏界面和操作入口。' },
      { question: '用户下一步通常会去哪？', answer: '一般会进入实时市场页或继续看 IV/skew 相关页面。' },
    ],
    nextStepTitle: '把 ETH dashboard 搜索变成实时工作流入口',
    nextStepDescription: '界面型搜索意图越明确，页面越应该快速进入产品本体，而不是停留在抽象解释。',
    primaryCtaLabel: '打开 ETH 仪表盘工作流',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: '阅读 ETH 持仓页',
    secondaryCtaHref: PAGE_SEO.ethOpenInterest.path,
    relatedPages: [
      { title: 'ETH 持仓页', description: '偏向结构和仓位解释。', href: PAGE_SEO.ethOpenInterest.path },
      { title: 'ETH 期权持仓页', description: '偏向更精确的 options 关键词。', href: PAGE_SEO.ethOptionsOpenInterest.path },
      { title: 'ETH IV Surface 页', description: '偏向波动率曲面与期限结构。', href: PAGE_SEO.ethIvSurface.path },
    ],
  },
  btcIvSurface: {
    badge: '比特币波动率曲面',
    title: 'BTC IV Surface 页面',
    intro: '搜 BTC IV surface 的用户通常不是想看单一 ATM IV，而是想看比特币期权在不同 strike 和 expiry 上的波动率形状。',
    summaryCards: [
      { label: 'Surface', description: '看不同 strike 与到期上的 IV 形状。' },
      { label: 'Term', description: '比较前端事件定价和远端曲线。' },
      { label: 'Skew', description: '看 put wing 与 call wing 哪边更贵。' },
    ],
    definitionTitle: '如何读 BTC IV surface',
    definitionParagraphs: ['真正有用的 BTC IV surface 不是一张孤立图，而是要和同一条 options chain、同一批 expiry、同样的 OI/volume 放在一起读。'],
    useCasesTitle: '典型使用场景',
    useCases: ['看前端是否被事件重新定价。', '比较 ATM 与两侧翼部的相对形状。', '把 surface 变化和 OI/volume 一起看。'],
    signalsTitle: '页面上最关键的三件事',
    signals: [
      { title: '期限结构', description: '先看前端是不是比整条曲线更陡。' },
      { title: '翼部价格', description: '再看 downside put 和 upside call 谁更贵。' },
      { title: '链路确认', description: '最后把 surface 放回实际可见链路里确认。' },
    ],
    screenshotTitle: '把 IV surface 放回真实链路里读',
    screenshotDescription: '当 strike、expiry、IV 和持仓都放在同一视图里时，surface 才真正有实操意义。',
    faqs: [
      { question: '为什么不能只看一个 ATM IV？', answer: '因为单一点位看不到前端曲线、翼部价格和不同期限之间的关系。' },
      { question: 'BTC IV surface 和 skew 有什么关系？', answer: 'skew 是曲面中的一个切片，显示 put 与 call 相对贵不贵。' },
      { question: '这页最适合谁？', answer: '适合从波动率结构出发，再回到 live chain 确认的用户。' },
    ],
    nextStepTitle: '把 surface 搜索意图变成更深的产品发现',
    nextStepDescription: '这类搜索流量通常更接近专业期权用户，应当直接被引导到能继续看链路的地方。',
    primaryCtaLabel: '打开 BTC Surface 工作流',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: '查看 BTC 仪表盘',
    secondaryCtaHref: PAGE_SEO.btcOptionsDashboard.path,
    relatedPages: [
      { title: 'BTC 仪表盘页', description: '更偏界面和 dashboard 入口。', href: PAGE_SEO.btcOptionsDashboard.path },
      { title: 'BTC 持仓页', description: '更偏仓位和 strike 结构。', href: PAGE_SEO.btcOpenInterest.path },
      { title: 'Skew Analysis 页', description: '更偏翼部价格与方向性偏斜。', href: PAGE_SEO.optionsSkewAnalysis.path },
    ],
  },
  ethIvSurface: {
    badge: '以太坊波动率曲面',
    title: 'ETH IV Surface 页面',
    intro: '搜 ETH IV surface 的用户更关心以太坊在不同期限、不同翼部上的波动率形状，以及这和活跃链路之间的关系。',
    summaryCards: [
      { label: 'ETH', description: '围绕 Ethereum 到期和 strike 结构读曲面。' },
      { label: 'Shape', description: '看曲面是前端抬升、整体平移还是局部弯曲。' },
      { label: 'Context', description: '把 IV 变化放回链路和持仓背景里。' },
    ],
    definitionTitle: '如何读 ETH IV surface',
    definitionParagraphs: ['ETH 的波动率曲面经常和 BTC 不同，因此更需要把期限结构、skew 和实际活跃合约一起看，避免只看孤立模型图。'],
    useCasesTitle: '典型使用场景',
    useCases: ['比较近端与远端 ETH IV 是否同步抬升。', '观察 skew 是否在事件前后发生明显变化。', '把 surface 变化回放到实际链路上确认。'],
    signalsTitle: '页面上最关键的三件事',
    signals: [
      { title: '期限弯曲', description: '先看前端是否被单独推高。' },
      { title: 'Skew 形状', description: '再看 put/call 两翼是否在同样位置被重估。' },
      { title: '执行现实', description: '最后确认这些变化是否对应活跃合约。' },
    ],
    screenshotTitle: '把 ETH 曲面和真实链路放到一起',
    screenshotDescription: '只有把 strike、expiry、IV 和活跃链路放在同一屏里，ETH surface 才能被正确解读。',
    faqs: [
      { question: '为什么 ETH IV surface 要单独做？', answer: '因为 ETH 的曲面和 skew 结构常常与 BTC 不同，搜索意图也更独立。' },
      { question: '这页和 ETH dashboard 有什么关系？', answer: 'dashboard 更偏界面入口，surface 更偏波动率结构本身。' },
      { question: '读曲面时最该先看什么？', answer: '先看期限结构，再看 skew，最后回到 live chain 确认。' },
    ],
    nextStepTitle: '把 ETH surface 搜索变成链路型产品发现',
    nextStepDescription: 'ETH surface 搜索通常带有更明确的专业分析意图，应直接连接到实时市场工作流。',
    primaryCtaLabel: '打开 ETH Surface 工作流',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: '查看 ETH 仪表盘',
    secondaryCtaHref: PAGE_SEO.ethOptionsDashboard.path,
    relatedPages: [
      { title: 'ETH 仪表盘页', description: '更偏界面和 dashboard 入口。', href: PAGE_SEO.ethOptionsDashboard.path },
      { title: 'ETH 持仓页', description: '更偏仓位和 strike 结构。', href: PAGE_SEO.ethOpenInterest.path },
      { title: 'Skew Analysis 页', description: '更偏翼部价格与方向性偏斜。', href: PAGE_SEO.optionsSkewAnalysis.path },
    ],
  },
  optionsSkewAnalysis: {
    badge: '波动率结构',
    title: 'Options Skew Analysis 页面',
    intro: '搜 options skew analysis 的用户通常想知道：市场到底在哪一侧付更高的溢价，以及这个偏斜是否和同一条链上的 OI、IV、成交对应起来。',
    summaryCards: [
      { label: 'Skew', description: '比较 put wing、ATM 与 call wing 的相对价格。' },
      { label: 'Surface', description: '把 skew 放回整条 IV surface 中理解。' },
      { label: 'Positioning', description: '把 skew 变化与 OI、成交和链路活跃度一起看。' },
    ],
    definitionTitle: '什么叫 options skew analysis',
    definitionParagraphs: ['skew analysis 关注的是不同 strike 上的隐含波动率差异，本质上是在看市场更愿意为哪一侧的保护或杠杆支付溢价。'],
    useCasesTitle: '典型使用场景',
    useCases: ['判断 downside puts 是否明显比 upside calls 更贵。', '比较 BTC 与 ETH 的偏斜是否同步。', '把 skew 变化回放到 OI 和 volume 上确认。'],
    signalsTitle: '如何让 skew 分析更实用',
    signals: [
      { title: '先看哪一侧更贵', description: '别只看 skew 标签，要看具体是哪一排 strike 在驱动。' },
      { title: '再看曲面背景', description: '确认它是整条曲线在动，还是某个局部翼部被抬高。' },
      { title: '最后看仓位确认', description: '如果同样位置还有 OI 和成交支撑，信号会更可靠。' },
    ],
    screenshotTitle: '把 skew 放回 live chain 里读',
    screenshotDescription: '当 strike、expiry、IV 和仓位在同一页里时，skew 分析会比单独看统计指标更可靠。',
    faqs: [
      { question: '为什么 skew 在 crypto options 里重要？', answer: '因为它可以非常快地告诉你市场在为下跌保护还是上行杠杆付更高价格。' },
      { question: 'skew 要怎么和 OI 一起看？', answer: 'OI 看的是仓位坐落位置，skew 看的是这些位置被怎样定价。两者结合更完整。' },
      { question: '这页下一步通常去哪里？', answer: '通常会继续去 BTC/ETH IV surface 或 dashboard 页面。' },
    ],
    nextStepTitle: '把 skew 搜索导向更深的分析工作流',
    nextStepDescription: 'skew 搜索流量通常已经带有比较明确的分析意图，适合进一步引导到 surface、dashboard 和 live chain 页面。',
    primaryCtaLabel: '打开 Skew 工作流',
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: '浏览分析页',
    secondaryCtaHref: PAGE_SEO.cryptoOptionsAnalytics.path,
    relatedPages: [
      { title: 'BTC IV Surface 页', description: '查看比特币的期限结构与曲面形状。', href: PAGE_SEO.btcIvSurface.path },
      { title: 'ETH IV Surface 页', description: '查看以太坊的曲面与偏斜变化。', href: PAGE_SEO.ethIvSurface.path },
      { title: '综合分析页', description: '回到更广的 options analytics 类目页。', href: PAGE_SEO.cryptoOptionsAnalytics.path },
    ],
  },
}

type CoreLocalizedLocale = Exclude<Locale, 'en' | 'zh'>
type CorePageNoun = 'crypto' | 'btc' | 'eth'

interface CoreLocalizedSeed {
  badge: string
  nouns: Record<CorePageNoun, string>
  titles: Record<CorePageNoun, string>
  intros: Record<CorePageNoun, string>
  definitionTitle: string
  definitionParagraphs: (noun: string) => string[]
  useCasesTitle: string
  useCases: (noun: string) => string[]
  signalsTitle: string
  signals: (noun: string) => Array<{ title: string; description: string }>
  screenshotTitle: string
  screenshotDescription: (noun: string) => string
  faqs: (noun: string) => Array<{ question: string; answer: string }>
  nextStepTitle: string
  nextStepDescription: (noun: string) => string
  primaryCtaLabel: string
  secondaryCtaLabel: string
}

const CORE_LOCALIZED_SEEDS: Record<CoreLocalizedLocale, CoreLocalizedSeed> = {
  ko: {
    badge: '암호화폐 옵션 리서치',
    nouns: { crypto: '암호화폐', btc: '비트코인', eth: '이더리움' },
    titles: {
      crypto: 'BTC와 ETH 옵션 오픈이자 대시보드',
      btc: '비트코인 옵션 BTC 오픈이자 대시보드',
      eth: '이더리움 옵션 ETH 오픈이자 대시보드',
    },
    intros: {
      crypto: 'OIOption은 행사가와 만기별 옵션 체인, 포지션 집중도, 유동성 맥락을 함께 보여 주어 암호화폐 오픈이자를 더 정확히 읽도록 돕습니다.',
      btc: '이 페이지는 BTC 오픈이자를 찾는 사용자를 위해 비트코인 옵션의 행사가 집중도, 만기 압력과 거래 가능성을 한 흐름으로 정리합니다.',
      eth: '이 페이지는 ETH 오픈이자를 찾는 사용자를 위해 이더리움 옵션의 행사가, 만기, IV와 유동성 구조를 함께 설명합니다.',
    },
    definitionTitle: '오픈이자를 구조로 읽는 방법',
    definitionParagraphs: (noun) => [
      `${noun} 옵션의 오픈이자는 아직 종료되지 않은 계약 수입니다. 총량만 보면 포지션이 실제로 어느 행사가와 만기에 모였는지 알 수 없습니다.`,
      'OIOption은 행사가, 만기, 거래량, 내재변동성, 호가 상태를 함께 배치해 숫자를 실제 시장 구조로 해석할 수 있게 합니다.',
    ],
    useCasesTitle: '실무에서 사용할 수 있는 질문',
    useCases: (noun) => [
      `${noun} 옵션 포지션이 현재 가격 주변에 집중되어 있는가?`,
      '압력이 근월물에 있는가, 먼 만기에 분산되어 있는가?',
      '보이는 체인 행이 실제로 거래 가능한 유동성을 갖고 있는가?',
      'OI 변화가 거래량과 IV 변화로 확인되는가?',
    ],
    signalsTitle: '페이지에서 먼저 확인할 신호',
    signals: (noun) => [
      { title: '행사가 집중도', description: `${noun} 옵션 포지션이 현재 가격대의 어느 행사가에 쌓였는지 확인합니다.` },
      { title: '만기 구조', description: '근월 만기의 민감도와 원월 재고를 비교해 시간축의 위험을 구분합니다.' },
      { title: '거래 가능성', description: 'OI를 거래량, IV와 호가 품질로 교차 확인해 오래된 행을 걸러냅니다.' },
    ],
    screenshotTitle: '시장 구조를 한 화면에서 확인',
    screenshotDescription: (noun) => `${noun} 옵션 탭, 만기 선택, 행사가 행과 IV/거래량 맥락을 한 화면에 두어 리서치에서 실행 검토로 자연스럽게 이동합니다.`,
    faqs: (noun) => [
      { question: `${noun} 오픈이자란 무엇인가요?`, answer: '아직 청산 또는 결제되지 않은 파생상품 계약의 수입니다. 옵션에서는 행사가와 만기별 분포가 핵심입니다.' },
      { question: '총 오픈이자만 보면 안 되는 이유는 무엇인가요?', answer: '총량은 포지션 위치를 숨깁니다. 현재 가격, 만기, 거래량과 함께 봐야 시장에 영향을 줄 수 있는 집중도를 알 수 있습니다.' },
      { question: 'OIOption은 어떤 데이터를 제공하나요?', answer: '공개 옵션 체인 스냅샷에 행사가, 만기, OI, 거래량, IV와 호가 품질을 함께 표시합니다. 지연 여부와 데이터 시각을 페이지에 공개합니다.' },
    ],
    nextStepTitle: '구조를 확인한 뒤 실시간 시장으로 이동',
    nextStepDescription: (noun) => `${noun} 오픈이자를 검색한 사용자는 먼저 집중도와 만기 구조를 확인한 후 실시간 옵션 페이지에서 실제 행과 유동성을 검토할 수 있습니다.`,
    primaryCtaLabel: '실시간 옵션 시장 열기',
    secondaryCtaLabel: '요금제 보기',
  },
  ja: {
    badge: '暗号資産オプション調査',
    nouns: { crypto: '暗号資産', btc: 'ビットコイン', eth: 'イーサリアム' },
    titles: {
      crypto: 'BTC・ETHオプションのOIダッシュボード',
      btc: 'ビットコインオプション BTC OIダッシュボード',
      eth: 'イーサリアムオプション ETH OIダッシュボード',
    },
    intros: {
      crypto: 'OIOptionは行使価格と満期ごとのオプションチェーン、ポジション集中度、流動性をまとめ、暗号資産の建玉を構造として確認できるようにします。',
      btc: 'BTCの建玉を調べるユーザー向けに、ビットコインオプションの行使価格、満期の圧力、取引可能性を一つの流れで整理します。',
      eth: 'ETHの建玉を調べるユーザー向けに、イーサリアムオプションの行使価格、満期、IV、流動性を同じ画面の文脈で説明します。',
    },
    definitionTitle: '建玉を構造として読む',
    definitionParagraphs: (noun) => [
      `${noun}オプションの建玉は、まだ決済されていない契約数です。合計値だけでは、どの行使価格と満期にポジションが集まっているか分かりません。`,
      'OIOptionは行使価格、満期、出来高、インプライドボラティリティ、気配値の状態を並べ、数値を実際の市場構造に結び付けます。',
    ],
    useCasesTitle: '実務で確認するポイント',
    useCases: (noun) => [
      `${noun}オプションのポジションは現値付近に集中しているか。`,
      '圧力は短期満期にあるか、遠い満期へ分散しているか。',
      '表示されたチェーン行に実際の流動性があるか。',
      '建玉の変化を出来高とIVで確認できるか。',
    ],
    signalsTitle: '最初に見るシグナル',
    signals: (noun) => [
      { title: '行使価格の集中', description: `${noun}オプションのポジションが現在の価格帯のどこに集まっているかを確認します。` },
      { title: '満期の形', description: 'フロント満期の感応度と遠い満期の在庫を比較し、時間軸を分けて読みます。' },
      { title: '取引可能性', description: '建玉を出来高、IV、気配値品質と照合し、古い行を除外します。' },
    ],
    screenshotTitle: '市場構造を一画面で確認',
    screenshotDescription: (noun) => `${noun}オプションのタブ、満期選択、行使価格の行、IVと出来高を一つの画面に置き、調査から実行検討へつなげます。`,
    faqs: (noun) => [
      { question: `${noun}の建玉とは何ですか。`, answer: 'まだ決済または清算されていないデリバティブ契約の数です。オプションでは行使価格と満期ごとの分布が重要です。' },
      { question: '合計建玉だけでは不十分なのはなぜですか。', answer: '合計値はポジションの場所を示しません。現値、満期、出来高と合わせて集中度を読む必要があります。' },
      { question: 'OIOptionのデータはリアルタイムですか。', answer: '公開ページは集約されたオプションチェーンのスナップショットです。データ時刻と遅延状態を明示し、執行判断には利用しないでください。' },
    ],
    nextStepTitle: '構造を確認してライブ市場へ',
    nextStepDescription: (noun) => `${noun}の建玉を検索したユーザーは、まず集中度と満期構造を確認し、その後ライブオプションページで行と流動性を検証できます。`,
    primaryCtaLabel: 'ライブ市場を開く',
    secondaryCtaLabel: '料金プランを見る',
  },
  es: {
    badge: 'Investigación de opciones cripto',
    nouns: { crypto: 'cripto', btc: 'Bitcoin', eth: 'Ethereum' },
    titles: {
      crypto: 'Panel de interés abierto de opciones BTC y ETH',
      btc: 'Panel de interés abierto de opciones de Bitcoin',
      eth: 'Panel de interés abierto de opciones de Ethereum',
    },
    intros: {
      crypto: 'OIOption combina cadenas de opciones por strike y vencimiento, concentración de posiciones y liquidez para leer el interés abierto cripto como estructura de mercado.',
      btc: 'Esta página responde a la intención de búsqueda de BTC open interest y reúne strikes, presión de vencimiento y capacidad de negociación de las opciones de Bitcoin.',
      eth: 'Esta página reúne el interés abierto de Ethereum con strikes, vencimientos, IV y liquidez para una lectura específica de opciones ETH.',
    },
    definitionTitle: 'Cómo leer el interés abierto como estructura',
    definitionParagraphs: (noun) => [
      `El interés abierto de opciones de ${noun} mide contratos que siguen abiertos. El total por sí solo no muestra en qué strikes y vencimientos está concentrado el riesgo.`,
      'OIOption coloca strike, vencimiento, volumen, volatilidad implícita y calidad de cotización en el mismo contexto para convertir el número en una lectura operativa.',
    ],
    useCasesTitle: 'Preguntas prácticas que responde',
    useCases: (noun) => [
      `¿La posición de opciones de ${noun} se concentra cerca del precio actual?`,
      '¿La presión está en el vencimiento corto o distribuida hacia fechas lejanas?',
      '¿Las filas visibles tienen liquidez realmente negociable?',
      '¿El cambio de OI está confirmado por volumen e IV?',
    ],
    signalsTitle: 'Señales para revisar primero',
    signals: (noun) => [
      { title: 'Concentración por strike', description: `Muestra dónde se acumula la posición de ${noun} alrededor de la zona de precio activa.` },
      { title: 'Estructura de vencimientos', description: 'Compara sensibilidad del vencimiento cercano con inventario de fechas posteriores.' },
      { title: 'Calidad de ejecución', description: 'Cruza OI con volumen, IV y cotizaciones para excluir filas antiguas o inactivas.' },
    ],
    screenshotTitle: 'Estructura de mercado en una sola vista',
    screenshotDescription: (noun) => `Las pestañas de opciones de ${noun}, el selector de vencimiento, las filas por strike y el contexto de IV/volumen aparecen juntos para pasar de investigación a revisión de ejecución.`,
    faqs: (noun) => [
      { question: `¿Qué es el interés abierto de ${noun}?`, answer: 'Es el número de contratos de derivados que siguen abiertos. En opciones importa su distribución por strike y vencimiento.' },
      { question: '¿Por qué no basta con el total de OI?', answer: 'El total oculta la ubicación de la posición. La concentración cerca del precio y del vencimiento activo suele ser más informativa.' },
      { question: '¿Los datos de OIOption son en tiempo real?', answer: 'Las páginas públicas usan snapshots agregados de cadenas de opciones. Mostramos la hora y el estado de retraso; no son infraestructura de ejecución.' },
    ],
    nextStepTitle: 'Revisa la estructura y abre el mercado',
    nextStepDescription: (noun) => `Quien busca interés abierto de ${noun} puede revisar primero concentración y vencimientos, y después validar filas y liquidez en la página de opciones en vivo.`,
    primaryCtaLabel: 'Abrir mercado de opciones',
    secondaryCtaLabel: 'Ver planes',
  },
  fr: {
    badge: 'Recherche options crypto',
    nouns: { crypto: 'crypto', btc: 'Bitcoin', eth: 'Ethereum' },
    titles: {
      crypto: 'Tableau de l’intérêt ouvert des options BTC et ETH',
      btc: 'Tableau de l’intérêt ouvert des options Bitcoin',
      eth: 'Tableau de l’intérêt ouvert des options Ethereum',
    },
    intros: {
      crypto: 'OIOption réunit les chaînes d’options par strike et échéance, la concentration des positions et la liquidité pour lire l’intérêt ouvert crypto comme une structure de marché.',
      btc: 'Cette page répond à la recherche BTC open interest en reliant strikes, pression d’échéance et négociabilité des options Bitcoin.',
      eth: 'Cette page relie l’intérêt ouvert Ethereum aux strikes, échéances, IV et à la liquidité pour une lecture dédiée des options ETH.',
    },
    definitionTitle: 'Lire l’intérêt ouvert comme une structure',
    definitionParagraphs: (noun) => [
      `L’intérêt ouvert des options ${noun} mesure les contrats encore actifs. Le total seul ne montre pas où le risque est concentré entre strikes et échéances.`,
      'OIOption place strike, échéance, volume, volatilité implicite et qualité des cotations dans le même contexte pour passer du chiffre à l’analyse exploitable.',
    ],
    useCasesTitle: 'Questions utiles en pratique',
    useCases: (noun) => [
      `Les positions d’options ${noun} sont-elles concentrées près du prix actuel ?`,
      'La pression se trouve-t-elle sur l’échéance courte ou sur la courbe lointaine ?',
      'Les lignes visibles offrent-elles une liquidité réellement négociable ?',
      'La variation de l’OI est-elle confirmée par le volume et l’IV ?',
    ],
    signalsTitle: 'Signaux à vérifier en premier',
    signals: (noun) => [
      { title: 'Concentration par strike', description: `Montre où les positions ${noun} se regroupent autour de la zone de prix active.` },
      { title: 'Structure des échéances', description: 'Compare la sensibilité de l’échéance proche avec l’inventaire plus lointain.' },
      { title: 'Négociabilité', description: 'Croise OI, volume, IV et cotations pour écarter les lignes anciennes ou inactives.' },
    ],
    screenshotTitle: 'La structure de marché en une vue',
    screenshotDescription: (noun) => `Les onglets d’options ${noun}, le choix d’échéance, les lignes par strike et le contexte IV/volume sont réunis pour passer de la recherche à l’examen de l’exécution.`,
    faqs: (noun) => [
      { question: `Qu’est-ce que l’intérêt ouvert ${noun} ?`, answer: 'C’est le nombre de contrats dérivés encore ouverts. Pour les options, leur répartition par strike et échéance est essentielle.' },
      { question: 'Pourquoi le total d’OI ne suffit-il pas ?', answer: 'Le total masque l’emplacement des positions. La concentration près du prix et de l’échéance active apporte le contexte nécessaire.' },
      { question: 'Les données OIOption sont-elles en temps réel ?', answer: 'Les pages publiques utilisent des snapshots agrégés de chaînes d’options. L’heure et le statut de retard sont indiqués; ce n’est pas une infrastructure d’exécution.' },
    ],
    nextStepTitle: 'Vérifier la structure puis ouvrir le marché',
    nextStepDescription: (noun) => `Une recherche sur l’intérêt ouvert ${noun} peut commencer par la concentration et les échéances, puis valider les lignes et la liquidité sur la page options en direct.`,
    primaryCtaLabel: 'Ouvrir le marché options',
    secondaryCtaLabel: 'Voir les offres',
  },
  ru: {
    badge: 'Исследование криптоопционов',
    nouns: { crypto: 'крипто', btc: 'Bitcoin', eth: 'Ethereum' },
    titles: {
      crypto: 'Дашборд открытого интереса по опционам BTC и ETH',
      btc: 'Дашборд открытого интереса по опционам Bitcoin',
      eth: 'Дашборд открытого интереса по опционам Ethereum',
    },
    intros: {
      crypto: 'OIOption объединяет цепочки опционов по страйкам и экспирациям, концентрацию позиций и ликвидность, чтобы читать крипто-открытый интерес как структуру рынка.',
      btc: 'Страница для запроса BTC open interest: концентрация по страйкам, давление ближайшей экспирации и реальная торгуемость опционов Bitcoin.',
      eth: 'Страница связывает открытый интерес Ethereum со страйками, экспирациями, IV и ликвидностью для отдельного анализа ETH-опционов.',
    },
    definitionTitle: 'Как читать открытый интерес через структуру',
    definitionParagraphs: (noun) => [
      `Открытый интерес в опционах ${noun} — это еще не закрытые контракты. Само общее число не показывает, где именно по страйкам и экспирациям сосредоточен риск.`,
      'OIOption выводит страйк, экспирацию, объем, подразумеваемую волатильность и качество котировок в одном контексте, чтобы превратить число в рабочий анализ.',
    ],
    useCasesTitle: 'Практические вопросы',
    useCases: (noun) => [
      `Сосредоточены ли позиции ${noun}-опционов рядом с текущей ценой?`,
      'Находится ли давление в ближайшей экспирации или распределено дальше по кривой?',
      'Есть ли у видимых строк ликвидность, пригодная для сделки?',
      'Подтверждается ли изменение OI объемом и IV?',
    ],
    signalsTitle: 'Сигналы для первой проверки',
    signals: (noun) => [
      { title: 'Концентрация по страйкам', description: `Показывает, где позиции ${noun} сосредоточены вокруг активной ценовой зоны.` },
      { title: 'Структура экспираций', description: 'Сопоставляет чувствительность ближайшей экспирации с дальним инвентарем.' },
      { title: 'Торгуемость', description: 'Сверяет OI с объемом, IV и котировками, исключая старые или неактивные строки.' },
    ],
    screenshotTitle: 'Структура рынка на одном экране',
    screenshotDescription: (noun) => `Вкладки опционов ${noun}, выбор экспирации, строки по страйкам и контекст IV/объема собраны вместе для перехода от исследования к проверке исполнения.`,
    faqs: (noun) => [
      { question: `Что такое открытый интерес ${noun}?`, answer: 'Это количество еще не закрытых деривативных контрактов. Для опционов важна разбивка по страйкам и экспирациям.' },
      { question: 'Почему нельзя смотреть только общий OI?', answer: 'Общий показатель скрывает расположение позиций. Нужен контекст текущей цены, активной экспирации и объема.' },
      { question: 'Данные OIOption работают в реальном времени?', answer: 'Публичные страницы используют агрегированные snapshots опционных цепочек. Время и задержка указываются; это не инфраструктура для исполнения.' },
    ],
    nextStepTitle: 'Проверить структуру и открыть рынок',
    nextStepDescription: (noun) => `Пользователь, ищущий открытый интерес ${noun}, сначала проверяет концентрацию и экспирации, затем подтверждает строки и ликвидность на live-странице опционов.`,
    primaryCtaLabel: 'Открыть рынок опционов',
    secondaryCtaLabel: 'Посмотреть планы',
  },
  pt: {
    badge: 'Pesquisa de opções cripto',
    nouns: { crypto: 'cripto', btc: 'Bitcoin', eth: 'Ethereum' },
    titles: {
      crypto: 'Painel de open interest de opções BTC e ETH',
      btc: 'Painel de open interest de opções de Bitcoin',
      eth: 'Painel de open interest de opções de Ethereum',
    },
    intros: {
      crypto: 'A OIOption combina cadeias por strike e vencimento, concentração de posições e liquidez para ler o open interest cripto como estrutura de mercado.',
      btc: 'Esta página atende à busca por BTC open interest e conecta strikes, pressão de vencimento e negociabilidade das opções de Bitcoin.',
      eth: 'Esta página conecta o open interest de Ethereum a strikes, vencimentos, IV e liquidez para uma leitura específica de opções ETH.',
    },
    definitionTitle: 'Como ler open interest como estrutura',
    definitionParagraphs: (noun) => [
      `O open interest das opções de ${noun} mede contratos ainda abertos. O total sozinho não revela onde o risco está concentrado entre strikes e vencimentos.`,
      'A OIOption coloca strike, vencimento, volume, volatilidade implícita e qualidade das cotações no mesmo contexto para transformar o número em análise acionável.',
    ],
    useCasesTitle: 'Perguntas práticas',
    useCases: (noun) => [
      `As posições de opções de ${noun} estão concentradas perto do preço atual?`,
      'A pressão está no vencimento curto ou distribuída em datas mais longas?',
      'As linhas visíveis têm liquidez realmente negociável?',
      'A mudança no OI é confirmada por volume e IV?',
    ],
    signalsTitle: 'Sinais para verificar primeiro',
    signals: (noun) => [
      { title: 'Concentração por strike', description: `Mostra onde as posições de ${noun} se acumulam na zona de preço ativa.` },
      { title: 'Estrutura de vencimentos', description: 'Compara a sensibilidade do vencimento próximo com o inventário mais distante.' },
      { title: 'Negociabilidade', description: 'Cruza OI, volume, IV e cotações para excluir linhas antigas ou inativas.' },
    ],
    screenshotTitle: 'Estrutura de mercado em uma só tela',
    screenshotDescription: (noun) => `As abas de opções de ${noun}, o seletor de vencimento, as linhas por strike e o contexto de IV/volume ficam juntos para passar da pesquisa à revisão de execução.`,
    faqs: (noun) => [
      { question: `O que é o open interest de ${noun}?`, answer: 'É o número de contratos de derivativos ainda abertos. Em opções, a distribuição por strike e vencimento é essencial.' },
      { question: 'Por que o total de OI não é suficiente?', answer: 'O total esconde a localização das posições. A concentração perto do preço e do vencimento ativo dá o contexto necessário.' },
      { question: 'Os dados da OIOption são em tempo real?', answer: 'As páginas públicas usam snapshots agregados de cadeias de opções. Mostramos horário e atraso; não são infraestrutura de execução.' },
    ],
    nextStepTitle: 'Verifique a estrutura e abra o mercado',
    nextStepDescription: (noun) => `Quem busca open interest de ${noun} pode revisar concentração e vencimentos e depois validar linhas e liquidez na página de opções ao vivo.`,
    primaryCtaLabel: 'Abrir mercado de opções',
    secondaryCtaLabel: 'Ver planos',
  },
}

function buildCoreLocalizedPage(locale: CoreLocalizedLocale, key: CorePageNoun): OpenInterestLandingPageData {
  const seed = CORE_LOCALIZED_SEEDS[locale]
  const noun = seed.nouns[key]
  const related = key === 'crypto'
    ? [
        { title: seed.nouns.btc, description: seed.titles.btc, href: PAGE_SEO.btcOpenInterest.path },
        { title: seed.nouns.eth, description: seed.titles.eth, href: PAGE_SEO.ethOpenInterest.path },
        { title: 'Options analytics', description: 'A broader options research workflow.', href: PAGE_SEO.cryptoOptionsAnalytics.path },
      ]
    : [
        { title: seed.titles.crypto, description: 'The broader BTC and ETH options structure.', href: PAGE_SEO.cryptoOpenInterest.path },
        { title: key === 'btc' ? seed.titles.eth : seed.titles.btc, description: 'Compare the other major options market.', href: key === 'btc' ? PAGE_SEO.ethOpenInterest.path : PAGE_SEO.btcOpenInterest.path },
        { title: 'Live options market', description: 'Inspect rows, expiries and liquidity.', href: '/markets/options' },
      ]

  return {
    badge: seed.badge,
    title: seed.titles[key],
    intro: seed.intros[key],
    summaryCards: [
      { label: key === 'crypto' ? 'BTC' : seed.nouns[key], description: seed.useCases(noun)[0] },
      { label: 'Expiry', description: seed.useCases(noun)[1] },
      { label: 'Liquidity', description: seed.useCases(noun)[2] },
    ],
    definitionTitle: seed.definitionTitle,
    definitionParagraphs: seed.definitionParagraphs(noun),
    useCasesTitle: seed.useCasesTitle,
    useCases: seed.useCases(noun),
    signalsTitle: seed.signalsTitle,
    signals: seed.signals(noun),
    screenshotTitle: seed.screenshotTitle,
    screenshotDescription: seed.screenshotDescription(noun),
    faqs: seed.faqs(noun),
    nextStepTitle: seed.nextStepTitle,
    nextStepDescription: seed.nextStepDescription(noun),
    primaryCtaLabel: seed.primaryCtaLabel,
    primaryCtaHref: '/markets/options',
    secondaryCtaLabel: seed.secondaryCtaLabel,
    secondaryCtaHref: '/features',
    relatedPages: related,
  }
}

const CORE_LOCALIZED_PAGES: Partial<Record<CoreLocalizedLocale, Partial<Record<CorePageNoun, OpenInterestLandingPageData>>>> = Object.fromEntries(
  (Object.keys(CORE_LOCALIZED_SEEDS) as CoreLocalizedLocale[]).map((locale) => [
    locale,
    {
      crypto: buildCoreLocalizedPage(locale, 'crypto'),
      btc: buildCoreLocalizedPage(locale, 'btc'),
      eth: buildCoreLocalizedPage(locale, 'eth'),
    },
  ])
) as Partial<Record<CoreLocalizedLocale, Partial<Record<CorePageNoun, OpenInterestLandingPageData>>>>

export function getOpenInterestLandingPage(
  locale: Locale,
  page: OpenInterestLandingPageKey | OpenInterestLandingPageData
) {
  const key =
    typeof page === 'string'
      ? page
      : (Object.entries(OPEN_INTEREST_PAGES).find(([, value]) => value === page)?.[0] as
          | OpenInterestLandingPageKey
          | undefined)

  if (!key) {
    return typeof page === 'string' ? OPEN_INTEREST_PAGES.crypto : page
  }

  if (locale === 'zh') {
    return OPEN_INTEREST_PAGES_ZH[key] ?? OPEN_INTEREST_PAGES[key]
  }

  if (locale !== 'en' && (key === 'crypto' || key === 'btc' || key === 'eth')) {
    return CORE_LOCALIZED_PAGES[locale]?.[key] ?? OPEN_INTEREST_PAGES[key]
  }

  return OPEN_INTEREST_PAGES[key]
}

export function getOpenInterestLandingUiCopy(locale: Locale) {
  return OPEN_INTEREST_LANDING_UI[locale] ?? OPEN_INTEREST_LANDING_UI.en
}
