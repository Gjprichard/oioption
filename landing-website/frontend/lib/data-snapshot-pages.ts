import type { Locale } from '@/lib/locales/config'

/** Locales with complete, non-fallback snapshot-page body copy. */
export const DATA_SNAPSHOT_LOCALIZED_LOCALES = ['en', 'zh'] as const

export const DATA_SNAPSHOT_PAGE_KEYS = [
  'cryptoLiquidationHeatmap',
  'btcLiquidationZones',
  'ethLiquidationZones',
  'cryptoOptionsRiskGate',
] as const

export type DataSnapshotPageKey = (typeof DATA_SNAPSHOT_PAGE_KEYS)[number]

export interface DataSnapshotPageData {
  path: string
  badge: string
  title: string
  intro: string
  summaryCards: Array<{
    label: string
    description: string
  }>
  sections: Array<{
    title: string
    paragraphs: string[]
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

const EN_DATA_SNAPSHOT_PAGES: Record<DataSnapshotPageKey, DataSnapshotPageData> = {
  cryptoLiquidationHeatmap: {
    path: '/crypto-liquidation-heatmap',
    badge: 'Institutional Entry Intelligence',
    title: 'Crypto Liquidation Heatmap for Institutional Entry Bands',
    intro:
      'OIOption turns aggregated liquidation pressure into an entry-band workflow for desks that need cleaner opening prices, tighter execution discipline, and better capital deployment.',
    summaryCards: [
      {
        label: 'Entry Quality',
        description: 'Improves where risk is opened after a valid setup exists.',
      },
      {
        label: 'Aggregated Pressure',
        description: 'Converts market-wide stress into a product-level execution signal.',
      },
      {
        label: 'Execution Discipline',
        description: 'Separates opening-price quality from stop-loss and take-profit logic.',
      },
    ],
    sections: [
      {
        title: 'The execution problem',
        paragraphs: [
          'Professional desks can lose edge even when the trade thesis is right. The common failure is opening risk into the wrong part of liquidity, where the market has already taxed urgency.',
          'The liquidation heatmap addresses that opening-price problem. It gives the desk a cleaner entry band after direction, permission, and market structure are already aligned.',
        ],
      },
      {
        title: 'Where it fits in the workflow',
        paragraphs: [
          'Strategy defines intent. The risk gate decides whether capital should be deployed. The entry band refines where the opening order should be worked.',
          'That separation matters. The feature does not create a trade; it improves the execution quality of a trade that already deserves consideration.',
        ],
      },
      {
        title: 'What the product optimizes',
        paragraphs: [
          'The core optimization is entry cost. Better entry cost gives the desk more room for position management, cleaner sizing, and lower emotional pressure after the order is live.',
          'Take-profit, stop-loss, and portfolio controls remain separate decisions. This layer is focused on the first decision that touches execution: where to open.',
        ],
      },
    ],
    relatedPages: [
      {
        title: 'BTC liquidation zones',
        href: '/btc-liquidation-zones',
        description: 'Bitcoin-specific entry-band workflow.',
      },
      {
        title: 'ETH liquidation zones',
        href: '/eth-liquidation-zones',
        description: 'Ethereum-specific entry-band workflow.',
      },
      {
        title: 'Crypto options risk gate',
        href: '/crypto-options-risk-gate',
        description: 'Trade-permission logic before capital is deployed.',
      },
      {
        title: 'Live options chain',
        href: '/markets/options',
        description: 'Options structure, volatility, and execution context.',
      },
    ],
    primaryCtaLabel: 'View market structure report',
    primaryCtaHref: '/insights',
    secondaryCtaLabel: 'See execution platform',
    secondaryCtaHref: '/features',
  },
  btcLiquidationZones: {
    path: '/btc-liquidation-zones',
    badge: 'BTC Entry Intelligence',
    title: 'BTC Liquidation Zones for Institutional Opening Price Control',
    intro:
      'OIOption frames BTC liquidation zones as an entry-band layer for traders who need to reduce chasing, stage opening orders, and protect execution quality.',
    summaryCards: [
      {
        label: 'BTC Opening Price',
        description: 'Focuses on the price paid to enter Bitcoin risk.',
      },
      {
        label: 'Execution Band',
        description: 'Uses a practical working area instead of a rigid single-price view.',
      },
      {
        label: 'Strategy Aligned',
        description: 'Works after the strategy and risk gate already support the trade.',
      },
    ],
    sections: [
      {
        title: 'The execution problem',
        paragraphs: [
          'BTC setups often fail commercially because the desk opens after liquidity has already repriced urgency. The direction can be acceptable while the entry is poor.',
          'The BTC entry band is designed to reduce that gap between signal quality and execution quality.',
        ],
      },
      {
        title: 'Where it fits in the workflow',
        paragraphs: [
          'The workflow starts with strategy intent and risk permission. BTC liquidation-zone context then helps the desk decide whether to work the opening order now, stage it, or wait for a cleaner area.',
          'That makes the feature an opening-price control, not a standalone trading model.',
        ],
      },
      {
        title: 'What the product optimizes',
        paragraphs: [
          'The goal is to improve the average price of BTC risk deployment. A better opening price can reduce slippage, improve sizing quality, and give the position more room to breathe.',
          'Exit logic remains a separate process. The BTC zone layer is about where the desk should open, not where it must close.',
        ],
      },
    ],
    relatedPages: [
      {
        title: 'Crypto liquidation heatmap',
        href: '/crypto-liquidation-heatmap',
        description: 'The broader aggregated entry-band workflow.',
      },
      {
        title: 'BTC options open interest',
        href: '/btc-options-open-interest',
        description: 'BTC options structure before capital is deployed.',
      },
      {
        title: 'BTC IV surface',
        href: '/btc-iv-surface',
        description: 'Bitcoin volatility context for institutional execution.',
      },
      {
        title: 'Pricing',
        href: '/features',
        description: 'Access execution-grade workflow.',
      },
    ],
    primaryCtaLabel: 'Open BTC options data',
    primaryCtaHref: '/btc-options-open-interest',
    secondaryCtaLabel: 'See execution platform',
    secondaryCtaHref: '/features',
  },
  ethLiquidationZones: {
    path: '/eth-liquidation-zones',
    badge: 'ETH Entry Intelligence',
    title: 'ETH Liquidation Zones for Institutional Opening Price Control',
    intro:
      'OIOption frames ETH liquidation zones as an entry-band layer for traders who need cleaner Ethereum entries around fast-moving liquidity and volatility regimes.',
    summaryCards: [
      {
        label: 'ETH Opening Price',
        description: 'Focuses on the price paid to enter Ethereum risk.',
      },
      {
        label: 'Volatility Aware',
        description: 'Designed to sit beside ETH options and volatility context.',
      },
      {
        label: 'Execution Control',
        description: 'Improves entry discipline without replacing position management.',
      },
    ],
    sections: [
      {
        title: 'The execution problem',
        paragraphs: [
          'ETH can reprice quickly. A valid setup can become unattractive when the desk opens into an inefficient part of the move.',
          'The ETH entry band helps separate a valid idea from a clean execution location.',
        ],
      },
      {
        title: 'Where it fits in the workflow',
        paragraphs: [
          'Strategy and risk permission come first. ETH liquidation-zone context then helps decide whether the opening order should be worked immediately, staged, or left alone until price returns to a better area.',
          'That keeps the entry decision tied to market structure rather than urgency.',
        ],
      },
      {
        title: 'What the product optimizes',
        paragraphs: [
          'The optimization is opening cost under fast ETH conditions. Better entry cost improves capital efficiency and reduces the pressure to manage a position from a weak starting point.',
          'The feature does not define the exit. It strengthens the opening decision before the position exists.',
        ],
      },
    ],
    relatedPages: [
      {
        title: 'Crypto liquidation heatmap',
        href: '/crypto-liquidation-heatmap',
        description: 'The broader aggregated entry-band workflow.',
      },
      {
        title: 'ETH options open interest',
        href: '/eth-options-open-interest',
        description: 'ETH options structure before capital is deployed.',
      },
      {
        title: 'Options skew analysis',
        href: '/options-skew-analysis',
        description: 'Volatility context around ETH execution.',
      },
      {
        title: 'Pricing',
        href: '/features',
        description: 'Access execution-grade workflow.',
      },
    ],
    primaryCtaLabel: 'Open ETH options data',
    primaryCtaHref: '/eth-options-open-interest',
    secondaryCtaLabel: 'See execution platform',
    secondaryCtaHref: '/features',
  },
  cryptoOptionsRiskGate: {
    path: '/crypto-options-risk-gate',
    badge: 'Institutional Trade Permission',
    title: 'Crypto Options Risk Gate for Institutional Entry Permission',
    intro:
      'OIOption uses a risk-gate workflow to decide whether a valid strategy should be allowed to open risk before execution moves into price selection.',
    summaryCards: [
      {
        label: 'Trade Permission',
        description: 'Answers whether a setup should be allowed to open risk now.',
      },
      {
        label: 'Capital Discipline',
        description: 'Prevents forced deployment when the market state does not justify exposure.',
      },
      {
        label: 'Strategy Neutral',
        description: 'Controls permission without turning the system into one centralized strategy.',
      },
    ],
    sections: [
      {
        title: 'The capital problem',
        paragraphs: [
          'Multi-strategy systems produce many competing signals. The institutional question is not only which signal is attractive, but whether current conditions justify opening risk at all.',
          'The risk gate is the capital discipline layer before execution begins.',
        ],
      },
      {
        title: 'Where it fits in the workflow',
        paragraphs: [
          'Strategies compete for intent. The gate decides whether the book should accept new risk. Only after permission is granted does the workflow move to entry-band execution.',
          'This preserves strategy competition while preventing weak market states from becoming forced trades.',
        ],
      },
      {
        title: 'What the product optimizes',
        paragraphs: [
          'The optimization is not prediction. It is risk permission: open, wait, or stand down before capital is committed.',
          'Position management after entry remains separate. The gate protects the first decision: whether the desk should open risk in the first place.',
        ],
      },
    ],
    relatedPages: [
      {
        title: 'Crypto liquidation heatmap',
        href: '/crypto-liquidation-heatmap',
        description: 'Entry-band context after risk permission is granted.',
      },
      {
        title: 'Crypto options analytics',
        href: '/crypto-options-analytics',
        description: 'The broader analytics workflow around options structure.',
      },
      {
        title: 'Options skew analysis',
        href: '/options-skew-analysis',
        description: 'Volatility context before accepting risk.',
      },
      {
        title: 'Live options chain',
        href: '/markets/options',
        description: 'Market structure and execution context.',
      },
    ],
    primaryCtaLabel: 'View market structure report',
    primaryCtaHref: '/insights',
    secondaryCtaLabel: 'See execution platform',
    secondaryCtaHref: '/features',
  },
}

const ZH_DATA_SNAPSHOT_PAGES: Record<DataSnapshotPageKey, DataSnapshotPageData> = {
  cryptoLiquidationHeatmap: {
    path: '/crypto-liquidation-heatmap',
    badge: '机构级入场智能',
    title: '加密货币爆仓热力图：机构级开仓价格带',
    intro:
      'OIOption 将聚合清算压力转化为开仓价格带工作流，用于提升交易台的入场质量、执行纪律和资本部署效率。',
    summaryCards: [
      {
        label: '入场质量',
        description: '在交易设定成立后，优化风险进入市场的位置。',
      },
      {
        label: '聚合压力',
        description: '把市场压力转化为产品级执行信号。',
      },
      {
        label: '执行纪律',
        description: '把开仓价格质量和止盈止损逻辑分开处理。',
      },
    ],
    sections: [
      {
        title: '执行层要解决的问题',
        paragraphs: [
          '专业交易台并不只因为方向错而损失优势。更多时候，是有效交易在错误的流动性区域开仓，市场已经把急迫性转化成成本。',
          '爆仓热力图解决的是开仓价格问题。在方向、许可和市场结构已经一致后，它给交易台一个更清晰的入场价格带。',
        ],
      },
      {
        title: '在工作流里的位置',
        paragraphs: [
          '策略定义意图，风控门决定是否允许部署资本，开仓价格带再决定订单应该围绕哪里执行。',
          '这个分层很关键。它不创造交易，而是提升已有交易的执行质量。',
        ],
      },
      {
        title: '产品优化的核心',
        paragraphs: [
          '核心优化是开仓成本。更好的开仓成本，意味着更好的仓位空间、更干净的头寸管理，以及更少的开仓后被动压力。',
          '止盈、止损和组合控制是独立问题。这个层只聚焦执行接触市场的第一步：在哪里开仓。',
        ],
      },
    ],
    relatedPages: [
      {
        title: 'BTC 爆仓价格带',
        href: '/btc-liquidation-zones',
        description: 'BTC 专属入场价格带工作流。',
      },
      {
        title: 'ETH 爆仓价格带',
        href: '/eth-liquidation-zones',
        description: 'ETH 专属入场价格带工作流。',
      },
      {
        title: '加密期权风控门',
        href: '/crypto-options-risk-gate',
        description: '资本部署前的交易许可逻辑。',
      },
      {
        title: '实时期权链',
        href: '/markets/options',
        description: '期权结构、波动率和执行上下文。',
      },
    ],
    primaryCtaLabel: '查看市场结构报告',
    primaryCtaHref: '/insights',
    secondaryCtaLabel: '查看执行平台',
    secondaryCtaHref: '/features',
  },
  btcLiquidationZones: {
    path: '/btc-liquidation-zones',
    badge: 'BTC 入场智能',
    title: 'BTC 爆仓价格带：机构级开仓价格控制',
    intro:
      'OIOption 将 BTC 爆仓价格带作为入场执行层，帮助交易台减少追价、分层开仓，并保护比特币风险部署质量。',
    summaryCards: [
      {
        label: 'BTC 开仓价格',
        description: '聚焦比特币风险进入市场时付出的价格。',
      },
      {
        label: '执行区域',
        description: '使用可工作的价格区域，而不是僵硬的单点价格。',
      },
      {
        label: '策略一致',
        description: '在策略和风控门都支持交易后参与执行。',
      },
    ],
    sections: [
      {
        title: '执行层要解决的问题',
        paragraphs: [
          'BTC 交易经常不是输在方向，而是输在急于开仓。方向可以成立，但开仓位置已经失去商业价值。',
          'BTC 开仓价格带解决的是信号质量和执行质量之间的断层。',
        ],
      },
      {
        title: '在工作流里的位置',
        paragraphs: [
          '工作流先看策略意图和风险许可，再用 BTC 爆仓价格带判断现在开仓、分层开仓，还是等待更有效的位置。',
          '所以它是开仓价格控制，不是单独的交易模型。',
        ],
      },
      {
        title: '产品优化的核心',
        paragraphs: [
          '目标是改善 BTC 风险部署的平均价格。更好的开仓价可以降低滑点、提高仓位质量，并给头寸更多回旋空间。',
          '出场逻辑是独立流程。BTC 价格带解决的是交易台应该在哪里开仓，而不是必须在哪里平仓。',
        ],
      },
    ],
    relatedPages: [
      {
        title: '加密货币爆仓热力图',
        href: '/crypto-liquidation-heatmap',
        description: '更完整的聚合入场价格带工作流。',
      },
      {
        title: 'BTC 期权持仓',
        href: '/btc-options-open-interest',
        description: '资本部署前的 BTC 期权结构。',
      },
      {
        title: 'BTC IV 曲面',
        href: '/btc-iv-surface',
        description: '机构执行前的比特币波动率上下文。',
      },
      {
        title: '付费方案',
        href: '/features',
        description: '进入执行级工作流。',
      },
    ],
    primaryCtaLabel: '查看 BTC 期权数据',
    primaryCtaHref: '/btc-options-open-interest',
    secondaryCtaLabel: '查看执行平台',
    secondaryCtaHref: '/features',
  },
  ethLiquidationZones: {
    path: '/eth-liquidation-zones',
    badge: 'ETH 入场智能',
    title: 'ETH 爆仓价格带：机构级开仓价格控制',
    intro:
      'OIOption 将 ETH 爆仓价格带作为入场执行层，帮助交易台在更快的以太坊流动性和波动率环境中提升开仓质量。',
    summaryCards: [
      {
        label: 'ETH 开仓价格',
        description: '聚焦以太坊风险进入市场时付出的价格。',
      },
      {
        label: '波动率联动',
        description: '与 ETH 期权和波动率上下文配合使用。',
      },
      {
        label: '执行控制',
        description: '提升入场纪律，不替代持仓管理。',
      },
    ],
    sections: [
      {
        title: '执行层要解决的问题',
        paragraphs: [
          'ETH 重定价速度更快。有效信号如果在低效位置开仓，交易会在开始时就背负成本压力。',
          'ETH 开仓价格带帮助交易台区分“交易想法成立”和“执行位置干净”。',
        ],
      },
      {
        title: '在工作流里的位置',
        paragraphs: [
          '策略和风险许可先行。ETH 爆仓价格带再帮助判断订单应该立即执行、分层执行，还是等待价格回到更好的区域。',
          '这样，入场决策服务于市场结构，而不是服务于急迫感。',
        ],
      },
      {
        title: '产品优化的核心',
        paragraphs: [
          '核心优化是在快速 ETH 市场中的开仓成本。更好的入场价能提升资本效率，减少从弱起点管理头寸的压力。',
          '这个功能不定义出场，它强化的是头寸存在之前的开仓决策。',
        ],
      },
    ],
    relatedPages: [
      {
        title: '加密货币爆仓热力图',
        href: '/crypto-liquidation-heatmap',
        description: '更完整的聚合入场价格带工作流。',
      },
      {
        title: 'ETH 期权持仓',
        href: '/eth-options-open-interest',
        description: '资本部署前的 ETH 期权结构。',
      },
      {
        title: '期权 Skew 分析',
        href: '/options-skew-analysis',
        description: 'ETH 执行前的波动率上下文。',
      },
      {
        title: '付费方案',
        href: '/features',
        description: '进入执行级工作流。',
      },
    ],
    primaryCtaLabel: '查看 ETH 期权数据',
    primaryCtaHref: '/eth-options-open-interest',
    secondaryCtaLabel: '查看执行平台',
    secondaryCtaHref: '/features',
  },
  cryptoOptionsRiskGate: {
    path: '/crypto-options-risk-gate',
    badge: '机构级交易许可',
    title: '加密期权风控门：机构级开仓许可',
    intro:
      'OIOption 通过风控门工作流判断有效策略是否应该允许开仓，再进入后续价格选择和执行。',
    summaryCards: [
      {
        label: '交易许可',
        description: '回答当前是否应该让设定进入开仓。',
      },
      {
        label: '资本纪律',
        description: '避免在市场状态不值得承担风险时被迫部署资本。',
      },
      {
        label: '策略中立',
        description: '控制开仓许可，不把系统变成单一策略。',
      },
    ],
    sections: [
      {
        title: '资本层要解决的问题',
        paragraphs: [
          '多策略系统会产生很多竞争信号。机构级问题不只是哪个信号有吸引力，而是当前状态是否值得打开新的风险。',
          '风控门是执行开始前的资本纪律层。',
        ],
      },
      {
        title: '在工作流里的位置',
        paragraphs: [
          '策略负责竞争交易意图，风控门决定账本是否接受新风险。只有开仓许可通过后，工作流才进入价格带执行。',
          '这个结构保留策略博弈，同时避免弱市场状态被系统转化成强制交易。',
        ],
      },
      {
        title: '产品优化的核心',
        paragraphs: [
          '优化目标不是预测，而是风险许可：开仓、等待，还是在资本投入前停止。',
          '入场后的持仓管理是独立问题。风控门保护的是第一步：交易台是否应该先打开风险。',
        ],
      },
    ],
    relatedPages: [
      {
        title: '加密货币爆仓热力图',
        href: '/crypto-liquidation-heatmap',
        description: '开仓许可通过后的入场价格带上下文。',
      },
      {
        title: '加密期权分析',
        href: '/crypto-options-analytics',
        description: '围绕期权结构的完整分析工作流。',
      },
      {
        title: '期权 Skew 分析',
        href: '/options-skew-analysis',
        description: '接受风险前的波动率上下文。',
      },
      {
        title: '实时期权链',
        href: '/markets/options',
        description: '市场结构和执行上下文。',
      },
    ],
    primaryCtaLabel: '查看市场结构报告',
    primaryCtaHref: '/insights',
    secondaryCtaLabel: '查看执行平台',
    secondaryCtaHref: '/features',
  },
}

export function getDataSnapshotPage(locale: Locale, key: DataSnapshotPageKey) {
  return (locale === 'zh' ? ZH_DATA_SNAPSHOT_PAGES : EN_DATA_SNAPSHOT_PAGES)[key]
}

export function getAllDataSnapshotPages(locale: Locale = 'en') {
  return DATA_SNAPSHOT_PAGE_KEYS.map((key) => ({
    key,
    ...getDataSnapshotPage(locale, key),
  }))
}
