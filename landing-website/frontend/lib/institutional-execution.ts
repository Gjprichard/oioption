import type { Locale } from '@/lib/locales/config'

/** Locales with complete, non-fallback execution-page body copy. */
export const INSTITUTIONAL_EXECUTION_LOCALIZED_LOCALES = ['en', 'zh'] as const

export interface InstitutionalExecutionPageData {
  path: string
  badge: string
  title: string
  intro: string
  summaryCards: Array<{
    label: string
    description: string
  }>
  workflowTitle: string
  workflowIntro: string
  workflowSteps: Array<{
    title: string
    description: string
    href: string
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

const EN_EXECUTION_PAGE: InstitutionalExecutionPageData = {
  path: '/institutional-crypto-execution',
  badge: 'Institutional Options Execution',
  title: 'Institutional Options Execution',
  intro:
    'OIOption connects options RFQ intake, execution workflow, risk permission, and entry-band control into one institutional product for opening risk with discipline.',
  summaryCards: [
    {
      label: 'RFQ Intake',
      description: 'Captures block-trading inquiry, structure, and size without flattening the request.',
    },
    {
      label: 'Risk Permission',
      description: 'Decides whether a valid setup should be allowed to open risk before execution begins.',
    },
    {
      label: 'Entry Quality',
      description: 'Uses market-structure context to improve where capital enters the market.',
    },
  ],
  workflowTitle: 'Execution Workflow',
  workflowIntro:
    'The workflow keeps four decisions separate: what the request wants, whether the book should accept risk, where the entry should be worked, and how the position is managed after entry.',
  workflowSteps: [
    {
      title: 'Block-trading RFQ',
      description: 'Start with the institutional inquiry that defines structure, size, and urgency.',
      href: '/institutional/options-block-trading',
    },
    {
      title: 'Options risk gate',
      description: 'Decide whether current conditions justify opening new risk.',
      href: '/crypto-options-risk-gate',
    },
    {
      title: 'Entry bands',
      description: 'Use aggregated liquidation pressure to improve opening-price quality.',
      href: '/crypto-liquidation-heatmap',
    },
    {
      title: 'Execution context',
      description: 'Move into live chain, volatility, and tradeability context.',
      href: '/markets/options',
    },
  ],
  sections: [
    {
      title: 'Why options execution needs its own product',
      paragraphs: [
        'A good signal is not enough. Institutional options execution separates inquiry intake from capital permission and from the price at which risk enters the market.',
        'That separation prevents a valid request from becoming a poor trade simply because the order was opened in the wrong liquidity zone.',
      ],
    },
    {
      title: 'How the product keeps strategy competition intact',
      paragraphs: [
        'OIOption does not collapse every strategy into one top-down call. Request intent remains competitive. The risk gate controls whether the book should accept new exposure, and the entry layer controls where that exposure should be opened.',
        'This keeps multi-strategy behavior intact while still enforcing institutional execution discipline.',
      ],
    },
    {
      title: 'What the product optimizes',
      paragraphs: [
        'The first optimization is not prediction. It is capital deployment quality: whether to open, where to open, and whether the entry has enough structural support to justify exposure.',
        'Stop-loss, take-profit, and position management remain separate controls. This page is about the institutional process before and at the moment risk is opened.',
      ],
    },
  ],
  relatedPages: [
    {
      title: 'Options block trading RFQ',
      href: '/institutional/options-block-trading',
      description: 'Institutional intake for single-leg, multi-leg, and custom option structures.',
    },
    {
      title: 'Options risk gate',
      href: '/crypto-options-risk-gate',
      description: 'Entry-permission logic before capital is deployed.',
    },
    {
      title: 'Liquidation entry bands',
      href: '/crypto-liquidation-heatmap',
      description: 'Entry-band context after risk permission is granted.',
    },
    {
      title: 'Live options chain',
      href: '/markets/options',
      description: 'Live chain, volatility, and tradeability context.',
    },
  ],
  primaryCtaLabel: 'Open RFQ',
  primaryCtaHref: '/institutional/options-block-trading',
  secondaryCtaLabel: 'Review risk gate',
  secondaryCtaHref: '/crypto-options-risk-gate',
}

const ZH_EXECUTION_PAGE: InstitutionalExecutionPageData = {
  path: '/institutional-crypto-execution',
  badge: '机构期权执行',
  title: '机构期权执行',
  intro:
    'OIOption 将询价接入、执行工作流、风控许可和入场价格带连接成一个机构期权产品，用于更有纪律地打开风险。',
  summaryCards: [
    {
      label: '询价接入',
      description: '承接大宗询价、结构与规模，不把请求压扁成单一表述。',
    },
    {
      label: '开仓许可',
      description: '在执行开始前判断有效设定是否值得打开新风险。',
    },
    {
      label: '入场质量',
      description: '用市场结构上下文改善资本进入市场的位置。',
    },
  ],
  workflowTitle: '执行工作流',
  workflowIntro:
    '工作流把四件事分开：请求要做什么，账本是否接受风险，订单应该在哪里开仓，以及开仓后的持仓管理。',
  workflowSteps: [
    {
      title: '期权大宗交易询价',
      description: '先从机构询价开始，明确结构、规模和时效。',
      href: '/institutional/options-block-trading',
    },
    {
      title: '期权风控门',
      description: '判断当前市场状态是否值得打开新风险。',
      href: '/crypto-options-risk-gate',
    },
    {
      title: '入场价格带',
      description: '用聚合清算压力改善开仓价格质量。',
      href: '/crypto-liquidation-heatmap',
    },
    {
      title: '执行上下文',
      description: '进入实时期权链、波动率和可交易性上下文。',
      href: '/markets/options',
    },
  ],
  sections: [
    {
      title: '为什么期权执行需要独立产品',
      paragraphs: [
        '好的信号不等于好的交易。机构期权执行必须把询价接入、资本许可和风险进入市场的价格分开。',
        '这个分层可以避免有效请求因为开在错误流动性区域而变成劣质交易。',
      ],
    },
    {
      title: '如何保留策略博弈',
      paragraphs: [
        'OIOption 不把所有策略压成一个自上而下的结论。请求意图保持竞争，风控门控制账本是否接受新风险，入场层控制风险应该在哪里打开。',
        '这样既保留多策略行为，也能执行机构级纪律。',
      ],
    },
    {
      title: '产品优化什么',
      paragraphs: [
        '第一层优化不是预测，而是资本部署质量：是否开仓、在哪里开仓，以及这个入场是否有足够结构支持。',
        '止损、止盈和持仓管理属于独立控制。这个页面聚焦风险打开之前和打开当下的机构流程。',
      ],
    },
  ],
  relatedPages: [
    {
      title: '期权大宗交易询价',
      href: '/institutional/options-block-trading',
      description: '支持单腿、多腿和自定义结构的机构询价入口。',
    },
    {
      title: '期权风控门',
      href: '/crypto-options-risk-gate',
      description: '资本部署前的开仓许可逻辑。',
    },
    {
      title: '入场价格带',
      href: '/crypto-liquidation-heatmap',
      description: '开仓许可通过后的入场价格带上下文。',
    },
    {
      title: '实时期权链',
      href: '/markets/options',
      description: '实时链路、波动率和可交易性上下文。',
    },
  ],
  primaryCtaLabel: '打开询价',
  primaryCtaHref: '/institutional/options-block-trading',
  secondaryCtaLabel: '查看风控门',
  secondaryCtaHref: '/crypto-options-risk-gate',
}

export function getInstitutionalExecutionPage(locale: Locale) {
  return locale === 'zh' ? ZH_EXECUTION_PAGE : EN_EXECUTION_PAGE
}
