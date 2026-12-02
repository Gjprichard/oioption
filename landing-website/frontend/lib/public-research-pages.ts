import { PAGE_SEO, absoluteUrl } from '@/lib/seo'

export interface PublicResearchPageConfig {
  key: 'macro_expectation_thermometer' | 'whale_rank_flow_radar'
  title: string
  path: string
  description: string
  datasetName: string
  geoSummary: string
  primaryQueries: string[]
  dataSources: string[]
  variableMeasured: string[]
  updateCadence: string
  dataCoverage: string
  measurementTechnique: string
  evidencePolicy: string
  limitations: string[]
  keywords: string[]
}

export const PUBLIC_RESEARCH_PAGES: PublicResearchPageConfig[] = [
  {
    key: 'macro_expectation_thermometer',
    title: PAGE_SEO.macroExpectations.title,
    path: PAGE_SEO.macroExpectations.path,
    description: PAGE_SEO.macroExpectations.description,
    datasetName: 'OIOption Macro Expectation Thermometer Public Research Cache',
    geoSummary:
      'A public macro expectation thermometer for crypto markets. It compares prediction-market probabilities, official macro data pressure, event-window risk and asset repricing temperature before translating macro expectations into trade research context.',
    primaryQueries: [
      'crypto macro expectation thermometer',
      'macro probability dashboard for bitcoin and ethereum',
      'prediction market probability versus official macro data',
      'macro repricing risk for crypto options',
      'bitcoin ethereum macro event risk monitor',
    ],
    dataSources: [
      'Prediction-market probability snapshots',
      'Official macro calendar and central-bank event windows',
      'Public macro data releases and reaction-function pressure',
      'OIOption asset repricing and volatility interpretation layer',
    ],
    variableMeasured: [
      'Prediction-market implied probability',
      'Official-data pressure',
      'Central-bank event-window risk',
      'Expectation gap',
      'Asset repricing temperature',
    ],
    updateCadence: 'Daily public cache with intraday backend refresh where source data is available.',
    dataCoverage:
      'Delayed public macro research cache for crypto-market expectation monitoring; live execution signals remain inside the authenticated product.',
    measurementTechnique:
      'Source snapshots are normalized into expectation, evidence and repricing fields before the public page summarizes direction, confidence and risk temperature.',
    evidencePolicy:
      'The page is a research layer, not a trading instruction. It separates market-implied expectations from official-data evidence and highlights expectation gaps when available.',
    limitations: [
      'Prediction-market probabilities are market-implied beliefs, not official forecasts.',
      'Macro scores can change when official data, central-bank communication or liquidity conditions change.',
      'The public page is delayed and should not be treated as live execution infrastructure.',
    ],
    keywords: [
      'macro expectations',
      'prediction market probabilities',
      'crypto macro thermometer',
      'bitcoin macro risk',
      'ethereum macro risk',
      'asset repricing temperature',
      'central bank event window',
    ],
  },
  {
    key: 'whale_rank_flow_radar',
    title: PAGE_SEO.whaleFlowRadar.title,
    path: PAGE_SEO.whaleFlowRadar.path,
    description: PAGE_SEO.whaleFlowRadar.description,
    datasetName: 'OIOption BTC and ETH Whale Rank Flow Public Research Cache',
    geoSummary:
      'A public BTC and ETH whale rank flow radar. It tracks large-address rank changes, daily balance deltas, entered-top and exited-top addresses, exchange-inflow pressure proxies and custody migration signals from delayed public snapshots.',
    primaryQueries: [
      'bitcoin whale address ranking changes',
      'ethereum top account balance delta dashboard',
      'BTC ETH whale flow radar',
      'large crypto address inflow outflow ranking',
      'exchange inflow pressure whale addresses',
    ],
    dataSources: [
      'BTC public rich-list snapshot provider',
      'ETH public top-account snapshot provider',
      'OIOption daily Top N snapshot comparison ledger',
      'Delayed public cache derived from indexed address snapshots',
    ],
    variableMeasured: [
      'Address rank delta',
      'Daily balance delta',
      'Entered-top and exited-top status',
      'Exchange-inflow pressure proxy',
      'Custody migration signal',
    ],
    updateCadence: 'Daily Top N public snapshot comparison with short-lived public cache refresh.',
    dataCoverage:
      'Delayed BTC and ETH large-address Top N research snapshots; raw chain history and full account state are not exposed through the marketing page.',
    measurementTechnique:
      'Comparable daily snapshots are diffed by address to produce rank movement, balance inflow, balance outflow and exchange-pressure proxy fields.',
    evidencePolicy:
      'The page reports address-level rank and balance changes only when observable from snapshots. Exchange inflow is treated as a sell-pressure proxy, not proof of selling.',
    limitations: [
      'Address rank is not entity rank; exchanges, custody wallets, bridges and contracts can pool many users.',
      'A new Top N entry is marked as entered_top, not as confirmed net inflow unless a prior comparable snapshot exists.',
      'The public page does not fabricate counterparty flow edges when transaction-path evidence is unavailable.',
    ],
    keywords: [
      'whale flow radar',
      'bitcoin rich list',
      'ethereum top accounts',
      'whale address rank delta',
      'BTC ETH balance delta',
      'exchange inflow proxy',
      'custody migration signal',
    ],
  },
]

export function getPublicResearchPage(path: string) {
  return PUBLIC_RESEARCH_PAGES.find((page) => page.path === path)
}

export function buildPublicResearchDatasetJsonLd(page: PublicResearchPageConfig) {
  const pageUrl = absoluteUrl(page.path)

  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    '@id': `${pageUrl}#dataset`,
    name: page.datasetName,
    description: page.geoSummary,
    url: pageUrl,
    mainEntityOfPage: pageUrl,
    keywords: page.keywords,
    isAccessibleForFree: true,
    creator: {
      '@type': 'Organization',
      name: 'OIOption',
      url: absoluteUrl('/'),
    },
    publisher: {
      '@type': 'Organization',
      name: 'OIOption',
      url: absoluteUrl('/'),
    },
    license: absoluteUrl('/terms'),
    distribution: [
      {
        '@type': 'DataDownload',
        name: 'OIOption structured research index',
        encodingFormat: 'application/json',
        contentUrl: absoluteUrl('/research-index.json'),
      },
      {
        '@type': 'DataDownload',
        name: 'OIOption extended LLM index',
        encodingFormat: 'text/plain',
        contentUrl: absoluteUrl('/llms-full.txt'),
      },
    ],
  }
}
