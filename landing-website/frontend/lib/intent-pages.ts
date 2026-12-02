import type { Locale } from '@/lib/locales/config'

/** Locales with complete, non-fallback intent-page body copy. */
export const INTENT_LOCALIZED_LOCALES = ['en', 'zh'] as const

export type IntentPageKey = 'bitcoin-options' | 'ethereum-options' | 'institutional-crypto-options'

export interface IntentPageData {
  badge: string
  title: string
  intro: string
  summary: string[]
  sections: Array<{
    title: string
    paragraphs: string[]
    bullets?: string[]
  }>
  faqs: Array<{
    question: string
    answer: string
  }>
  relatedPages: Array<{
    title: string
    href: string
    description: string
  }>
  primaryCtaLabel: string
  primaryCtaHref: string
  secondaryCtaLabel: string
  secondaryCtaHref: string
}

const EN_INTENT_PAGES: Record<IntentPageKey, IntentPageData> = {
  'bitcoin-options': {
    badge: 'Bitcoin Options Guide',
    title: 'Bitcoin Options: How Professional Desks Read Open Interest and Expiry Pressure',
    intro:
      'Bitcoin options are usually not read as isolated calls and puts. Professional desks use Bitcoin options to map strike concentration, front-expiry pressure, implied volatility behavior and where the real inventory sits around spot.',
    summary: [
      'Bitcoin options open interest matters most when size clusters near the live price zone.',
      'Front-expiry positioning often matters more than distant inventory for short-term trading decisions.',
      'BTC implied volatility helps distinguish orderly leadership from defensive hedging.',
      'A useful Bitcoin options workflow combines OI, volume, IV and tradeability at the row level.',
    ],
    sections: [
      {
        title: 'Why Bitcoin options matter beyond direction',
        paragraphs: [
          'Bitcoin options are one of the cleanest ways to read how large participants are positioning around the next move. The useful information is not just whether traders are bullish or bearish. It is where risk is sitting across strikes, expiries and volatility levels.',
          'That makes Bitcoin options useful for more than speculation. They also help identify hedging pressure, expiry-related pin zones and whether the broader crypto tape is being led by conviction or by caution.',
        ],
      },
      {
        title: 'The first four things desks check on a Bitcoin options screen',
        paragraphs: [
          'A professional read starts with structure, not prediction. The first task is to locate where the chain is actually carrying information.',
        ],
        bullets: [
          'Open interest by strike and expiry.',
          'Front-expiry concentration versus medium-dated distribution.',
          'ATM IV and whether volatility is expanding or staying contained.',
          'Visible quote quality and whether active rows are still tradeable.',
        ],
      },
      {
        title: 'How to separate important BTC options OI from background noise',
        paragraphs: [
          'A headline Bitcoin options open interest number can be large without being immediately useful. If inventory is spread across distant strikes, the market may barely feel it. If the same size is crowded around the active zone and the nearest expiry, it can matter quickly.',
          'The practical read is simple: look for concentration, confirmation and context. Concentration tells you where the market may react. Confirmation comes from volume and quote activity. Context comes from the IV surface and whether the market is paying up for protection.',
        ],
      },
      {
        title: 'What a strong Bitcoin options workflow looks like',
        paragraphs: [
          'A serious Bitcoin options workflow should move from overview to detail. Start with the BTC open interest picture, drill into strike rows, then check the IV surface and expiry map before making any directional conclusion.',
          'That sequence avoids one of the most common mistakes in crypto options research: forcing a narrative out of one isolated metric.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What is the most useful Bitcoin options metric?',
        answer:
          'There is no single best metric. Bitcoin options are usually read through open interest, expiry concentration, implied volatility, volume and quote quality together.',
      },
      {
        question: 'Why do traders care about Bitcoin options expiry pressure?',
        answer:
          'Because large front-expiry positioning can change hedging behavior, pin attention around active strikes and make nearby levels more sensitive than headline spot movement suggests.',
      },
      {
        question: 'How should a professional desk read Bitcoin options open interest?',
        answer:
          'By strike, by expiry and in context with volume and IV. The useful question is where BTC options inventory sits and whether the market is still actively trading around it.',
      },
    ],
    relatedPages: [
      {
        title: 'BTC Options Open Interest',
        href: '/btc-options-open-interest',
        description: 'Go deeper into strike-by-strike Bitcoin options positioning.',
      },
      {
        title: 'BTC Open Interest',
        href: '/btc-open-interest',
        description: 'Read the broader Bitcoin options inventory map.',
      },
      {
        title: 'BTC IV Surface',
        href: '/btc-iv-surface',
        description: 'See how Bitcoin options volatility is being priced across the curve.',
      },
      {
        title: 'Crypto Options Guide',
        href: '/crypto-options',
        description: 'Return to the broader crypto options overview.',
      },
    ],
    primaryCtaLabel: 'Open BTC options chain',
    primaryCtaHref: '/btc-options-open-interest',
    secondaryCtaLabel: 'Read crypto options guide',
    secondaryCtaHref: '/crypto-options',
  },
  'ethereum-options': {
    badge: 'Ethereum Options Guide',
    title: 'Ethereum Options: How Traders Read ETH IV, Skew and Active Strikes',
    intro:
      'Ethereum options tend to carry a different volatility rhythm from Bitcoin. Traders usually read ETH options through strike concentration, skew behavior, expiry structure and whether the options market is pricing more uncertainty than the spot chart suggests.',
    summary: [
      'Ethereum options are especially sensitive to IV and skew context.',
      'ETH options open interest is more useful when mapped around active strikes instead of quoted as one total.',
      'Skew helps show whether the market is paying more for downside protection or upside convexity.',
      'The best ETH options read compares spot behavior against the volatility market, not just against past price.',
    ],
    sections: [
      {
        title: 'Why Ethereum options need a different read from Bitcoin',
        paragraphs: [
          'ETH options often carry richer implied volatility and a different skew profile than BTC. That means the same open interest pattern can imply something different once volatility pricing is layered on top.',
          'Professional users do not usually stop at an ETH open interest total. They ask where the active strikes are, how front expiries compare with medium-dated risk and whether the skew curve is reinforcing or contradicting the spot move.',
        ],
      },
      {
        title: 'The fields that matter most on an ETH options screen',
        paragraphs: [
          'Ethereum options become more useful when read as a structure problem rather than a single directional bet.',
        ],
        bullets: [
          'ETH open interest concentration by strike.',
          'ATM IV and its spread versus Bitcoin.',
          'Put-call skew and wing pricing.',
          'The split between front expiry and farther-dated inventory.',
        ],
      },
      {
        title: 'Why skew matters so much in Ethereum options',
        paragraphs: [
          'Skew shows whether traders are paying a premium for downside protection or for upside convexity. In Ethereum options, that signal can be as important as the OI map because the same amount of inventory can carry very different meaning depending on how it is priced.',
          'When OI clusters near the active zone and skew also starts leaning hard in one direction, desks usually take the structure more seriously. When OI looks important but skew stays flat, the market may still be more balanced than it first appears.',
        ],
      },
      {
        title: 'What a professional ETH options workflow should connect',
        paragraphs: [
          'A useful Ethereum options workflow should connect ETH open interest, skew, IV surface and live quote quality. If those layers point at the same part of the chain, the read gets cleaner.',
          'That is usually where a cleaner ETH options read starts to emerge in practice.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What does ETH options skew tell you?',
        answer:
          'ETH options skew shows whether the market is paying more for downside puts or upside calls. It helps reveal what kind of convexity the market values most at a given moment.',
      },
      {
        question: 'Why is Ethereum options IV often richer than Bitcoin options IV?',
        answer:
          'Ethereum options often price more two-way uncertainty and event sensitivity than Bitcoin. That richer IV can reflect a less orderly expected path even when spot is relatively calm.',
      },
      {
        question: 'How should traders read Ethereum options open interest?',
        answer:
          'At strike and expiry level, with IV and skew alongside it. The useful insight comes from how ETH options inventory and volatility pricing reinforce or contradict each other.',
      },
    ],
    relatedPages: [
      {
        title: 'ETH Options Open Interest',
        href: '/eth-options-open-interest',
        description: 'Inspect strike-level Ethereum options positioning.',
      },
      {
        title: 'ETH Open Interest',
        href: '/eth-open-interest',
        description: 'Read the broader ETH options inventory structure.',
      },
      {
        title: 'Options Skew Analysis',
        href: '/options-skew-analysis',
        description: 'Understand how downside and upside wings are being priced.',
      },
      {
        title: 'ETH IV Surface',
        href: '/eth-iv-surface',
        description: 'See how Ethereum options volatility is priced across strikes and maturities.',
      },
    ],
    primaryCtaLabel: 'Open ETH options data',
    primaryCtaHref: '/eth-options-open-interest',
    secondaryCtaLabel: 'See options skew analysis',
    secondaryCtaHref: '/options-skew-analysis',
  },
  'institutional-crypto-options': {
    badge: 'Institutional Crypto Options',
    title: 'Institutional Crypto Options: RFQ, Block Trading and Multi-Leg Execution',
    intro:
      'Institutional crypto options trading rarely looks like retail screen clicking. Large size, custom structures and information-sensitive positioning usually move through RFQ, block workflow and negotiated multi-leg execution rather than through visible order books alone.',
    summary: [
      'Institutional crypto options flow often uses RFQ to reduce information leakage.',
      'Block trading matters when screen liquidity is too thin for size or custom structures.',
      'Multi-leg execution requires price, expiry, skew and inventory coordination rather than one-click direction.',
      'Execution workflow matters as much as calls, puts and pricing.',
    ],
    sections: [
      {
        title: 'Why institutional crypto options need a different workflow',
        paragraphs: [
          'Institutions usually care about footprint, discretion and structure integrity. That means a large BTC or ETH options position is often negotiated through RFQ instead of being shown directly to the visible market.',
          'The result is that a lot of meaningful crypto options flow may never appear as a simple screen print. Reading institutional flow means following RFQ, block routing and execution quality alongside listed pricing.',
        ],
      },
      {
        title: 'What institutional users expect from an RFQ path',
        paragraphs: [
          'Institutional crypto options users are usually not looking for a generic contact form. They want a direct path to describe structure, timing, urgency and size so the desk can decide whether the trade is quoteable.',
        ],
        bullets: [
          'Single-leg and multi-leg structure intake.',
          'Size, urgency and preferred communication channel.',
          'Attachment support for term sheets or screenshots.',
          'Internal routing and audit trail after submission.',
        ],
      },
      {
        title: 'Where block trading fits into crypto options execution',
        paragraphs: [
          'Block trading becomes relevant when visible screen liquidity cannot absorb the structure cleanly. That can happen because size is too large, the legs are too custom or the user wants to avoid showing intent to the market too early.',
          'Good institutional crypto options workflow is therefore part pricing, part distribution and part information control.',
        ],
      },
      {
        title: 'How this connects back to research and analytics',
        paragraphs: [
          'Execution and analytics should not be separated. If a desk understands open interest, skew, IV and expiry pressure, it is better equipped to quote and execute complex crypto options structures without giving away edge unnecessarily.',
          'That is what makes execution support actionable for institutional users.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What are institutional crypto options?',
        answer:
          'Institutional crypto options usually refer to larger or more complex BTC and ETH options trades handled through desk workflow, RFQ and negotiated execution rather than simple retail order entry.',
      },
      {
        question: 'Why do institutions use RFQ for crypto options?',
        answer:
          'Because RFQ reduces information leakage, supports multi-leg customization and makes it easier to coordinate pricing for size that screen liquidity may not absorb cleanly.',
      },
      {
        question: 'When does crypto options block trading matter?',
        answer:
          'It matters when the trade is large, the structure is customized, or the desk wants to distribute risk without exposing its full intent directly to the visible market.',
      },
    ],
    relatedPages: [
      {
        title: 'Institutional RFQ',
        href: '/institutional/options-block-trading',
        description: 'Submit a structured crypto options RFQ.',
      },
      {
        title: 'Crypto Options Guide',
        href: '/crypto-options',
        description: 'Connect execution workflow back to the broader crypto options picture.',
      },
      {
        title: 'Live Options Chain',
        href: '/markets/options',
        description: 'Inspect the visible side of BTC and ETH options liquidity.',
      },
      {
        title: 'Research Authors',
        href: '/authors',
        description: 'See the analyst entities behind the research layer.',
      },
    ],
    primaryCtaLabel: 'Open institutional RFQ',
    primaryCtaHref: '/institutional/options-block-trading',
    secondaryCtaLabel: 'Explore crypto options guide',
    secondaryCtaHref: '/crypto-options',
  },
}

const ZH_INTENT_PAGES: Record<IntentPageKey, IntentPageData> = {
  'bitcoin-options': {
    badge: '比特币期权指南',
    title: '比特币期权：专业交易台如何读 OI、IV 和到期压力',
    intro:
      '比特币期权真正有价值的地方，不是简单区分 call 和 put，而是帮助交易台识别仓位堆积、近端到期压力、隐含波动率状态，以及市场真正把风险押在了哪里。',
    summary: [
      '比特币期权 OI 只有在靠近活跃价格区集中时，参考价值才会明显上升。',
      '短线判断里，近端到期结构通常比远端库存更重要。',
      'BTC 隐含波动率有助于区分这是一盘有序领涨，还是一盘防御性对冲行情。',
      '更专业的 BTC 期权读法，会把 OI、成交、IV 和可交易性放在一起看。',
    ],
    sections: [
      {
        title: '为什么比特币期权不只是方向工具',
        paragraphs: [
          '比特币期权是判断大资金怎样围绕下一段行情布仓的高质量入口。真正有意义的不只是多空方向，而是风险到底压在哪些行权价、哪些到期和哪些波动率区间。',
          '所以 BTC 期权不仅能拿来做投机，也能用来识别对冲压力、到期 pin 区域，以及现在的加密市场到底是由确定性推动，还是由防守情绪推动。',
        ],
      },
      {
        title: '专业交易台打开 BTC 期权屏后先看什么',
        paragraphs: ['更专业的读法先看结构，不先猜方向。第一步通常是确认这条期权链上哪些位置真的在传递信息。'],
        bullets: [
          '按 strike 和 expiry 分布的 OI。',
          '近端到期是否明显拥挤，还是库存分散在中远期。',
          'ATM IV 是继续克制，还是开始抬升。',
          '关键报价行是否仍然具备真实可交易性。',
        ],
      },
      {
        title: '怎样把重要的 BTC 期权 OI 和背景噪音分开',
        paragraphs: [
          '一个很大的比特币期权 OI 总数，不代表马上就有交易意义。如果仓位分散在远端 strike，市场短期可能几乎感受不到它。反过来，只要仓位集中在现价附近和最近到期，它就可能很快变成真正的市场压力。',
          '实战里我通常只看三层：先看集中度，再看成交确认，最后看 IV 背景。集中度告诉你市场可能会对哪里敏感，成交告诉你那一带是不是仍在发生真实交易，IV 则告诉你市场是否在为保护付更高价格。',
        ],
      },
      {
        title: '一套更像机构交易台的 BTC 期权工作流',
        paragraphs: [
          '靠谱的比特币期权工作流，应该是先从全局 OI 进入，再下钻到具体 strike 行，再看 IV 曲面和到期分布，最后才对方向做判断。',
          '这样的顺序能避免一个最常见的问题：只盯着单一指标，然后硬拼出一个故事。',
        ],
      },
    ],
    faqs: [
      {
        question: '比特币期权最重要的指标是什么？',
        answer: '没有单一最佳指标。专业交易台通常会把 OI、到期集中度、隐含波动率、成交量和报价质量放在一起看。',
      },
      {
        question: '为什么 BTC 期权到期压力这么重要？',
        answer: '因为前端大仓位会改变做市和对冲行为，也会让活跃 strike 附近的价格比单看现货更敏感。',
      },
      {
        question: '专业机构怎么读比特币期权 OI？',
        answer: '按 strike、按到期、再结合成交和 IV 一起读。真正有用的问题不是 OI 有多大，而是仓位坐落在哪里、市场还在不在那里交易。',
      },
    ],
    relatedPages: [
      {
        title: 'BTC 期权持仓',
        href: '/btc-options-open-interest',
        description: '查看比特币期权按 strike 拆开的仓位分布。',
      },
      {
        title: 'BTC 持仓分析',
        href: '/btc-open-interest',
        description: '回到更宽的 BTC 期权库存视角。',
      },
      {
        title: 'BTC IV 曲面',
        href: '/btc-iv-surface',
        description: '查看比特币期权波动率如何沿期限曲线定价。',
      },
      {
        title: '数字货币期权指南',
        href: '/crypto-options',
        description: '回到更完整的数字货币期权研究入口。',
      },
    ],
    primaryCtaLabel: '打开 BTC 期权链',
    primaryCtaHref: '/btc-options-open-interest',
    secondaryCtaLabel: '查看数字货币期权指南',
    secondaryCtaHref: '/crypto-options',
  },
  'ethereum-options': {
    badge: '以太坊期权指南',
    title: '以太坊期权：怎样读 ETH 的 IV、Skew 和活跃 Strike',
    intro:
      '以太坊期权的波动率节奏经常和比特币不同。真正专业的 ETH 期权读法，通常会同时看 active strike、skew、到期结构，以及波动率市场是不是在告诉你比现货图表更紧张的故事。',
    summary: [
      'ETH 期权对 IV 和 skew 背景更敏感。',
      'ETH OI 只有拆到活跃 strike 后，信息量才真正出来。',
      'Skew 能帮助判断市场是在为下行保护还是上行凸性付更高价格。',
      '更好的 ETH 期权判断，是把现货走势和波动率定价一起比较，而不是只看 K 线。',
    ],
    sections: [
      {
        title: '为什么以太坊期权不能简单照搬 BTC 的读法',
        paragraphs: [
          'ETH 期权往往带着更贵的隐含波动率，也经常有不同的 skew 形状。这意味着同样的 OI 集中度，放到 ETH 上可能代表完全不同的市场含义。',
          '所以专业用户不会停在一个 ETH OI 总数上，而是会继续看活跃 strike、前端和中期仓位的差异，以及 skew 曲线是在强化还是削弱当前现货走势。',
        ],
      },
      {
        title: 'ETH 期权屏上最值得先看的字段',
        paragraphs: ['把以太坊期权当作结构问题而不是方向下注，通常能更快读出核心信息。'],
        bullets: [
          'ETH OI 在哪些行权价集中。',
          'ATM IV 相对 BTC 是更贵还是更便宜。',
          'Put-call skew 和两翼定价变化。',
          '前端到期和远端库存的分布差别。',
        ],
      },
      {
        title: '为什么 skew 在 ETH 期权里尤其重要',
        paragraphs: [
          'Skew 告诉你市场是在为 downside protection 付费，还是在为上方凸性付费。对 ETH 来说，这个信号很多时候和 OI 同样重要，因为同一笔库存，在不同 skew 背景下代表的情绪可能完全不同。',
          '当 OI 已经集中在活跃区，而 skew 又开始明显向一侧倾斜时，专业交易台通常会更严肃地看待这套结构。如果 OI 看起来重要，但 skew 很平，市场可能还没有真正失衡。',
        ],
      },
      {
        title: '一套像专业机构的 ETH 期权工作流',
        paragraphs: [
          '更好的以太坊期权工作流，应该把 ETH OI、skew、IV 曲面和实时报价质量接起来。如果这几层同时指向链上的同一片区域，判断会干净很多。',
          '也只有把这几层接起来，ETH 期权的判断才会真正变得可执行。',
        ],
      },
    ],
    faqs: [
      {
        question: 'ETH 期权 skew 告诉你什么？',
        answer: '它告诉你市场是在为下跌保护还是上方杠杆付更高价格，能帮助判断哪一侧的凸性更被重视。',
      },
      {
        question: '为什么 ETH 期权 IV 往往比 BTC 更贵？',
        answer: '因为市场通常认为 ETH 的后续路径更不稳定、双向波动更大，所以即便现货平静，波动率也可能维持更高溢价。',
      },
      {
        question: '专业交易员怎么读以太坊期权 OI？',
        answer: '按 strike、按到期，再把 IV 和 skew 一起放进去。真正有用的不是总量本身，而是库存和波动率定价如何相互强化或相互否定。',
      },
    ],
    relatedPages: [
      {
        title: 'ETH 期权持仓',
        href: '/eth-options-open-interest',
        description: '查看 ETH 期权按行权价拆开的仓位结构。',
      },
      {
        title: 'ETH 持仓分析',
        href: '/eth-open-interest',
        description: '回到更宽的 ETH 期权库存视角。',
      },
      {
        title: '期权偏斜分析',
        href: '/options-skew-analysis',
        description: '专门看下跌翼和上升翼如何定价。',
      },
      {
        title: 'ETH IV 曲面',
        href: '/eth-iv-surface',
        description: '查看以太坊期权波动率在不同期限和行权价上的结构。',
      },
    ],
    primaryCtaLabel: '打开 ETH 期权数据',
    primaryCtaHref: '/eth-options-open-interest',
    secondaryCtaLabel: '查看期权偏斜分析',
    secondaryCtaHref: '/options-skew-analysis',
  },
  'institutional-crypto-options': {
    badge: '机构数字货币期权',
    title: '机构数字货币期权：RFQ、大宗执行与多腿结构工作流',
    intro:
      '机构数字货币期权的真实执行方式，通常不像零售那样直接点单。大额、复杂结构和信息敏感仓位，更多是通过 RFQ、大宗协商和多腿执行来完成，而不是单纯依赖屏幕订单簿。',
    summary: [
      '机构数字货币期权流常通过 RFQ 分散信息泄漏。',
      '当屏幕流动性不足以承接规模或复杂结构时，大宗执行就变得重要。',
      '多腿结构执行需要同时协调价格、到期、skew 和库存，而不是单点方向判断。',
      '执行工作流的重要性，并不低于 call、put 和价格本身。',
    ],
    sections: [
      {
        title: '为什么机构数字货币期权需要另一套工作流',
        paragraphs: [
          '机构最在意的往往不是能不能成交，而是成交时会不会暴露自己的意图、会不会在市场里留下过大的脚印、以及结构能不能完整拿到。',
          '这也是为什么很多真正有意义的数字货币期权流，不会完整出现在屏幕上。判断机构流向时，通常要把 RFQ、大宗协商和执行质量与屏幕报价一起看。',
        ],
      },
      {
        title: '机构用户对 RFQ 入口的核心期待',
        paragraphs: [
          '机构用户需要的不是一个普通联系表单，而是一条能快速描述结构、时效、规模和优先级的正式询价路径。',
        ],
        bullets: [
          '支持单腿和多腿结构录入。',
          '能提交规模、紧急度和偏好沟通方式。',
          '支持附 term sheet 或结构截图。',
          '提交后有内部路由和审计留痕。',
        ],
      },
      {
        title: '大宗交易在数字货币期权执行里扮演什么角色',
        paragraphs: [
          '当屏幕流动性太浅、结构过于复杂，或者交易台不想过早暴露方向意图时，大宗执行就会比直接挂单更合适。',
          '所以机构数字货币期权执行，本质上是价格、流动性分发和信息控制三件事的结合。',
        ],
      },
      {
        title: '它为什么必须和研究、分析连起来',
        paragraphs: [
          '执行和分析不能完全分开。只有真正理解 OI、skew、IV 和到期压力的交易台，才更有能力在复杂数字货币期权结构里报价和执行，而不轻易把边际优势暴露给市场。',
          '这也是为什么机构执行入口必须和研究、数据和流动性判断放在同一套工作流里。',
        ],
      },
    ],
    faqs: [
      {
        question: '什么是机构数字货币期权？',
        answer: '通常指更大规模、更复杂或更重视执行质量的 BTC / ETH 期权交易，这类交易更常通过交易台、RFQ 和协商流程完成。',
      },
      {
        question: '为什么机构会用 RFQ 做数字货币期权？',
        answer: '因为 RFQ 更适合降低信息泄漏、处理多腿结构，也更容易为大规模仓位协调报价和风险分发。',
      },
      {
        question: '什么时候需要做期权大宗交易？',
        answer: '当交易规模过大、结构比较定制化，或者不希望把完整意图直接暴露给可见市场时，大宗执行会更合适。',
      },
    ],
    relatedPages: [
      {
        title: '机构 RFQ 页面',
        href: '/institutional/options-block-trading',
        description: '直接提交结构化数字货币期权询价。',
      },
      {
        title: '数字货币期权指南',
        href: '/crypto-options',
        description: '把执行工作流放回更完整的期权研究视角。',
      },
      {
        title: '实时期权链',
        href: '/markets/options',
        description: '查看 BTC 和 ETH 期权链的可见流动性一侧。',
      },
      {
        title: '研究作者',
        href: '/authors',
        description: '查看站内研究实体和作者档案。',
      },
    ],
    primaryCtaLabel: '打开机构 RFQ',
    primaryCtaHref: '/institutional/options-block-trading',
    secondaryCtaLabel: '查看数字货币期权指南',
    secondaryCtaHref: '/crypto-options',
  },
}

export function getIntentPage(key: IntentPageKey, locale: Locale) {
  return locale === 'zh' ? ZH_INTENT_PAGES[key] : EN_INTENT_PAGES[key]
}

export function isIntentPageKey(value: string): value is IntentPageKey {
  return value in EN_INTENT_PAGES
}
