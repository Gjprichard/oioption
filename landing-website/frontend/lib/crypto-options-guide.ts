import type { Locale } from '@/lib/locales/config'

export interface CryptoOptionsGuideData {
  badge: string
  title: string
  intro: string
  summary: string[]
  productLogic: {
    eyebrow: string
    title: string
    body: string
    cards: Array<{
      title: string
      desc: string
    }>
  }
  costThesis: {
    eyebrow: string
    title: string
    visibleCost: string
    hiddenCost: string
    punchline: string
  }
  buyingReasons: {
    eyebrow: string
    title: string
    items: Array<{
      title: string
      desc: string
    }>
  }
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

const EN_GUIDE: CryptoOptionsGuideData = {
  badge: 'Crypto Options Protection',
  title: 'Crypto Options for Large Position Protection',
  intro:
    'When your BTC or ETH book is large enough, the most expensive risk is not the option premium. It is being unprotected when liquidity disappears. OIOption helps professional desks use crypto options to define downside, hide stop-loss intent, keep directional exposure, and sleep through the night.',
  summary: [
    'Large positions are not managed by courage. They are managed by structure.',
    'The premium is visible. The cost of being unprotected is usually hidden until the worst moment.',
    'Options let a desk keep the core position while defining the loss boundary before volatility arrives.',
    'The real product is not a quote table. It is a faster way to decide which protection is worth buying.',
  ],
  productLogic: {
    eyebrow: 'Product Logic',
    title: 'Keep the position. Define the downside.',
    body:
      'A small position can rely on reaction. A large position cannot. Once size is meaningful, every stop-loss zone can become liquidity, every thin overnight book becomes a threat, and every unexpected wick forces a trader to make decisions under pressure. Crypto options change the setup: the desk pays a known premium to turn an unknown tail event into a budgeted risk boundary.',
    cards: [
      {
        title: 'Protection without giving up the book',
        desc: 'Use puts or structured option protection while keeping the BTC or ETH exposure that the desk still wants to hold.',
      },
      {
        title: 'Less visible stop-loss intent',
        desc: 'Protection does not require broadcasting every forced-exit level into the public order book.',
      },
      {
        title: 'Defined overnight risk',
        desc: 'A protected book does not need to trust the market to stay liquid at 3 a.m.',
      },
    ],
  },
  costThesis: {
    eyebrow: 'Cost Thesis',
    title: 'Free protection is usually the most expensive protection.',
    visibleCost:
      'The option premium is the visible cost: paid upfront, measurable, and part of the plan.',
    hiddenCost:
      'The unprotected book has hidden costs: stop hunts, slippage, forced exits, missed rebounds, poor sleep, and the next day decisions made by a tired trader.',
    punchline:
      'Professional risk management is not about avoiding cost. It is about choosing when to pay, how to pay, and whether the cost buys certainty.',
  },
  buyingReasons: {
    eyebrow: 'Why Buy',
    title: 'The purchase reason is simple: large positions need protection.',
    items: [
      {
        title: 'Sleep through volatility',
        desc: 'If the downside is defined before the move, the trader does not need to spend the night negotiating with the screen.',
      },
      {
        title: 'Avoid being forced out by a wick',
        desc: 'A protection leg can preserve the core position when a stop-loss would have handed it to the market.',
      },
      {
        title: 'Know which protection is worth paying for',
        desc: 'OIOption brings expiry, strike, bid/ask, mark, IV, delta, OI, volume and spread quality into one decision surface.',
      },
    ],
  },
  sections: [
    {
      title: 'The real problem is not volatility. It is loss of control.',
      paragraphs: [
        'A desk holding size does not fear every move lower. It fears the moment when the book is large, liquidity is thin, and the only available exit is the one the market wants to force.',
        'That is why options are not just directional instruments. For a large holder, they are a way to keep the position while refusing to leave the tail risk undefined.',
      ],
    },
    {
      title: 'What OIOption helps the desk judge',
      paragraphs: [
        'Knowing that protection is needed is not enough. The real question is which contract deserves the premium.',
      ],
      bullets: [
        'Which expiry matches the holding risk.',
        'Which strike protects the dangerous zone without overpaying.',
        'Whether IV is reasonable relative to the current volatility regime.',
        'Whether bid/ask spread, OI and volume support entry and exit.',
        'Whether a cheap option is actually cheap or simply illiquid.',
      ],
    },
    {
      title: 'The psychological edge is real',
      paragraphs: [
        'A protected trader makes different decisions. They are less reactive, less exposed to the next wick, and less likely to cut a correct position simply because the overnight book is noisy.',
        'Sleeping well is not soft language. For an institutional trader, it is a risk-control outcome.',
      ],
    },
  ],
  faqs: [
    {
      question: 'Why use options instead of only stop-loss orders?',
      answer:
        'Stop-loss orders can expose forced-exit levels and may execute during poor liquidity. Options let the desk define downside while keeping the core position and reducing visible stop-loss intent.',
    },
    {
      question: 'Is option premium too expensive?',
      answer:
        'The premium is the visible cost. The unprotected book also has costs: slippage, stop hunts, forced exits, missed rebounds and poor decision quality under stress.',
    },
    {
      question: 'What does OIOption add beyond a normal options chain?',
      answer:
        'OIOption focuses the chain around the decision: expiry, strike, bid/ask, mark, IV, delta, OI, volume, spread and liquidity quality, so the desk can judge whether protection is worth buying.',
    },
  ],
  relatedPages: [
    {
      title: 'Bitcoin Options',
      href: '/bitcoin-options',
      description: 'Focused guide to BTC options OI, IV and expiry pressure.',
    },
    {
      title: 'Ethereum Options',
      href: '/ethereum-options',
      description: 'Focused guide to ETH options IV, skew and active strikes.',
    },
    {
      title: 'Crypto Open Interest',
      href: '/crypto-open-interest',
      description: 'Broad BTC and ETH options positioning overview.',
    },
    {
      title: 'Institutional Crypto Options',
      href: '/institutional-crypto-options',
      description: 'Understand RFQ, block workflow and multi-leg execution.',
    },
  ],
  primaryCtaLabel: 'Open live options chain',
  primaryCtaHref: '/markets/options',
  secondaryCtaLabel: 'Choose professional plan',
  secondaryCtaHref: '/pricing',
}

const ZH_GUIDE: CryptoOptionsGuideData = {
  badge: '数字货币期权保护',
  title: '数字货币期权：为巨量仓位买一层安睡保护',
  intro:
    '当你持有大额 BTC / ETH 仓位时，真正昂贵的不是期权权利金，而是没有保护的隔夜风险。OIOption 帮助机构交易员用期权定义最大亏损、隐藏止损意图、保留方向敞口，让仓位继续工作，也让交易员睡个好觉。',
  summary: [
    '重仓不是靠勇气扛过去的，重仓需要结构化保护。',
    '权利金是显性成本，没有保护的裸仓成本通常藏在最差的时刻。',
    '期权让交易台在继续持有主仓位的同时，提前定义下方风险边界。',
    '真正要买的不是一张报价表，而是更快判断哪张保护值得买的能力。',
  ],
  productLogic: {
    eyebrow: '产品底层逻辑',
    title: '让仓位继续工作，让风险知道边界。',
    body:
      '小仓位可以靠反应，大仓位不行。仓位一旦足够大，止损区间会变成流动性，夜间薄盘口会变成威胁，每一根插针都会逼交易员在压力下做决定。数字货币期权改变的是这个结构：用一笔可预算的权利金，把未知的尾部风险提前写进组合。',
    cards: [
      {
        title: '不放弃主仓位',
        desc: '在继续持有 BTC / ETH 方向敞口的同时，用保护性期权覆盖真正危险的价格区间。',
      },
      {
        title: '减少止损暴露',
        desc: '不必把所有强制退出位置暴露在公开盘口上，降低被流动性猎杀的概率。',
      },
      {
        title: '定义隔夜风险',
        desc: '有保护腿以后，不需要相信凌晨三点的市场一定还有流动性。',
      },
    ],
  },
  costThesis: {
    eyebrow: '成本逻辑',
    title: '免费的裸仓保护，通常是最昂贵的保护。',
    visibleCost:
      '期权权利金是显性成本：提前支付、可以衡量、可以写进计划。',
    hiddenCost:
      '没有保护的裸仓也有成本：扫损、滑点、被迫离场、错过反弹、睡眠损耗，以及疲惫交易员第二天做出的错误决策。',
    punchline:
      '专业交易不是没有成本，而是选择什么时候付成本、以什么方式付成本，以及这个成本能不能换来确定性。',
  },
  buyingReasons: {
    eyebrow: '核心购买理由',
    title: '购买理由很简单：大仓位需要保护。',
    items: [
      {
        title: '让交易员睡得着',
        desc: '如果最坏情况已经提前定义，交易员就不需要整夜和盘口谈判。',
      },
      {
        title: '避免被一根针踢出局',
        desc: '保护腿可以让主仓位继续存在，而不是把正确仓位交给一次扫损。',
      },
      {
        title: '判断哪张保护值得买',
        desc: 'OIOption 把到期日、行权价、Bid / Ask、Mark、IV、Delta、OI、Volume 和价差放在同一个决策面里。',
      },
    ],
  },
  sections: [
    {
      title: '真正的问题不是波动，而是失控感',
      paragraphs: [
        '持有大仓位的交易台，不是害怕每一次下跌。真正害怕的是仓位很大、盘口很薄、唯一能成交的位置刚好是市场想逼你成交的位置。',
        '所以期权不只是方向工具。对重仓持有人来说，它是一种让主仓位继续存在，同时拒绝裸露尾部风险的方式。',
      ],
    },
    {
      title: 'OIOption 帮交易台判断什么',
      paragraphs: ['知道要保护仓位只是第一步，真正的问题是：哪张保护值得付权利金。'],
      bullets: [
        '哪个到期日匹配当前持仓风险。',
        '哪个行权价能保护危险区域，同时不过度支付成本。',
        '当前 IV 相对波动率环境是否合理。',
        'Bid / Ask 价差、OI 和成交量是否支持进出。',
        '一张看起来便宜的期权，是真的便宜，还是根本没有流动性。',
      ],
    },
    {
      title: '心理优势是真实的',
      paragraphs: [
        '有保护的交易员，决策状态是不一样的。他不会被每一根针牵着走，也不需要因为夜盘噪音提前砍掉一笔原本正确的仓位。',
        '睡得着不是情绪价值。对机构交易员来说，这是风控结果。',
      ],
    },
  ],
  faqs: [
    {
      question: '为什么不只用止损？',
      answer:
        '止损会暴露强制退出位置，并且可能在最差流动性时成交。期权保护可以让交易台定义下方风险，同时保留主仓位，减少止损意图暴露。',
    },
    {
      question: '期权权利金是不是太贵？',
      answer: '权利金只是显性成本。没有保护也有成本：滑点、扫损、被迫离场、错过反弹，以及压力下的错误决策。',
    },
    {
      question: 'OIOption 比普通期权链多什么？',
      answer:
        'OIOption 围绕保护决策组织期权链：到期日、行权价、Bid / Ask、Mark、IV、Delta、OI、Volume、价差和流动性质量，帮助判断哪张保护值得买。',
    },
  ],
  relatedPages: [
    {
      title: '比特币期权',
      href: '/bitcoin-options',
      description: '聚焦 BTC 期权 OI、IV 和到期压力的专题页。',
    },
    {
      title: '以太坊期权',
      href: '/ethereum-options',
      description: '聚焦 ETH 期权 IV、Skew 和活跃 Strike 的专题页。',
    },
    {
      title: '数字货币 OI 总览',
      href: '/crypto-open-interest',
      description: '查看 BTC 和 ETH 期权整体仓位结构。',
    },
    {
      title: '机构数字货币期权',
      href: '/institutional-crypto-options',
      description: '了解 RFQ、大宗执行和多腿结构工作流。',
    },
  ],
  primaryCtaLabel: '打开实时期权链',
  primaryCtaHref: '/markets/options',
  secondaryCtaLabel: '购买专业版',
  secondaryCtaHref: '/pricing',
}

const LOCALIZED_GUIDES = {
  en: EN_GUIDE,
  ko: {
    ...EN_GUIDE,
    badge: '크립토 옵션 보호',
    title: '대형 포지션 보호를 위한 크립토 옵션',
    intro:
      'BTC 또는 ETH 포지션이 충분히 커지면 가장 비싼 리스크는 옵션 프리미엄이 아니라 보호 없이 유동성이 사라지는 순간입니다. OIOption은 전문 트레이딩 데스크가 옵션으로 하방을 정의하고, 손절 의도를 숨기고, 방향 노출을 유지하며 밤에도 잠들 수 있게 돕습니다.',
    summary: [
      '대형 포지션은 용기로 버티는 것이 아니라 구조로 관리합니다.',
      '프리미엄은 보이는 비용입니다. 무보호 포지션의 비용은 보통 최악의 순간에 드러납니다.',
      '옵션은 핵심 포지션을 유지하면서 변동성이 오기 전에 손실 경계를 정하게 합니다.',
      '진짜 제품은 단순 옵션 체인이 아니라 어떤 보호가 지불할 가치가 있는지 빠르게 판단하는 능력입니다.',
    ],
    productLogic: {
      eyebrow: '제품 논리',
      title: '포지션은 유지하고, 하방은 정의합니다.',
      body:
        '작은 포지션은 반응으로 관리할 수 있습니다. 큰 포지션은 그렇지 않습니다. 규모가 의미 있어지는 순간 손절 구간은 유동성이 되고, 얇은 야간 호가는 위협이 되며, 예상 밖의 윅은 트레이더를 압박 속 의사결정으로 몰아넣습니다. 크립토 옵션은 이 구조를 바꿉니다. 알려진 프리미엄을 지불해 알 수 없는 꼬리 위험을 예산화된 리스크 경계로 바꿉니다.',
      cards: [
        {
          title: '북을 포기하지 않는 보호',
          desc: '데스크가 계속 보유하고 싶은 BTC 또는 ETH 노출은 유지하면서 풋 또는 구조화된 옵션 보호를 사용합니다.',
        },
        {
          title: '손절 의도 노출 감소',
          desc: '강제 청산 레벨을 공개 오더북에 계속 노출할 필요가 없습니다.',
        },
        {
          title: '야간 리스크 정의',
          desc: '보호된 북은 새벽 3시 시장 유동성이 충분하다고 믿을 필요가 없습니다.',
        },
      ],
    },
    costThesis: {
      eyebrow: '비용 논리',
      title: '무료 보호는 보통 가장 비싼 보호입니다.',
      visibleCost:
        '옵션 프리미엄은 보이는 비용입니다. 선불로 지급되고, 측정 가능하며, 계획에 포함됩니다.',
      hiddenCost:
        '무보호 북에는 숨은 비용이 있습니다. 손절 사냥, 슬리피지, 강제 청산, 놓친 반등, 수면 손실, 피곤한 트레이더의 다음 날 의사결정입니다.',
      punchline:
        '전문 리스크 관리는 비용을 피하는 일이 아닙니다. 언제, 어떻게 지불하고, 그 비용이 확실성을 사는지 판단하는 일입니다.',
    },
    buyingReasons: {
      eyebrow: '구매 이유',
      title: '구매 이유는 단순합니다. 큰 포지션에는 보호가 필요합니다.',
      items: [
        {
          title: '변동성 속에서도 잠들 수 있습니다',
          desc: '최악의 경우가 움직임 전에 정의되어 있으면 트레이더는 밤새 화면과 협상할 필요가 없습니다.',
        },
        {
          title: '한 번의 윅에 쫓겨나지 않습니다',
          desc: '보호 레그는 손절이 시장에 넘겨버릴 수 있는 핵심 포지션을 보존할 수 있습니다.',
        },
        {
          title: '지불할 가치가 있는 보호를 고릅니다',
          desc: 'OIOption은 만기, 행사가, Bid/Ask, Mark, IV, Delta, OI, 거래량, 스프레드 품질을 하나의 의사결정 화면에 모읍니다.',
        },
      ],
    },
    sections: [
      {
        title: '진짜 문제는 변동성이 아니라 통제력 상실입니다.',
        paragraphs: [
          '규모를 보유한 데스크는 모든 하락을 두려워하지 않습니다. 두려운 것은 북이 크고 유동성이 얇으며 유일한 출구가 시장이 강요하는 가격일 때입니다.',
          '그래서 옵션은 단순한 방향성 도구가 아닙니다. 대형 보유자에게 옵션은 포지션을 유지하면서 꼬리 위험을 무방비로 두지 않는 방법입니다.',
        ],
      },
      {
        title: 'OIOption이 데스크의 판단을 돕는 것',
        paragraphs: ['보호가 필요하다는 사실만으로는 충분하지 않습니다. 진짜 질문은 어떤 계약이 프리미엄을 받을 가치가 있느냐입니다.'],
        bullets: [
          '어떤 만기가 보유 리스크와 맞는지.',
          '어떤 행사가가 위험 구간을 보호하면서 과도한 비용을 피하는지.',
          '현재 IV가 변동성 레짐 대비 합리적인지.',
          'Bid/Ask 스프레드, OI, 거래량이 진입과 청산을 받쳐주는지.',
          '싸 보이는 옵션이 정말 싼지, 아니면 유동성이 없는지.',
        ],
      },
      {
        title: '심리적 우위는 실제입니다.',
        paragraphs: [
          '보호된 트레이더는 다르게 결정합니다. 다음 윅에 덜 반응하고, 정확한 포지션을 야간 노이즈 때문에 잘라낼 가능성이 낮습니다.',
          '잠을 잘 수 있다는 것은 감성 문구가 아닙니다. 기관 트레이더에게는 리스크 관리의 결과입니다.',
        ],
      },
    ],
    faqs: [
      {
        question: '왜 손절 주문만 쓰지 않나요?',
        answer:
          '손절 주문은 강제 청산 레벨을 노출할 수 있고 유동성이 나쁜 순간에 체결될 수 있습니다. 옵션은 핵심 포지션을 유지하면서 하방을 정의하고 손절 의도 노출을 줄입니다.',
      },
      {
        question: '옵션 프리미엄이 너무 비싸지 않나요?',
        answer:
          '프리미엄은 보이는 비용입니다. 무보호 북에도 슬리피지, 손절 사냥, 강제 청산, 놓친 반등, 스트레스 속 의사결정 저하라는 비용이 있습니다.',
      },
      {
        question: 'OIOption은 일반 옵션 체인과 무엇이 다른가요?',
        answer:
          'OIOption은 만기, 행사가, Bid/Ask, Mark, IV, Delta, OI, 거래량, 스프레드와 유동성 품질을 보호 의사결정 중심으로 정리합니다.',
      },
    ],
    relatedPages: [
      {
        title: '비트코인 옵션',
        href: '/bitcoin-options',
        description: 'BTC 옵션 OI, IV, 만기 압력을 집중적으로 봅니다.',
      },
      {
        title: '이더리움 옵션',
        href: '/ethereum-options',
        description: 'ETH 옵션 IV, 스큐, 활성 행사가를 봅니다.',
      },
      {
        title: '크립토 오픈이자',
        href: '/crypto-open-interest',
        description: 'BTC와 ETH 옵션 포지셔닝 구조를 봅니다.',
      },
      {
        title: '기관 크립토 옵션',
        href: '/institutional-crypto-options',
        description: 'RFQ, 블록 워크플로우, 멀티 레그 실행을 이해합니다.',
      },
    ],
    primaryCtaLabel: '실시간 옵션 체인 열기',
    secondaryCtaLabel: '전문 플랜 선택',
  },
  ja: {
    ...EN_GUIDE,
    badge: '暗号資産オプション保護',
    title: '大口ポジションを守る暗号資産オプション',
    intro:
      'BTC や ETH のポジションが大きくなると、最も高いリスクはオプションプレミアムではありません。流動性が消えた時に無防備でいることです。OIOption は、プロのデスクがオプションで下落リスクを定義し、損切り意図を見せず、方向性エクスポージャーを維持し、夜に眠れる状態を作ります。',
    summary: [
      '大口ポジションは勇気ではなく構造で管理します。',
      'プレミアムは見えるコストです。無防備なブックのコストは最悪の瞬間に表れます。',
      'オプションはコアポジションを維持しながら、ボラティリティ到来前に損失境界を定義します。',
      '本当の商品は単なるチェーンではなく、どの保護に支払う価値があるかを早く判断する力です。',
    ],
    productLogic: {
      eyebrow: 'プロダクトロジック',
      title: 'ポジションを維持し、下方リスクを定義する。',
      body:
        '小さなポジションは反応で管理できます。大きなポジションはできません。サイズが意味を持つと、損切りゾーンは流動性になり、薄い夜間板は脅威になり、予想外のヒゲはトレーダーに圧力下の判断を迫ります。暗号資産オプションはこの構造を変えます。既知のプレミアムを支払い、未知のテールイベントを予算化されたリスク境界に変えます。',
      cards: [
        {
          title: 'ブックを手放さない保護',
          desc: 'デスクが保有したい BTC または ETH のエクスポージャーを維持しながら、プットや構造化された保護を使います。',
        },
        {
          title: '損切り意図を見せにくい',
          desc: '強制退出レベルを公開オーダーブックに常に晒す必要がありません。',
        },
        {
          title: '夜間リスクを定義',
          desc: '保護されたブックは午前3時の市場流動性を信じる必要がありません。',
        },
      ],
    },
    costThesis: {
      eyebrow: 'コストロジック',
      title: '無料の保護は、たいてい最も高い保護です。',
      visibleCost:
        'オプションプレミアムは見えるコストです。前払いで、測定でき、計画に組み込めます。',
      hiddenCost:
        '無防備なブックには隠れたコストがあります。ストップ狩り、スリッページ、強制退出、逃した反発、睡眠不足、疲れたトレーダーの翌日の判断です。',
      punchline:
        'プロのリスク管理はコストを避けることではありません。いつ、どう支払い、そのコストが確実性を買うかを選ぶことです。',
    },
    buyingReasons: {
      eyebrow: '購入理由',
      title: '購入理由は単純です。大口ポジションには保護が必要です。',
      items: [
        {
          title: 'ボラティリティの中でも眠れる',
          desc: '最悪のケースが事前に定義されていれば、トレーダーは夜通し画面と交渉する必要がありません。',
        },
        {
          title: '一本のヒゲで追い出されない',
          desc: '保護レッグは、損切りなら市場に渡してしまうコアポジションを残せます。',
        },
        {
          title: '支払う価値のある保護を選ぶ',
          desc: 'OIOption は満期、権利行使価格、Bid/Ask、Mark、IV、Delta、OI、出来高、スプレッド品質を一つの判断画面にまとめます。',
        },
      ],
    },
    sections: [
      {
        title: '本当の問題はボラティリティではなく、コントロール喪失です。',
        paragraphs: [
          'サイズを持つデスクはすべての下落を恐れるわけではありません。恐れるのは、ブックが大きく、流動性が薄く、唯一の出口が市場に強制された価格になる瞬間です。',
          'だからオプションは単なる方向性商品ではありません。大口保有者にとって、ポジションを維持しながらテールリスクを未定義にしない方法です。',
        ],
      },
      {
        title: 'OIOption がデスクの判断を助けること',
        paragraphs: ['保護が必要だと知るだけでは不十分です。本当の問いは、どの契約がプレミアムに値するかです。'],
        bullets: [
          'どの満期が保有リスクに合うか。',
          'どの行使価格が危険ゾーンを守り、過払いを避けるか。',
          '現在の IV がボラティリティ環境に対して妥当か。',
          'Bid/Ask スプレッド、OI、出来高がエントリーとエグジットを支えるか。',
          '安く見えるオプションが本当に安いのか、単に流動性がないのか。',
        ],
      },
      {
        title: '心理的エッジは現実です。',
        paragraphs: [
          '保護されたトレーダーは違う判断をします。次のヒゲに反応しにくく、正しいポジションを夜間ノイズで切る可能性が下がります。',
          'よく眠れることは感情的な価値ではありません。機関投資家のトレーダーにとってリスク管理の結果です。',
        ],
      },
    ],
    faqs: [
      {
        question: 'なぜ損切り注文だけではないのですか？',
        answer:
          '損切り注文は強制退出レベルを晒し、流動性が悪い瞬間に約定する可能性があります。オプションはコアポジションを維持しながら下方を定義し、損切り意図の露出を減らします。',
      },
      {
        question: 'オプションプレミアムは高すぎませんか？',
        answer:
          'プレミアムは見えるコストです。無防備なブックにも、スリッページ、ストップ狩り、強制退出、逃した反発、ストレス下の判断悪化というコストがあります。',
      },
      {
        question: 'OIOption は通常のオプションチェーンと何が違いますか？',
        answer:
          'OIOption は満期、行使価格、Bid/Ask、Mark、IV、Delta、OI、出来高、スプレッド、流動性品質を保護判断のために整理します。',
      },
    ],
    relatedPages: [
      {
        title: 'ビットコインオプション',
        href: '/bitcoin-options',
        description: 'BTC オプションの OI、IV、満期圧力を確認します。',
      },
      {
        title: 'イーサリアムオプション',
        href: '/ethereum-options',
        description: 'ETH オプションの IV、スキュー、アクティブな行使価格を確認します。',
      },
      {
        title: '暗号資産オープンインタレスト',
        href: '/crypto-open-interest',
        description: 'BTC と ETH のオプションポジショニング構造を確認します。',
      },
      {
        title: '機関向け暗号資産オプション',
        href: '/institutional-crypto-options',
        description: 'RFQ、ブロックワークフロー、マルチレッグ執行を理解します。',
      },
    ],
    primaryCtaLabel: 'ライブオプションチェーンを開く',
    secondaryCtaLabel: 'プロ向けプランを選ぶ',
  },
  es: {
    ...EN_GUIDE,
    badge: 'Protección con opciones cripto',
    title: 'Opciones cripto para proteger posiciones grandes',
    intro:
      'Cuando el libro de BTC o ETH ya tiene tamaño institucional, el riesgo más caro no es la prima de la opción. Es estar sin protección cuando desaparece la liquidez. OIOption ayuda a las mesas profesionales a definir la pérdida, ocultar la intención de stop, mantener exposición direccional y dormir durante la noche.',
    summary: [
      'Las posiciones grandes no se gestionan con coraje. Se gestionan con estructura.',
      'La prima es visible. El coste de no estar protegido suele aparecer en el peor momento.',
      'Las opciones permiten mantener la posición principal y definir el límite de pérdida antes de que llegue la volatilidad.',
      'El producto real no es una tabla de precios. Es decidir más rápido qué protección merece pagarse.',
    ],
    productLogic: {
      eyebrow: 'Lógica del producto',
      title: 'Mantener la posición. Definir la pérdida.',
      body:
        'Una posición pequeña puede depender de la reacción. Una posición grande no. Cuando el tamaño importa, cada zona de stop puede convertirse en liquidez, cada libro nocturno delgado es una amenaza y cada mecha inesperada fuerza decisiones bajo presión. Las opciones cripto cambian esa estructura: la mesa paga una prima conocida para convertir un evento de cola desconocido en un límite de riesgo presupuestado.',
      cards: [
        {
          title: 'Protección sin abandonar el libro',
          desc: 'Usar puts o protección estructurada mientras se mantiene la exposición a BTC o ETH que la mesa quiere conservar.',
        },
        {
          title: 'Menos intención de stop visible',
          desc: 'La protección no exige publicar cada nivel de salida forzada en el libro de órdenes.',
        },
        {
          title: 'Riesgo nocturno definido',
          desc: 'Un libro protegido no necesita confiar en que el mercado tenga liquidez a las 3 a. m.',
        },
      ],
    },
    costThesis: {
      eyebrow: 'Tesis de coste',
      title: 'La protección gratis suele ser la protección más cara.',
      visibleCost:
        'La prima de la opción es el coste visible: se paga antes, se mide y forma parte del plan.',
      hiddenCost:
        'El libro sin protección tiene costes ocultos: barridas de stops, slippage, salidas forzadas, rebotes perdidos, mal sueño y decisiones tomadas por un trader cansado.',
      punchline:
        'La gestión profesional del riesgo no consiste en evitar costes. Consiste en elegir cuándo pagar, cómo pagar y si ese coste compra certeza.',
    },
    buyingReasons: {
      eyebrow: 'Por qué comprar',
      title: 'La razón de compra es simple: las posiciones grandes necesitan protección.',
      items: [
        {
          title: 'Dormir durante la volatilidad',
          desc: 'Si la pérdida está definida antes del movimiento, el trader no necesita negociar toda la noche con la pantalla.',
        },
        {
          title: 'Evitar que una mecha expulse la posición',
          desc: 'Una pata de protección puede preservar la posición principal cuando un stop la habría entregado al mercado.',
        },
        {
          title: 'Saber qué protección merece pagarse',
          desc: 'OIOption reúne vencimiento, strike, Bid/Ask, Mark, IV, Delta, OI, volumen y calidad de spread en una sola superficie de decisión.',
        },
      ],
    },
    sections: [
      {
        title: 'El problema real no es la volatilidad. Es perder el control.',
        paragraphs: [
          'Una mesa con tamaño no teme cada caída. Teme el momento en que el libro es grande, la liquidez es fina y la única salida disponible es la que el mercado quiere forzar.',
          'Por eso las opciones no son solo instrumentos direccionales. Para un gran tenedor, son una forma de mantener la posición sin dejar el riesgo de cola indefinido.',
        ],
      },
      {
        title: 'Qué ayuda a juzgar OIOption',
        paragraphs: ['Saber que se necesita protección no basta. La pregunta real es qué contrato merece la prima.'],
        bullets: [
          'Qué vencimiento coincide con el riesgo de tenencia.',
          'Qué strike protege la zona peligrosa sin pagar de más.',
          'Si la IV es razonable frente al régimen de volatilidad actual.',
          'Si spread Bid/Ask, OI y volumen permiten entrar y salir.',
          'Si una opción barata es realmente barata o simplemente ilíquida.',
        ],
      },
      {
        title: 'La ventaja psicológica es real',
        paragraphs: [
          'Un trader protegido decide de otra manera. Reacciona menos a la siguiente mecha y es menos probable que cierre una posición correcta por ruido nocturno.',
          'Dormir bien no es lenguaje blando. Para un trader institucional, es un resultado de control de riesgo.',
        ],
      },
    ],
    faqs: [
      {
        question: '¿Por qué usar opciones en vez de solo stops?',
        answer:
          'Los stops pueden exponer niveles de salida forzada y ejecutarse con mala liquidez. Las opciones permiten definir la pérdida, mantener la posición principal y reducir la intención visible de stop.',
      },
      {
        question: '¿La prima de la opción es demasiado cara?',
        answer:
          'La prima es el coste visible. El libro sin protección también tiene costes: slippage, barridas de stops, salidas forzadas, rebotes perdidos y decisiones peores bajo estrés.',
      },
      {
        question: '¿Qué aporta OIOption frente a una cadena normal?',
        answer:
          'OIOption organiza vencimiento, strike, Bid/Ask, Mark, IV, Delta, OI, volumen, spread y liquidez alrededor de la decisión de protección.',
      },
    ],
    relatedPages: [
      {
        title: 'Opciones de Bitcoin',
        href: '/bitcoin-options',
        description: 'Guía enfocada en OI, IV y presión de vencimiento de opciones BTC.',
      },
      {
        title: 'Opciones de Ethereum',
        href: '/ethereum-options',
        description: 'Guía enfocada en IV, skew y strikes activos de opciones ETH.',
      },
      {
        title: 'Open Interest cripto',
        href: '/crypto-open-interest',
        description: 'Vista general de posicionamiento en opciones BTC y ETH.',
      },
      {
        title: 'Opciones cripto institucionales',
        href: '/institutional-crypto-options',
        description: 'RFQ, bloques y ejecución multileg para mesas profesionales.',
      },
    ],
    primaryCtaLabel: 'Abrir cadena en vivo',
    secondaryCtaLabel: 'Elegir plan profesional',
  },
  fr: {
    ...EN_GUIDE,
    badge: 'Protection par options crypto',
    title: 'Options crypto pour protéger les grandes positions',
    intro:
      'Quand un portefeuille BTC ou ETH atteint une taille institutionnelle, le risque le plus cher n’est pas la prime d’option. C’est l’absence de protection quand la liquidité disparaît. OIOption aide les desks professionnels à définir le risque baissier, masquer l’intention de stop, conserver l’exposition directionnelle et dormir la nuit.',
    summary: [
      'Les grandes positions ne se gèrent pas au courage. Elles se gèrent par structure.',
      'La prime est visible. Le coût d’un livre non protégé apparaît souvent au pire moment.',
      'Les options permettent de garder la position principale tout en définissant la limite de perte avant la volatilité.',
      'Le vrai produit n’est pas une chaîne d’options. C’est la capacité de décider vite quelle protection mérite d’être payée.',
    ],
    productLogic: {
      eyebrow: 'Logique produit',
      title: 'Garder la position. Définir le risque baissier.',
      body:
        'Une petite position peut dépendre de la réaction. Une grande position ne le peut pas. Dès que la taille compte, chaque zone de stop devient de la liquidité, chaque carnet nocturne peu profond devient une menace et chaque mèche inattendue force une décision sous pression. Les options crypto changent cette structure : le desk paie une prime connue pour transformer un risque de queue inconnu en limite de risque budgétée.',
      cards: [
        {
          title: 'Protection sans abandonner le livre',
          desc: 'Utiliser des puts ou une protection structurée tout en conservant l’exposition BTC ou ETH que le desk veut garder.',
        },
        {
          title: 'Moins d’intention de stop visible',
          desc: 'La protection n’oblige pas à afficher chaque niveau de sortie forcée dans le carnet public.',
        },
        {
          title: 'Risque overnight défini',
          desc: 'Un livre protégé n’a pas besoin de croire que le marché restera liquide à 3 heures du matin.',
        },
      ],
    },
    costThesis: {
      eyebrow: 'Thèse de coût',
      title: 'La protection gratuite est souvent la plus chère.',
      visibleCost:
        'La prime d’option est le coût visible : payée d’avance, mesurable et intégrée au plan.',
      hiddenCost:
        'Le livre non protégé a des coûts cachés : chasse aux stops, slippage, sorties forcées, rebonds manqués, mauvais sommeil et décisions prises par un trader fatigué.',
      punchline:
        'La gestion professionnelle du risque ne consiste pas à éviter le coût. Elle consiste à choisir quand payer, comment payer et si ce coût achète de la certitude.',
    },
    buyingReasons: {
      eyebrow: 'Pourquoi acheter',
      title: 'La raison d’achat est simple : les grandes positions ont besoin de protection.',
      items: [
        {
          title: 'Dormir pendant la volatilité',
          desc: 'Si la perte maximale est définie avant le mouvement, le trader n’a pas besoin de négocier toute la nuit avec l’écran.',
        },
        {
          title: 'Ne pas se faire sortir par une mèche',
          desc: 'Une jambe de protection peut préserver la position principale là où un stop l’aurait livrée au marché.',
        },
        {
          title: 'Savoir quelle protection mérite d’être payée',
          desc: 'OIOption réunit maturité, strike, Bid/Ask, Mark, IV, Delta, OI, volume et qualité de spread sur une seule surface de décision.',
        },
      ],
    },
    sections: [
      {
        title: 'Le vrai problème n’est pas la volatilité. C’est la perte de contrôle.',
        paragraphs: [
          'Un desk qui porte de la taille ne craint pas chaque baisse. Il craint le moment où le livre est gros, la liquidité mince et la seule sortie disponible est celle que le marché veut imposer.',
          'C’est pourquoi les options ne sont pas seulement des instruments directionnels. Pour un gros détenteur, elles permettent de garder la position sans laisser le risque de queue indéfini.',
        ],
      },
      {
        title: 'Ce qu’OIOption aide le desk à juger',
        paragraphs: ['Savoir qu’une protection est nécessaire ne suffit pas. La vraie question est quel contrat mérite la prime.'],
        bullets: [
          'Quelle maturité correspond au risque de détention.',
          'Quel strike protège la zone dangereuse sans surpayer.',
          'Si l’IV est raisonnable par rapport au régime de volatilité actuel.',
          'Si le spread Bid/Ask, l’OI et le volume soutiennent l’entrée et la sortie.',
          'Si une option bon marché est vraiment bon marché ou simplement illiquide.',
        ],
      },
      {
        title: 'L’avantage psychologique est réel',
        paragraphs: [
          'Un trader protégé décide différemment. Il réagit moins à la prochaine mèche et coupe moins souvent une position correcte à cause du bruit overnight.',
          'Bien dormir n’est pas un bénéfice émotionnel vague. Pour un trader institutionnel, c’est un résultat de contrôle du risque.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Pourquoi utiliser des options plutôt que seulement des stops ?',
        answer:
          'Les stops peuvent exposer les niveaux de sortie forcée et s’exécuter avec une mauvaise liquidité. Les options définissent le risque baissier, gardent la position principale et réduisent l’intention de stop visible.',
      },
      {
        question: 'La prime d’option est-elle trop chère ?',
        answer:
          'La prime est le coût visible. Un livre non protégé a aussi des coûts : slippage, chasse aux stops, sorties forcées, rebonds manqués et décisions dégradées sous stress.',
      },
      {
        question: 'Qu’apporte OIOption par rapport à une chaîne classique ?',
        answer:
          'OIOption organise maturité, strike, Bid/Ask, Mark, IV, Delta, OI, volume, spread et qualité de liquidité autour de la décision de protection.',
      },
    ],
    relatedPages: [
      {
        title: 'Options Bitcoin',
        href: '/bitcoin-options',
        description: 'Guide centré sur l’OI, l’IV et la pression d’échéance des options BTC.',
      },
      {
        title: 'Options Ethereum',
        href: '/ethereum-options',
        description: 'Guide centré sur l’IV, le skew et les strikes actifs des options ETH.',
      },
      {
        title: 'Open Interest crypto',
        href: '/crypto-open-interest',
        description: 'Vue d’ensemble du positionnement options BTC et ETH.',
      },
      {
        title: 'Options crypto institutionnelles',
        href: '/institutional-crypto-options',
        description: 'RFQ, blocs et exécution multi-jambes pour desks professionnels.',
      },
    ],
    primaryCtaLabel: 'Ouvrir la chaîne en direct',
    secondaryCtaLabel: 'Choisir le plan professionnel',
  },
  ru: {
    ...EN_GUIDE,
    badge: 'Защита крипто-опционами',
    title: 'Крипто-опционы для защиты крупной позиции',
    intro:
      'Когда книга BTC или ETH становится крупной, самый дорогой риск — не премия опциона. Самый дорогой риск — остаться без защиты, когда исчезает ликвидность. OIOption помогает профессиональным дескам определить убыток, скрыть намерение стопа, сохранить направленную экспозицию и спать ночью.',
    summary: [
      'Крупные позиции управляются не смелостью, а структурой.',
      'Премия видна. Стоимость незащищенной книги обычно проявляется в худший момент.',
      'Опционы позволяют сохранить основную позицию и заранее определить границу убытка.',
      'Настоящий продукт — не таблица котировок, а быстрый ответ, какая защита стоит своей цены.',
    ],
    productLogic: {
      eyebrow: 'Логика продукта',
      title: 'Сохранить позицию. Определить downside.',
      body:
        'Малой позицией можно управлять реакцией. Крупной — нельзя. Когда размер значим, каждая зона стопа становится ликвидностью, тонкая ночная книга становится угрозой, а неожиданный фитиль заставляет принимать решения под давлением. Крипто-опционы меняют структуру: деск платит известную премию и превращает неизвестный tail event в заранее заложенную границу риска.',
      cards: [
        {
          title: 'Защита без отказа от книги',
          desc: 'Использовать puts или структурированную опционную защиту, сохраняя BTC или ETH экспозицию, которую деск хочет держать.',
        },
        {
          title: 'Меньше видимого намерения стопа',
          desc: 'Защита не требует показывать каждый уровень принудительного выхода в публичном стакане.',
        },
        {
          title: 'Определенный overnight-риск',
          desc: 'Защищенной книге не нужно верить, что в 3 часа ночи рынок останется ликвидным.',
        },
      ],
    },
    costThesis: {
      eyebrow: 'Логика стоимости',
      title: 'Бесплатная защита обычно самая дорогая.',
      visibleCost:
        'Премия опциона — видимая стоимость: оплачена заранее, измерима и является частью плана.',
      hiddenCost:
        'У незащищенной книги есть скрытые издержки: выбивание стопов, проскальзывание, вынужденные выходы, упущенные отскоки, плохой сон и решения уставшего трейдера.',
      punchline:
        'Профессиональный риск-менеджмент не избегает стоимости. Он выбирает когда платить, как платить и покупает ли эта стоимость определенность.',
    },
    buyingReasons: {
      eyebrow: 'Почему покупают',
      title: 'Причина покупки проста: крупным позициям нужна защита.',
      items: [
        {
          title: 'Спать во время волатильности',
          desc: 'Если downside определен до движения, трейдеру не нужно всю ночь договариваться с экраном.',
        },
        {
          title: 'Не выйти из-за одного фитиля',
          desc: 'Защитная нога может сохранить основную позицию там, где стоп отдал бы ее рынку.',
        },
        {
          title: 'Понимать, какая защита стоит оплаты',
          desc: 'OIOption собирает expiry, strike, Bid/Ask, Mark, IV, Delta, OI, volume и качество спреда в одну поверхность решения.',
        },
      ],
    },
    sections: [
      {
        title: 'Настоящая проблема не волатильность. Это потеря контроля.',
        paragraphs: [
          'Деск с размером боится не каждого движения вниз. Он боится момента, когда книга велика, ликвидность тонкая, а единственный выход — цена, которую рынок хочет навязать.',
          'Поэтому опционы — не только направленный инструмент. Для крупного держателя это способ сохранить позицию и не оставлять tail risk неопределенным.',
        ],
      },
      {
        title: 'Что OIOption помогает оценить',
        paragraphs: ['Знать, что нужна защита, недостаточно. Реальный вопрос — какой контракт заслуживает премию.'],
        bullets: [
          'Какой expiry соответствует риску удержания.',
          'Какой strike защищает опасную зону без переплаты.',
          'Насколько IV разумна относительно текущего режима волатильности.',
          'Поддерживают ли Bid/Ask spread, OI и volume вход и выход.',
          'Дешевый опцион действительно дешевый или просто неликвидный.',
        ],
      },
      {
        title: 'Психологическое преимущество реально',
        paragraphs: [
          'Защищенный трейдер принимает другие решения. Он меньше реагирует на следующий фитиль и реже режет правильную позицию из-за ночного шума.',
          'Хороший сон — не мягкая эмоция. Для институционального трейдера это результат риск-контроля.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Почему не использовать только стопы?',
        answer:
          'Стопы могут раскрывать уровни принудительного выхода и исполняться при плохой ликвидности. Опционы позволяют определить downside, сохранить основную позицию и уменьшить видимость стоп-намерения.',
      },
      {
        question: 'Премия опциона слишком дорогая?',
        answer:
          'Премия — видимая стоимость. У незащищенной книги тоже есть издержки: проскальзывание, выбивание стопов, вынужденные выходы, упущенные отскоки и плохие решения под стрессом.',
      },
      {
        question: 'Что OIOption добавляет к обычной цепочке опционов?',
        answer:
          'OIOption организует expiry, strike, Bid/Ask, Mark, IV, Delta, OI, volume, spread и качество ликвидности вокруг решения о защите.',
      },
    ],
    relatedPages: [
      {
        title: 'Опционы Bitcoin',
        href: '/bitcoin-options',
        description: 'Фокус на OI, IV и давлении экспирации BTC-опционов.',
      },
      {
        title: 'Опционы Ethereum',
        href: '/ethereum-options',
        description: 'Фокус на IV, skew и активных strikes ETH-опционов.',
      },
      {
        title: 'Crypto Open Interest',
        href: '/crypto-open-interest',
        description: 'Обзор структуры позиционирования BTC и ETH опционов.',
      },
      {
        title: 'Институциональные крипто-опционы',
        href: '/institutional-crypto-options',
        description: 'RFQ, block workflow и multi-leg execution.',
      },
    ],
    primaryCtaLabel: 'Открыть live option chain',
    secondaryCtaLabel: 'Выбрать профессиональный план',
  },
  pt: {
    ...EN_GUIDE,
    badge: 'Proteção com opções cripto',
    title: 'Opções cripto para proteger posições grandes',
    intro:
      'Quando o livro de BTC ou ETH fica grande, o risco mais caro não é o prêmio da opção. É ficar sem proteção quando a liquidez desaparece. A OIOption ajuda desks profissionais a definir a perda, esconder a intenção de stop, manter exposição direcional e dormir durante a noite.',
    summary: [
      'Posições grandes não são geridas com coragem. São geridas com estrutura.',
      'O prêmio é visível. O custo de não estar protegido costuma aparecer no pior momento.',
      'Opções permitem manter a posição principal e definir o limite de perda antes da volatilidade chegar.',
      'O produto real não é uma tabela de cotações. É decidir mais rápido qual proteção vale pagar.',
    ],
    productLogic: {
      eyebrow: 'Lógica do produto',
      title: 'Manter a posição. Definir o downside.',
      body:
        'Uma posição pequena pode depender de reação. Uma posição grande não. Quando o tamanho importa, cada zona de stop vira liquidez, cada book noturno raso vira ameaça e cada pavio inesperado força decisões sob pressão. Opções cripto mudam essa estrutura: o desk paga um prêmio conhecido para transformar um evento de cauda desconhecido em um limite de risco orçado.',
      cards: [
        {
          title: 'Proteção sem abandonar o livro',
          desc: 'Usar puts ou proteção estruturada mantendo a exposição em BTC ou ETH que o desk ainda quer carregar.',
        },
        {
          title: 'Menos intenção de stop visível',
          desc: 'A proteção não exige expor todos os níveis de saída forçada no livro público.',
        },
        {
          title: 'Risco overnight definido',
          desc: 'Um livro protegido não precisa confiar que o mercado terá liquidez às 3 da manhã.',
        },
      ],
    },
    costThesis: {
      eyebrow: 'Tese de custo',
      title: 'Proteção grátis costuma ser a proteção mais cara.',
      visibleCost:
        'O prêmio da opção é o custo visível: pago antes, mensurável e parte do plano.',
      hiddenCost:
        'O livro sem proteção tem custos ocultos: caça a stops, slippage, saídas forçadas, repiques perdidos, sono ruim e decisões de um trader cansado.',
      punchline:
        'Gestão profissional de risco não é evitar custo. É escolher quando pagar, como pagar e se esse custo compra certeza.',
    },
    buyingReasons: {
      eyebrow: 'Por que comprar',
      title: 'A razão de compra é simples: posições grandes precisam de proteção.',
      items: [
        {
          title: 'Dormir durante a volatilidade',
          desc: 'Se a perda está definida antes do movimento, o trader não precisa negociar a noite inteira com a tela.',
        },
        {
          title: 'Evitar sair por um único pavio',
          desc: 'Uma perna de proteção pode preservar a posição principal quando um stop teria entregado a posição ao mercado.',
        },
        {
          title: 'Saber qual proteção vale pagar',
          desc: 'A OIOption reúne vencimento, strike, Bid/Ask, Mark, IV, Delta, OI, volume e qualidade de spread em uma única superfície de decisão.',
        },
      ],
    },
    sections: [
      {
        title: 'O problema real não é volatilidade. É perda de controle.',
        paragraphs: [
          'Um desk com tamanho não teme cada queda. Ele teme o momento em que o livro é grande, a liquidez é fina e a única saída disponível é aquela que o mercado quer forçar.',
          'Por isso opções não são apenas instrumentos direcionais. Para um grande holder, são uma forma de manter a posição sem deixar o risco de cauda indefinido.',
        ],
      },
      {
        title: 'O que a OIOption ajuda o desk a julgar',
        paragraphs: ['Saber que a proteção é necessária não basta. A pergunta real é qual contrato merece o prêmio.'],
        bullets: [
          'Qual vencimento combina com o risco de carregamento.',
          'Qual strike protege a zona perigosa sem pagar demais.',
          'Se a IV é razoável em relação ao regime atual de volatilidade.',
          'Se spread Bid/Ask, OI e volume sustentam entrada e saída.',
          'Se uma opção barata é realmente barata ou apenas ilíquida.',
        ],
      },
      {
        title: 'A vantagem psicológica é real',
        paragraphs: [
          'Um trader protegido decide de outro jeito. Ele reage menos ao próximo pavio e tem menos chance de cortar uma posição correta por ruído overnight.',
          'Dormir bem não é linguagem emocional. Para um trader institucional, é resultado de controle de risco.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Por que usar opções em vez de apenas stops?',
        answer:
          'Stops podem expor níveis de saída forçada e executar com liquidez ruim. Opções definem o downside, mantêm a posição principal e reduzem a intenção visível de stop.',
      },
      {
        question: 'O prêmio da opção é caro demais?',
        answer:
          'O prêmio é o custo visível. O livro sem proteção também tem custos: slippage, caça a stops, saídas forçadas, repiques perdidos e decisões piores sob estresse.',
      },
      {
        question: 'O que a OIOption adiciona além de uma chain normal?',
        answer:
          'A OIOption organiza vencimento, strike, Bid/Ask, Mark, IV, Delta, OI, volume, spread e qualidade de liquidez ao redor da decisão de proteção.',
      },
    ],
    relatedPages: [
      {
        title: 'Opções de Bitcoin',
        href: '/bitcoin-options',
        description: 'Guia focado em OI, IV e pressão de vencimento de opções BTC.',
      },
      {
        title: 'Opções de Ethereum',
        href: '/ethereum-options',
        description: 'Guia focado em IV, skew e strikes ativos de opções ETH.',
      },
      {
        title: 'Open Interest cripto',
        href: '/crypto-open-interest',
        description: 'Visão geral da estrutura de posicionamento em opções BTC e ETH.',
      },
      {
        title: 'Opções cripto institucionais',
        href: '/institutional-crypto-options',
        description: 'RFQ, fluxo de blocos e execução multi-leg para desks profissionais.',
      },
    ],
    primaryCtaLabel: 'Abrir chain ao vivo',
    secondaryCtaLabel: 'Escolher plano profissional',
  },
} satisfies Partial<Record<Locale, CryptoOptionsGuideData>>

export function getCryptoOptionsGuide(locale: Locale) {
  if (locale === 'zh') return ZH_GUIDE
  return LOCALIZED_GUIDES[locale] ?? EN_GUIDE
}
