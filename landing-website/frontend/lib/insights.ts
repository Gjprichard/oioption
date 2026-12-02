import type { Locale } from '@/lib/locales/config'
import { attachResearchAuthor } from '@/lib/research-authors'
import { getEditorialInsights } from '@/lib/editorial-insights'
import {
  TRADING_COGNITION_EN_INSIGHTS,
  TRADING_COGNITION_ES_INSIGHTS,
  TRADING_COGNITION_FR_INSIGHTS,
  TRADING_COGNITION_JA_INSIGHTS,
  TRADING_COGNITION_KO_INSIGHTS,
  TRADING_COGNITION_PT_INSIGHTS,
  TRADING_COGNITION_RU_INSIGHTS,
  TRADING_COGNITION_ZH_INSIGHTS,
} from '@/lib/trading-cognition-insights'
import type { TopicClusterKey } from '@/lib/topic-clusters'

export const INSIGHT_PILLARS = ['daily_research', 'us_equity_research', 'macro', 'trading_cognition'] as const

export type InsightPillar = (typeof INSIGHT_PILLARS)[number]

export const INSIGHT_PILLAR_PATHS: Record<InsightPillar, string> = {
  daily_research: '/insights',
  us_equity_research: '/insights/us-equity',
  macro: '/insights/macro',
  trading_cognition: '/insights/trading-cognition',
}

export interface InsightPillarItem {
  key: InsightPillar
  title: string
  description: string
  href: string
}

export interface InsightSection {
  heading: string
  paragraphs: string[]
  bullets?: string[]
}

export interface InsightCitation {
  label: string
  href: string
}

export interface InsightChart {
  title: string
  description: string
  imageUrl: string
  alt: string
}

export interface InsightArticle {
  slug: string
  title: string
  description: string
  publishedAt: string
  updatedAt?: string
  author: string
  authorSlug?: string
  category: string
  readTime: string
  heroEyebrow: string
  intro: string[]
  marketStance?: 'long' | 'short' | 'neutral'
  stanceConfidence?: number
  sections: InsightSection[]
  takeawayTitle: string
  takeaways: string[]
  relatedPages: Array<{
    title: string
    href: string
  }>
  pillar?: InsightPillar
  commentsEnabled?: boolean
  requiresEditorialReview?: boolean
  reportType?: string
  primaryTopicCluster?: TopicClusterKey
  topicClusters?: TopicClusterKey[]
  topicalKeywords?: string[]
  locale?: Locale
  sourceLanguage?: Locale
  translationStatus?: 'original' | 'localized' | 'hybrid_review_required'
  reviewStatus?: 'needs_review' | 'approved' | 'changes_requested'
  reviewedBy?: string
  reviewedAt?: string
  approvalNotes?: string
  methodologyTitle?: string
  methodology?: string[]
  citationsTitle?: string
  disclaimerTitle?: string
  disclaimer?: string[]
  citations?: InsightCitation[]
  charts?: InsightChart[]
}

const INSIGHT_PILLAR_ITEMS: Record<'en' | 'zh', InsightPillarItem[]> = {
  en: [
    {
      key: 'daily_research',
      title: 'Research Notes',
      description: 'Market-structure reports built from options, positioning, volatility, and risk data.',
      href: INSIGHT_PILLAR_PATHS.daily_research,
    },
    {
      key: 'macro',
      title: 'Macro Column',
      description: 'Liquidity, policy, volatility regimes, and cross-asset pressure.',
      href: INSIGHT_PILLAR_PATHS.macro,
    },
    {
      key: 'us_equity_research',
      title: 'US Equity Research',
      description: 'Daily structure reports on the three most active verified US equity option underlyings.',
      href: INSIGHT_PILLAR_PATHS.us_equity_research,
    },
    {
      key: 'trading_cognition',
      title: 'Trading Cognition, Science & Philosophy',
      description: 'Trading psychology, decision discipline, cognition, and market philosophy.',
      href: INSIGHT_PILLAR_PATHS.trading_cognition,
    },
  ],
  zh: [
    {
      key: 'daily_research',
      title: '研究稿',
      description: '基于期权、持仓、波动率和风险数据的市场结构报告。',
      href: INSIGHT_PILLAR_PATHS.daily_research,
    },
    {
      key: 'macro',
      title: '宏观专栏',
      description: '流动性、政策、波动率制度和跨资产压力。',
      href: INSIGHT_PILLAR_PATHS.macro,
    },
    {
      key: 'us_equity_research',
      title: '美股研究稿',
      description: '每日覆盖成交量排名前三的已验证美股期权标的，分析价格结构、期权库存与执行风险。',
      href: INSIGHT_PILLAR_PATHS.us_equity_research,
    },
    {
      key: 'trading_cognition',
      title: '交易认知科学与哲学',
      description: '交易心理、决策纪律、认知结构和市场哲学。',
      href: INSIGHT_PILLAR_PATHS.trading_cognition,
    },
  ],
}

export function isInsightPillar(value: string | null | undefined): value is InsightPillar {
  return INSIGHT_PILLARS.includes(value as InsightPillar)
}

export function getInsightArticlePillar(article: Pick<InsightArticle, 'pillar'>): InsightPillar {
  return article.pillar ?? 'daily_research'
}

export function getInsightPillars(locale: Locale): InsightPillarItem[] {
  return locale === 'zh' ? INSIGHT_PILLAR_ITEMS.zh : INSIGHT_PILLAR_ITEMS.en
}

export function getInsightPillarPage(locale: Locale, pillar: InsightPillar) {
  const item = getInsightPillars(locale).find((candidate) => candidate.key === pillar)
  const fallback = getInsightsUi(locale)

  return {
    path: INSIGHT_PILLAR_PATHS[pillar],
    title: item?.title ?? fallback.pageTitle,
    description: item?.description ?? fallback.pageDescription,
  }
}

export function getInsightPillarFromRouteKey(routeKey: string): InsightPillar | null {
  if (routeKey === 'insights') {
    return 'daily_research'
  }
  if (routeKey === 'insights/macro') {
    return 'macro'
  }
  if (routeKey === 'insights/us-equity') {
    return 'us_equity_research'
  }
  if (routeKey === 'insights/trading-cognition') {
    return 'trading_cognition'
  }
  return null
}

export interface InsightsUiCopy {
  pageBadge: string
  pageTitle: string
  pageDescription: string
  recentArticlesTitle: string
  recentArticlesDescription: string
  archiveTitle: string
  archiveDescription: string
  articlesCountLabel: string
  readArticle: string
  relatedPagesTitle: string
  openPage: string
  backToInsights: string
  articleDossierTitle: string
  articleOutlineTitle: string
  introLabel: string
  takeawaysLabel: string
  publishedLabel: string
  updatedLabel: string
  authorLabel: string
  readTimeLabel: string
  reportTypeLabel: string
  disclosureFallbackTitle: string
}

const EN_INSIGHTS: InsightArticle[] = [
  {
    slug: 'how-to-read-btc-options-open-interest-before-expiry',
    title: 'How to Read BTC Options Open Interest Before Expiry',
    description:
      'A practical note on what BTC options traders usually watch into expiry: strike concentration, front-week positioning, and why headline OI totals are not enough.',
    publishedAt: '2026-04-16',
    author: 'OIOption Research Desk',
    category: 'BTC Options',
    readTime: '6 min read',
    heroEyebrow: 'Desk Note',
    intro: [
      'The headline number is rarely the real story. When traders say BTC open interest is rising into expiry, the first useful question is not how much. It is where.',
      'A large open interest total can hide a very calm market if the positioning is spread out across irrelevant strikes. A smaller total can matter far more if it is packed around the active price area and the front expiry. Into expiry week, location usually matters more than size.',
    ],
    sections: [
      {
        heading: 'Start with the strike map, not the total',
        paragraphs: [
          'If I only get a minute to look at Bitcoin options structure, I want the strike distribution first. A total open interest number tells me that capital is present. It does not tell me whether that capital is sitting where the market can feel it.',
          'The practical read is simple. If OI is stacked near the current price and concentrated in a narrow set of strikes, those strikes deserve attention. If the same OI is scattered far away from spot, it may be more background than driver.',
        ],
        bullets: [
          'Concentration near the active price zone usually matters more than distant totals.',
          'A narrow strike cluster often deserves more attention than a broad but shallow distribution.',
          'Open interest far from spot may still matter, but usually only if price starts moving toward it.',
        ],
      },
      {
        heading: 'Then look at the expiry curve',
        paragraphs: [
          'The next question is how the interest is split across expiries. A heavy front-week setup tells a different story from a market where the curve is balanced across several maturities.',
          'Front-expiry concentration usually means the market is dealing with near-term positioning pressure. A broader curve can imply slower-moving inventory and less immediate sensitivity around a single date.',
        ],
      },
      {
        heading: 'Volume and quote quality keep the read honest',
        paragraphs: [
          'Open interest on its own can be misleading. If the contracts drawing your eye have weak volume or stale quotes, the structure may look important without offering much real trading relevance.',
          'That is why the workflow should stay tied to a live chain. The useful question is not only where BTC options OI sits, but whether the rows in front of you still look tradeable.',
        ],
      },
      {
        heading: 'A practical pre-expiry checklist',
        paragraphs: [
          'The checklist I trust is short. I want to know where the largest nearby strikes are, whether front-expiry interest dominates, whether volume confirms the same area, and whether the visible quotes still look live.',
          'If those four pieces line up, the options structure is usually worth taking seriously. If they do not, the headline OI narrative can wait.',
        ],
      },
    ],
    takeawayTitle: 'The short version',
    takeaways: [
      'Do not stop at the BTC OI headline number.',
      'Check which strikes matter now and which expiry carries the pressure.',
      'Use volume and quote quality to filter out structural noise.',
    ],
    relatedPages: [
      { title: 'BTC Open Interest', href: '/btc-open-interest' },
      { title: 'BTC Options Open Interest', href: '/btc-options-open-interest' },
    ],
  },
  {
    slug: 'what-eth-open-interest-actually-tells-you',
    title: 'What ETH Open Interest Actually Tells You',
    description:
      'A practical note on how traders usually read ETH open interest: by strike, by expiry, and always in context with volatility and liquidity.',
    publishedAt: '2026-04-15',
    author: 'OIOption Research Desk',
    category: 'ETH Options',
    readTime: '6 min read',
    heroEyebrow: 'Market Note',
    intro: [
      'ETH open interest is often quoted as a single number, but the useful read is almost never a single number. Ethereum options traders usually care about the shape underneath it.',
      'That shape matters because ETH can trade with a different rhythm from BTC. The expiry mix, the skew profile, and the concentration of interest around key strikes can all change how the same headline OI number should be interpreted.',
    ],
    sections: [
      {
        heading: 'Strike location matters more than the headline',
        paragraphs: [
          'When ETH open interest is stacked around the active price area, it tends to deserve attention quickly. When it is spread across a wider range of strikes, the market may still care, but the immediate path is usually less obvious.',
          'This is why a strike-by-strike view is better than a single OI total. The total tells you how much inventory exists. The strike map tells you where the market may actually feel that inventory.',
        ],
      },
      {
        heading: 'ETH should be read with volatility context',
        paragraphs: [
          'Ethereum options are difficult to read cleanly if open interest is separated from implied volatility. A concentration of OI can look important, but the interpretation changes if IV is rising, compressing, or behaving differently across maturities.',
          'The better workflow is to treat OI, IV, and quote shape as one problem. If all three point at the same part of the chain, the read is usually stronger.',
        ],
      },
      {
        heading: 'Front expiry and medium-dated structure often tell different stories',
        paragraphs: [
          'ETH can show a crowded front expiry and still have a calmer medium-dated curve. It can also look quiet in the front while building more meaningful structure farther out.',
          'That is why the expiry split matters. A trader who only watches the total can miss where the real positioning pressure sits.',
        ],
      },
      {
        heading: 'The simplest useful read',
        paragraphs: [
          'In practice, I want to know whether ETH interest is concentrated near the active price zone, whether the same area still trades with decent volume, and whether the expiry carrying the pressure is obvious.',
          'If the answer is yes on all three, the structure usually deserves attention. If not, the headline OI total is often more noise than signal.',
        ],
      },
    ],
    takeawayTitle: 'The short version',
    takeaways: [
      'ETH open interest is usually more useful at strike and expiry level than as a single total.',
      'Read it together with IV and quote quality.',
      'The useful question is where the pressure sits, not only how large the total looks.',
    ],
    relatedPages: [
      { title: 'ETH Open Interest', href: '/eth-open-interest' },
      { title: 'ETH Options Open Interest', href: '/eth-options-open-interest' },
    ],
  },
  {
    slug: 'open-interest-volume-and-iv-reading-the-same-move-from-three-angles',
    title: 'Open Interest, Volume, and IV: Reading the Same Move From Three Angles',
    description:
      'A practical framework for reading crypto options structure by combining open interest, volume, and implied volatility instead of isolating one metric.',
    publishedAt: '2026-04-14',
    author: 'OIOption Research Desk',
    category: 'Workflow',
    readTime: '7 min read',
    heroEyebrow: 'Workflow Note',
    intro: [
      'Most options mistakes start with over-trusting one metric. A trader sees open interest jump and assumes conviction. Another sees high volume and assumes follow-through. Someone else sees IV move and treats it as the whole story.',
      'In practice, those three signals work better as a set. Open interest, volume, and implied volatility are often describing the same move from different angles. The cleaner read comes from comparing them, not choosing one.',
    ],
    sections: [
      {
        heading: 'Open interest tells you where inventory is sitting',
        paragraphs: [
          'Open interest is the inventory map. It helps answer where contracts remain open and where positioning is building across strikes and expiries.',
          'What it does not tell you by itself is whether the market is still engaging with that inventory today. For that you need volume and quote quality.',
        ],
      },
      {
        heading: 'Volume tells you whether the market is actually trading there',
        paragraphs: [
          'Volume is the activity check. If OI is large but current volume is thin, the structure may be important later without being immediately active now.',
          'If OI and volume are both concentrated in the same area, that usually deserves a closer look. It means the market not only holds risk there but is still doing business there.',
        ],
      },
      {
        heading: 'IV tells you how the market is pricing that risk',
        paragraphs: [
          'Implied volatility gives the pricing angle. It tells you whether the market is treating the same area of the chain as expensive, cheap, stressed, or relatively calm.',
          'When OI, volume, and IV all point at the same slice of the chain, the read usually becomes sharper. When they disagree, that disagreement is often the real signal.',
        ],
        bullets: [
          'High OI plus high volume plus rising IV can signal active stress or demand.',
          'High OI plus low volume can describe passive inventory rather than current pressure.',
          'Rising volume without much OI change can imply rotation rather than fresh positioning.',
        ],
      },
      {
        heading: 'A simple workflow beats a complicated one',
        paragraphs: [
          'The workflow I trust is straightforward. Start with where OI is concentrated. Check whether current volume confirms the same area. Then ask how IV is behaving around those rows and maturities.',
          'That sequence is practical because it keeps the structure tied to the chain itself. It avoids the common mistake of reading one metric in isolation and then forcing a narrative around it.',
        ],
      },
    ],
    takeawayTitle: 'The short version',
    takeaways: [
      'OI shows where inventory sits.',
      'Volume shows whether the market is still active there.',
      'IV shows how that same risk is being priced.',
    ],
    relatedPages: [
      { title: 'Crypto Open Interest', href: '/crypto-open-interest' },
      { title: 'Insights', href: '/insights' },
    ],
  },
  {
    slug: 'crypto-options-outlook-april-17-2026',
    title: 'Crypto Options Outlook for April 17, 2026: BTC Holds Near $76K While ETH Volatility Stays Bid',
    description:
      'A desk-style view of today’s crypto tape: BTC near $75.9K, ETH around $2.36K, Bitcoin dominance near 59%, and what elevated ETH IV may be saying about the next move.',
    publishedAt: '2026-04-17',
    updatedAt: '2026-04-17',
    author: 'OIOption Research Desk',
    category: 'Market Outlook',
    readTime: '8 min read',
    heroEyebrow: 'Daily Outlook',
    intro: [
      'If you strip away the noise, the market on April 17 feels constructive without looking euphoric. OIOption’s aggregated summary has BTC trading around $75.9K and ETH around $2.36K, while the broader crypto market is still carrying roughly $2.5 trillion in total capitalization with Bitcoin dominance sitting just under 59%. That is not a full-risk, altcoin-everything tape. It is still a Bitcoin-led tape.',
      'What makes today interesting is the gap between spot stability and the way options are priced. Bitcoin volatility is relatively contained for a market sitting near the top of its recent range. Ethereum still trades with a noticeably richer volatility profile. To me, that says traders are willing to stay long exposure, but they are still paying up for uncertainty outside the clean BTC trend.',
    ],
    sections: [
      {
        heading: 'The broad market still looks orderly, not euphoric',
        paragraphs: [
          'A healthy tape does not always look dramatic. Today’s market reads more like steady demand than panic chasing. Bitcoin is keeping leadership, and that matters because leadership still tells you where institutional attention is going first.',
          'When dominance stays near 59%, traders usually have not fully rotated into a broad altcoin risk bid yet. That does not make the market bearish. It simply means the market is still selective. Money is moving, but it is not moving everywhere at once.',
        ],
        bullets: [
          'BTC reference price on the OIOption market summary: about $75,923.',
          'ETH reference price on the OIOption market summary: about $2,363.',
          'Broad market backdrop: roughly $2.5T in total crypto market cap, with Bitcoin dominance still near 59%.',
        ],
      },
      {
        heading: 'BTC options are carrying size without obvious stress',
        paragraphs: [
          'As of 10:18 UTC on April 17, OIOption’s aggregated BTC options summary showed roughly $25.40B in total open interest, about $4.36B in 24-hour volume, and at-the-money implied volatility near 39.5%. That is a large options complex, but it is not one screaming disorder.',
          'What stands out to me is that BTC can sit near $76K with IV still below the kind of levels traders usually associate with panic hedging. In plain English, the market looks interested, not frightened. If spot can keep grinding higher without a sharp IV expansion, that is usually a constructive combination.',
        ],
      },
      {
        heading: 'ETH is quieter in spot, but not in volatility',
        paragraphs: [
          'ETH’s spot price is behaving more calmly than the volatility market would suggest. The aggregated ETH summary at the same timestamp showed a reference price near $2,362.7, total options open interest around $4.58B, 24-hour volume near $191.3M, and ATM IV around 57.8%.',
          'That spread versus BTC matters. Ethereum is not trading like a disaster, but the options market is still charging a clear premium for owning uncertainty there. Usually that means traders see more room for two-way movement in ETH than in BTC, even if the spot chart looks quiet for the moment.',
        ],
        bullets: [
          'BTC ATM IV: about 39.5%.',
          'ETH ATM IV: about 57.8%.',
          'The volatility gap still argues for BTC leadership and more selective positioning in ETH.',
        ],
      },
      {
        heading: 'What I would watch next',
        paragraphs: [
          'For Bitcoin, the clean question is whether the market can hold the $75K to $76K zone without volatility getting dragged higher. If that happens, the path of least resistance still looks higher, even if the move is messy rather than explosive.',
          'For Ethereum, I would watch whether spot can reclaim momentum without the volatility bid becoming even more expensive. If ETH starts catching up while BTC dominance cools off, that is when the market starts to look broader and healthier. If not, this probably stays a BTC-first environment a bit longer.',
          'My near-term base case is constructive, but not careless. The tape still supports upside continuation, especially in Bitcoin, yet the options market is not giving traders a free pass. That is usually a good reminder: the trend can stay intact and still punish lazy positioning.',
        ],
      },
    ],
    takeawayTitle: 'The short version',
    takeaways: [
      'Today’s market looks constructive, but leadership still sits with Bitcoin rather than the full altcoin complex.',
      'BTC options are large and active, yet IV remains relatively contained for a market near $76K.',
      'ETH still carries a richer volatility premium, which suggests traders expect a less orderly path there.',
      'If BTC holds its range without a volatility shock, the upside path remains open into the next stretch.',
    ],
    relatedPages: [
      { title: 'BTC IV Surface', href: '/btc-iv-surface' },
      { title: 'ETH IV Surface', href: '/eth-iv-surface' },
      { title: 'Options Skew Analysis', href: '/options-skew-analysis' },
    ],
  },
  ...TRADING_COGNITION_EN_INSIGHTS,
]

const LOCALIZED_INSIGHTS: Partial<Record<Locale, InsightArticle[]>> = {
  zh: [
    {
      slug: EN_INSIGHTS[0].slug,
      title: '临近到期前，如何看 BTC 期权未平仓量',
      description: '一份实用笔记：到期前 BTC 期权交易员通常关注哪些位置，为什么只看总 OI 远远不够。',
      publishedAt: EN_INSIGHTS[0].publishedAt,
      author: 'OIOption 研究台',
      category: 'BTC 期权',
      readTime: '6 分钟',
      heroEyebrow: '交易笔记',
      intro: [
        '到期周里，真正有用的问题通常不是未平仓量有多大，而是它堆在哪里。总量上涨不一定代表压力在增强，关键要看价格附近的行权价和近月到期是否被明显堆积。',
        '如果持仓集中在当前价格带附近，市场更容易感受到这些仓位。如果 OI 分散在远离现价的区域，短期影响通常会弱很多。',
      ],
      sections: [
        {
          heading: '先看行权价分布，再看总量',
          paragraphs: ['总 OI 只能说明市场里有仓位，不能说明这些仓位是否落在当前市场真正关心的位置。真正有用的是先看现价附近是否存在明显的 strike cluster。'],
          bullets: ['离现价越近，参考价值通常越高。', '窄而集中的仓位往往比宽而散的分布更值得关注。', '远端 OI 只有在价格开始靠近时才会重新变得重要。'],
        },
        {
          heading: '再看到期结构',
          paragraphs: ['前端到期占比很高，往往意味着近端仓位压力更明显；如果仓位分布在多个月份，市场对单一到期日的敏感度通常会低一些。'],
        },
        {
          heading: '用成交和报价质量过滤噪音',
          paragraphs: ['如果你盯上的合约几乎没有成交，或者报价已经失活，那么 OI 看起来再大，也可能只是结构背景而不是实时可交易信号。'],
        },
        {
          heading: '一套实用的到期前检查表',
          paragraphs: ['我通常只看四件事：大仓位靠近哪些行权价、前端到期是否主导、成交是否确认同一区域、可见报价是否仍然可交易。四项同时成立时，结构才值得认真对待。'],
        },
      ],
      takeawayTitle: '简短结论',
      takeaways: ['不要只停留在 BTC OI 总量。', '先确认关键行权价和压力所在到期。', '成交与报价质量可以帮你剔除很多结构噪音。'],
      relatedPages: [
        { title: 'BTC 持仓分析', href: '/btc-open-interest' },
        { title: 'BTC 期权持仓', href: '/btc-options-open-interest' },
      ],
    },
    {
      slug: EN_INSIGHTS[1].slug,
      title: 'ETH 未平仓量到底告诉你什么',
      description: '一份实用笔记：ETH OI 应该如何按行权价、到期结构和波动率背景一起读。',
      publishedAt: EN_INSIGHTS[1].publishedAt,
      author: 'OIOption 研究台',
      category: 'ETH 期权',
      readTime: '6 分钟',
      heroEyebrow: '市场笔记',
      intro: [
        'ETH OI 经常被简化成一个总数，但真正有意义的通常是总数下面的形状。ETH 的到期节奏、偏斜结构和关键行权价分布，经常与 BTC 不同。',
        '因此，ETH OI 更适合按 strike 和 expiry 来看，而不是把它当成一个孤立的大数字。',
      ],
      sections: [
        {
          heading: '位置比总量更重要',
          paragraphs: ['如果 ETH 的持仓集中在现价附近，市场更容易快速感受到这些库存；如果仓位铺得很开，短期影响通常不会那么直接。'],
        },
        {
          heading: '要和波动率一起读',
          paragraphs: ['同样的 OI 集中，如果 IV 正在抬升、压缩，或者不同到期间表现分化，结论会完全不同。把 OI、IV 和报价形状放在一起读，信号会更干净。'],
        },
        {
          heading: '近月与中期结构经常讲不同故事',
          paragraphs: ['ETH 前端可能很拥挤，但中期曲线仍然平稳；也可能前端平淡，真正的风险堆在更远期限。只看总量会错过这种差别。'],
        },
        {
          heading: '最简单的实用读法',
          paragraphs: ['先确认仓位是否堆在活跃价格区，再看同一区域是否有成交支撑，最后确认压力主要落在哪个到期。三者一致时，结构才真正值得跟。'],
        },
      ],
      takeawayTitle: '简短结论',
      takeaways: ['ETH OI 在 strike 和 expiry 维度上更有用。', '最好和 IV、报价质量一起读。', '重点不是总量有多大，而是压力落在哪里。'],
      relatedPages: [
        { title: 'ETH 持仓分析', href: '/eth-open-interest' },
        { title: 'ETH 期权持仓', href: '/eth-options-open-interest' },
      ],
    },
    {
      slug: EN_INSIGHTS[2].slug,
      title: '用 OI、成交量和 IV 三个角度读同一波行情',
      description: '一套实用框架：不要孤立看单一指标，而是把 OI、成交量和隐含波动率放在一起读。',
      publishedAt: EN_INSIGHTS[2].publishedAt,
      author: 'OIOption 研究台',
      category: '工作流',
      readTime: '7 分钟',
      heroEyebrow: '流程笔记',
      intro: [
        '很多期权误判都来自于过度相信某一个指标。有人看到 OI 上升就当成确定性仓位，有人看到高成交就认为趋势会延续，也有人把 IV 的变化直接当成全部结论。',
        '更可靠的方式，是把这三个指标当成同一件事的三个侧面来交叉验证。',
      ],
      sections: [
        {
          heading: 'OI 告诉你仓位在哪里',
          paragraphs: ['OI 像库存地图，回答的是仓位堆在哪些 strike 和 expiry 上，但它本身并不告诉你这些仓位今天是否仍在被市场积极交易。'],
        },
        {
          heading: '成交量告诉你市场是否仍在这里交易',
          paragraphs: ['如果 OI 很大但成交很弱，说明这更像被动库存；如果 OI 和成交同时集中在同一区域，那往往更值得深入看。'],
        },
        {
          heading: 'IV 告诉你这些风险是如何被定价的',
          paragraphs: ['IV 是价格维度。它可以告诉你市场把同一区域看成更贵、更便宜、更紧张还是相对平静。'],
          bullets: ['高 OI + 高成交 + IV 上升，通常代表压力或需求在活跃累积。', '高 OI + 低成交，更像静态库存。', '成交上升但 OI 变化不大，很多时候意味着仓位轮换而不是新增方向。'],
        },
        {
          heading: '简单流程往往比复杂模型更有用',
          paragraphs: ['先看 OI 集中在哪里，再确认成交是否支持同一区域，最后看 IV 在这些行和期限上怎么变化。这样读，结构会比单看一个指标更可靠。'],
        },
      ],
      takeawayTitle: '简短结论',
      takeaways: ['OI 告诉你库存位置。', '成交量告诉你市场是否仍在那儿交易。', 'IV 告诉你同样的风险被怎样定价。'],
      relatedPages: [
        { title: '综合持仓分析', href: '/crypto-open-interest' },
        { title: '研究文章', href: '/insights' },
      ],
    },
    {
      slug: EN_INSIGHTS[3].slug,
      title: '2026 年 4 月 17 日加密期权展望：BTC 站稳 7.6 万美元附近，ETH 波动率仍偏贵',
      description:
        '一篇偏研究台口吻的市场笔记：BTC 约 75,923 美元，ETH 约 2,363 美元，比特币市占率接近 59%，以及这些数据对后续走势意味着什么。',
      publishedAt: EN_INSIGHTS[3].publishedAt,
      updatedAt: EN_INSIGHTS[3].updatedAt,
      author: 'OIOption 研究台',
      category: '市场展望',
      readTime: '8 分钟',
      heroEyebrow: '每日展望',
      intro: [
        '把噪音先拿掉，4 月 17 日这盘行情给我的第一感觉不是亢奋，而是稳。OIOption 聚合摘要里，BTC 参考价大约在 75,923 美元，ETH 在 2,363 美元附近；放到更大的背景里看，整个加密市场总市值仍在 2.5 万亿美元左右，比特币市占率接近 59%。这不是那种山寨币全面起飞的风险偏好行情，眼下的主导权还在比特币手里。',
        '今天真正值得写一笔的，不只是现货没掉队，而是现货和期权定价之间出现了明显分层。比特币的波动率并不算贵，至少没有贵到让人觉得市场在慌着补保护；以太坊则还是更贵一些。这通常意味着，交易员愿意继续拿方向，但他们并没有把未来几周想得太轻松。',
      ],
      sections: [
        {
          heading: '大盘气氛偏正面，但还远没到失控乐观',
          paragraphs: [
            '一盘健康的行情，很多时候看起来并不轰烈。今天更像是稳步买盘在托着市场往前走，而不是情绪化追涨。比特币继续领跑，这一点很关键，因为资金先去哪里，通常就代表机构眼下最愿意押注哪里。',
            '当比特币市占率还稳在 59% 附近时，说明市场并没有完成一轮真正意义上的全面风险扩散。这个信号本身不偏空，它只是告诉你，资金是有选择地进场，而不是对所有币种一视同仁地撒开买。',
          ],
          bullets: [
            'OIOption 市场摘要里的 BTC 参考价约为 75,923 美元。',
            'OIOption 市场摘要里的 ETH 参考价约为 2,363 美元。',
            '更大的市场背景仍是总市值约 2.5 万亿美元、比特币市占率接近 59%。',
          ],
        },
        {
          heading: 'BTC 期权体量很大，但还看不出失序感',
          paragraphs: [
            '截至 2026 年 4 月 17 日 10:18 UTC，OIOption 聚合的 BTC 期权摘要显示，总未平仓名义规模大约 254 亿美元，24 小时成交额约 43.6 亿美元，平值隐含波动率约 39.5%。体量不小，但它看起来不像是一个已经被恐慌对冲推歪的市场。',
            '真正让我觉得偏强的是，比特币站在 7.6 万美元附近时，IV 依然压得住。翻成更直接的话说，就是市场有兴趣，但还没害怕。只要现货还能在这个区域稳住，而波动率又不突然往上炸，向上的路就还没有被破坏。',
          ],
        },
        {
          heading: 'ETH 现货没那么吵，波动率却没有便宜',
          paragraphs: [
            'ETH 的现货走势看上去没有太多戏剧性，但波动率市场并不是这么定价的。同一时间的 ETH 聚合摘要显示，参考价约 2,362.7 美元，总未平仓名义规模约 45.8 亿美元，24 小时成交额约 1.91 亿美元，平值 IV 约 57.8%。',
            '和 BTC 放在一起看，这个差别很有意思。ETH 并没有走成危险资产的样子，但期权市场仍然对它的未来波动收得更贵。多数时候，这意味着交易员认为 ETH 后面走法不会像 BTC 那样顺，至少双向波动的可能性更大。',
          ],
          bullets: [
            'BTC 平值 IV 约 39.5%。',
            'ETH 平值 IV 约 57.8%。',
            '这种波动率价差，暂时仍支持“BTC 领跑、ETH 选择性跟随”的判断。',
          ],
        },
        {
          heading: '接下来我会重点看什么',
          paragraphs: [
            '对比特币来说，最直接的问题是：75,000 到 76,000 美元这个区域能不能在不抬高波动率的前提下继续守住。如果可以，行情大概率还有继续往上磨的空间，哪怕节奏不一定很快。',
            '对以太坊来说，我会看它能不能在不继续抬高 IV 的情况下把现货动能重新找回来。如果 ETH 开始补涨，同时比特币市占率稍微回落，市场才更像进入一段更健康、更全面的扩散阶段。反过来说，如果这些都没发生，那接下来一段时间大概率还是 BTC 优先的结构。',
            '我的近端基准判断仍然偏正面，但不会放松警惕。趋势没有坏，尤其是比特币这一侧，但期权市场也没有给出“闭眼拿仓”的信号。很多时候，真正伤人的不是方向错了，而是仓位拿得太随意。',
          ],
        },
      ],
      takeawayTitle: '简短结论',
      takeaways: [
        '今天的市场基调偏强，但主导权仍然更明显地握在 BTC 手里。',
        'BTC 期权体量大、成交也活跃，不过 IV 仍处在相对克制的水平。',
        'ETH 的波动率明显更贵，说明市场对它后续路径的确定性仍然没有那么高。',
        '只要 BTC 在高位区间稳住且不触发波动率失控，后续上行空间仍然存在。',
      ],
      relatedPages: [
        { title: 'BTC IV 曲面', href: '/btc-iv-surface' },
        { title: 'ETH IV 曲面', href: '/eth-iv-surface' },
        { title: '期权偏斜分析', href: '/options-skew-analysis' },
      ],
    },
    ...TRADING_COGNITION_ZH_INSIGHTS,
  ],
  es: [
    {
      slug: EN_INSIGHTS[0].slug,
      title: 'Cómo leer el open interest de BTC antes del vencimiento',
      description: 'Una nota práctica sobre qué miran normalmente los traders de opciones BTC antes del vencimiento.',
      publishedAt: EN_INSIGHTS[0].publishedAt,
      author: 'Mesa de Research de OIOption',
      category: 'Opciones BTC',
      readTime: '6 min',
      heroEyebrow: 'Nota de mesa',
      intro: [
        'Antes del vencimiento, la pregunta útil no es solo cuánto open interest hay, sino dónde está colocado. El tamaño total importa menos que la ubicación de las posiciones.',
        'Un OI grande y disperso puede no mover nada. Un OI menor pero concentrado cerca del precio activo y del vencimiento frontal suele importar mucho más.',
      ],
      sections: [
        { heading: 'Primero el mapa de strikes', paragraphs: ['El total de OI solo dice que hay inventario. El mapa de strikes dice si ese inventario está colocado justo donde el mercado puede sentirlo.'], bullets: ['La concentración cerca del precio activo suele importar más.', 'Un clúster estrecho vale más que una distribución muy dispersa.', 'El OI lejano suele ser secundario hasta que el precio se acerca.'] },
        { heading: 'Después la curva de vencimientos', paragraphs: ['Si el frente domina, suele haber más presión táctica a corto plazo. Una curva repartida entre varias fechas suele ser más estable.'] },
        { heading: 'Volumen y calidad de cotización', paragraphs: ['Si los contratos que parecen importantes no tienen actividad ni cotizaciones vivas, el OI puede ser más ruido estructural que señal operativa.'] },
        { heading: 'Lista corta antes del vencimiento', paragraphs: ['Miro cuatro cosas: strikes cercanos relevantes, peso del vencimiento frontal, confirmación por volumen y cotizaciones todavía operables. Cuando las cuatro coinciden, presto atención.'] },
      ],
      takeawayTitle: 'Versión corta',
      takeaways: ['No te quedes en el titular de OI.', 'Confirma qué strikes y qué vencimiento llevan la presión.', 'Usa volumen y calidad de quotes para filtrar ruido.'],
      relatedPages: [
        { title: 'BTC Open Interest', href: '/btc-open-interest' },
        { title: 'BTC Options Open Interest', href: '/btc-options-open-interest' },
      ],
    },
    {
      slug: EN_INSIGHTS[1].slug,
      title: 'Qué te dice realmente el open interest de ETH',
      description: 'Una nota práctica para leer el OI de ETH por strike, por vencimiento y siempre con contexto de volatilidad.',
      publishedAt: EN_INSIGHTS[1].publishedAt,
      author: 'Mesa de Research de OIOption',
      category: 'Opciones ETH',
      readTime: '6 min',
      heroEyebrow: 'Nota de mercado',
      intro: [
        'El OI de ETH rara vez se entiende bien como un único número. Lo útil suele estar en la forma que hay debajo.',
        'ETH puede negociar con otra mezcla de vencimientos, skew y ritmo de posicionamiento que BTC. Por eso conviene leerlo por zonas y no solo por total.',
      ],
      sections: [
        { heading: 'La ubicación importa más que el titular', paragraphs: ['Cuando el OI de ETH se acumula cerca del precio activo, merece atención rápida. Cuando está muy disperso, la lectura suele ser menos inmediata.'] },
        { heading: 'Debe leerse con volatilidad', paragraphs: ['Una misma concentración de OI significa cosas distintas si la IV está subiendo, comprimiéndose o moviéndose de forma desigual entre vencimientos.'] },
        { heading: 'Frente y medio plazo no siempre cuentan la misma historia', paragraphs: ['ETH puede verse muy cargado en el frente y mucho más limpio más adelante. Si solo miras el total, te pierdes esa diferencia.'] },
        { heading: 'La lectura más útil', paragraphs: ['Comprueba si el interés está cerca de la zona activa, si el volumen confirma la misma área y si el vencimiento con presión es evidente. Si las tres respuestas son sí, la estructura merece atención.'] },
      ],
      takeawayTitle: 'Versión corta',
      takeaways: ['El OI de ETH vale más por strike y vencimiento que como total único.', 'Léelo junto con IV y calidad de cotización.', 'La pregunta importante es dónde está la presión.'],
      relatedPages: [
        { title: 'ETH Open Interest', href: '/eth-open-interest' },
        { title: 'ETH Options Open Interest', href: '/eth-options-open-interest' },
      ],
    },
    {
      slug: EN_INSIGHTS[2].slug,
      title: 'OI, volumen e IV: tres ángulos para leer el mismo movimiento',
      description: 'Un marco práctico para combinar open interest, volumen e implied volatility en una sola lectura.',
      publishedAt: EN_INSIGHTS[2].publishedAt,
      author: 'Mesa de Research de OIOption',
      category: 'Flujo de trabajo',
      readTime: '7 min',
      heroEyebrow: 'Nota de workflow',
      intro: [
        'Muchos errores en opciones empiezan por confiar demasiado en un solo dato. OI, volumen e IV funcionan mejor cuando se comparan entre sí.',
        'La lectura limpia aparece cuando los tres hablan de la misma zona del chain o cuando discrepan de una forma interesante.',
      ],
      sections: [
        { heading: 'El OI muestra dónde está el inventario', paragraphs: ['El open interest señala dónde siguen abiertas las posiciones y en qué strikes o vencimientos se está acumulando el riesgo.'] },
        { heading: 'El volumen muestra si el mercado sigue activo allí', paragraphs: ['Si el volumen sigue la misma zona que el OI, merece atención. Si no, puede tratarse de inventario pasivo.'] },
        { heading: 'La IV muestra cómo se valora ese riesgo', paragraphs: ['La volatilidad implícita añade la capa de precio: caro, barato, tenso o relativamente calmado.'], bullets: ['OI alto + volumen alto + IV al alza suele ser señal de presión activa.', 'OI alto + volumen bajo puede ser inventario pasivo.', 'Volumen al alza sin mucho cambio en OI suele indicar rotación.'] },
        { heading: 'Una secuencia simple suele ser mejor', paragraphs: ['Empieza por la concentración de OI, confirma con volumen y termina leyendo la IV en la misma zona. Esa secuencia suele dar una lectura más fiable.'] },
      ],
      takeawayTitle: 'Versión corta',
      takeaways: ['El OI muestra dónde está el inventario.', 'El volumen muestra si el mercado sigue activo allí.', 'La IV muestra cómo se está valorando ese riesgo.'],
      relatedPages: [
        { title: 'Crypto Open Interest', href: '/crypto-open-interest' },
        { title: 'Insights', href: '/insights' },
      ],
    },
    ...TRADING_COGNITION_ES_INSIGHTS,
  ],
  fr: [
    {
      slug: EN_INSIGHTS[0].slug,
      title: "Comment lire l'open interest BTC avant l'échéance",
      description: "Une note pratique sur ce que regardent généralement les traders d'options BTC à l'approche de l'échéance.",
      publishedAt: EN_INSIGHTS[0].publishedAt,
      author: 'Desk Research OIOption',
      category: 'Options BTC',
      readTime: '6 min',
      heroEyebrow: 'Note de desk',
      intro: [
        "Avant l'échéance, la bonne question n'est pas seulement combien d'open interest il y a, mais où il se trouve. La localisation pèse souvent plus que la taille brute.",
        "Un gros OI très dispersé peut rester inerte. Un OI plus petit mais concentré près du prix actif et sur l'échéance frontale est souvent bien plus pertinent.",
      ],
      sections: [
        { heading: 'Commencer par la carte des strikes', paragraphs: ["Le total d'OI dit qu'il y a du risque ouvert. La carte des strikes dit si ce risque se trouve à un endroit que le marché peut réellement sentir."], bullets: ['La concentration près du prix actif compte le plus.', 'Un cluster étroit vaut souvent plus qu’une distribution large et faible.', "L'OI lointain redevient important seulement si le prix s'en approche."] },
        { heading: "Puis regarder la courbe d'échéances", paragraphs: ["Une forte concentration sur l'échéance proche signale souvent une pression tactique immédiate. Une courbe plus équilibrée est généralement moins sensible à une seule date."] },
        { heading: 'Volume et qualité des quotes', paragraphs: ["Si les contrats qui attirent l'œil n'ont ni volume ni quotes vivantes, l'OI peut ressembler à un signal important sans réelle portée opérationnelle."] },
        { heading: "Checklist avant l'échéance", paragraphs: ['Je vérifie quatre points : strikes proches dominants, poids du front expiry, confirmation par le volume et quotes encore tradables. Quand tout converge, la structure mérite une vraie attention.'] },
      ],
      takeawayTitle: 'En bref',
      takeaways: ["Ne restez pas au seul chiffre total d'OI.", "Identifiez les strikes et l'échéance qui portent vraiment la pression.", 'Utilisez le volume et la qualité de marché pour filtrer le bruit.'],
      relatedPages: [
        { title: 'BTC Open Interest', href: '/btc-open-interest' },
        { title: 'BTC Options Open Interest', href: '/btc-options-open-interest' },
      ],
    },
    {
      slug: EN_INSIGHTS[1].slug,
      title: "Ce que l'open interest ETH dit vraiment",
      description: "Une note pratique pour lire l'OI ETH par strike, par échéance et avec le contexte de volatilité.",
      publishedAt: EN_INSIGHTS[1].publishedAt,
      author: 'Desk Research OIOption',
      category: 'Options ETH',
      readTime: '6 min',
      heroEyebrow: 'Note marché',
      intro: [
        "L'OI ETH est souvent résumé en un seul chiffre, alors que l'information utile se trouve plutôt dans la forme sous-jacente.",
        'ETH peut avoir un rythme de positionnement, une skew curve et une répartition des échéances très différents de BTC. Il faut donc le lire plus finement.',
      ],
      sections: [
        { heading: 'La localisation prime sur le total', paragraphs: ["Quand l'OI ETH se concentre près du prix actif, le signal devient rapidement pertinent. S'il est diffus, l'impact immédiat est souvent moins clair."] },
        { heading: 'Le lire avec la volatilité', paragraphs: ["La même concentration d'OI n'a pas le même sens si l'IV monte, se compresse ou diverge selon les maturités."] },
        { heading: 'Le front et le moyen terme racontent souvent deux histoires', paragraphs: ['ETH peut être chargé sur le front sans tension particulière plus loin sur la courbe, ou inversement. Le total seul masque souvent cette différence.'] },
        { heading: 'La lecture utile la plus simple', paragraphs: ["Je regarde si l'intérêt se concentre près de la zone active, si le volume confirme la même zone et si l'échéance qui porte la pression saute aux yeux."] },
      ],
      takeawayTitle: 'En bref',
      takeaways: ["L'OI ETH vaut surtout au niveau strike et échéance.", "Lisez-le avec l'IV et la qualité des quotes.", 'La vraie question est où se situe la pression.'],
      relatedPages: [
        { title: 'ETH Open Interest', href: '/eth-open-interest' },
        { title: 'ETH Options Open Interest', href: '/eth-options-open-interest' },
      ],
    },
    {
      slug: EN_INSIGHTS[2].slug,
      title: 'OI, volume et IV : trois angles sur le même mouvement',
      description: "Un cadre pratique pour lire une structure d'options en combinant open interest, volume et volatilité implicite.",
      publishedAt: EN_INSIGHTS[2].publishedAt,
      author: 'Desk Research OIOption',
      category: 'Workflow',
      readTime: '7 min',
      heroEyebrow: 'Note workflow',
      intro: [
        "Beaucoup d'erreurs en options viennent d'une confiance excessive dans un seul indicateur. OI, volume et IV sont plus utiles ensemble qu'isolés.",
        "La lecture devient plus propre quand on compare les trois : même zone, même échéance, même histoire ou au contraire divergence intéressante.",
      ],
      sections: [
        { heading: "L'OI montre où se trouve l'inventaire", paragraphs: ["L'open interest décrit où les positions restent ouvertes et où le risque s'accumule sur la chaîne."] },
        { heading: 'Le volume montre si le marché traite encore là', paragraphs: ['Si le volume confirme la même zone que l’OI, la lecture gagne en crédibilité. Sinon, on est peut-être face à un inventaire passif.'] },
        { heading: "L'IV montre comment ce risque est pricé", paragraphs: ["L'IV ajoute la dimension prix : stress, calme relatif, richesse ou bon marché autour de cette même zone."], bullets: ['OI élevé + volume élevé + IV en hausse peut signaler une demande active.', 'OI élevé + volume faible peut décrire un stock passif.', 'Volume en hausse sans grand changement d’OI peut signaler une rotation.'] },
        { heading: 'Une séquence simple suffit souvent', paragraphs: ['Commencer par la concentration d’OI, vérifier le volume, puis lire l’IV sur les mêmes strikes et maturités donne souvent la vue la plus propre.'] },
      ],
      takeawayTitle: 'En bref',
      takeaways: ["L'OI montre où se situe l'inventaire.", 'Le volume montre si le marché y reste actif.', "L'IV montre comment ce risque est valorisé."],
      relatedPages: [
        { title: 'Crypto Open Interest', href: '/crypto-open-interest' },
        { title: 'Insights', href: '/insights' },
      ],
    },
    ...TRADING_COGNITION_FR_INSIGHTS,
  ],
  ja: [
    {
      slug: EN_INSIGHTS[0].slug,
      title: '満期前の BTC オープンインタレストの読み方',
      description: '満期前に BTC オプショントレーダーが何を見るかを整理した実務メモです。',
      publishedAt: EN_INSIGHTS[0].publishedAt,
      author: 'OIOption リサーチデスク',
      category: 'BTC オプション',
      readTime: '6分',
      heroEyebrow: 'デスクノート',
      intro: [
        '満期前に重要なのは、OI がどれだけ大きいかより、どこに積み上がっているかです。数量より配置が効きます。',
        '遠い strike に広く散った OI は反応が弱いことがあります。一方、現値周辺とフロント限月に集まった OI は市場に効きやすくなります。',
      ],
      sections: [
        { heading: 'まず総量ではなく strike 分布', paragraphs: ['総 OI はポジションが存在することしか示しません。実際に市場が意識する位置かどうかは strike map を見ないと分かりません。'], bullets: ['現値近辺の集中は重要度が高い。', '狭いクラスターは広く浅い分布より注目に値する。', '遠い OI は価格が近づくまで優先度が下がりやすい。'] },
        { heading: '次に限月の配分', paragraphs: ['フロント満期に偏ると短期的な圧力が強まりやすく、複数満期に分散していれば単一日付への感応度は下がりやすいです。'] },
        { heading: '出来高と気配の質で確認', paragraphs: ['目立つ OI があっても、出来高が薄く気配が古ければ、実務上は弱いシグナルです。'] },
        { heading: '満期前の簡単なチェック', paragraphs: ['近い strike の大口、フロント満期の比重、出来高の裏付け、まだ取引可能な気配。この4点が揃う時に構造を重く見ます。'] },
      ],
      takeawayTitle: '要点',
      takeaways: ['BTC OI の見出し数字だけで判断しない。', 'どの strike とどの満期に圧力があるかを確認する。', '出来高と気配品質でノイズを落とす。'],
      relatedPages: [
        { title: 'BTC Open Interest', href: '/btc-open-interest' },
        { title: 'BTC Options Open Interest', href: '/btc-options-open-interest' },
      ],
    },
    {
      slug: EN_INSIGHTS[1].slug,
      title: 'ETH オープンインタレストが実際に示すもの',
      description: 'ETH OI を strike、expiry、ボラティリティ文脈で読むための実務ノートです。',
      publishedAt: EN_INSIGHTS[1].publishedAt,
      author: 'OIOption リサーチデスク',
      category: 'ETH オプション',
      readTime: '6分',
      heroEyebrow: 'マーケットノート',
      intro: [
        'ETH OI は単一の数字で語られがちですが、実際に意味を持つのはその下の形です。',
        'ETH は BTC と異なる満期構造や skew を持つことがあり、同じ OI でも解釈が変わります。',
      ],
      sections: [
        { heading: '総量より位置', paragraphs: ['ETH OI が現値近くに集中していれば即効性のある構造として見やすく、広く散っていれば短期の重みは落ちやすいです。'] },
        { heading: 'IV と一緒に読む', paragraphs: ['同じ OI 集中でも、IV が上昇しているのか圧縮しているのかで意味は変わります。'] },
        { heading: 'フロントと中期は別の話をする', paragraphs: ['フロントだけが混んでいて先が静かなこともあれば、その逆もあります。総量だけではこの差を見落とします。'] },
        { heading: '一番使いやすい読み方', paragraphs: ['活発な価格帯に集中しているか、出来高が同じ場所を支えているか、圧力がどの満期にあるか。この3点を揃えて見ます。'] },
      ],
      takeawayTitle: '要点',
      takeaways: ['ETH OI は strike と expiry の粒度で見る方が有用。', 'IV と気配品質を一緒に読む。', '重要なのは総量より圧力の位置。'],
      relatedPages: [
        { title: 'ETH Open Interest', href: '/eth-open-interest' },
        { title: 'ETH Options Open Interest', href: '/eth-options-open-interest' },
      ],
    },
    {
      slug: EN_INSIGHTS[2].slug,
      title: 'OI・出来高・IV を同じ値動きから読む',
      description: 'OI、出来高、IV を別々にではなく一緒に読むための実務フレームです。',
      publishedAt: EN_INSIGHTS[2].publishedAt,
      author: 'OIOption リサーチデスク',
      category: 'ワークフロー',
      readTime: '7分',
      heroEyebrow: 'ワークフローノート',
      intro: [
        'オプションでの誤読は、単一指標の過信から始まることが多いです。OI、出来高、IV はセットで見た方が強いです。',
        '3つが同じ領域を指しているのか、それとも食い違っているのかを比べると、構造が見えやすくなります。',
      ],
      sections: [
        { heading: 'OI は在庫の位置を示す', paragraphs: ['OI はどの strike と expiry にポジションが残っているかを示す在庫マップです。'] },
        { heading: '出来高は今もその場所で取引されているかを示す', paragraphs: ['OI と同じ領域で出来高も出ていれば、構造の信頼度は上がります。出来高が弱ければ受動的在庫の可能性があります。'] },
        { heading: 'IV はそのリスクがどう価格付けされているかを示す', paragraphs: ['IV は価格面です。同じ領域が高いのか安いのか、緊張しているのか落ち着いているのかを補足します。'], bullets: ['OI 高 + 出来高高 + IV 上昇は需要やストレスの活発化を示しやすい。', 'OI 高 + 出来高低は受動的在庫を示しやすい。', '出来高増でも OI 変化が小さければローテーションの可能性がある。'] },
        { heading: '単純な順番の方が実務では強い', paragraphs: ['まず OI の集中、次に出来高の確認、最後に同じ領域で IV を見る。この順番が一番ぶれにくいです。'] },
      ],
      takeawayTitle: '要点',
      takeaways: ['OI は在庫の位置。', '出来高は今もそこで取引されているか。', 'IV はそのリスクの価格。'],
      relatedPages: [
        { title: 'Crypto Open Interest', href: '/crypto-open-interest' },
        { title: 'Insights', href: '/insights' },
      ],
    },
    ...TRADING_COGNITION_JA_INSIGHTS,
  ],
  ko: [
    {
      slug: EN_INSIGHTS[0].slug,
      title: '만기 전 BTC 옵션 OI 읽는 법',
      description: '만기 전 BTC 옵션 트레이더가 실제로 무엇을 보는지 정리한 실무 노트입니다.',
      publishedAt: EN_INSIGHTS[0].publishedAt,
      author: 'OIOption 리서치 데스크',
      category: 'BTC 옵션',
      readTime: '6분',
      heroEyebrow: '데스크 노트',
      intro: [
        '만기 전에 중요한 것은 OI 총량보다 어디에 쌓였는가입니다. 크기보다 위치가 더 자주 작동합니다.',
        '멀리 흩어진 큰 OI는 시장에 잘 느껴지지 않을 수 있지만, 현물 근처 strike와 front expiry에 몰린 OI는 훨씬 민감하게 작용합니다.',
      ],
      sections: [
        { heading: '총량보다 strike map부터', paragraphs: ['총 OI는 포지션이 존재한다는 사실만 보여줍니다. 시장이 실제로 느끼는 위치인지는 strike 분포를 봐야 알 수 있습니다.'], bullets: ['현물 근처 집중은 우선순위가 높습니다.', '좁고 두꺼운 클러스터가 넓고 얕은 분포보다 더 중요합니다.', '먼 strike의 OI는 가격이 접근할 때까지 중요도가 낮아집니다.'] },
        { heading: '다음은 만기 구조', paragraphs: ['front expiry 비중이 높으면 단기 압력이 강할 가능성이 크고, 여러 만기로 분산되면 특정 날짜 민감도는 낮아지는 편입니다.'] },
        { heading: '거래량과 호가 품질로 확인', paragraphs: ['눈에 띄는 OI가 있어도 거래량이 약하고 호가가 stale이면, 실전에서는 약한 시그널일 수 있습니다.'] },
        { heading: '만기 전 체크리스트', paragraphs: ['근처 strike 대형 포지션, front expiry 지배 여부, 거래량 확인, 실거래 가능한 호가. 네 가지가 같이 맞을 때 구조를 더 신뢰합니다.'] },
      ],
      takeawayTitle: '핵심 요약',
      takeaways: ['BTC OI 헤드라인 숫자만 보지 마세요.', '어느 strike와 어느 만기에 압력이 있는지 확인하세요.', '거래량과 호가 품질로 구조적 노이즈를 걸러내세요.'],
      relatedPages: [
        { title: 'BTC Open Interest', href: '/btc-open-interest' },
        { title: 'BTC Options Open Interest', href: '/btc-options-open-interest' },
      ],
    },
    {
      slug: EN_INSIGHTS[1].slug,
      title: 'ETH OI가 실제로 말해주는 것',
      description: 'ETH OI를 strike, expiry, 변동성 문맥과 함께 읽기 위한 실무 노트입니다.',
      publishedAt: EN_INSIGHTS[1].publishedAt,
      author: 'OIOption 리서치 데스크',
      category: 'ETH 옵션',
      readTime: '6분',
      heroEyebrow: '마켓 노트',
      intro: [
        'ETH OI는 하나의 숫자로 요약되기 쉽지만, 실제 의미는 그 아래 구조에 있습니다.',
        'ETH는 BTC와 다른 expiry mix와 skew를 보일 수 있기 때문에, 총량보다 분포를 보는 편이 훨씬 낫습니다.',
      ],
      sections: [
        { heading: '총량보다 위치', paragraphs: ['ETH OI가 활성 가격대 근처에 몰려 있으면 빠르게 중요해질 수 있고, 넓게 퍼져 있으면 단기 영향은 덜 직접적일 수 있습니다.'] },
        { heading: 'IV와 함께 읽어야 한다', paragraphs: ['같은 OI 집중도라도 IV가 상승하는지 압축되는지에 따라 해석은 달라집니다.'] },
        { heading: '근월과 중기 구조는 다른 이야기를 한다', paragraphs: ['근월만 붐비고 뒤쪽은 조용할 수 있고, 그 반대일 수도 있습니다. 총량만 보면 이 차이를 놓치게 됩니다.'] },
        { heading: '가장 단순한 실전 읽기', paragraphs: ['활성 가격대 근처에 집중됐는지, 거래량이 같은 구간을 지지하는지, 압력이 어느 만기에 있는지부터 확인합니다.'] },
      ],
      takeawayTitle: '핵심 요약',
      takeaways: ['ETH OI는 strike와 expiry 수준에서 보는 편이 더 유용합니다.', 'IV와 호가 품질을 함께 읽으세요.', '중요한 것은 총량보다 압력의 위치입니다.'],
      relatedPages: [
        { title: 'ETH Open Interest', href: '/eth-open-interest' },
        { title: 'ETH Options Open Interest', href: '/eth-options-open-interest' },
      ],
    },
    {
      slug: EN_INSIGHTS[2].slug,
      title: 'OI, 거래량, IV를 한 움직임에서 함께 읽기',
      description: 'OI, 거래량, IV를 하나의 워크플로로 결합해 읽는 실전 프레임워크입니다.',
      publishedAt: EN_INSIGHTS[2].publishedAt,
      author: 'OIOption 리서치 데스크',
      category: '워크플로',
      readTime: '7분',
      heroEyebrow: '워크플로 노트',
      intro: [
        '옵션에서의 오독은 한 지표를 과신하는 순간 시작됩니다. OI, 거래량, IV는 함께 볼 때 더 강합니다.',
        '세 지표가 같은 구간을 가리키는지, 아니면 서로 다른 이야기를 하는지 비교해야 구조가 선명해집니다.',
      ],
      sections: [
        { heading: 'OI는 재고의 위치를 보여준다', paragraphs: ['OI는 어떤 strike와 expiry에 포지션이 남아 있는지 보여주는 재고 지도입니다.'] },
        { heading: '거래량은 시장이 아직 그곳에서 거래하는지 보여준다', paragraphs: ['OI와 거래량이 같은 구간에 모이면 구조 해석의 신뢰도가 올라갑니다. 거래량이 약하면 수동 재고일 수 있습니다.'] },
        { heading: 'IV는 그 위험이 어떻게 가격화되는지 보여준다', paragraphs: ['IV는 가격 레이어입니다. 같은 구간이 비싼지, 싼지, 긴장됐는지, 차분한지 보여줍니다.'], bullets: ['높은 OI + 높은 거래량 + 상승 IV는 수요나 스트레스가 활성화됐을 수 있습니다.', '높은 OI + 낮은 거래량은 수동 재고일 수 있습니다.', '거래량만 늘고 OI 변화가 작으면 롤링이나 회전일 수 있습니다.'] },
        { heading: '단순한 순서가 더 낫다', paragraphs: ['OI 집중을 보고, 거래량으로 확인하고, 마지막으로 같은 구간의 IV를 봅니다. 이 순서가 가장 실용적입니다.'] },
      ],
      takeawayTitle: '핵심 요약',
      takeaways: ['OI는 재고의 위치를 보여줍니다.', '거래량은 시장이 아직 그곳에 있는지 보여줍니다.', 'IV는 그 위험의 가격을 보여줍니다.'],
      relatedPages: [
        { title: 'Crypto Open Interest', href: '/crypto-open-interest' },
        { title: 'Insights', href: '/insights' },
      ],
    },
    ...TRADING_COGNITION_KO_INSIGHTS,
  ],
  pt: [
    {
      slug: EN_INSIGHTS[0].slug,
      title: 'Como ler o open interest de BTC antes do vencimento',
      description: 'Uma nota prática sobre o que traders de opções de BTC costumam observar perto do vencimento.',
      publishedAt: EN_INSIGHTS[0].publishedAt,
      author: 'Research Desk da OIOption',
      category: 'Opções BTC',
      readTime: '6 min',
      heroEyebrow: 'Desk note',
      intro: [
        'Perto do vencimento, a pergunta útil não é apenas quanto OI existe, mas onde ele está concentrado. A localização normalmente pesa mais do que o número bruto.',
        'Um OI grande e espalhado pode ter pouco efeito. Um OI menor, mas concentrado perto do preço ativo e do front expiry, costuma importar muito mais.',
      ],
      sections: [
        { heading: 'Comece pelo mapa de strikes', paragraphs: ['O total de OI só mostra que há estoque de risco aberto. O mapa de strikes mostra se esse estoque está numa zona que o mercado realmente sente.'], bullets: ['Concentração perto do preço ativo tende a importar mais.', 'Um cluster estreito costuma valer mais do que uma distribuição muito aberta.', 'OI distante volta a ganhar relevância quando o preço se aproxima.'] },
        { heading: 'Depois olhe a curva de vencimentos', paragraphs: ['Se o front expiry domina, a pressão de curto prazo tende a ser maior. Se o interesse está distribuído ao longo da curva, a sensibilidade a uma única data costuma cair.'] },
        { heading: 'Volume e qualidade de cotação', paragraphs: ['Se os contratos chamam atenção no OI, mas não têm volume nem quotes vivos, a leitura pode ser mais ruído estrutural do que sinal operacional.'] },
        { heading: 'Checklist curto antes do vencimento', paragraphs: ['Eu verifico quatro pontos: strikes próximos relevantes, peso do front expiry, confirmação por volume e quotes ainda negociáveis. Quando tudo converge, a estrutura merece atenção.'] },
      ],
      takeawayTitle: 'Resumo curto',
      takeaways: ['Não pare no número agregado de OI.', 'Confirme quais strikes e qual vencimento carregam a pressão.', 'Use volume e qualidade de book para filtrar ruído.'],
      relatedPages: [
        { title: 'BTC Open Interest', href: '/btc-open-interest' },
        { title: 'BTC Options Open Interest', href: '/btc-options-open-interest' },
      ],
    },
    {
      slug: EN_INSIGHTS[1].slug,
      title: 'O que o open interest de ETH realmente mostra',
      description: 'Uma nota prática para ler o OI de ETH por strike, vencimento e contexto de volatilidade.',
      publishedAt: EN_INSIGHTS[1].publishedAt,
      author: 'Research Desk da OIOption',
      category: 'Opções ETH',
      readTime: '6 min',
      heroEyebrow: 'Market note',
      intro: [
        'O OI de ETH costuma ser resumido em um número único, mas a leitura útil normalmente está na forma por baixo dele.',
        'ETH pode negociar com uma mistura de vencimentos, skew e ritmo de posicionamento diferente de BTC. Por isso vale ler a estrutura, não só o total.',
      ],
      sections: [
        { heading: 'A localização importa mais do que o total', paragraphs: ['Quando o OI de ETH se concentra perto da zona ativa de preço, ele tende a merecer atenção rápida. Se estiver espalhado, o efeito imediato costuma ser menos claro.'] },
        { heading: 'Leia junto com IV', paragraphs: ['A mesma concentração de OI muda de significado dependendo de a IV estar subindo, comprimindo ou divergindo entre vencimentos.'] },
        { heading: 'Frente e médio prazo contam histórias diferentes', paragraphs: ['ETH pode estar carregado no curtíssimo prazo e tranquilo mais à frente, ou o contrário. Olhar apenas o total esconde essa diferença.'] },
        { heading: 'A leitura prática mais simples', paragraphs: ['Verifique se o interesse está perto da zona ativa, se o volume confirma a mesma área e em qual vencimento a pressão aparece.'] },
      ],
      takeawayTitle: 'Resumo curto',
      takeaways: ['OI de ETH costuma ser mais útil por strike e vencimento.', 'Leia junto com IV e qualidade de cotação.', 'A pergunta principal é onde a pressão está.'],
      relatedPages: [
        { title: 'ETH Open Interest', href: '/eth-open-interest' },
        { title: 'ETH Options Open Interest', href: '/eth-options-open-interest' },
      ],
    },
    {
      slug: EN_INSIGHTS[2].slug,
      title: 'OI, volume e IV: lendo o mesmo movimento por três ângulos',
      description: 'Um framework prático para combinar open interest, volume e volatilidade implícita numa única leitura.',
      publishedAt: EN_INSIGHTS[2].publishedAt,
      author: 'Research Desk da OIOption',
      category: 'Workflow',
      readTime: '7 min',
      heroEyebrow: 'Workflow note',
      intro: [
        'Muitos erros em opções começam quando um único indicador recebe confiança demais. OI, volume e IV funcionam melhor em conjunto.',
        'A leitura fica mais limpa quando os três apontam para a mesma zona ou quando a divergência entre eles é a própria mensagem.',
      ],
      sections: [
        { heading: 'OI mostra onde o inventário está', paragraphs: ['O open interest é o mapa do estoque de risco: onde ainda existem posições abertas por strike e vencimento.'] },
        { heading: 'Volume mostra se o mercado ainda negocia ali', paragraphs: ['Se o volume confirma a mesma zona do OI, a estrutura ganha força. Se não, pode ser apenas inventário passivo.'] },
        { heading: 'IV mostra como esse risco é precificado', paragraphs: ['A IV adiciona a camada de preço: caro, barato, pressionado ou relativamente calmo.'], bullets: ['OI alto + volume alto + IV em alta pode indicar demanda ativa.', 'OI alto + volume baixo pode significar inventário passivo.', 'Volume em alta sem muita mudança de OI pode sugerir rotação.'] },
        { heading: 'Uma sequência simples costuma bastar', paragraphs: ['Comece pela concentração de OI, confirme com volume e termine lendo a IV na mesma área. Essa sequência é prática e robusta.'] },
      ],
      takeawayTitle: 'Resumo curto',
      takeaways: ['OI mostra onde o inventário está.', 'Volume mostra se o mercado continua ativo ali.', 'IV mostra como esse risco está sendo precificado.'],
      relatedPages: [
        { title: 'Crypto Open Interest', href: '/crypto-open-interest' },
        { title: 'Insights', href: '/insights' },
      ],
    },
    ...TRADING_COGNITION_PT_INSIGHTS,
  ],
  ru: [
    {
      slug: EN_INSIGHTS[0].slug,
      title: 'Как читать BTC open interest перед экспирацией',
      description: 'Практическая заметка о том, на что обычно смотрят трейдеры BTC-опционов перед экспирацией.',
      publishedAt: EN_INSIGHTS[0].publishedAt,
      author: 'Research Desk OIOption',
      category: 'BTC опционы',
      readTime: '6 мин',
      heroEyebrow: 'Desk note',
      intro: [
        'Перед экспирацией важен не только размер OI, но и то, где он расположен. Расположение позиции обычно важнее голого итога.',
        'Большой, но рассеянный OI может почти не влиять на рынок. Более компактный OI рядом с текущей ценой и фронтальной датой часто влияет сильнее.',
      ],
      sections: [
        { heading: 'Сначала карта страйков', paragraphs: ['Общий OI говорит лишь о наличии открытого риска. Карта страйков показывает, находится ли этот риск там, где рынок действительно его чувствует.'], bullets: ['Концентрация возле активной цены обычно важнее.', 'Узкий кластер чаще важнее широкой размазанной структуры.', 'Дальний OI становится важнее, когда цена начинает к нему приближаться.'] },
        { heading: 'Затем кривая экспираций', paragraphs: ['Если фронтальная экспирация доминирует, краткосрочное давление обычно выше. Если интерес распределен по кривой, чувствительность к одной дате ниже.'] },
        { heading: 'Объем и качество котировок', paragraphs: ['Если по контрактам высокий OI, но почти нет объема и живых котировок, структура может быть скорее фоном, чем рабочим сигналом.'] },
        { heading: 'Короткий чек-лист перед экспирацией', paragraphs: ['Смотрю на крупные страйки рядом с рынком, вес фронтальной даты, подтверждение объемом и качество видимых котировок. Когда все совпадает, структуру стоит воспринимать серьезно.'] },
      ],
      takeawayTitle: 'Коротко',
      takeaways: ['Не останавливайтесь на заголовочном числе BTC OI.', 'Проверьте, какие страйки и какая экспирация несут давление.', 'Используйте объем и качество котировок, чтобы убрать шум.'],
      relatedPages: [
        { title: 'BTC Open Interest', href: '/btc-open-interest' },
        { title: 'BTC Options Open Interest', href: '/btc-options-open-interest' },
      ],
    },
    {
      slug: EN_INSIGHTS[1].slug,
      title: 'Что на самом деле показывает ETH open interest',
      description: 'Практическая заметка о том, как читать ETH OI по страйкам, срокам и волатильности.',
      publishedAt: EN_INSIGHTS[1].publishedAt,
      author: 'Research Desk OIOption',
      category: 'ETH опционы',
      readTime: '6 мин',
      heroEyebrow: 'Market note',
      intro: [
        'ETH OI часто сводят к одному числу, но полезный сигнал обычно находится в форме этого распределения.',
        'У ETH может быть другая смесь сроков, skew и ритм позиционирования, чем у BTC. Поэтому смотреть нужно глубже, чем просто на итог.',
      ],
      sections: [
        { heading: 'Место важнее общего числа', paragraphs: ['Если ETH OI сконцентрирован возле активной ценовой зоны, это быстро становится важным. Если распределение размазано, немедленный эффект обычно слабее.'] },
        { heading: 'Нужно читать вместе с IV', paragraphs: ['Одна и та же концентрация OI означает разное, если IV растет, сжимается или ведет себя по-разному по срокам.'] },
        { heading: 'Фронт и средний срок часто рассказывают разную историю', paragraphs: ['ETH может быть перегружен на фронте и спокоен дальше по кривой, либо наоборот. Одно число этого не покажет.'] },
        { heading: 'Самая практичная схема чтения', paragraphs: ['Посмотрите, есть ли концентрация возле активной зоны, подтверждается ли она объемом и на каком сроке сидит давление.'] },
      ],
      takeawayTitle: 'Коротко',
      takeaways: ['ETH OI полезнее на уровне страйков и сроков.', 'Читайте его вместе с IV и качеством котировок.', 'Главный вопрос — где именно находится давление.'],
      relatedPages: [
        { title: 'ETH Open Interest', href: '/eth-open-interest' },
        { title: 'ETH Options Open Interest', href: '/eth-options-open-interest' },
      ],
    },
    {
      slug: EN_INSIGHTS[2].slug,
      title: 'OI, объем и IV: три угла для чтения одного движения',
      description: 'Практический фреймворк для чтения структуры опционов через open interest, объем и implied volatility вместе.',
      publishedAt: EN_INSIGHTS[2].publishedAt,
      author: 'Research Desk OIOption',
      category: 'Workflow',
      readTime: '7 мин',
      heroEyebrow: 'Workflow note',
      intro: [
        'Многие ошибки в опционах начинаются с чрезмерной веры в один показатель. OI, объем и IV гораздо сильнее работают вместе.',
        'Чистая картина появляется, когда вы сравниваете все три сигнала: совпадают ли они по одной зоне или расходятся по важной причине.',
      ],
      sections: [
        { heading: 'OI показывает, где лежит инвентарь', paragraphs: ['Open interest — это карта открытого риска по страйкам и срокам.'] },
        { heading: 'Объем показывает, торгуется ли рынок там сейчас', paragraphs: ['Если объем подтверждает ту же зону, что и OI, структура становится убедительнее. Если нет, это может быть пассивный инвентарь.'] },
        { heading: 'IV показывает, как этот риск оценивается', paragraphs: ['IV добавляет ценовой слой: дорого, дешево, напряженно или относительно спокойно.'], bullets: ['Высокий OI + высокий объем + растущий IV часто указывает на активный спрос или стресс.', 'Высокий OI + низкий объем может означать пассивный инвентарь.', 'Рост объема без сильного изменения OI может означать ротацию.'] },
        { heading: 'Простая последовательность часто лучше сложной', paragraphs: ['Сначала ищите концентрацию OI, затем проверяйте объем, затем читайте IV на тех же страйках и сроках. Такой порядок обычно самый практичный.'] },
      ],
      takeawayTitle: 'Коротко',
      takeaways: ['OI показывает, где лежит инвентарь.', 'Объем показывает, активен ли рынок там сейчас.', 'IV показывает, как этот риск оценивается.'],
      relatedPages: [
        { title: 'Crypto Open Interest', href: '/crypto-open-interest' },
        { title: 'Insights', href: '/insights' },
      ],
    },
    ...TRADING_COGNITION_RU_INSIGHTS,
  ],
}

const INSIGHTS_UI: Record<Locale, InsightsUiCopy> = {
  en: {
    pageBadge: 'Research Notes',
    pageTitle: 'Market Insights',
    pageDescription:
      'Practical notes on crypto open interest, BTC and ETH options structure, and how traders usually separate useful positioning signals from noise.',
    recentArticlesTitle: 'Latest research notes',
    recentArticlesDescription:
      'A focused readout of the 10 most recent notes for tracking current market structure and actionable trading context.',
    archiveTitle: 'Monthly research archive',
    archiveDescription:
      'Prior research is organized by month to preserve the market-structure record across different regimes.',
    articlesCountLabel: 'notes',
    readArticle: 'Read article',
    relatedPagesTitle: 'Related pages',
    openPage: 'Open page',
    backToInsights: 'Back to insights',
    articleDossierTitle: 'Research Dossier',
    articleOutlineTitle: 'On this page',
    introLabel: 'Executive summary',
    takeawaysLabel: 'Key takeaways',
    publishedLabel: 'Published',
    updatedLabel: 'Updated',
    authorLabel: 'Author',
    readTimeLabel: 'Reading time',
    reportTypeLabel: 'Report type',
    disclosureFallbackTitle: 'Disclosure',
  },
  zh: {
    pageBadge: '研究笔记',
    pageTitle: '市场洞察',
    pageDescription: '围绕加密期权持仓、BTC 与 ETH 结构，以及如何把有效信号和噪音区分开来的实用文章。',
    recentArticlesTitle: '最新研究稿',
    recentArticlesDescription: '聚焦最近发布的 10 篇研究，便于快速跟踪当下市场结构与交易线索。',
    archiveTitle: '月度研究归档',
    archiveDescription: '过往研究按月份沉淀，保留完整研究脉络，便于回看不同阶段的市场结构变化。',
    articlesCountLabel: '篇',
    readArticle: '阅读文章',
    relatedPagesTitle: '相关页面',
    openPage: '打开页面',
    backToInsights: '返回文章列表',
    articleDossierTitle: '研究档案',
    articleOutlineTitle: '本文目录',
    introLabel: '执行摘要',
    takeawaysLabel: '核心结论',
    publishedLabel: '发布时间',
    updatedLabel: '更新时间',
    authorLabel: '作者',
    readTimeLabel: '阅读时长',
    reportTypeLabel: '稿件类型',
    disclosureFallbackTitle: '披露说明',
  },
  es: {
    pageBadge: 'Notas de research',
    pageTitle: 'Insights de mercado',
    pageDescription:
      'Notas prácticas sobre open interest cripto, estructura de opciones BTC y ETH y cómo separar señales útiles del ruido.',
    recentArticlesTitle: 'Últimas notas de research',
    recentArticlesDescription:
      'Una lectura concentrada de las 10 notas más recientes para seguir la estructura actual del mercado y el contexto operativo.',
    archiveTitle: 'Archivo mensual de research',
    archiveDescription:
      'La investigación previa se organiza por mes para conservar el registro de estructura de mercado en distintos regímenes.',
    articlesCountLabel: 'notas',
    readArticle: 'Leer artículo',
    relatedPagesTitle: 'Páginas relacionadas',
    openPage: 'Abrir página',
    backToInsights: 'Volver a insights',
    articleDossierTitle: 'Ficha de research',
    articleOutlineTitle: 'En esta página',
    introLabel: 'Resumen ejecutivo',
    takeawaysLabel: 'Puntos clave',
    publishedLabel: 'Publicado',
    updatedLabel: 'Actualizado',
    authorLabel: 'Autor',
    readTimeLabel: 'Tiempo de lectura',
    reportTypeLabel: 'Tipo de informe',
    disclosureFallbackTitle: 'Divulgación',
  },
  fr: {
    pageBadge: 'Notes de research',
    pageTitle: 'Market insights',
    pageDescription:
      'Notes pratiques sur le crypto open interest, la structure des options BTC/ETH et la manière de distinguer signal utile et bruit.',
    recentArticlesTitle: 'Dernières notes de recherche',
    recentArticlesDescription:
      'Une lecture ciblée des 10 notes les plus récentes pour suivre la structure actuelle du marché et le contexte d’exécution.',
    archiveTitle: 'Archive mensuelle de recherche',
    archiveDescription:
      'Les recherches antérieures sont organisées par mois afin de conserver le fil des structures de marché selon les régimes.',
    articlesCountLabel: 'notes',
    readArticle: "Lire l'article",
    relatedPagesTitle: 'Pages liées',
    openPage: 'Ouvrir la page',
    backToInsights: 'Retour aux insights',
    articleDossierTitle: 'Dossier de recherche',
    articleOutlineTitle: 'Sur cette page',
    introLabel: 'Résumé exécutif',
    takeawaysLabel: 'Points clés',
    publishedLabel: 'Publié',
    updatedLabel: 'Mis à jour',
    authorLabel: 'Auteur',
    readTimeLabel: 'Temps de lecture',
    reportTypeLabel: 'Type de rapport',
    disclosureFallbackTitle: 'Divulgation',
  },
  ja: {
    pageBadge: 'リサーチノート',
    pageTitle: 'マーケットインサイト',
    pageDescription: '暗号資産 OI、BTC/ETH オプション構造、ノイズと有効シグナルの切り分けに関する実務ノートです。',
    recentArticlesTitle: '最新リサーチノート',
    recentArticlesDescription: '直近10本のリサーチに絞り、現在の市場構造と取引判断の文脈を素早く追跡できます。',
    archiveTitle: '月次リサーチアーカイブ',
    archiveDescription: '過去のリサーチを月別に整理し、市場局面ごとの構造変化を継続的に確認できるようにします。',
    articlesCountLabel: '本',
    readArticle: '記事を読む',
    relatedPagesTitle: '関連ページ',
    openPage: 'ページを開く',
    backToInsights: 'インサイト一覧へ戻る',
    articleDossierTitle: 'リサーチファイル',
    articleOutlineTitle: '目次',
    introLabel: 'エグゼクティブサマリー',
    takeawaysLabel: '主要ポイント',
    publishedLabel: '公開日',
    updatedLabel: '更新日',
    authorLabel: '著者',
    readTimeLabel: '読了時間',
    reportTypeLabel: 'レポート種別',
    disclosureFallbackTitle: '開示事項',
  },
  ko: {
    pageBadge: '리서치 노트',
    pageTitle: '마켓 인사이트',
    pageDescription: '크립토 OI, BTC/ETH 옵션 구조, 그리고 유의미한 시그널과 노이즈를 구분하는 방법에 대한 실무 노트입니다.',
    recentArticlesTitle: '최신 리서치 노트',
    recentArticlesDescription: '최근 10개 리서치에 집중해 현재 시장 구조와 실행 가능한 트레이딩 맥락을 빠르게 추적합니다.',
    archiveTitle: '월별 리서치 아카이브',
    archiveDescription: '이전 리서치는 월별로 정리해 시장 국면별 구조 변화를 이어서 확인할 수 있게 합니다.',
    articlesCountLabel: '건',
    readArticle: '기사 읽기',
    relatedPagesTitle: '관련 페이지',
    openPage: '페이지 열기',
    backToInsights: '인사이트로 돌아가기',
    articleDossierTitle: '리서치 파일',
    articleOutlineTitle: '이 페이지의 구성',
    introLabel: '요약',
    takeawaysLabel: '핵심 포인트',
    publishedLabel: '게시일',
    updatedLabel: '수정일',
    authorLabel: '작성자',
    readTimeLabel: '읽기 시간',
    reportTypeLabel: '리포트 유형',
    disclosureFallbackTitle: '공시',
  },
  pt: {
    pageBadge: 'Notas de research',
    pageTitle: 'Insights de mercado',
    pageDescription:
      'Notas práticas sobre open interest cripto, estrutura de opções BTC/ETH e como separar sinal útil de ruído.',
    recentArticlesTitle: 'Notas de research mais recentes',
    recentArticlesDescription:
      'Uma leitura concentrada das 10 notas mais recentes para acompanhar a estrutura atual do mercado e o contexto de negociação.',
    archiveTitle: 'Arquivo mensal de research',
    archiveDescription:
      'A pesquisa anterior é organizada por mês para preservar o histórico da estrutura de mercado em diferentes regimes.',
    articlesCountLabel: 'notas',
    readArticle: 'Ler artigo',
    relatedPagesTitle: 'Páginas relacionadas',
    openPage: 'Abrir página',
    backToInsights: 'Voltar para insights',
    articleDossierTitle: 'Dossie de research',
    articleOutlineTitle: 'Nesta pagina',
    introLabel: 'Resumo executivo',
    takeawaysLabel: 'Pontos principais',
    publishedLabel: 'Publicado em',
    updatedLabel: 'Atualizado em',
    authorLabel: 'Autor',
    readTimeLabel: 'Tempo de leitura',
    reportTypeLabel: 'Tipo de relatorio',
    disclosureFallbackTitle: 'Divulgacao',
  },
  ru: {
    pageBadge: 'Research notes',
    pageTitle: 'Инсайты рынка',
    pageDescription:
      'Практические заметки о crypto open interest, структуре BTC/ETH-опционов и о том, как отделять полезный сигнал от шума.',
    recentArticlesTitle: 'Последние research notes',
    recentArticlesDescription:
      'Фокус на 10 последних материалах, чтобы быстро отслеживать текущую структуру рынка и торговый контекст.',
    archiveTitle: 'Ежемесячный архив исследований',
    archiveDescription:
      'Предыдущие исследования организованы по месяцам, сохраняя исследовательскую линию по разным рыночным режимам.',
    articlesCountLabel: 'материалов',
    readArticle: 'Читать статью',
    relatedPagesTitle: 'Связанные страницы',
    openPage: 'Открыть страницу',
    backToInsights: 'Назад к insights',
    articleDossierTitle: 'Исследовательское досье',
    articleOutlineTitle: 'На этой странице',
    introLabel: 'Краткое резюме',
    takeawaysLabel: 'Ключевые выводы',
    publishedLabel: 'Опубликовано',
    updatedLabel: 'Обновлено',
    authorLabel: 'Автор',
    readTimeLabel: 'Время чтения',
    reportTypeLabel: 'Тип материала',
    disclosureFallbackTitle: 'Раскрытие информации',
  },
}

export const INSIGHTS = EN_INSIGHTS

export function getInsights(locale: Locale): InsightArticle[] {
  const editorial = getEditorialInsights(locale)
  if (locale === 'en') {
    return [...editorial, ...EN_INSIGHTS].map((article) => attachResearchAuthor(article, locale))
  }

  const localized = LOCALIZED_INSIGHTS[locale]
  if (!localized?.length) {
    return [...editorial, ...EN_INSIGHTS].map((article) => attachResearchAuthor(article, locale))
  }

  const localizedBySlug = new Map(localized.map((article) => [article.slug, article]))
  return [...editorial, ...EN_INSIGHTS].map((article) => attachResearchAuthor(localizedBySlug.get(article.slug) ?? article, locale))
}

export function getInsightBySlug(slug: string, locale: Locale = 'en') {
  return getInsights(locale).find((article) => article.slug === slug)
}

export function hasLocalizedInsight(slug: string, locale: Locale): boolean {
  if (locale === 'en') {
    return false
  }

  return !!LOCALIZED_INSIGHTS[locale]?.some((article) => article.slug === slug)
}

export function getInsightsUi(locale: Locale): InsightsUiCopy {
  return INSIGHTS_UI[locale] ?? INSIGHTS_UI.en
}
