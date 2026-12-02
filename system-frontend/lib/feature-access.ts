export type PlanType = 'free' | 'basic' | 'pro' | 'enterprise'

export interface FeatureAccessItem {
  key: string
  labelKey: string
}

export interface FeatureAccessGroup {
  titleKey: string
  items: FeatureAccessItem[]
}

export const FEATURE_ACCESS_GROUPS: FeatureAccessGroup[] = [
  {
    titleKey: 'config.accountPermissionsGroupOverview',
    items: [
      { key: 'dashboard', labelKey: 'nav.dashboard' },
      { key: 'monitoring', labelKey: 'nav.monitoring' },
      { key: 'signals', labelKey: 'nav.signals' },
      { key: 'visualization', labelKey: 'nav.visualization' },
      { key: 'macro_analysis', labelKey: 'nav.macroAnalysis' },
    ],
  },
  {
    titleKey: 'config.accountPermissionsGroupAnalysis',
    items: [
      { key: 'net_position_basic', labelKey: 'nav.netPositionBasic' },
      { key: 'net_position_advanced', labelKey: 'config.accountPermissionsNetPositionAdvanced' },
      { key: 'gamma_monitor', labelKey: 'nav.netPositionGamma' },
      { key: 'eagle_decision', labelKey: 'nav.eagleDecision' },
    ],
  },
  {
    titleKey: 'config.accountPermissionsGroupTrading',
    items: [
      { key: 'quant-trading', labelKey: 'nav.quantTrading' },
      { key: 'quant_trading_basic', labelKey: 'config.accountPermissionsQuantTradingBasic' },
      { key: 'quant_trading_advanced', labelKey: 'config.accountPermissionsQuantTradingAdvanced' },
      { key: 'macro_blueprint', labelKey: 'nav.quantMacroBlueprint' },
      { key: 'strategy-matrix', labelKey: 'nav.quantStrategyMatrix' },
    ],
  },
  {
    titleKey: 'config.accountPermissionsGroupConfiguration',
    items: [
      { key: 'configuration', labelKey: 'nav.configuration' },
      { key: 'signal-config', labelKey: 'nav.signalsConfig' },
      { key: 'api-config', labelKey: 'nav.configAPI' },
      { key: 'comment-moderation', labelKey: 'nav.configCommentModeration' },
      { key: 'research-upload', labelKey: 'nav.configResearchUpload' },
      { key: 'outreach-campaigns', labelKey: 'nav.configOutreachCampaigns' },
      { key: 'account-permissions', labelKey: 'nav.configAccountPermissions' },
      { key: 'system-status', labelKey: 'nav.configSystemStatus' },
      { key: 'control-center', labelKey: 'nav.quantControlCenter' },
      { key: 'cache-management', labelKey: 'nav.configCache' },
      { key: 'data-export', labelKey: 'nav.configExport' },
    ],
  },
]

export const FEATURE_ACCESS_ITEMS: FeatureAccessItem[] = FEATURE_ACCESS_GROUPS.flatMap((group) => group.items)

export const FEATURE_PLAN_REQUIREMENTS: Record<string, PlanType> = {
  'quant-trading': 'pro',
  'strategy-matrix': 'pro',
  'control-center': 'enterprise',
  'signal-config': 'pro',
  'export': 'enterprise',
  configuration: 'pro',
  'api-config': 'pro',
  'system-status': 'enterprise',
  'cache-management': 'enterprise',
  'data-export': 'enterprise',
  'comment-moderation': 'enterprise',
  macro_analysis: 'basic',
  macro_blueprint: 'pro',
  net_position_advanced: 'basic',
  gamma_monitor: 'basic',
  eagle_decision: 'basic',
  quant_trading_basic: 'pro',
  quant_trading_advanced: 'enterprise',
}

export const ADMIN_ONLY_FEATURES = new Set([
  'system-status',
  'cache-management',
  'cache-clear',
  'account-permissions',
  'comment-moderation',
  'research-upload',
  'outreach-campaigns',
  'control-center',
])

export const FEATURE_DENY_IMPLICATIONS: Record<string, string[]> = {
  'quant-trading': ['quant_trading_basic', 'quant_trading_advanced', 'strategy-matrix', 'macro_blueprint'],
  configuration: [
    'signal-config',
    'api-config',
    'comment-moderation',
    'research-upload',
    'outreach-campaigns',
    'account-permissions',
    'system-status',
    'control-center',
    'cache-management',
    'data-export',
  ],
}

export function expandFeatureDenylist(values: readonly string[] = []) {
  const expanded: string[] = []
  const add = (value: string) => {
    if (value && !expanded.includes(value)) expanded.push(value)
  }

  values.forEach((value) => {
    add(value)
    for (const implied of FEATURE_DENY_IMPLICATIONS[value] || []) {
      add(implied)
    }
  })

  return expanded
}

export function isFeatureDeniedByParent(values: readonly string[], featureKey: string) {
  return Object.entries(FEATURE_DENY_IMPLICATIONS).some(
    ([parent, children]) => values.includes(parent) && children.includes(featureKey),
  )
}

export function normalizeFeatureSignature(values: readonly string[]) {
  return [...values].sort().join('|')
}

export function isFeatureDenied(denylist: readonly string[] | undefined, feature: string) {
  if (!denylist) return false
  if (denylist.includes(feature)) return true
  if (feature.startsWith('quant_trading_') && denylist.includes('quant-trading')) return true
  return isFeatureDeniedByParent(denylist, feature)
}
