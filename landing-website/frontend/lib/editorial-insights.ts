import type { InsightArticle } from '@/lib/insights'
import type { Locale } from '@/lib/locales/config'

const US_EQUITY_STRUCTURE_SLUG = 'reading-us-equity-structure-through-rates-volatility-and-options'
const TREASURY_WARSH_SLUG = 'the-treasury-choice-facing-a-warsh-fed'
const TRADING_CULTIVATION_SLUG = 'trading-as-cultivation-state-capacity-and-levels'

const EN_EDITORIAL_INSIGHTS: InsightArticle[] = [
  {
    slug: US_EQUITY_STRUCTURE_SLUG,
    title: 'Reading US Equity Structure Through Rates, Index Volatility, and Options',
    description: 'A research workflow for connecting the cash equity tape, Treasury yields, index volatility, and single-stock option structure without forcing one metric to carry the whole narrative.',
    publishedAt: '2026-08-28',
    updatedAt: '2026-08-28',
    author: 'OIOption Research Desk',
    category: 'US Equity Structure',
    readTime: '8 min read',
    heroEyebrow: 'Research Note',
    pillar: 'daily_research',
    commentsEnabled: true,
    reportType: 'Cross-asset structure note',
    locale: 'en',
    sourceLanguage: 'en',
    translationStatus: 'original',
    reviewStatus: 'approved',
    reviewedBy: 'OIOption Editorial',
    reviewedAt: '2026-08-28',
    primaryTopicCluster: 'us-equity-options',
    topicClusters: ['us-equity-options', 'institutional-crypto-execution'],
    topicalKeywords: ['US equities', 'Treasury yields', 'index volatility', 'single-stock options', 'earnings structure'],
    intro: [
      'A US-equity option chain is easier to misread when it is isolated from the market that prices the underlying. A strike cluster is not a thesis by itself. Its relevance depends on the cash trend, the rate backdrop, the index-volatility regime, the event calendar, and whether the same area is still trading.',
      'The useful workflow is not a prediction machine. It is a way to separate a durable structural observation from a headline, and to identify which variable would invalidate the observation first.',
    ],
    sections: [
      {
        heading: 'Start with the cash tape and the rate that discounts it',
        paragraphs: [
          'Begin with price, breadth, and leadership. Then place that move beside the Treasury curve: a stock can rise while its valuation support weakens if real yields, term premium, or funding conditions are moving against long-duration cash flows.',
          'This does not mean every yield increase is bearish. It means the desk should state the transmission path. Is the move about growth, inflation, fiscal supply, or a repricing of risk appetite? Each path changes which equity sectors and option tenors matter.',
        ],
        bullets: [
          'Cash price tells you what is moving; the curve helps explain the discount-rate pressure behind it.',
          'Sector leadership matters because rate sensitivity is not uniform across equities.',
          'An options view is stronger when its rate assumption is explicit and falsifiable.',
        ],
      },
      {
        heading: 'Use index volatility as the regime, not as a stock-specific verdict',
        paragraphs: [
          'Index volatility describes the cost of broad uncertainty. It can be contained while a single stock carries an expensive earnings, litigation, product, or positioning premium. The reverse is also true: broad stress can lift every hedge even when company-specific information is unchanged.',
          'Read index volatility, skew, and term structure before treating a single-stock implied volatility number as a clean signal. The question is whether the premium belongs to the company, the index, or both.',
        ],
      },
      {
        heading: 'Return to the chain: location, expiry, and quote quality',
        paragraphs: [
          'Only after the macro and index context is clear should the chain become the focal point. Look for strike concentration near the active price zone, the expiry carrying the exposure, session volume, open interest, and whether bid-ask quality is still usable.',
          'A concentration may be a hedge, a yield structure, a directional position, or legacy inventory. Public data cannot always identify intent. The disciplined conclusion is therefore conditional: this location matters if price approaches it and the surrounding liquidity remains real.',
        ],
      },
    ],
    takeawayTitle: 'Desk checklist',
    takeaways: [
      'Read cash equity, Treasury yields, index volatility, and the option chain as a sequence rather than four disconnected dashboards.',
      'Treat strike concentration as a location of attention, not proof of direction or dealer behavior.',
      'Use source time, quote quality, and the next invalidation condition before turning public data into a trading claim.',
    ],
    methodologyTitle: 'Methodology',
    methodology: [
      'This is a conceptual workflow for delayed public research. It does not infer customer identity, dealer inventory, or execution intent from public option-chain observations.',
      'The framework is designed to organize cross-asset evidence; it is not an investment recommendation or a live execution model.',
    ],
    disclaimerTitle: 'Risk disclosure',
    disclaimer: ['This article is for research and education only. Equity and options trading can result in substantial losses, and delayed public data is not suitable for execution decisions.'],
    relatedPages: [
      { title: 'US Equity Option Chain', href: '/us-equity-options' },
      { title: 'Macro Expectations', href: '/macro-expectations' },
      { title: 'Institutional Options Execution', href: '/institutional-crypto-execution' },
    ],
  },
  {
    slug: TREASURY_WARSH_SLUG,
    title: 'The Treasury Choice Facing a Warsh Fed: Credibility, Term Premium, and Liquidity',
    description: 'A scenario framework for the policy and political choices facing a Kevin Warsh-led Federal Reserve, centered on the Treasury market rather than a single rate decision.',
    publishedAt: '2026-08-28',
    updatedAt: '2026-08-28',
    author: 'OIOption Research Desk',
    category: 'Macro Column',
    readTime: '10 min read',
    heroEyebrow: 'Macro Scenario',
    pillar: 'macro',
    commentsEnabled: true,
    reportType: 'Policy and market-structure scenario',
    locale: 'en',
    sourceLanguage: 'en',
    translationStatus: 'original',
    reviewStatus: 'approved',
    reviewedBy: 'OIOption Editorial',
    reviewedAt: '2026-08-28',
    primaryTopicCluster: 'us-equity-options',
    topicClusters: ['us-equity-options', 'crypto-options'],
    topicalKeywords: ['US Treasury market', 'Federal Reserve', 'Kevin Warsh', 'term premium', 'Treasury issuance', 'dollar liquidity'],
    intro: [
      'A new Federal Reserve chair inherits more than a policy rate. The office inherits a Treasury market that prices fiscal supply, inflation credibility, growth risk, reserve conditions, and the political legitimacy of the institution in real time.',
      'For a Kevin Warsh-led Fed, the central choice is not simply hawkish versus dovish. It is how to restore or preserve confidence in the reaction function while the Treasury market asks who absorbs duration, at what price, and under which fiscal and political constraints.',
    ],
    sections: [
      {
        heading: 'The first decision is institutional: define independence through conduct',
        paragraphs: [
          'A new chair arrives with incentives to establish authority quickly. That creates a political temptation to make policy legible to the administration or to markets. Yet the Treasury curve values a reaction function that can survive both pressures. Credibility is built less by rhetorical toughness than by repeated consistency between data, forecasts, balance-sheet operations, and communication.',
          'The early task is therefore to separate cooperation from subordination. Treasury financing, growth ambitions, and election incentives can all be acknowledged without allowing them to define the monetary rule.',
        ],
      },
      {
        heading: 'The Treasury problem is bigger than the front-end rate',
        paragraphs: [
          'The front end responds to the expected policy path. The long end also prices term premium: compensation for duration, inflation uncertainty, fiscal supply, volatility, and the risk that the buyer base becomes less price-insensitive. A lower policy rate does not guarantee lower long yields when those forces are rising.',
          'That distinction matters for housing, corporate refinancing, equity multiples, and the dollar. A chair who focuses only on the policy rate can miss the market in which the government actually rolls its debt.',
        ],
        bullets: [
          'Fiscal issuance changes the quantity of duration the market must absorb.',
          'Balance-sheet policy changes the composition of private-sector liquidity and duration.',
          'Clear fiscal boundaries reduce the chance that monetary easing is read as debt monetization.',
        ],
      },
      {
        heading: 'The funding logic: reserves, collateral, dollar, and risk assets',
        paragraphs: [
          'Money reaches markets through plumbing, not slogans. Treasury issuance affects collateral supply. Quantitative tightening or easing changes reserve and duration distribution. Repo conditions, foreign demand, bank balance sheets, and hedging costs determine how smoothly that supply is financed.',
          'Risk assets react to the combined signal. Equities care about the discount rate and earnings conditions. Options care about realized versus implied volatility and hedging flows. Crypto often responds to global dollar liquidity and risk appetite, but it should not be treated as a mechanical proxy for any one Fed action.',
        ],
      },
    ],
    takeawayTitle: 'What to monitor',
    takeaways: [
      'Judge a new chair by the coherence of the reaction function, not a single speech or rate move.',
      'Watch the long-end Treasury yield and term premium alongside policy expectations.',
      'Track issuance, reserves, collateral and dollar funding before reducing the liquidity story to a binary risk-on or risk-off label.',
    ],
    methodologyTitle: 'Scenario discipline',
    methodology: [
      'This article uses a conditional policy scenario. It does not claim knowledge of future Federal Reserve appointments, decisions, or Treasury financing outcomes.',
      'The framework separates institutional incentives, Treasury-market pricing, and monetary plumbing so that each transmission channel can be monitored independently.',
    ],
    citationsTitle: 'Primary reference points',
    citations: [
      { label: 'Federal Reserve, Monetary Policy and Balance Sheet', href: 'https://www.federalreserve.gov/monetarypolicy.htm' },
      { label: 'US Treasury, TreasuryDirect and debt information', href: 'https://treasurydirect.gov/' },
    ],
    disclaimerTitle: 'Risk disclosure',
    disclaimer: ['Macro scenarios are uncertain and can change quickly with data, policy communication, fiscal decisions, and market positioning. This is not investment advice.'],
    relatedPages: [
      { title: 'Macro Expectations', href: '/macro-expectations' },
      { title: 'US Equity Option Chain', href: '/us-equity-options' },
      { title: 'Crypto Options Market', href: '/markets/options' },
    ],
  },
  {
    slug: TRADING_CULTIVATION_SLUG,
    title: 'Trading as Cultivation: State, Capacity, and the Levels of Risk',
    description: 'A trading cognition essay on why the mental capacity required to carry a $100 move is not the capacity required to carry a $100 million move, and how a trader finds an honest level.',
    publishedAt: '2026-08-28',
    updatedAt: '2026-08-28',
    author: 'OIOption Research Desk',
    category: 'Trading Cognition',
    readTime: '10 min read',
    heroEyebrow: 'Cognition Essay',
    pillar: 'trading_cognition',
    commentsEnabled: true,
    reportType: 'Trading cognition and philosophy',
    locale: 'en',
    sourceLanguage: 'en',
    translationStatus: 'original',
    reviewStatus: 'approved',
    reviewedBy: 'OIOption Editorial',
    reviewedAt: '2026-08-28',
    primaryTopicCluster: 'institutional-crypto-execution',
    topicClusters: ['institutional-crypto-execution', 'us-equity-options', 'crypto-options'],
    topicalKeywords: ['trading psychology', 'risk capacity', 'position sizing', 'decision discipline', 'trading philosophy'],
    intro: [
      'Trading is often described as a contest of information or intelligence. It is also a practice of cultivation. The market repeatedly reveals the distance between the position a person can describe calmly and the position that can be carried without losing judgment.',
      'A daily fluctuation of $100 and a daily fluctuation of $100 million are not separated only by zeros. They demand different attention, recovery time, process, liquidity, governance, and emotional capacity. Size does not create a higher level by itself; the ability to remain governed by process under size is the real distinction.',
    ],
    sections: [
      {
        heading: 'State comes before strategy',
        paragraphs: [
          'A trader can understand a setup and still be unable to trade it. Fatigue, urgency, shame after a loss, the need to be right, and fear of missing out change perception before they change the order ticket. Cultivation begins by treating mental state as operating risk, not private decoration.',
          'The practical question is simple: can this position be monitored, reduced, and explained without emotional bargaining? If not, the size is already beyond the trader’s current state, regardless of the model’s expected value.',
        ],
      },
      {
        heading: 'Levels are capacity, not status',
        paragraphs: [
          'It can be useful to think in levels, from a second level to a fourteenth, as a metaphor for capacity. A higher level is not permission to be arrogant. It means more ability to hold uncertainty, preserve capital, coordinate information, and act slowly when the crowd needs speed.',
          'A fourteenth-level process can overwhelm a second-level process because it sees more of the system: liquidity, correlation, operational failure, incentives, time horizon, and the cost of being wrong. But no level is permanent. A bad night, a larger mandate, or a new regime can expose a gap immediately.',
        ],
        bullets: [
          'Level is demonstrated by behavior under stress, not by the size of the last profit.',
          'A smaller honest position is more advanced than a larger position held through denial.',
          'The task is not to imitate another trader’s scale; it is to expand capacity without breaking governance.',
        ],
      },
      {
        heading: 'Find the level that can be repeated',
        paragraphs: [
          'The durable answer is not to ask what one can win today. Ask what process can survive a losing week, a fast market, an operational interruption, and a public review. That is the level at which a trader can compound skill rather than merely borrow confidence from favorable conditions.',
          'Cultivation in trading is therefore not retreat from ambition. It is ambition with a container: risk limits, pre-commitments, review, rest, and the humility to reduce size when the inner state no longer matches the external exposure.',
        ],
      },
    ],
    takeawayTitle: 'A practice, not a slogan',
    takeaways: [
      'Mental state is part of risk management because it changes execution quality before it changes PnL.',
      'Scale should follow proven capacity for process, liquidity, and drawdown, not ego or a single winning period.',
      'Your current level is the largest risk you can hold while remaining honest, reversible, and disciplined.',
    ],
    methodologyTitle: 'Editorial approach',
    methodology: ['This is a philosophical and behavioral framework for trading practice. It does not measure psychological fitness or prescribe a universal position size.'],
    disclaimerTitle: 'Risk disclosure',
    disclaimer: ['This article is for education only. It does not replace risk controls, professional supervision, or individualized financial advice.'],
    relatedPages: [
      { title: 'Trading Cognition, Science & Philosophy', href: '/insights/trading-cognition' },
      { title: 'Institutional Options Execution', href: '/institutional-crypto-execution' },
      { title: 'US Equity Option Chain', href: '/us-equity-options' },
    ],
  },
]

const ZH_EDITORIAL_INSIGHTS: InsightArticle[] = [
  {
    ...EN_EDITORIAL_INSIGHTS[0],
    title: '从利率、指数波动率与期权链理解美股结构',
    description: '把现货价格、美债收益率、指数波动率和个股期权结构放在同一个研究顺序里，而不是让任何单一指标承担整个叙事。',
    author: 'OIOption 研究台',
    category: '美股结构研究',
    readTime: '8 分钟',
    heroEyebrow: '研究稿',
    locale: 'zh',
    sourceLanguage: 'zh',
    translationStatus: 'localized',
    intro: [
      '把美股期权链从标的市场中抽离出来，很容易误读。某个行权价的堆积本身不是观点；它是否重要，取决于现货趋势、利率背景、指数波动率状态、事件日历，以及该价格带是否仍有真实成交。',
      '有用的研究顺序不是预测机器，而是把稳定的结构观察和新闻标题分开，并明确哪一个变量会最先推翻当前判断。',
    ],
    sections: [
      { heading: '先看现货，再看折现它的利率', paragraphs: ['先看价格、市场宽度和领涨结构，再把走势放到美债曲线旁边。实际利率、期限溢价和融资条件变化时，股价即便上涨，长久期现金流的估值支持也可能正在变弱。', '这不代表收益率上升必然利空股票。关键是写清传导路径：它是增长、通胀、财政供给，还是风险偏好的重估？不同路径对应不同的行业敏感度和期权期限。'], bullets: ['现货价格告诉你什么在动，曲线帮助解释折现率压力。', '行业领导力重要，因为利率敏感度并不均匀。', '期权判断只有在利率假设可证伪时才更有价值。'] },
      { heading: '把指数波动率当成状态，而不是个股判词', paragraphs: ['指数波动率描述广义不确定性的价格。指数波动率平稳时，个股仍可能因财报、诉讼、产品或仓位而拥有高溢价；系统性压力升高时，即使公司信息没有变化，所有对冲也会变贵。', '因此应先看指数波动率、偏斜和期限结构，再判断个股 IV。核心问题是：波动率溢价属于公司、指数，还是两者兼有？'] },
      { heading: '最后回到期权链：位置、到期与报价质量', paragraphs: ['宏观和指数背景厘清后，再看行权价集中、承载风险的到期日、当日成交、持仓与买卖价是否可用。', '集中仓位可能是对冲、收益结构、方向仓位或遗留库存。公开数据无法总是识别意图，所以结论必须是条件性的：只有当价格靠近该位置且周边流动性仍然真实时，它才值得被重视。'] },
    ],
    takeawayTitle: '交易台检查表',
    takeaways: ['把现货美股、美债收益率、指数波动率和期权链视为一个顺序，而不是四个孤立面板。', '把行权价集中看作注意力位置，而不是方向或做市商行为的证明。', '在把公开数据变成交易判断前，先确认数据时点、报价质量和失效条件。'],
    methodologyTitle: '研究方法',
    methodology: ['本文用于延迟公开数据研究，不从公开期权链推断客户身份、做市商库存或执行意图。', '该框架用于组织跨资产证据，不构成投资建议或实时执行模型。'],
    disclaimerTitle: '风险提示',
    disclaimer: ['本文仅供研究和教育使用。股票与期权交易可能产生重大损失，延迟公开数据不适用于执行决策。'],
    relatedPages: [{ title: '美股期权链', href: '/us-equity-options' }, { title: '宏观预期', href: '/macro-expectations' }, { title: '机构期权执行', href: '/institutional-crypto-execution' }],
  },
  {
    ...EN_EDITORIAL_INSIGHTS[1],
    title: '沃什时代的美债抉择：信誉、期限溢价与流动性',
    description: '以美债市场而非单次利率决议为中心，梳理凯文·沃什领导的美联储可能面对的政策与政治选择。',
    author: 'OIOption 研究台', category: '宏观专栏', readTime: '10 分钟', heroEyebrow: '宏观情景', locale: 'zh', sourceLanguage: 'zh', translationStatus: 'localized',
    intro: ['一位新的美联储主席接手的不只是政策利率，而是一张同时定价财政供给、通胀信誉、增长风险、准备金条件与制度政治合法性的美债曲线。', '对于凯文·沃什领导的美联储，核心选择不只是鹰派或鸽派，而是在财政和政治约束下，如何让市场相信政策反应函数仍然可预期，同时回答谁来承接久期、以什么价格承接。'],
    sections: [
      { heading: '第一道选择是制度性的：用行动定义独立性', paragraphs: ['新主席有尽快建立权威的激励，这也带来让政策迎合行政部门或市场的诱惑。但美债曲线真正看重的是能穿越两种压力的反应函数。信誉不来自口头强硬，而来自数据、预测、资产负债表操作和沟通之间可重复的一致。', '早期任务是区分合作与服从：承认国债融资、增长目标与选举激励的存在，但不让它们定义货币规则。'] },
      { heading: '美债问题大于短端利率', paragraphs: ['短端交易预期政策路径，长端还交易期限溢价，即久期、通胀不确定性、财政供给、波动率与买方基础变化的补偿。当这些力量上升时，降息不保证长端收益率下降。', '这会同时影响住房、企业再融资、股票估值和美元。只盯政策利率的主席，可能错过政府真正滚动债务的市场。'], bullets: ['财政发债改变市场必须承接的久期数量。', '资产负债表政策改变私人部门流动性与久期的分布。', '清晰的财政边界能降低宽松被解读为债务货币化的风险。'] },
      { heading: '资金逻辑：准备金、抵押品、美元与风险资产', paragraphs: ['资金进入市场依靠管道，而不是口号。国债供给影响抵押品，缩表或扩表改变准备金和久期分布，回购条件、海外需求、银行资产负债表和对冲成本决定这些供给能否平稳融资。', '风险资产交易的是组合信号：股票关心折现率与盈利条件，期权关心实现波动率与隐含波动率的差异，数字资产常对全球美元流动性和风险偏好敏感，但不能被机械地视为任一美联储动作的替代指标。'] },
    ],
    takeawayTitle: '应关注什么', takeaways: ['判断新主席要看反应函数是否连贯，而不是单次讲话或利率动作。', '把长端美债收益率和期限溢价与政策预期一起观察。', '在把流动性简化成风险偏好二元标签前，先跟踪发债、准备金、抵押品与美元融资。'], methodologyTitle: '情景纪律', methodology: ['本文使用条件化政策情景，不声称预知未来的人事、决策或美债融资结果。', '框架将制度激励、美债定价和货币管道拆开，以便分别跟踪传导。'], citationsTitle: '一手参考', citations: [{ label: '美联储，货币政策与资产负债表', href: 'https://www.federalreserve.gov/monetarypolicy.htm' }, { label: '美国财政部，TreasuryDirect 与债务信息', href: 'https://treasurydirect.gov/' }], disclaimerTitle: '风险提示', disclaimer: ['宏观情景会因数据、政策沟通、财政决策和仓位变化而快速改变，本文不构成投资建议。'], relatedPages: [{ title: '宏观预期', href: '/macro-expectations' }, { title: '美股期权链', href: '/us-equity-options' }, { title: '数字货币期权市场', href: '/markets/options' }],
  },
  {
    ...EN_EDITORIAL_INSIGHTS[2],
    title: '交易即修行：心境、承载力与境界',
    description: '一篇关于交易认知的文章：每日承受 100 美元波动与承受 1 亿美元波动，需要的并非只是更多资金，而是不同层级的心力与治理能力。',
    author: 'OIOption 研究台', category: '交易认知', readTime: '10 分钟', heroEyebrow: '认知随笔', locale: 'zh', sourceLanguage: 'zh', translationStatus: 'localized',
    intro: ['交易经常被描述成信息或智力的竞争，但它同样是一种修行。市场不断揭示一个距离：人能够平静描述的仓位，和真正能在其中不失去判断地承受的仓位之间，到底差多远。', '每日波动 100 美元与每日波动 1 亿美元，差的并不只是零的数量。它们需要不同的注意力、恢复时间、流程、流动性、治理与心力。规模本身不构成更高境界；在规模中仍由流程治理，才是区别。'],
    sections: [
      { heading: '心境先于策略', paragraphs: ['交易者可以理解一个机会，却仍然没有能力交易它。疲劳、急迫、亏损后的羞耻、求对和害怕错过，会在改变下单前先改变感知。修行的起点，是把心境当作操作风险，而非私人装饰。', '实际问题很简单：能否不靠情绪讨价还价地监控、减仓并解释这笔仓位？如果不能，规模已经超出了当前心境，无论模型期望值多么漂亮。'] },
      { heading: '境界是承载力，不是身份', paragraphs: ['可以把二境到十四境视作承载力的比喻。更高境界不是傲慢许可证，而是更能容纳不确定性、保存资本、协调信息，并在众人需要速度时仍能慢下来。', '十四境的流程之所以能碾压二境，不在于更会喊方向，而在于能看到更多系统变量：流动性、相关性、操作故障、激励、时间跨度和犯错成本。但境界并非永久，一夜失眠、更大的授权或新的市场状态，都可能立刻暴露缺口。'], bullets: ['境界由压力下的行为证明，而不是上一笔盈利的大小。', '诚实持有的小仓位，比在否认中拖着的大仓位更高级。', '任务不是模仿别人的规模，而是在不破坏治理的前提下扩展承载力。'] },
      { heading: '找到能够重复的境界', paragraphs: ['持久的答案不是问今天能赚多少，而是问一套流程能否穿过亏损周、快速行情、操作中断和公开复盘。那才是交易者可以复利能力、而非向有利环境借自信的境界。', '交易中的修行不是逃离野心，而是给野心加容器：风险限额、预先承诺、复盘、休息，以及在内在状态不再匹配外部风险时主动缩小规模的谦卑。'] },
    ],
    takeawayTitle: '修行不是口号', takeaways: ['心境是风险管理的一部分，因为它先改变执行质量，再改变盈亏。', '规模应跟随已经证明的流程、流动性与回撤承受力，而非自我或某一段盈利。', '你的当前境界，是仍能诚实、可逆且有纪律地承受的最大风险。'], methodologyTitle: '写作方法', methodology: ['本文提供交易实践的哲学与行为框架，不衡量心理适配度，也不提供通用仓位建议。'], disclaimerTitle: '风险提示', disclaimer: ['本文仅用于教育，不能替代风控、专业监督或个性化财务建议。'], relatedPages: [{ title: '交易认知科学与哲学', href: '/insights/trading-cognition' }, { title: '机构期权执行', href: '/institutional-crypto-execution' }, { title: '美股期权链', href: '/us-equity-options' }],
  },
]

type EditorialTranslation = Pick<InsightArticle,
  'title' | 'description' | 'category' | 'readTime' | 'heroEyebrow' | 'intro' | 'sections' |
  'takeawayTitle' | 'takeaways' | 'methodologyTitle' | 'methodology' | 'disclaimerTitle' | 'disclaimer'
>

function localizedEditorialArticles(locale: Locale, macro: EditorialTranslation, cultivation: EditorialTranslation): InsightArticle[] {
  return [
    { ...EN_EDITORIAL_INSIGHTS[1], ...macro, locale, sourceLanguage: 'en', translationStatus: 'localized' },
    { ...EN_EDITORIAL_INSIGHTS[2], ...cultivation, locale, sourceLanguage: 'en', translationStatus: 'localized' },
  ]
}

const INTERNATIONAL_EDITORIAL_INSIGHTS: Partial<Record<Locale, InsightArticle[]>> = {
  ko: localizedEditorialArticles('ko',
    { title: '워시 연준이 마주한 국채의 선택: 신뢰, 기간 프리미엄, 유동성', description: '정책금리 한 번이 아니라 국채시장을 중심에 둔 케빈 워시 연준의 제도적·정치적 선택 시나리오.', category: '거시 칼럼', readTime: '10분 읽기', heroEyebrow: '거시 시나리오', intro: ['새 연준 의장은 정책금리뿐 아니라 재정공급, 인플레이션 신뢰, 준비금과 제도적 정당성을 동시에 가격에 반영하는 국채시장을 승계한다.', '핵심은 매파와 비둘기파의 선택이 아니다. 재정과 정치적 제약 속에서도 시장이 예측 가능한 반응함수를 믿게 만드는 일이다.'], sections: [{ heading: '독립성은 선언이 아니라 반복 가능한 행위다', paragraphs: ['새 의장은 권위를 빠르게 세우려는 유인을 갖는다. 그러나 국채곡선이 요구하는 것은 행정부나 시장 압력에도 견디는 일관된 반응함수다. 신뢰는 강한 수사가 아니라 데이터, 전망, 대차대조표 운용, 소통의 일치에서 형성된다.'] }, { heading: '장기금리는 정책금리보다 더 많은 것을 가격한다', paragraphs: ['장기금리는 기대 정책경로뿐 아니라 기간 프리미엄, 인플레이션 불확실성, 재정공급과 매수기반의 위험을 반영한다. 따라서 기준금리 인하가 장기금리 하락을 보장하지 않는다.'] }, { heading: '자금은 구호가 아니라 배관을 통해 움직인다', paragraphs: ['국채 발행은 담보 공급을, 대차대조표 정책은 준비금과 듀레이션 분포를 바꾼다. 레포, 은행 대차대조표, 해외 수요와 달러 조달비용이 그 공급의 흡수 조건을 결정한다.'] }], takeawayTitle: '관찰 항목', takeaways: ['새 의장은 한 번의 발언이 아니라 반응함수의 일관성으로 평가해야 한다.', '정책 기대와 함께 장기금리와 기간 프리미엄을 관찰해야 한다.', '발행, 준비금, 담보, 달러 조달을 분리해 추적해야 한다.'], methodologyTitle: '시나리오 규율', methodology: ['이 글은 조건부 정책 시나리오이며 임명, 결정, 국채 조달 결과를 예견한다고 주장하지 않는다.'], disclaimerTitle: '고지', disclaimer: ['거시 시나리오는 데이터, 정책 소통, 재정 결정과 포지셔닝에 따라 빠르게 변할 수 있으며 투자 조언이 아니다.'] },
    { title: '거래의 수양: 상태, 역량, 위험의 단계', description: '100달러의 일일 변동과 1억 달러의 변동을 감당하는 역량은 왜 다른지, 정직한 자신의 단계를 찾는 거래 인지 에세이.', category: '거래 인지', readTime: '10분 읽기', heroEyebrow: '철학 에세이', intro: ['거래는 정보 경쟁일 뿐 아니라 자기 수양의 실천이다. 시장은 설명할 수 있는 포지션과 판단을 잃지 않고 실제로 감당할 수 있는 포지션의 거리를 드러낸다.', '규모의 차이는 영(0)의 개수만이 아니다. 주의, 회복, 절차, 유동성, 거버넌스와 정서적 역량의 차이다.'], sections: [{ heading: '상태는 전략보다 앞선다', paragraphs: ['피로, 조급함, 손실 뒤의 수치심과 확증 욕구는 주문 전에 지각을 바꾼다. 따라서 정신 상태는 사적인 장식이 아니라 운영 위험으로 다루어야 한다.'] }, { heading: '단계는 지위가 아니라 수용 능력이다', paragraphs: ['2단계에서 14단계라는 비유는 불확실성, 유동성, 상관관계, 운영 실패와 오류비용을 함께 감당하는 능력을 뜻한다. 높은 단계는 오만의 허가가 아니다.'] }, { heading: '반복 가능한 수준을 찾아야 한다', paragraphs: ['손실 주간, 급변 시장, 운영 중단, 공개 검토를 통과할 수 있는 절차가 현재의 진짜 수준이다. 야망에는 한도, 사전 약속, 복기와 축소의 겸손이라는 용기가 필요하다.'] }], takeawayTitle: '실천의 기준', takeaways: ['정신 상태는 실행 품질을 먼저 바꾸므로 위험관리의 일부다.', '규모는 자존심이 아니라 입증된 절차와 회복력 뒤를 따라야 한다.', '현재 단계는 정직하고 가역적이며 규율 있게 보유할 수 있는 최대 위험이다.'], methodologyTitle: '논증 범위', methodology: ['이는 거래 실천을 위한 철학적·행동적 틀이며 심리 적합성이나 보편적 포지션 크기를 처방하지 않는다.'], disclaimerTitle: '고지', disclaimer: ['교육 목적의 글이며 위험통제, 전문 감독 또는 개인화된 재무 조언을 대체하지 않는다.'] }),
  ja: localizedEditorialArticles('ja',
    { title: 'ウォーシュFRBが直面する国債の選択: 信認、タームプレミアム、流動性', description: '単一の政策金利ではなく米国債市場を中心に、ケビン・ウォーシュ率いるFRBの制度的・政治的選択を検討する条件付きシナリオ。', category: 'マクロ・コラム', readTime: '10分', heroEyebrow: 'マクロ・シナリオ', intro: ['新議長が引き継ぐのは政策金利だけではない。財政供給、インフレ期待、準備金、制度的正統性を同時に織り込む国債市場である。', '問題はタカ派かハト派かではない。財政と政治の制約下で、予測可能な反応関数への信頼を維持できるかである。'], sections: [{ heading: '独立性は宣言ではなく一貫した行為である', paragraphs: ['市場が評価するのは強い言葉ではなく、データ、予測、バランスシート運営、説明の反復可能な整合性である。協調と従属を区別することが就任初期の課題となる。'] }, { heading: '長期金利は政策金利以上を価格に織り込む', paragraphs: ['長期ゾーンは予想政策経路に加え、タームプレミアム、インフレ不確実性、財政供給、買い手基盤の変化を価格に織り込む。利下げは長期金利低下を保証しない。'] }, { heading: '資金はスローガンではなく市場インフラを通じて動く', paragraphs: ['国債発行は担保供給を、バランスシート政策は準備金とデュレーション分布を変える。レポ、銀行バランスシート、海外需要、ドル調達コストが吸収能力を決める。'] }], takeawayTitle: '監視項目', takeaways: ['新議長は一回の発言ではなく反応関数の整合性で評価する。', '政策期待と並べて長期金利とタームプレミアムを追う。', '発行、準備金、担保、ドル資金を分けて観察する。'], methodologyTitle: 'シナリオ規律', methodology: ['本稿は条件付きシナリオであり、人事、決定、国債調達の結果を予見するものではない。'], disclaimerTitle: '開示', disclaimer: ['マクロ環境はデータ、政策説明、財政判断、ポジションで急変し得る。投資助言ではない。'] },
    { title: '取引という修練: 心の状態、能力、リスクの段階', description: '日次100ドルの変動と1億ドルの変動を担う能力がなぜ異なるのかを、哲学と行動の観点から問う取引認知論。', category: '取引認知', readTime: '10分', heroEyebrow: '哲学エッセイ', intro: ['取引は情報競争であると同時に自己修練である。市場は、冷静に説明できるポジションと、判断を失わず実際に保持できるポジションの隔たりを示す。', '規模の差はゼロの数だけではない。注意、回復、手順、流動性、統治、情動的能力の差である。'], sections: [{ heading: '心の状態は戦略に先行する', paragraphs: ['疲労、焦り、損失後の羞恥、正しさへの執着は、注文前に知覚を変える。したがって心の状態は私的装飾ではなく運用リスクとして扱うべきである。'] }, { heading: '段階は身分ではなく受容能力である', paragraphs: ['第二段から第十四段までという比喩は、不確実性、流動性、相関、運用障害、誤りのコストを同時に扱う能力を指す。高い段階は傲慢の免許ではない。'] }, { heading: '反復可能な段階を見いだす', paragraphs: ['損失週、急変相場、運用中断、公開検証を通過できる手順こそ現在の段階である。野心には限度、事前約束、検証、休息、縮小する謙虚さという器が必要だ。'] }], takeawayTitle: '実践の基準', takeaways: ['心の状態は損益より先に執行品質を変えるため、リスク管理の一部である。', '規模は自我ではなく、実証済みの手順と回復力に従うべきである。', '現在の段階は、誠実かつ可逆的に規律を保って担える最大リスクである。'], methodologyTitle: '論旨の範囲', methodology: ['本稿は取引実践の哲学的・行動的枠組みであり、心理適性や普遍的なポジションサイズを処方しない。'], disclaimerTitle: '開示', disclaimer: ['教育目的であり、リスク統制、専門的監督、個別の財務助言に代わるものではない。'] }),
  es: localizedEditorialArticles('es',
    { title: 'La elección del Tesoro ante una Fed de Warsh: credibilidad, prima de plazo y liquidez', description: 'Un escenario condicional sobre las decisiones institucionales y políticas de una Fed dirigida por Kevin Warsh, centrado en el mercado de Treasuries.', category: 'Columna Macro', readTime: '10 min de lectura', heroEyebrow: 'Escenario Macro', intro: ['Un nuevo presidente de la Fed hereda más que una tasa: hereda un mercado de Treasuries que valora oferta fiscal, credibilidad inflacionaria, reservas y legitimidad institucional.', 'La cuestión no es ser halcón o paloma, sino preservar una función de reacción previsible bajo restricciones fiscales y políticas.'], sections: [{ heading: 'La independencia se prueba con conducta coherente', paragraphs: ['La credibilidad procede de la coherencia repetida entre datos, previsiones, balance y comunicación, no de una retórica severa. La cooperación fiscal no debe convertirse en subordinación monetaria.'] }, { heading: 'El tramo largo valora más que la tasa oficial', paragraphs: ['La parte larga incorpora prima de plazo, incertidumbre inflacionaria, oferta fiscal y cambios en la base compradora. Por ello una bajada de tasas no garantiza menores rendimientos largos.'] }, { heading: 'La liquidez depende de la infraestructura financiera', paragraphs: ['La emisión cambia la oferta de colateral y la política de balance altera reservas y duración. Repo, balances bancarios, demanda exterior y financiación en dólares determinan la absorción.'] }], takeawayTitle: 'Qué vigilar', takeaways: ['Evalúe la coherencia de la función de reacción, no una sola declaración.', 'Siga rendimiento largo y prima de plazo junto a las expectativas de política.', 'Distinga emisión, reservas, colateral y financiación en dólares.'], methodologyTitle: 'Disciplina de escenario', methodology: ['Este es un escenario condicionado; no afirma conocer nombramientos, decisiones ni resultados futuros de financiación.'], disclaimerTitle: 'Divulgación', disclaimer: ['Los escenarios macro cambian rápidamente y no constituyen asesoramiento de inversión.'] },
    { title: 'El trading como cultivo: estado, capacidad y niveles de riesgo', description: 'Un ensayo de filosofía del trading sobre la diferencia entre soportar una variación diaria de 100 dólares y una de 100 millones.', category: 'Cognición de Trading', readTime: '10 min de lectura', heroEyebrow: 'Ensayo Filosófico', intro: ['El trading es también una práctica de cultivo: el mercado revela la distancia entre la posición que alguien puede describir y la que puede sostener sin perder juicio.', 'La escala exige atención, recuperación, proceso, liquidez, gobierno y capacidad emocional distintos; no es solo una diferencia de ceros.'], sections: [{ heading: 'El estado precede a la estrategia', paragraphs: ['Fatiga, urgencia y necesidad de tener razón cambian la percepción antes de cambiar la orden. El estado mental es riesgo operativo, no ornamento privado.'] }, { heading: 'Los niveles son capacidad, no estatus', paragraphs: ['La metáfora del segundo al decimocuarto nivel describe la capacidad de sostener incertidumbre, liquidez, correlación, fallos operativos y el coste de errar.'] }, { heading: 'El nivel válido es repetible', paragraphs: ['El nivel real es el proceso que sobrevive una semana de pérdidas, un mercado veloz y revisión pública. La ambición requiere límites, compromisos previos y humildad para reducir tamaño.'] }], takeawayTitle: 'Criterio de práctica', takeaways: ['El estado mental modifica la calidad de ejecución antes que el PnL.', 'La escala sigue capacidad demostrada, no ego.', 'El nivel actual es el mayor riesgo que se puede sostener con honestidad y disciplina.'], methodologyTitle: 'Alcance', methodology: ['Es un marco filosófico y conductual; no prescribe idoneidad psicológica ni tamaño universal.'], disclaimerTitle: 'Divulgación', disclaimer: ['Solo para educación; no sustituye controles de riesgo ni asesoramiento profesional.'] }),
  fr: localizedEditorialArticles('fr',
    { title: 'Le choix du Trésor face à une Fed Warsh : crédibilité, prime de terme et liquidité', description: 'Un scénario conditionnel sur les choix institutionnels et politiques d’une Fed dirigée par Kevin Warsh, centré sur le marché des Treasuries.', category: 'Chronique Macro', readTime: '10 min de lecture', heroEyebrow: 'Scénario Macro', intro: ['Un nouveau président de la Fed hérite de davantage qu’un taux directeur : il hérite d’un marché des Treasuries qui valorise offre budgétaire, crédibilité de l’inflation, réserves et légitimité institutionnelle.', 'La question n’est pas d’être faucon ou colombe, mais de préserver une fonction de réaction prévisible sous contraintes fiscales et politiques.'], sections: [{ heading: 'L’indépendance se démontre par la cohérence', paragraphs: ['La crédibilité vient de la cohérence répétée entre données, prévisions, bilan et communication, non d’une rhétorique dure. La coopération ne doit pas devenir subordination.'] }, { heading: 'Le long terme valorise plus que le taux directeur', paragraphs: ['Le long terme incorpore prime de terme, incertitude inflationniste, offre budgétaire et évolution de la base acheteuse. Une baisse de taux ne garantit donc pas la baisse des rendements longs.'] }, { heading: 'La liquidité passe par la plomberie financière', paragraphs: ['L’émission modifie le collatéral; le bilan modifie réserves et duration. Repo, bilans bancaires, demande étrangère et financement dollar déterminent l’absorption.'] }], takeawayTitle: 'À surveiller', takeaways: ['Évaluer la cohérence de la fonction de réaction, pas une déclaration isolée.', 'Suivre rendement long et prime de terme avec les anticipations de politique.', 'Distinguer émission, réserves, collatéral et financement dollar.'], methodologyTitle: 'Discipline de scénario', methodology: ['Ce scénario est conditionnel et ne prétend pas connaître les décisions futures.'], disclaimerTitle: 'Avertissement', disclaimer: ['Les scénarios macro évoluent vite et ne constituent pas un conseil en investissement.'] },
    { title: 'Le trading comme discipline : état, capacité et niveaux de risque', description: 'Un essai philosophique sur la différence entre porter une variation quotidienne de 100 dollars et de 100 millions.', category: 'Cognition du Trading', readTime: '10 min de lecture', heroEyebrow: 'Essai Philosophique', intro: ['Le trading est une pratique de discipline de soi : le marché révèle l’écart entre une position que l’on peut décrire et celle que l’on peut porter sans perdre son jugement.', 'L’échelle exige une attention, une récupération, un processus, une liquidité et une gouvernance différents.'], sections: [{ heading: 'L’état précède la stratégie', paragraphs: ['La fatigue, l’urgence et le besoin d’avoir raison modifient la perception avant l’ordre. L’état mental est un risque opérationnel.'] }, { heading: 'Le niveau est une capacité, non un statut', paragraphs: ['La métaphore du deuxième au quatorzième niveau désigne la capacité à porter incertitude, liquidité, corrélation, défaillance et coût de l’erreur.'] }, { heading: 'Le niveau authentique est reproductible', paragraphs: ['Le vrai niveau est le processus qui survit à une semaine de pertes, un marché rapide et un examen public. L’ambition exige limites et humilité.'] }], takeawayTitle: 'Critère de pratique', takeaways: ['L’état mental modifie la qualité d’exécution avant le PnL.', 'La taille suit une capacité éprouvée, non l’ego.', 'Le niveau présent est le risque maximal porté avec honnêteté et discipline.'], methodologyTitle: 'Portée', methodology: ['Cadre philosophique et comportemental, sans prescription de taille universelle.'], disclaimerTitle: 'Avertissement', disclaimer: ['Texte éducatif; il ne remplace ni contrôles de risque ni conseil professionnel.'] }),
  ru: localizedEditorialArticles('ru',
    { title: 'Выбор Казначейства перед Fed Уорша: доверие, срочная премия и ликвидность', description: 'Условный сценарий институционального и политического выбора Fed под руководством Кевина Уорша, построенный вокруг рынка Treasuries.', category: 'Макро Колонка', readTime: '10 мин чтения', heroEyebrow: 'Макро Сценарий', intro: ['Новый председатель Fed получает не только ставку, но и рынок Treasuries, который одновременно оценивает фискальное предложение, доверие к инфляции, резервы и институциональную легитимность.', 'Вопрос не в ярлыке ястреба или голубя, а в сохранении предсказуемой функции реакции при фискальных и политических ограничениях.'], sections: [{ heading: 'Независимость подтверждается последовательностью', paragraphs: ['Доверие возникает из повторяемого соответствия данных, прогнозов, балансовых операций и коммуникации, а не из жесткой риторики. Сотрудничество не должно стать подчинением.'] }, { heading: 'Длинный конец оценивает больше, чем ставку', paragraphs: ['Длинные доходности включают срочную премию, инфляционную неопределенность, фискальное предложение и риск изменения базы покупателей. Снижение ставки не гарантирует снижения длинных доходностей.'] }, { heading: 'Ликвидность проходит через финансовую инфраструктуру', paragraphs: ['Выпуск меняет предложение залога, а баланс Fed — распределение резервов и дюрации. Repo, банковские балансы, внешний спрос и долларовое фондирование определяют поглощение.'] }], takeawayTitle: 'Что отслеживать', takeaways: ['Оценивайте целостность функции реакции, а не единичную речь.', 'Следите за длинной доходностью и срочной премией вместе с ожиданиями политики.', 'Разделяйте выпуск, резервы, залог и долларовое фондирование.'], methodologyTitle: 'Дисциплина сценария', methodology: ['Это условный сценарий, не прогноз назначений или решений.'], disclaimerTitle: 'Раскрытие', disclaimer: ['Макроусловия быстро меняются; это не инвестиционная рекомендация.'] },
    { title: 'Торговля как практика: состояние, способность и уровни риска', description: 'Философское эссе о том, почему переносить дневное движение в 100 долларов и в 100 миллионов требуют разной способности.', category: 'Торговое Познание', readTime: '10 мин чтения', heroEyebrow: 'Философское Эссе', intro: ['Торговля является практикой самодисциплины: рынок показывает разрыв между позицией, которую можно описать, и позицией, которую можно держать без утраты суждения.', 'Масштаб требует иной внимательности, восстановления, процесса, ликвидности, управления и эмоциональной емкости.'], sections: [{ heading: 'Состояние предшествует стратегии', paragraphs: ['Усталость, срочность и желание быть правым меняют восприятие до выставления заявки. Психическое состояние является операционным риском.'] }, { heading: 'Уровень — это способность, а не статус', paragraphs: ['Метафора уровней от второго до четырнадцатого описывает способность нести неопределенность, ликвидность, корреляцию, сбои и цену ошибки.'] }, { heading: 'Действительный уровень повторяем', paragraphs: ['Подлинный уровень — процесс, переживающий неделю убытков, быстрый рынок и публичную проверку. Амбиции нужны лимиты и смирение для снижения размера.'] }], takeawayTitle: 'Критерий практики', takeaways: ['Состояние меняет качество исполнения раньше PnL.', 'Размер следует за доказанной способностью, а не за эго.', 'Текущий уровень — максимальный риск, удерживаемый честно и дисциплинированно.'], methodologyTitle: 'Рамки', methodology: ['Философская и поведенческая рамка без предписания универсального размера позиции.'], disclaimerTitle: 'Раскрытие', disclaimer: ['Образовательный материал; не заменяет риск-контроль или профессиональный совет.'] }),
  pt: localizedEditorialArticles('pt',
    { title: 'A escolha do Tesouro diante de uma Fed de Warsh: credibilidade, prêmio de prazo e liquidez', description: 'Um cenário condicional sobre escolhas institucionais e políticas de uma Fed liderada por Kevin Warsh, centrado no mercado de Treasuries.', category: 'Coluna Macro', readTime: '10 min de leitura', heroEyebrow: 'Cenário Macro', intro: ['Um novo presidente do Fed herda mais que uma taxa: herda um mercado de Treasuries que precifica oferta fiscal, credibilidade inflacionária, reservas e legitimidade institucional.', 'A questão não é ser hawkish ou dovish, mas preservar uma função de reação previsível sob restrições fiscais e políticas.'], sections: [{ heading: 'Independência se demonstra por conduta coerente', paragraphs: ['Credibilidade nasce da consistência repetida entre dados, previsões, balanço e comunicação, não de retórica dura. Cooperação não pode se tornar subordinação.'] }, { heading: 'A ponta longa precifica mais que a taxa oficial', paragraphs: ['A ponta longa incorpora prêmio de prazo, incerteza inflacionária, oferta fiscal e mudanças na base compradora. Assim, corte de juros não garante queda dos rendimentos longos.'] }, { heading: 'Liquidez depende da infraestrutura financeira', paragraphs: ['A emissão altera o colateral e a política de balanço altera reservas e duration. Repo, balanços bancários, demanda externa e funding em dólar determinam a absorção.'] }], takeawayTitle: 'O que monitorar', takeaways: ['Avalie a coerência da função de reação, não uma fala isolada.', 'Acompanhe rendimento longo e prêmio de prazo com expectativas de política.', 'Separe emissão, reservas, colateral e funding em dólar.'], methodologyTitle: 'Disciplina de cenário', methodology: ['Este é um cenário condicional, não uma previsão de decisões futuras.'], disclaimerTitle: 'Divulgação', disclaimer: ['Cenários macro mudam rapidamente e não são recomendação de investimento.'] },
    { title: 'Trading como cultivo: estado, capacidade e níveis de risco', description: 'Um ensaio filosófico sobre por que suportar uma oscilação diária de 100 dólares e de 100 milhões exige capacidades diferentes.', category: 'Cognição de Trading', readTime: '10 min de leitura', heroEyebrow: 'Ensaio Filosófico', intro: ['Trading é prática de autocultivo: o mercado revela a distância entre a posição que alguém consegue explicar e aquela que consegue carregar sem perder o juízo.', 'Escala exige atenção, recuperação, processo, liquidez, governança e capacidade emocional diferentes.'], sections: [{ heading: 'O estado precede a estratégia', paragraphs: ['Fadiga, urgência e necessidade de estar certo alteram a percepção antes da ordem. Estado mental é risco operacional, não ornamento privado.'] }, { heading: 'Níveis são capacidade, não status', paragraphs: ['A metáfora do segundo ao décimo quarto nível descreve a capacidade de carregar incerteza, liquidez, correlação, falhas operacionais e custo do erro.'] }, { heading: 'O nível válido é repetível', paragraphs: ['O nível real é o processo que sobrevive a uma semana de perdas, mercado veloz e revisão pública. Ambição precisa de limites e humildade para reduzir tamanho.'] }], takeawayTitle: 'Critério de prática', takeaways: ['Estado mental altera a execução antes do PnL.', 'Escala segue capacidade comprovada, não ego.', 'O nível atual é o maior risco carregado com honestidade e disciplina.'], methodologyTitle: 'Escopo', methodology: ['Estrutura filosófica e comportamental, sem prescrever tamanho universal.'], disclaimerTitle: 'Divulgação', disclaimer: ['Material educacional; não substitui controles de risco ou aconselhamento profissional.'] }),
}

const LONG_FORM_ZH_EDITORIAL_INSIGHTS: InsightArticle[] = [
  {
    ...ZH_EDITORIAL_INSIGHTS[1],
    readTime: '18 分钟',
    intro: [
      '讨论沃什时代的美债，若只把问题写成“新主席会不会降息”，结论一定很浅。政策利率是短端价格，国债市场却是一整套国家资产负债表的投票机：财政部决定供给节奏，联储决定准备金和久期怎样分配，银行、货币基金、海外官方部门、保险资金和杠杆基金决定谁以什么价格接住这部分久期。主席的真正考题，是在每一方都要求更便宜资金时，仍让市场相信货币政策不是为融资成本服务的附属部门。',
      '因此本文给出的是可检验的结论，而不是人物猜测。沃什若要在上任初期建立有效信誉，最优先的不是用一次强硬讲话证明自己，也不是用一次宽松操作安抚市场；而是建立一条可重复的规则：数据变化如何改变政策路径，财政供给上升时资产负债表如何保持边界，金融条件收紧时流动性工具如何只解决市场功能而不替代价格发现。市场不需要完美预言，它需要知道在坏消息到来时，制度不会临时改写自己的语言。',
    ],
    sections: [
      { heading: '一、先给结论：真正的抉择是信誉资本，而不是鹰鸽标签', paragraphs: ['新主席通常有三个诱惑。第一，快速降息，以证明自己关心增长和市场；第二，维持强硬，以证明自己不受政治影响；第三，在两者之间频繁微调，以显示“灵活”。三种做法都可能在某个季度带来掌声，但只有一种做法能积累信誉资本：让每次行动都能从事先说明的反应函数中推导出来。所谓反应函数，并不需要机械公式，它至少要回答四个问题：通胀重新抬头时，增长放缓是否足以抵消它；失业走弱时，金融条件恶化与实体需求走弱如何区分；国债拍卖变差时，联储提供的是市场功能流动性还是财政融资便利；政治部门提出明确偏好时，委员会凭什么可以不同意。', '顶级机构交易台不会因为主席自称独立就给出更低的期限溢价。它们会看不一致之处：讲话说依赖数据，行动却总在政治压力最大的时点转向；说缩表按技术规则进行，回购市场稍有波动就把风险资产价格当成政策目标；说财政与货币分工清楚，却对发债结构和长端收益率给出带有承诺意味的引导。每一次不一致都不是抽象的声誉问题，而是投资者要求更高补偿的理由。期限溢价上升，意味着政府、企业和居民都要为“不知道规则何时会变”付费。'], bullets: ['可执行结论：先观察主席是否把政策、资产负债表和市场功能工具分别解释，而不是只听“偏紧”或“偏松”。', '证伪条件：若沟通与实际操作连续偏离，长端收益率上升即使伴随降息，也应被理解为信誉折价而非简单的增长利空。'] },
      { heading: '二、上任后的第一个问题：如何面对财政供给，而不越过货币财政边界', paragraphs: ['美债问题的难处在于，供给本身不是好或坏。财政在衰退、战争、基础设施投资或福利支出中融资，都可能有不同的经济含义；但市场必须吸收新增久期是一个会计事实。当财政部增加中长期券发行，私人部门需要在某个价格、某个收益率和某种对冲成本下持有更多利率风险。若买方认为未来通胀、债务轨迹或政策边界更不确定，就会要求更高期限溢价。此时政策利率即使下调，十年、三十年收益率也未必下行。', '沃什面对的正确姿态不是替财政部管理收益率，也不是假装发债与货币政策毫无关系。前者会让市场怀疑债务货币化，后者会使联储误判金融条件。更严格的做法是承认传导、拒绝承诺：财政供给会影响期限溢价和抵押品供给，联储会监测其对金融条件和市场功能的影响；但利率和资产负债表的决定仍以通胀、就业和金融稳定目标为依据，而不是以某一次拍卖是否“好看”为依据。这个边界看似细微，却决定长期投资者是否相信联储会在必要时允许价格调整。', '具体到交易和配置，观察者应把财政部季度再融资公告、期限券拍卖尾差、投标倍数、间接投标比例与利率互换利差放在一起。单一拍卖疲弱可能只是日历或头寸问题；连续的长久期需求疲弱，同时伴随期限溢价抬升、互换市场对冲成本提高和美元融资紧张，才意味着供给吸收机制在改变。若此时联储用临时流动性工具改善结算与回购功能，未必是宽松；若它暗示要压低长端以配合融资，则制度含义完全不同。'] },
      { heading: '三、期限溢价不是一个数字，而是一张不确定性清单', paragraphs: ['市场常把十年期收益率拆成“未来短端利率预期加期限溢价”。这个分解有用，但不能把期限溢价当成精确温度计。它更像投资者对一串无法完全对冲的风险收取的保险费：未来通胀可能高于目标，财政供给可能持续超预期，海外储备配置可能改变，波动率可能上升，政策规则可能被政治周期重写。不同模型给出的数值会不同，真正值得重视的是方向、持续性和它与其他市场价格是否一致。', '例如，若增长数据疲弱、短端降息预期上升，但十年期收益率并不下行，甚至曲线熊市陡峭化，交易台不应自动得出“市场不相信衰退”的结论。另一种解释可能更重要：市场相信短端会降，却要求更多补偿来持有长期名义债券。此时成长股的折现率、住房按揭利率、企业再融资成本和美元套保成本都可能承受压力。风险资产表面上听到的是“宽松”，实际面对的却是更昂贵的长期资本。', '对主席而言，最危险的失误是把这种走势完全归咎于投机者，或完全归咎于财政部。前者会轻视市场信息，后者会把联储推向政治辩论。更成熟的做法是公开承认多重因素，同时用自己的行动减少可由联储控制的不确定性：目标定义清楚、资产负债表路径可预期、市场功能工具有明确退出条件、沟通不把资产价格当作成功指标。'] },
      { heading: '四、资金管道：准备金、抵押品、回购与美元不是背景板', paragraphs: ['宏观叙事最容易犯的错误，是把“流动性”当成一个按钮。现实中，准备金是银行体系的结算资产，国债是回购和衍生品体系的重要抵押品，货币基金在逆回购、国库券和回购之间配置现金，交易商资产负债表决定中介能力，海外部门则通过汇率和套保成本决定是否愿意持有美元资产。缩表、扩表、发债结构和监管约束会同时改变这些变量，但方向并不总是一致。', '举例说，财政部增加短券发行，可能吸收货币基金现金，也可能缓解长久期供给压力；增加长债发行，可能提高期限风险供给，却同时增加可用抵押品。联储缩表会减少准备金和持有的久期，但若银行体系准备金仍充足，市场未必立刻紧张；一旦接近某些机构的最低舒适区，回购利率、银行融资和交易商资产负债表就可能突然变得敏感。真正的风险不是“准备金下降”这个标题，而是市场功能指标开始同步恶化：回购利率异常、国债买卖价差扩大、拍卖后波动放大、掉期基差持续偏离。', '沃什若把这些工具分层处理，信誉反而会增强：当回购市场出现技术性压力时，提供有期限、有抵押、有退出条件的工具，是维护支付和结算功能；当股市下跌时，不把价格回撤自动等同于流动性危机，则是维护风险定价。两者都可能被媒体称为“救市”或“紧缩”，但专业判断必须看工具的对象、期限、抵押品和退出机制。'] },
      { heading: '五、政治逻辑：新主席最需要抵抗的不是批评，而是短期叙事的收编', paragraphs: ['任何新主席都会面对政治时间。政府希望增长、就业和融资成本给出好消息；国会希望知道谁为通胀和市场波动负责；公众希望政策能解释复杂生活成本；市场希望得到可交易的前瞻指引。问题在于，这些愿望很容易把货币政策压缩成一个短期新闻产品。若主席为了避免冲突而给出过度确定的承诺，未来数据一变，撤回承诺的成本会更高；若主席用模糊语言回避一切，又会让期限溢价替不确定性定价。', '高质量的政治策略不是与政治绝缘，而是建立可被公众检验的边界。可以解释为什么油价、财政和全球冲突会影响通胀路径，却不能把每一个政治目标写进货币规则；可以与财政部协调结算、发行日历和市场功能信息，却不能把协调变成收益率目标；可以承认金融条件影响实体经济，却不能承诺保护每一次风险资产回撤。独立性的含义不是没有关系，而是在有关系时仍能说明谁对什么负责。', '这也是为什么上任初期应优先建立委员会程序与沟通纪律，而非塑造个人英雄叙事。市场最终交易的是制度的持续性。个人风格可以改变，但若投票、预测、会议纪要、资产负债表操作和紧急工具都能在同一套原则下被理解，主席更替就不会自动变成期限溢价的上升事件。'] },
      { heading: '六、三种情景与可操作的观察清单', paragraphs: ['第一种是“信誉修复”情景：通胀逐步回到目标附近，增长放缓但未失速，联储把政策路径和资产负债表边界讲清楚，财政供给虽大但拍卖和回购功能稳定。此时短端预期和长端期限溢价可能一起温和回落，金融条件改善来自不确定性下降，而不是人为压价。对风险资产而言，这是最健康的宽松：估值可以改善，但盈利和流动性仍需自己证明。', '第二种是“前端宽松、长端不信”情景：增长走弱促使市场押注降息，但财政供给、通胀尾部风险或制度担忧推高期限溢价。曲线可能陡峭化，按揭和公司债融资改善有限，长久期权益表现分化。此时不应只看联储是否转鸽，而要看长端收益率为何不配合、美元融资是否变贵、波动率是否在利率市场先上升。', '第三种是“功能压力”情景：拍卖、回购、交易商资产负债表或美元融资出现同步紧张。联储应以市场功能为目标提供有限工具，同时避免把工具包装成对价格方向的保证。若工具使用后市场功能恢复而长期通胀预期稳定，说明管道修复成功；若每一次压力都要求更大、更久、更无条件的支持，市场会重新评估货币财政边界，期限溢价反而可能更高。', '因此，读者每天不必追踪几十个指标。先看四组：长端收益率与曲线形态；拍卖、回购和国债流动性；准备金、逆回购与短端融资；主席沟通与实际操作是否一致。再把它们与权益估值、波动率和美元融资交叉验证。这个顺序比预测下一次会议的25个基点更有用。'] },
      { heading: '七、最后的判断：美债不是背景，它是新政策体制的审计师', paragraphs: ['沃什时代若要成功，不在于让每个人都喜欢政策，也不在于每次会议都能让市场上涨。成功的标准更朴素也更严格：当财政供给上升、数据摇摆、政治压力增大、市场功能出现摩擦时，投资者仍能理解联储会做什么、不会做什么，以及为什么。可理解性降低不确定性，边界感降低期限溢价，规则的重复性降低对个人风格的依赖。', '这给交易者和配置者的指导也很明确。不要把美债收益率只当作风险资产的开关；不要把一次降息或一次拍卖当作完整叙事；更不要把流动性理解为永远更高的资产价格。真正的信号来自价格、供给、融资和制度语言是否同向。若它们同向，趋势更有可持续性；若它们相互矛盾，最值得交易的往往不是方向本身，而是对不确定性重新定价的过程。'] },
    ],
    takeawayTitle: '可执行结论',
    takeaways: ['新主席的首要任务是让反应函数可推导、资产负债表边界可理解、市场功能工具可退出，而不是抢先选择鹰派或鸽派身份。', '当短端宽松预期上升而长端收益率和期限溢价不降反升，应优先研究财政供给、通胀尾部、买方基础与制度信誉，而非简单套用“降息利好”结论。', '每日以“长端与曲线、拍卖与回购、准备金与美元融资、沟通与行动一致性”四组指标复核情景；任何单一新闻都不足以替代这个审计。'],
  },
  {
    ...ZH_EDITORIAL_INSIGHTS[2],
    readTime: '18 分钟',
    intro: [
      '“交易即修行”很容易被说成一句温和的口号，仿佛只要冥想、克制和少看盘，就能成为成熟交易者。那不是本文的意思。这里的修行不是逃离风险，而是学习在风险存在时不把自己交给冲动。它讨论的不是一个人是否勇敢，而是他是否有足够的心力、知识、程序、身体恢复、关系支持和制度约束，去承受某种规模带来的连续不确定性。',
      '每天波动一百美元与每天波动一亿美元，绝不是把数字后面多加六个零。前者可能只是一次判断的学习成本；后者可能意味着团队协作、流动性冲击、客户授权、舆论压力、睡眠剥夺和职业责任同时压到一个人身上。很多人把更大仓位想象成更强的意志，实际却是更大的系统。境界的差别，不是某人更会预测，而是他在更复杂、更疼痛、更公开的情境里，仍能让判断服从原则。',
    ],
    sections: [
      { heading: '一、先讲一个故事：一百美元的止损，为什么会变成一万美元的灾难', paragraphs: ['小林刚开始交易时，给自己定了一个规则：每笔最多亏一百美元。一天他买入一只波动很快的合约，价格下跌，他本该离场。可他看到群里有人说“这里是主力洗盘”，又想起前两天自己在类似位置卖掉后价格反弹，于是把止损往下移了一次。损失从一百变成三百，他开始不愿意承认错误；三百变成八百，他开始寻找新闻来证明自己；八百变成一千五，他不再看价格，而是盯着自己“什么时候回本”。当天收盘前，他终于平掉仓位，亏损远大于账户计划，但真正受损的不是数字，而是规则在他脑中失去了权威。', '第二天小林会面临更危险的诱惑：尽快赚回来。他可能把仓位加大，降低进场标准，或者把一次正常波动解释成命运给的补偿。市场最残酷的地方不在于它让人亏钱，而在于它常常允许人用错误方法偶尔赚钱。若当天价格反弹，小林会把“移动止损”误学成经验；若当天继续下跌，他会把痛苦误学成市场针对自己。两种误学都会让下一次风险更大。修行的第一步不是不犯错，而是让错误在规模还小、可解释、可复盘时结束。', '这个故事说明，承载力并不等于忍耐力。忍耐一个已经无效的仓位，往往不是强大，而是把决定权交给希望。承载力是能在不舒服时仍执行事先定义的动作：承认信息变了，减仓；承认状态变差，暂停；承认自己不知道，保持空仓。它要求的不是情绪消失，而是情绪不能拥有否决程序的权力。'] },
      { heading: '二、哲学上的起点：自由不是想做什么，而是能不给冲动做什么', paragraphs: ['古典哲学常把自由理解为自我治理，而非欲望无限扩张。一个人若每次愤怒都必须反击、每次焦虑都必须行动、每次兴奋都必须加码，他看似在选择，实际上被状态牵引。交易把这种关系放大得特别快：下单按钮让冲动立刻变成可计价的承诺，杠杆让短暂情绪拥有长期后果，实时盈亏让人格评价和市场噪音混在一起。', '因此，交易中的“修心”不是要求交易者没有欲望。想赢、想证明自己、想改善生活，都不是罪。问题是：这些欲望是否经过了能被检查的形式。好的交易计划把欲望翻译成可约束的语言：最大损失是多少，何时失效，流动性是否足够，谁有权否决，连续亏损后是否减仓，睡眠和健康不佳时是否禁开新仓。没有这些翻译，所谓信念常常只是情绪在使用金融术语。', '哲学训练的价值在于区分“我正在感受什么”和“我因此应该做什么”。前者可以真实、强烈、甚至痛苦；后者仍需要证据、比例和责任。一个成熟交易者可以害怕，但不会因为害怕而把风险从可见处藏到未来；可以兴奋，但不会因为兴奋就把仓位从计划内扩大到不可逆。心境不是要求平静的表情，而是让行动与理由重新接上。'] },
      { heading: '三、境界不是等级炫耀，而是责任半径', paragraphs: ['把二境、十四境说成交易层级，只能作为比喻。二境并不低贱，十四境也不神秘。二境可能意味着一个人能够用小仓位、明确止损和单一市场完成稳定复盘；十四境意味着一个人或一个组织能够在跨市场、跨期限、跨团队的风险中，仍维持信息校验、授权边界、流动性预案、应急停机和事后问责。两者的差别不是灵魂高低，而是责任半径不同。', '为什么十四境可以“秒杀”二境？不是因为高境界的人永远预测正确，而是因为他看到的错误成本更多。二境看到一根K线与自己的盈亏；十四境同时看到订单簿深度、相关资产、保证金路径、对手方、系统延迟、客户沟通、监管义务和第二天还能不能继续做决策。高境界的优势不是敢于承担，而是更早发现“不该承担”。它常表现为看起来很慢：减仓、等待、拆分执行、拒绝没有流动性的机会。', '一个危险的误解是把别人的规模当成自己的目标。基金经理可以持有巨额名义仓位，背后可能有研究团队、风控委员会、独立估值、融资渠道和赎回条款；个人若只复制名义数字，等于把别人的制度当成自己的意志。规模不是身份勋章，而是对治理能力开出的账单。真正的问题不是“我能不能做一亿”，而是“若这一亿在一天内对我不利，我的程序、身体、关系和责任链条会发生什么”。'] },
      { heading: '四、第二个故事：盈利让人越界，比亏损更隐蔽', paragraphs: ['阿岚连续三个月赚钱。起初她每笔风险只占账户很小一部分，严格记录交易理由。后来市场进入适合她策略的趋势期，她开始觉得原来的限制过于保守。一次加倍仓位获利后，她把成功归因于“终于理解市场”，而不是环境恰好奖励了趋势跟随。她不再写失效条件，因为“盘感”似乎更快；她不再在收盘后复盘，因为盈亏已经说明一切。', '真正的转折不是某次亏损，而是她开始把收益当作豁免权。当市场从单边趋势变成震荡时，旧方法的胜率下降，新增仓位却仍按高峰期的规模运行。她第一次亏损后不愿缩小，因为缩小像是在否认自己的新身份；第二次亏损后她加仓，因为过去的回撤都曾被反弹修复。到第三次，账户的回撤已经不是策略问题，而是自我叙事问题：她宁愿承担更大风险，也不愿承认自己暂时回到了需要学习的阶段。', '这正是超过承载力最常见的后果。它不总是以爆仓开始，往往以“我现在不适合按规则做事”开始。睡眠变差、注意力被盈亏占用、对亲近的人易怒、工作判断下降、开始隐瞒损失或夸大胜利。账户回撤只是可见部分；更深的损失是人把自己的价值与某个仓位绑定，于是每一次减仓都像人格失败。修行要求把这层绑定切开：亏损可以是信息，盈利可以是噪音，身份不能抵押给一张持仓单。'] },
      { heading: '五、承载越界的后果：从交易错误到系统性伤害', paragraphs: ['超过自身承载进行交易，第一阶段通常是认知变窄。交易者只寻找支持仓位的信息，忽略反证；只看浮动盈亏，忽略流动性和时间；只想知道会不会回来，不再问原有假设是否还成立。第二阶段是程序崩解。止损被移动，仓位被摊平，复盘被跳过，风险限额被解释成“特殊情况”。第三阶段是关系和伦理问题。有人向家人隐瞒，有人借钱加仓，有人为了不被质疑而伪造自信，有人把本应承担的责任推给市场、老师或群体。', '在机构环境中，越界的后果更大。一个投资经理如果把个人确信凌驾于授权、风控和流动性预案之上，损害的不只是自己的账户，还包括客户资本、同事职业和机构信誉。历史上许多重大交易事故，并不是模型里没有风险参数，而是有人在压力下认为自己有资格例外。例外一旦不受程序约束，模型就成了事后的装饰。', '这也是为什么真正成熟的风险管理带有伦理性。它不是“怎样避免我难受”，而是“我是否有权把这个未被理解的风险施加给未来的自己、家人、合伙人或客户”。当交易者用这个问题审视仓位，很多看似诱人的机会会自动缩小。不是因为他胆小，而是因为他终于把成本的承担者看完整了。'] },
      { heading: '六、如何找到自己的境界：建立一张可验证的承载力地图', paragraphs: ['第一步，测量而不是想象。连续九十天记录每笔交易的计划风险、实际风险、是否移动止损、是否在规定时间复盘、当日睡眠、情绪状态和是否出现计划外加仓。不要只统计胜率和收益率，还要统计“执行偏离率”。一个策略即使赚钱，若偏离率持续上升，也说明规模或状态已经超载。', '第二步，做压力测试。假设连续五笔止损、一次流动性骤降、交易系统中断、市场跳空、公开解释一笔亏损，你的仓位和流程是否仍可执行？若答案是否定的，不要等待真实事件来教育自己。把仓位缩到能在这些情景下保持语言清楚、动作可逆的程度。承载力不是在顺风里测出来的，而是在你最不想遵守规则时测出来的。', '第三步，设置升级条件，而非升级愿望。只有当一个规模在足够长周期内同时满足收益质量、最大回撤、执行偏离率、流动性、身体状态和生活秩序的要求，才允许提升一级。提升后先观察，不允许因为一两次盈利再次跳级。下降也应被制度化：连续亏损、睡眠不足、重大生活事件、系统故障后自动降档。能主动降档的人，往往比只会加码的人更接近高境界。', '第四步，建立外部见证。个人至少需要一位能看见交易记录、敢于提出反证的人；团队需要独立风控、明确授权和不可被投资经理单方面绕过的停机权。人最难在兴奋和羞耻中判断自己，外部程序不是羞辱，而是借来的清醒。'] },
      { heading: '七、最后的故事：真正的高手为什么愿意空仓', paragraphs: ['一位老交易员曾带着年轻人看盘。年轻人问：“现在这么大的行情，为什么您不做？”老交易员说：“因为我今天没有资格做。”年轻人以为他在谦虚，后来才知道他前一晚几乎没睡，白天还要处理家事。他知道自己仍能看懂图形，却不能保证在快速波动里执行自己认同的风险规则。于是他选择观察、记录、把机会留给状态恢复后的自己。', '这不是错过市场，而是保护决策者。市场每天都在，账户和人格的完整性却不是无限的。一个人可以错过一段行情，不能长期把疲惫、愤怒、贪婪和证明欲放进杠杆里。空仓不是没有观点，它有时是对自身状态最准确的观点。', '交易的修行最终并不神秘：知道什么是自己的，知道什么暂时不是；在能承担时承担，在不能承担时后退；用程序保护判断，用判断限制野心。所谓境界，不是你能把风险抬到多高，而是当风险要求你放弃自尊、睡眠、关系、诚实或原则时，你仍有能力说“不”。'] },
    ],
    takeawayTitle: '可执行结论',
    takeaways: ['承载力由“压力下是否仍按程序行动”定义，不由上一笔盈利、仓位大小或语言上的自信定义。', '一旦出现计划外加仓、移动止损、睡眠受损、隐瞒亏损或无法清楚解释仓位，应视为承载越界信号，立即降档而非等待回本。', '把升级和降级写成可测量制度：收益之外，同时考察执行偏离率、回撤、流动性、身体状态和外部复核。'],
  },
]

const LONG_FORM_EN_EDITORIAL_INSIGHTS: InsightArticle[] = [
  {
    ...EN_EDITORIAL_INSIGHTS[1],
    readTime: '18 min read',
    intro: [
      'The Treasury question facing a new Federal Reserve chair is not whether the next meeting produces a cut or a hold. The policy rate prices the front end. The Treasury market prices a national balance sheet: fiscal supply, inflation credibility, reserve distribution, dealer intermediation, foreign demand, and the political legitimacy of the institution that supplies money. A Warsh-led Fed would therefore be judged less by a label of hawkishness or dovishness than by whether investors can infer a durable reaction function when these forces conflict.',
      'The practical conclusion is clear. The opening task is to make monetary-policy decisions, balance-sheet policy, and market-function tools legible as separate instruments with separate objectives. A chair does not need to promise low long yields. In fact, such a promise would damage credibility. The chair needs to explain when the Fed will tolerate price adjustment, when it will protect market functioning, and why neither choice is a fiscal-financing commitment.',
    ],
    sections: [
      { heading: 'Credibility is a priced asset, not a communications theme', paragraphs: ['A new chair has incentives to establish authority quickly. One route is fast easing to demonstrate concern for growth. Another is performative toughness to demonstrate independence. A third is constant tactical adjustment in the name of flexibility. None is a durable substitute for consistency. Investors test whether speeches, forecasts, balance-sheet operations, and emergency facilities can be derived from the same stated rule. When they cannot, uncertainty is not merely political commentary. It becomes compensation demanded by holders of long nominal bonds.', 'Institutional independence is therefore demonstrated through conduct. The Fed can acknowledge Treasury financing needs without setting a yield target. It can respond to dysfunction in repo or settlement markets without treating an equity drawdown as dysfunction. It can explain that a change in data changes policy without allowing the political calendar to become an unstated data series. The market will not grant lower term premium because a chair declares independence; it will grant it only after repeated evidence that boundaries survive pressure.'] },
      { heading: 'The Treasury problem is a duration-absorption problem', paragraphs: ['Fiscal issuance is neither automatically inflationary nor automatically benign. It is, however, an accounting fact that the private sector must absorb the duration that the government issues. The price of that absorption depends on expected inflation, volatility, foreign reserve allocation, dealer balance sheets, hedging costs, and confidence that monetary policy will not be subordinated to financing needs. For this reason, lower policy rates do not guarantee lower ten- or thirty-year yields.', 'A useful desk read combines the Quarterly Refunding announcement, auction tails and bid-to-cover, indirect demand, repo conditions, Treasury market depth, swap spreads, and the shape of the curve. One weak auction can be calendar noise. A persistent pattern of weak long-duration demand, rising term premium, wider hedging costs, and impaired market depth is a change in the absorption mechanism. The correct response is to identify the channel, not to force a single narrative onto every yield move.'] },
      { heading: 'Term premium is a catalogue of unhedgeable uncertainty', paragraphs: ['Term premium should not be treated as a precise thermometer. Models disagree about its level. Its economic meaning is more useful: it is the compensation investors seek for risks that cannot be fully neutralized by owning a long nominal bond. These include inflation uncertainty, fiscal supply, policy-rule instability, volatility, and changes in the buyer base. The signal is strongest when its direction persists and agrees with other market prices.', 'Consider the case in which growth weakens and markets price easier front-end policy, yet long yields fail to fall. The conclusion need not be that markets reject recession. Markets may be accepting lower short rates while demanding more compensation for duration. That distinction matters for mortgages, corporate refinancing, long-duration equity valuations, and dollar hedging costs. A policy discussion that celebrates a lower overnight rate while ignoring an elevated long-end discount rate is incomplete.'] },
      { heading: 'Liquidity moves through plumbing, not slogans', paragraphs: ['Reserves are settlement assets for banks. Treasuries are core collateral for repo and derivatives markets. Money funds allocate cash among bills, reverse repo, and repo. Dealer balance sheets determine intermediation capacity. Foreign holders decide whether dollar assets remain attractive after currency hedging. Quantitative tightening, quantitative easing, and changes in issuance composition affect these channels differently. “Liquidity” is therefore not a single switch.', 'The relevant stress signal is a cluster: unusual repo rates, wider Treasury bid-ask spreads, disorderly post-auction moves, persistent basis dislocations, and rising dollar-funding costs. A temporary, collateralized facility with a clear exit may repair market function without easing the stance of policy. By contrast, an open-ended effort to suppress long yields in order to accommodate financing would blur the monetary-fiscal boundary. Tools with similar headlines can carry opposite institutional meanings.'] },
      { heading: 'Three scenarios and a usable monitoring rule', paragraphs: ['In a credibility-repair scenario, inflation moderates, growth slows without breaking, issuance remains large but absorption is orderly, and the Fed communicates a predictable path for both policy and the balance sheet. Front-end expectations and term premium can then decline together. In a front-end-easing, long-end-disbelief scenario, weaker growth produces expected cuts while fiscal supply, inflation tails, or institutional uncertainty lift term premium. The curve steepens and long-duration assets remain vulnerable despite easier rhetoric.', 'In a market-function-stress scenario, auction, repo, dealer, or dollar-funding conditions deteriorate together. The Fed should restore plumbing with narrow, time-bound tools while refusing to guarantee asset prices. The daily monitoring rule is correspondingly simple: read the long end and curve, auction and repo function, reserve and dollar funding conditions, then test whether communication and operations remain consistent. That sequence is more informative than predicting a single meeting by twenty-five basis points.', 'Each scenario needs a falsification condition. Credibility repair is challenged when long-duration auctions weaken repeatedly, term premium rises, and market depth deteriorates despite softer inflation. Long-end disbelief is challenged when issuance is absorbed cleanly, term premium falls, and long yields decline with easier front-end expectations. A market-function diagnosis is challenged when stress remains isolated to one price or one auction instead of appearing across repo, dealer intermediation, Treasury liquidity, and dollar funding. The discipline is to update the channel, not to defend the original label.'] },
      { heading: 'The Treasury market is the audit of the new regime', paragraphs: ['Success would not mean that every investor approves of policy or that markets rise after every meeting. It would mean that, when fiscal supply rises, data turn, political pressure intensifies, or funding markets become strained, investors still understand what the Fed will and will not do. Legibility reduces uncertainty; credible boundaries reduce the price of uncertainty; repeated rules reduce dependence on any one individual.', 'For investors, Treasuries should not be reduced to a risk-asset switch. A cut, an auction, or a headline is not a complete story. The durable signal is whether prices, supply, funding, and institutional language point in the same direction. When they do, a regime has a stronger foundation. When they conflict, the investable event is often the repricing of uncertainty itself.'] },
    ],
    takeawayTitle: 'Actionable conclusions',
    takeaways: ['Judge a new chair by the repeatability of the reaction function and the clarity of balance-sheet boundaries, not by a single hawkish or dovish signal.', 'When expected easing rises but long yields and term premium do not fall, investigate duration supply, inflation tails, the buyer base, and institutional credibility before applying a simple risk-on conclusion.', 'Monitor four groups together: the long end and curve; auctions, repo, and Treasury liquidity; reserves and dollar funding; and consistency between communication and operations.'],
  },
  {
    ...EN_EDITORIAL_INSIGHTS[2],
    readTime: '18 min read',
    intro: [
      'Calling trading a practice of cultivation can sound ornamental unless it describes a concrete discipline. It does. Trading turns a passing state of mind into an immediately priced commitment. Leverage makes temporary emotion durable. Real-time PnL turns a market outcome into a perceived judgment about identity. Cultivation in this setting is not withdrawal from risk. It is the ability to remain governed by reasons, procedures, and responsibility while risk is present.',
      'A one-hundred-dollar daily move and a one-hundred-million-dollar daily move differ by far more than zeros. They require different attention, recovery, liquidity, governance, communication, and moral responsibility. Scale is not evidence of a higher level. It is a bill presented to the trader or institution for the quality of its decision system. A higher level is the ability to see the full bill before taking the risk.',
    ],
    sections: [
      { heading: 'A small stop can become a large disaster', paragraphs: ['Consider a new trader whose rule is to lose no more than one hundred dollars on a position. Price falls. A chat room calls it a shakeout, a recent memory of a rebound becomes evidence, and the stop is moved. At three hundred dollars the trader does not want to admit error. At eight hundred, the trader searches for confirming news. At fifteen hundred, the question is no longer whether the thesis is valid but when the account can be made whole. The visible loss is only part of the damage. The rule has lost authority in the mind that created it.', 'The next day is often worse. A rebound may teach the false lesson that moving stops is insight. A further loss may teach the false lesson that the market is personally hostile. Both are errors of learning. Capacity is not the ability to endure an invalid position. It is the ability to end an error while it is still small, intelligible, and reviewable. It means that discomfort does not receive veto power over a pre-committed process.'] },
      { heading: 'Freedom is self-government, not unrestricted impulse', paragraphs: ['A philosophical account of freedom does not say that a person is free whenever every desire can be acted upon. A person compelled to retaliate when angry, add risk when excited, or trade when anxious is being moved by a state rather than choosing through judgment. Trading reveals this relation quickly because the order ticket translates impulse into exposure without delay.', 'Mental state is therefore operating risk, not private decoration. Fear, ambition, shame, and hope are not defects by themselves. They become dangerous when they are not translated into inspectable form: maximum loss, invalidation, liquidity assumptions, authority to veto, rules after consecutive losses, and restrictions during exhaustion or major life disruption. Without this translation, conviction is often emotion using financial vocabulary.'] },
      { heading: 'Levels describe responsibility radius, not human rank', paragraphs: ['The image of a second and fourteenth level is a metaphor, not a caste system. A lower level may be a person who can trade small size, respect a stop, and review a single market honestly. A higher level may be an organization that can manage cross-market exposure, liquidity plans, operational failure, delegated authority, independent risk review, and accountability to clients. The difference is not spiritual worth. It is the radius of consequences that can be responsibly carried.', 'A mature process can overwhelm an immature one not because it predicts every move, but because it sees more costs of being wrong: correlation, market depth, margin paths, counterparties, system latency, mandates, and the ability to make sound decisions tomorrow. Its apparent advantage often looks like slowness: reducing, waiting, splitting execution, or refusing an attractive but untradeable opportunity. The highest form of capacity is frequently the earliest recognition that a risk should not be carried.'] },
      { heading: 'Profit can push capacity beyond its boundary more quietly than loss', paragraphs: ['A trader can follow a disciplined trend process for several favorable months and then mistake a friendly regime for personal transformation. One oversized winner appears to validate intuition. Invalidation levels disappear because “feel” seems faster. Review becomes unnecessary because PnL appears to settle the question. When the regime changes, the larger size remains while the edge does not.', 'The damaging moment is not the first loss. It is the moment at which reducing size feels like an attack on identity. The trader then protects a self-story rather than capital. Sleep deteriorates, attention narrows, relationships absorb irritation, losses are hidden, and gains are exaggerated. The account drawdown is measurable; the deeper loss is the mortgage of personal worth to a position. Cultivation separates identity from outcome: a loss can be information, a gain can be noise, and neither may become a license to suspend governance.'] },
      { heading: 'Exceeding capacity creates a system failure', paragraphs: ['The first stage of overload is narrowed cognition: confirming information is privileged, counterevidence is ignored, and time or liquidity cease to matter beside floating PnL. The second is procedural collapse: stops move, size is averaged, review is skipped, and limits become “special cases.” The third is relational and ethical damage: losses are hidden from family or partners, borrowed money is used to preserve a narrative, or responsibility is assigned to the market, a mentor, or a crowd.', 'At an institution, the same pattern injures clients, colleagues, and the firm. Major trading failures rarely occur because a risk model had no parameters. They occur because someone under pressure believed that an exception was deserved. Once exceptions are outside procedure, the model becomes decorative. Risk management is ethical because it asks whether one has the right to impose an unexplained risk on a future self, a family, a partner, or a client.'] },
      { heading: 'Build an observable map of capacity', paragraphs: ['Measure rather than imagine. For ninety days, record planned risk, realized risk, stop movement, unplanned adds, review completion, sleep, emotional state, and deviations from process. Do not measure only return and win rate. Measure execution deviation. A profitable strategy with a rising deviation rate may already be overloaded.', 'Stress-test the process against five consecutive stops, a liquidity shock, a system outage, a gap, and the need to explain a loss publicly. If the position cannot remain intelligible in these scenarios, reduce it before the market supplies the lesson. Scale should be upgraded only after a long period in which return quality, drawdown, liquidity, physical state, and execution discipline all meet a stated threshold. Downgrades should also be automatic after losses, exhaustion, disruption, or major life events. External review is not humiliation; it is borrowed clarity when excitement and shame make self-assessment unreliable.', 'The upgrade rule must be harder than the desire to trade larger: a documented period of compliant execution at the current level, a bounded drawdown, sufficient liquidity, and an independent review. The downgrade rule must be faster than the hope of recovery: moved stops, unplanned additions, inability to state invalidation, material sleep loss, a major life disruption, or a control failure suspend the next increase and reduce exposure. The rule is not a verdict on character. It protects the conditions under which judgment can become trustworthy again.'] },
      { heading: 'The disciplined trader can remain flat', paragraphs: ['An experienced trader once answered a young colleague who asked why he was not trading a large move: “I am not qualified to trade today.” He had slept poorly and was handling a family problem. He could still read the chart, but he could not guarantee that he would execute his own rules in a fast market. He chose to observe and preserve the decision-maker.', 'Flat is not the absence of a view. It can be the most accurate view of one’s current condition. Markets recur; integrity of account, body, relationships, and judgment is not unlimited. The practical meaning of cultivation is simple: carry risk when it can be carried, step back when it cannot, and use procedure to protect judgment from ambition. A level is not the maximum risk one can raise. It is the maximum risk one can hold without surrendering honesty, reversibility, or discipline.'] },
    ],
    takeawayTitle: 'Actionable conclusions',
    takeaways: ['Capacity is defined by behavior under stress, not by the last profit, the nominal position, or confidence in language.', 'Moving stops, unplanned adds, impaired sleep, hidden losses, or an inability to explain a position are overload signals. Reduce exposure rather than waiting to recover.', 'Institutionalize both upgrades and downgrades with measures of drawdown, execution deviation, liquidity, physical state, and external review.'],
  },
]

type InternationalLocale = Exclude<Locale, 'zh' | 'en'>
type InternationalEditorialExtension = Pick<InsightArticle, 'readTime' | 'sections' | 'takeawayTitle' | 'takeaways'>

const INTERNATIONAL_EDITORIAL_ALIGNMENT: Record<InternationalLocale, {
  macro: InternationalEditorialExtension
  cultivation: InternationalEditorialExtension
}> = {
  ko: {
    macro: { readTime: '14분 읽기', takeawayTitle: '실행 가능한 결론', takeaways: ['금리 인하 기대와 장기금리의 움직임을 분리해 보고, 기간 프리미엄의 방향을 먼저 확인한다.', '입찰, 레포, 국채 유동성, 준비금과 달러 조달을 한 묶음으로 점검한다.', '지표가 가설과 충돌하면 원래의 서사를 방어하지 말고 전파 경로를 다시 판단한다.'], sections: [{ heading: '시나리오, 모니터링, 반증', paragraphs: ['신뢰 회복에서는 물가가 완화되고 발행 흡수가 질서 있게 이뤄져 단기 기대와 기간 프리미엄이 함께 낮아질 수 있다. 반대로 단기 완화·장기 불신에서는 인하 기대에도 재정 공급, 인플레이션 꼬리 위험 또는 제도 불확실성 때문에 장기금리가 버티며 곡선이 가팔라진다. 입찰·레포·딜러 중개·달러 조달이 함께 악화되면 시장 기능 압력으로 분류한다.', '매일 장기금리와 곡선, 입찰과 레포, 준비금과 달러 조달, 발언과 실제 운용의 일치 여부를 확인한다. 물가 둔화에도 장기 입찰 부진, 기간 프리미엄 상승, 호가 깊이 악화가 계속되면 신뢰 회복 가설은 반증된다. 반대로 공급이 원활히 흡수되고 장기금리가 단기 완화 기대와 함께 하락하면 장기 불신 가설을 낮춘다.'] }] },
    cultivation: { readTime: '14분 읽기', takeawayTitle: '실행 가능한 원칙', takeaways: ['손절 이동, 계획 밖 추가 매수, 수면 저하, 손실 은폐는 즉시 위험을 낮춰야 하는 과부하 신호다.', '규모 확대는 기록된 규정 준수, 제한된 손실폭, 충분한 유동성 및 독립 검토 뒤에만 허용한다.', '축소는 실패가 아니라 판단을 다시 신뢰할 수 있게 만드는 통제 장치다.'], sections: [{ heading: '과부하의 대가와 승급·강등 규율', paragraphs: ['100달러 손실 제한을 옮겨 1,500달러 손실로 키운 초보자의 문제는 숫자만이 아니다. 규칙이 마음속 권위를 잃으면 다음 날에는 만회 욕구가 새로운 위험을 만든다. 과부하는 확인 정보만 찾고, 손절을 움직이며, 수면과 관계를 훼손하고, 손실을 숨기는 순서로 번진다.', '90일 동안 계획 위험과 실제 위험, 규칙 이탈, 수면, 복기 여부를 기록한다. 현재 규모에서 충분히 규율을 지키고 손실폭과 유동성 기준을 통과한 뒤에만 승급한다. 손절 이동, 계획 밖 추가, 설명할 수 없는 포지션, 피로, 통제 실패가 생기면 즉시 강등한다.'] }] },
  },
  ja: {
    macro: { readTime: '14分', takeawayTitle: '実務上の結論', takeaways: ['利下げ期待と長期金利を分け、タームプレミアムの方向を確認する。', '入札、レポ、国債流動性、準備金、ドル調達を一つの系として監視する。', '事実が仮説に反したら、物語を守らず伝達経路を更新する。'], sections: [{ heading: 'シナリオ、監視、反証条件', paragraphs: ['信認回復ではインフレが鈍化し、発行の消化が秩序立ち、短期の政策期待とタームプレミアムがともに低下しうる。前端緩和・長期不信では、利下げ期待があっても財政供給、インフレの裾リスク、制度的不確実性により長期金利が高止まりし、カーブがスティープ化する。入札、レポ、ディーラー仲介、ドル調達が同時に悪化すれば市場機能のストレスである。', '毎日、長期ゾーンとカーブ、入札とレポ、準備金とドル調達、発言と実務の整合性を確認する。インフレ鈍化にもかかわらず長期入札の弱さ、タームプレミアム上昇、板の薄さが続けば信認回復は反証される。供給が円滑に吸収され、長期金利が緩和期待とともに低下すれば長期不信の仮説を下げる。'] }] },
    cultivation: { readTime: '14分', takeawayTitle: '実務上の原則', takeaways: ['ストップの移動、計画外の追加、睡眠低下、損失隠しは直ちに縮小すべき過負荷の兆候である。', '増額は、記録された規律、限定されたドローダウン、流動性、独立した検証を満たした後に限る。', '縮小は敗北ではなく、判断を再び信頼できる状態に戻す統制である。'], sections: [{ heading: '能力超過の結果と昇格・降格の規律', paragraphs: ['100ドルの損失上限を動かして1,500ドルへ膨らませた初心者に起きたのは金額だけの問題ではない。規則が内面で権威を失うと、翌日の取り返しへの欲求が次のリスクを作る。過負荷は反証を無視し、ストップを動かし、睡眠や関係を損ない、損失を隠す順に進む。', '90日間、計画リスク、実現リスク、規則逸脱、睡眠、レビュー完了を記録する。現行サイズで十分な規律、ドローダウン、流動性の基準を満たしてからのみ昇格する。ストップ移動、計画外追加、説明不能なポジション、疲労、統制障害があれば自動的に降格する。'] }] },
  },
  es: {
    macro: { readTime: '14 min de lectura', takeawayTitle: 'Conclusiones operativas', takeaways: ['Separe las expectativas de recortes de los movimientos del tramo largo y compruebe la prima de plazo.', 'Siga conjuntamente subastas, repo, liquidez del Treasury, reservas y financiación en dólares.', 'Cuando los hechos contradigan la hipótesis, actualice el canal de transmisión en lugar de defender el relato.'], sections: [{ heading: 'Escenarios, seguimiento y condiciones de refutación', paragraphs: ['En una reparación de credibilidad, la inflación se modera, la oferta se absorbe de forma ordenada y pueden caer a la vez las expectativas de corto plazo y la prima de plazo. En el escenario de relajación corta y desconfianza larga, la expectativa de recortes convive con rendimientos largos altos por oferta fiscal, riesgos de inflación o incertidumbre institucional. Si se deterioran a la vez subastas, repo, intermediación y financiación en dólares, el problema es de funcionamiento del mercado.', 'Cada día se revisan el tramo largo y la curva, subastas y repo, reservas y dólar, y la coherencia entre comunicación y operaciones. Si aun con menor inflación persisten subastas largas débiles, prima de plazo al alza y menor profundidad, queda refutado el escenario de reparación. Si la oferta se absorbe limpiamente y los rendimientos largos caen con la expectativa de recortes, pierde fuerza la hipótesis de desconfianza larga.'] }] },
    cultivation: { readTime: '14 min de lectura', takeawayTitle: 'Principios operativos', takeaways: ['Mover stops, añadir riesgo sin plan, dormir mal u ocultar pérdidas son señales de sobrecarga que exigen reducir exposición.', 'El aumento de tamaño requiere disciplina documentada, drawdown acotado, liquidez suficiente y revisión independiente.', 'Reducir tamaño no es un fracaso: restablece las condiciones para un juicio fiable.'], sections: [{ heading: 'El coste de exceder la capacidad y el régimen de escalado', paragraphs: ['Un operador que desplaza un stop de 100 dólares hasta una pérdida de 1.500 no pierde solo dinero: la regla pierde autoridad. Al día siguiente el deseo de recuperar puede producir más tamaño y peores criterios. La sobrecarga estrecha la atención, borra la evidencia contraria, altera el sueño y puede llevar a ocultar pérdidas.', 'Durante noventa días registre riesgo previsto y realizado, cambios de stop, añadidos no previstos, sueño y revisión. Solo aumente tamaño tras cumplir de forma sostenida los límites de ejecución, drawdown y liquidez. Si se mueve un stop, se añade sin plan, no puede explicarse la posición, falta sueño o falla un control, reduzca automáticamente.'] }] },
  },
  fr: {
    macro: { readTime: '14 min de lecture', takeawayTitle: 'Conclusions opérationnelles', takeaways: ['Distinguer les anticipations de baisse des taux du mouvement du long terme et suivre la prime de terme.', 'Contrôler ensemble adjudications, repo, liquidité du Treasury, réserves et financement dollar.', 'Lorsque les faits contredisent le scénario, réviser le canal de transmission plutôt que défendre le récit.'], sections: [{ heading: 'Scénarios, suivi et conditions d’infirmation', paragraphs: ['Dans un scénario de réparation de la crédibilité, l’inflation ralentit, l’offre est absorbée sans désordre et les anticipations de court terme comme la prime de terme peuvent baisser. Dans le scénario d’assouplissement court et de défiance longue, les anticipations de baisse coexistent avec des rendements longs élevés en raison de l’offre budgétaire, des risques d’inflation ou de l’incertitude institutionnelle. Une dégradation simultanée des adjudications, du repo, de l’intermédiation et du financement dollar signale un stress de fonctionnement.', 'Chaque jour, suivre le long terme et la courbe, les adjudications et le repo, les réserves et le dollar, puis la cohérence entre paroles et opérations. Si, malgré une inflation plus faible, les adjudications longues restent faibles, la prime augmente et la profondeur diminue, le scénario de réparation est infirmé. Si l’offre est absorbée proprement et que les rendements longs baissent avec les anticipations d’assouplissement, la défiance longue perd en force.'] }] },
    cultivation: { readTime: '14 min de lecture', takeawayTitle: 'Principes opérationnels', takeaways: ['Déplacer un stop, ajouter sans plan, mal dormir ou cacher des pertes sont des signaux de surcharge qui imposent une réduction.', 'Une hausse de taille exige une discipline documentée, un drawdown borné, de la liquidité et un contrôle indépendant.', 'Réduire la taille n’est pas un échec : cela rétablit les conditions d’un jugement fiable.'], sections: [{ heading: 'Le coût du dépassement et le régime de montée ou descente', paragraphs: ['Le débutant qui déplace une limite de 100 dollars jusqu’à 1 500 dollars de perte ne perd pas seulement de l’argent : sa règle perd son autorité. Le lendemain, le besoin de récupérer peut amplifier le risque. La surcharge rétrécit l’attention, écarte les faits contraires, détériore le sommeil et peut mener à dissimuler les pertes.', 'Pendant quatre-vingt-dix jours, consigner risque prévu et réalisé, déplacements de stop, ajouts non prévus, sommeil et revue. N’augmenter la taille qu’après une discipline durable, un drawdown et une liquidité conformes. Déplacement de stop, ajout hors plan, position inexpliquée, fatigue ou défaillance de contrôle entraînent une réduction automatique.'] }] },
  },
  ru: {
    macro: { readTime: '14 мин чтения', takeawayTitle: 'Практические выводы', takeaways: ['Разделяйте ожидания снижения ставки и динамику длинного конца, проверяя срочную премию.', 'Отслеживайте вместе аукционы, repo, ликвидность Treasuries, резервы и долларовое фондирование.', 'Когда факты противоречат гипотезе, меняйте описание канала, а не защищайте исходный нарратив.'], sections: [{ heading: 'Сценарии, мониторинг и условия опровержения', paragraphs: ['При восстановлении доверия инфляция замедляется, выпуск поглощается упорядоченно, а краткосрочные ожидания и срочная премия могут снижаться вместе. При смягчении на коротком конце и недоверии на длинном ожидания снижения ставки сосуществуют с высокими длинными доходностями из-за фискального предложения, инфляционных хвостовых рисков или институциональной неопределенности. Одновременное ухудшение аукционов, repo, дилерского посредничества и долларового фондирования означает стресс рыночной инфраструктуры.', 'Ежедневно проверяйте длинный конец и кривую, аукционы и repo, резервы и доллар, а также соответствие коммуникации операциям. Если при замедлении инфляции сохраняются слабые длинные аукционы, растет срочная премия и падает глубина рынка, сценарий восстановления доверия опровергнут. Если выпуск легко поглощается, а длинные доходности снижаются вместе с ожиданиями смягчения, гипотеза недоверия к длинному концу ослабевает.'] }] },
    cultivation: { readTime: '14 мин чтения', takeawayTitle: 'Практические принципы', takeaways: ['Перенос стопа, добавление вне плана, недостаток сна и сокрытие убытков - сигналы перегрузки, требующие немедленного сокращения риска.', 'Увеличение размера возможно лишь после подтвержденной дисциплины, ограниченной просадки, достаточной ликвидности и независимой проверки.', 'Сокращение позиции не является поражением: оно возвращает условия для надежного суждения.'], sections: [{ heading: 'Последствия перегрузки и правила повышения или понижения', paragraphs: ['Новичок, превративший лимит убытка в 100 долларов в 1 500 долларов, теряет не только деньги: правило перестает быть авторитетом. На следующий день желание отыграться создает следующий риск. Перегрузка сужает внимание, игнорирует опровержения, разрушает сон и отношения, а иногда ведет к сокрытию убытков.', 'В течение девяноста дней фиксируйте плановый и фактический риск, переносы стопов, внеплановые добавления, сон и завершение разбора. Повышать размер можно только после устойчивого соблюдения правил, границ просадки и ликвидности. Перенос стопа, добавление вне плана, необъяснимая позиция, усталость или сбой контроля автоматически требуют понижения.'] }] },
  },
  pt: {
    macro: { readTime: '14 min de leitura', takeawayTitle: 'Conclusões operacionais', takeaways: ['Separe expectativas de corte dos movimentos na ponta longa e acompanhe o prêmio de prazo.', 'Monitore conjuntamente leilões, repo, liquidez de Treasuries, reservas e funding em dólar.', 'Quando os fatos contrariem a hipótese, atualize o canal de transmissão em vez de defender a narrativa.'], sections: [{ heading: 'Cenários, monitoramento e condições de refutação', paragraphs: ['Na recuperação de credibilidade, a inflação cede, a oferta é absorvida ordenadamente e expectativas de curto prazo e prêmio de prazo podem cair juntas. No cenário de flexibilização curta com descrença longa, cortes esperados convivem com rendimentos longos elevados por oferta fiscal, risco de inflação ou incerteza institucional. Deterioração simultânea de leilões, repo, intermediação e funding em dólar indica estresse de funcionamento de mercado.', 'Diariamente, observe a ponta longa e a curva, leilões e repo, reservas e dólar, e a coerência entre comunicação e operações. Se, mesmo com inflação menor, persistirem leilões longos fracos, alta do prêmio de prazo e menor profundidade, a recuperação de credibilidade é refutada. Se a oferta for absorvida sem atrito e os rendimentos longos caírem com a expectativa de cortes, a hipótese de descrença longa perde força.'] }] },
    cultivation: { readTime: '14 min de leitura', takeawayTitle: 'Princípios operacionais', takeaways: ['Mover stops, adicionar fora do plano, sono prejudicado ou ocultar perdas são sinais de sobrecarga que exigem redução de risco.', 'Aumentar tamanho requer disciplina documentada, drawdown limitado, liquidez suficiente e revisão independente.', 'Reduzir tamanho não é fracasso: restaura as condições para um julgamento confiável.'], sections: [{ heading: 'O custo de exceder a capacidade e o regime de subir ou descer', paragraphs: ['O iniciante que move uma perda máxima de 100 dólares até 1.500 não perde apenas dinheiro: sua regra perde autoridade. No dia seguinte, a vontade de recuperar pode criar risco maior. A sobrecarga estreita a atenção, elimina evidência contrária, prejudica sono e relações e pode levar a esconder perdas.', 'Durante noventa dias, registre risco planejado e realizado, alterações de stop, adições não planejadas, sono e revisão. Só aumente tamanho após disciplina sustentada, limites de drawdown e liquidez. Stop movido, adição fora do plano, posição inexplicável, fadiga ou falha de controle exigem redução automática.'] }] },
  },
}

function alignInternationalEditorialArticles(locale: Locale, articles: InsightArticle[]): InsightArticle[] {
  const alignment = INTERNATIONAL_EDITORIAL_ALIGNMENT[locale as InternationalLocale]
  if (!alignment) return articles

  return articles.map((article, index) => {
    const extension = index === 0 ? alignment.macro : alignment.cultivation
    return {
      ...article,
      readTime: extension.readTime,
      sections: [...article.sections, ...extension.sections],
      takeawayTitle: extension.takeawayTitle,
      takeaways: extension.takeaways,
    }
  })
}

export function getEditorialInsights(locale: Locale): InsightArticle[] {
  if (locale === 'zh') return [...ZH_EDITORIAL_INSIGHTS.slice(0, 1), ...LONG_FORM_ZH_EDITORIAL_INSIGHTS]
  if (locale === 'en') return [...EN_EDITORIAL_INSIGHTS.slice(0, 1), ...LONG_FORM_EN_EDITORIAL_INSIGHTS]
  const localized = INTERNATIONAL_EDITORIAL_INSIGHTS[locale]
  return localized
    ? [...EN_EDITORIAL_INSIGHTS.slice(0, 1), ...alignInternationalEditorialArticles(locale, localized)]
    : EN_EDITORIAL_INSIGHTS
}
