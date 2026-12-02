export interface SystemicSignalDisplayMeta {
  label: string
  description: string
}

const SYSTEMIC_SIGNAL_META: Record<string, SystemicSignalDisplayMeta> = {
  vix: {
    label: 'VIX / DVOL',
    description: '波动率指数过高时，系统进入风险警戒。',
  },
  fat_tail: {
    label: 'Fat Tail',
    description: '肥尾分数过高，意味着极端行情概率上升。',
  },
  funding_rate: {
    label: '资金费率',
    description: '永续资金费率过热，代表多空拥挤度异常。',
  },
  price_change_15m: {
    label: '15分钟波动',
    description: '短时价格剧烈波动，容易触发系统性风控。',
  },
  oi_change_24h: {
    label: '24小时 OI 变化',
    description: '未平仓量剧烈变化，说明杠杆结构正在快速重配。',
  },
  gamma_squeeze: {
    label: 'Gamma Squeeze',
    description: 'Gamma 挤压触发时，做市商对冲会放大价格波动。',
  },
  panic_index: {
    label: '恐慌指数',
    description: '急涨急跌伴随放量，说明市场正在失序。',
  },
}

const GLOBAL_HEDGE_STATE_LABELS: Record<string, string> = {
  option_leg_filled: '期权腿已成交',
  option_leg_partially_filled: '期权腿部分成交',
  fully_attached: '合约腿已挂接',
  contract_attach_partial: '合约腿部分挂接',
  pending_contract_leg: '待补合约腿',
  option_only: '仅期权腿生效',
  expired_pending_spot: '到期待取结算价',
  expired_pending_unwind: '到期待平合约腿',
  settled: '已结算',
}

const GLOBAL_HEDGE_CONTRACT_STATUS_LABELS: Record<string, string> = {
  pending_contract_leg: '待执行合约腿',
  contract_attach_partial: '合约腿部分挂接',
  fully_attached: '合约腿已挂接',
  option_only: '未挂接合约腿',
}

export function getSystemicSignalMeta(name: string): SystemicSignalDisplayMeta {
  return (
    SYSTEMIC_SIGNAL_META[name] || {
      label: name,
      description: '系统性风险信号。',
    }
  )
}

export function formatSystemicSignalValue(name: string, value: number): string {
  if (!Number.isFinite(value)) return '-'
  if (name === 'funding_rate' || name === 'price_change_15m' || name === 'oi_change_24h') {
    return `${(value * 100).toFixed(2)}%`
  }
  if (name === 'gamma_squeeze') {
    return value >= 1 ? '触发' : '未触发'
  }
  return value.toFixed(4)
}

export function formatGlobalHedgeState(state?: string): string {
  if (!state) return '-'
  return GLOBAL_HEDGE_STATE_LABELS[state] || state
}

export function formatGlobalHedgeContractStatus(status?: string): string {
  if (!status) return '-'
  return GLOBAL_HEDGE_CONTRACT_STATUS_LABELS[status] || status
}
