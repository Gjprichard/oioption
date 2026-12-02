'use client'

import { useState, useEffect } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MetricCard from '@/components/ui/MetricCard'
import Tabs from '@/components/ui/Tabs'
import { useSignalConfig, useUpdateSignalConfig } from '@/lib/hooks/useAdvancedData'
import type { SignalConfigData } from '@/lib/types'
import { Settings, Shield, Clock, AlertTriangle, Zap, Save } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'

export default function SignalConfigPage() {
  const { t } = useTranslation()
  const { data: configResult, isLoading } = useSignalConfig()
  const updateConfig = useUpdateSignalConfig()
  const [localConfig, setLocalConfig] = useState<SignalConfigData>({})
  const [saveStatus, setSaveStatus] = useState<string | null>(null)

  const CONFIG_TABS = [
    { key: 'anomaly', label: t('signals.anomalyDetection') },
    { key: 'time', label: t('signals.timeControl') },
    { key: 'risk', label: t('signals.riskManagement') },
    { key: 'execution', label: t('signals.executionConfig') },
  ]

  useEffect(() => {
    if (configResult?.data) {
      setLocalConfig(configResult.data)
    }
  }, [configResult])

  const sm = localConfig.signal_manager || {}
  const cs = localConfig.call_selector || {}
  const ee = localConfig.execution_engine || {}
  const rm = localConfig.risk_management || {}

  const updateField = (
    section: keyof SignalConfigData,
    field: string,
    value: number | string | boolean,
  ) => {
    setLocalConfig((prev) => ({
      ...prev,
      [section]: { ...((prev[section] as Record<string, unknown>) || {}), [field]: value },
    }))
  }

  const handleSave = async () => {
    try {
      setSaveStatus('saving')
      await updateConfig.mutateAsync(localConfig)
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus(null), 2000)
    } catch {
      setSaveStatus('error')
      setTimeout(() => setSaveStatus(null), 3000)
    }
  }

  // Calculate estimated daily signals
  const maxTriggersPerHour = sm.max_triggers_per_hour || 3
  const dailyMax = maxTriggersPerHour * 24
  const coolingPeriod = sm.cooling_period || 10

  return (
    <AppLayout>
      <TopBar title={t('signals.configTitle')} subtitle={t('signals.configSubtitle')} />
      <div className="p-6 space-y-6 animate-fade-in">
        {/* Status */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard label={t('signals.scanInterval')} value={`${localConfig.signal_system?.scan_interval || 120}${t('signals.seconds')}`} icon={<Clock size={18} />} />
          <MetricCard label={t('signals.estDailyMaxSignals')} value={dailyMax} icon={<Zap size={18} />} />
          <MetricCard label={t('signals.executionMode')} value={ee.execution_mode || 'simulation'} icon={<Settings size={18} />} />
          <MetricCard label={t('signals.systemStatusLabel')} value={localConfig.signal_system?.enabled ? t('common.enabled') : t('common.disabled')} deltaType={localConfig.signal_system?.enabled ? 'positive' : 'negative'} icon={<AlertTriangle size={18} />} />
        </div>

        <Tabs tabs={CONFIG_TABS}>
          {(active) => {
            if (active === 'anomaly') {
              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div>
                        <label className="text-xs text-text-secondary block mb-1">{t('signals.volumeAnomalyThreshold')} ({sm.volume_threshold || 3.0}x)</label>
                        <input type="range" min="1.5" max="10" step="0.1" value={sm.volume_threshold || 3}
                          onChange={(e) => updateField('signal_manager', 'volume_threshold', parseFloat(e.target.value))}
                          className="w-full accent-accent" />
                        <p className="text-xs text-text-muted mt-1">{t('signals.volumeAnomalyDesc')}</p>
                      </div>
                      <div>
                        <label className="text-xs text-text-secondary block mb-1">{t('signals.oiAnomalyThreshold')} ({sm.oi_threshold || 2.0}x)</label>
                        <input type="range" min="1.2" max="5" step="0.1" value={sm.oi_threshold || 2}
                          onChange={(e) => updateField('signal_manager', 'oi_threshold', parseFloat(e.target.value))}
                          className="w-full accent-accent" />
                        <p className="text-xs text-text-muted mt-1">{t('signals.oiAnomalyDesc')}</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs text-text-secondary block mb-1">{t('signals.minVolume')} ({cs.min_volume || 10})</label>
                        <input type="range" min="1" max="100" step="1" value={cs.min_volume || 10}
                          onChange={(e) => updateField('call_selector', 'min_volume', parseFloat(e.target.value))}
                          className="w-full accent-accent" />
                      </div>
                      <div>
                        <label className="text-xs text-text-secondary block mb-1">{t('signals.minOI')} ({cs.min_oi || 50})</label>
                        <input type="range" min="10" max="500" step="10" value={cs.min_oi || 50}
                          onChange={(e) => updateField('call_selector', 'min_oi', parseFloat(e.target.value))}
                          className="w-full accent-accent" />
                      </div>
                      <div className="professional-card p-3 mt-4">
                        <p className="text-xs text-text-secondary">{t('signals.thresholdEffect')}:</p>
                        <p className="text-sm text-accent font-bold mt-1">
                          {(sm.volume_threshold || 3) > 5 ? t('signals.strict') : (sm.volume_threshold || 3) > 3 ? t('signals.moderate') : t('signals.relaxed')}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )
            }

            if (active === 'time') {
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-text-secondary block mb-1">{t('signals.maxTriggersPerHour')} ({maxTriggersPerHour})</label>
                      <input type="range" min="1" max="20" step="1" value={maxTriggersPerHour}
                        onChange={(e) => updateField('signal_manager', 'max_triggers_per_hour', parseInt(e.target.value))}
                        className="w-full accent-accent" />
                      <p className="text-xs text-text-muted mt-1">{t('signals.preventOvertrading')}</p>
                    </div>
                    <div>
                      <label className="text-xs text-text-secondary block mb-1">{t('signals.coolingPeriod')} ({coolingPeriod}{t('signals.minutes')})</label>
                      <input type="range" min="1" max="60" step="1" value={coolingPeriod}
                        onChange={(e) => updateField('signal_manager', 'cooling_period', parseInt(e.target.value))}
                        className="w-full accent-accent" />
                      <p className="text-xs text-text-muted mt-1">{t('signals.coolingPeriodDesc')}</p>
                    </div>
                    <div>
                      <label className="text-xs text-text-secondary block mb-1">{t('signals.signalDuration')} ({sm.signal_duration || 3})</label>
                      <input type="range" min="1" max="7" step="1" value={sm.signal_duration || 3}
                        onChange={(e) => updateField('signal_manager', 'signal_duration', parseInt(e.target.value))}
                        className="w-full accent-accent" />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <MetricCard label={t('signals.dailyMaxSignals')} value={dailyMax} className="!p-3" />
                    <MetricCard label={t('signals.avgSignalInterval')} value={`${coolingPeriod}${t('signals.minutes')}`} className="!p-3" />
                    <div className={`p-3 rounded-lg text-xs ${coolingPeriod >= 10 ? 'bg-call/10 text-call' : 'bg-warning/10 text-warning'}`}>
                      {coolingPeriod >= 10 ? t('signals.coolingReasonable') : t('signals.coolingShort')}
                    </div>
                  </div>
                </div>
              )
            }

            if (active === 'risk') {
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-text-secondary block mb-1">{t('signals.maxSingleTrade')} (${rm.max_single_trade || 10})</label>
                      <input type="range" min="0.1" max="100" step="0.1" value={rm.max_single_trade || 10}
                        onChange={(e) => updateField('risk_management', 'max_single_trade', parseFloat(e.target.value))}
                        className="w-full accent-accent" />
                    </div>
                    <div>
                      <label className="text-xs text-text-secondary block mb-1">{t('signals.maxDailyLoss')} (${rm.max_daily_loss || 100})</label>
                      <input type="range" min="10" max="10000" step="10" value={rm.max_daily_loss || 100}
                        onChange={(e) => updateField('risk_management', 'max_daily_loss', parseFloat(e.target.value))}
                        className="w-full accent-accent" />
                    </div>
                    <div>
                      <label className="text-xs text-text-secondary block mb-1">{t('signals.maxPositionSize')} (${rm.max_position_size || 50})</label>
                      <input type="range" min="1" max="1000" step="1" value={rm.max_position_size || 50}
                        onChange={(e) => updateField('risk_management', 'max_position_size', parseFloat(e.target.value))}
                        className="w-full accent-accent" />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="professional-card p-3">
                      <p className="text-xs text-text-secondary mb-1">{t('signals.riskRating')}</p>
                      <p className={`text-lg font-bold ${(rm.max_daily_loss || 100) > 5000 ? 'text-put' : (rm.max_daily_loss || 100) > 1000 ? 'text-warning' : 'text-call'}`}>
                        {(rm.max_daily_loss || 100) > 5000 ? t('signals.highRisk') : (rm.max_daily_loss || 100) > 1000 ? t('signals.mediumRisk') : t('signals.lowRisk')}
                      </p>
                    </div>
                  </div>
                </div>
              )
            }

            // execution tab
            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-text-secondary block mb-1">{t('signals.executionMode')}</label>
                    <select value={ee.execution_mode || 'simulation'}
                      onChange={(e) => updateField('execution_engine', 'execution_mode', e.target.value)}
                      className="input-field w-full">
                      <option value="simulation">{t('signals.simulationMode')}</option>
                      <option value="semi_auto">{t('signals.semiAutoMode')}</option>
                      <option value="auto">{t('signals.autoMode')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-text-secondary block mb-1">{t('signals.defaultQuantity')} ({ee.default_quantity || 1})</label>
                    <input type="range" min="0.1" max="10" step="0.1" value={ee.default_quantity || 1}
                      onChange={(e) => updateField('execution_engine', 'default_quantity', parseFloat(e.target.value))}
                      className="w-full accent-accent" />
                  </div>
                  <div>
                    <label className="text-xs text-text-secondary block mb-1">{t('signals.maxQuantity')} ({ee.max_quantity || 10})</label>
                    <input type="range" min="1" max="100" step="1" value={ee.max_quantity || 10}
                      onChange={(e) => updateField('execution_engine', 'max_quantity', parseFloat(e.target.value))}
                      className="w-full accent-accent" />
                  </div>
                  <div>
                    <label className="text-xs text-text-secondary block mb-1">{t('signals.stopLossPct')} ({((ee.stop_loss_pct || 0.1) * 100).toFixed(0)}%)</label>
                    <input type="range" min="0.01" max="0.5" step="0.01" value={ee.stop_loss_pct || 0.1}
                      onChange={(e) => updateField('execution_engine', 'stop_loss_pct', parseFloat(e.target.value))}
                      className="w-full accent-accent" />
                  </div>
                  <div>
                    <label className="text-xs text-text-secondary block mb-1">{t('signals.takeProfitPct')} ({((ee.take_profit_pct || 0.2) * 100).toFixed(0)}%)</label>
                    <input type="range" min="0.05" max="1" step="0.01" value={ee.take_profit_pct || 0.2}
                      onChange={(e) => updateField('execution_engine', 'take_profit_pct', parseFloat(e.target.value))}
                      className="w-full accent-accent" />
                  </div>
                </div>
                <div className="space-y-3">
                  <MetricCard label={t('signals.dailyLimit')} value={`$${ee.daily_limit || 1000}`} className="!p-3" />
                  <MetricCard label={t('signals.maxSlippage')} value={`${((ee.max_slippage || 0.02) * 100).toFixed(1)}%`} className="!p-3" />
                  <MetricCard label={t('signals.positionLimit')} value={ee.position_limit || 100} className="!p-3" />
                </div>
              </div>
            )
          }}
        </Tabs>

        {/* Save Button */}
        <div className="flex items-center gap-4">
          <button onClick={handleSave}
            className="flex items-center gap-2 px-6 py-3 bg-accent text-black rounded-lg font-bold hover:bg-accent/90 transition-all">
            <Save size={18} />
            {t('signals.saveConfig')}
          </button>
          {saveStatus === 'saving' && <span className="text-text-muted text-sm">{t('signals.saving')}</span>}
          {saveStatus === 'saved' && <span className="text-call text-sm">{t('signals.configSaved')}</span>}
          {saveStatus === 'error' && <span className="text-put text-sm">{t('signals.saveFailed')}</span>}
        </div>

        {isLoading && (
          <div className="text-center py-8">
            <div className="w-8 h-8 border-2 border-primary border-t-accent rounded-full animate-spin mx-auto" />
          </div>
        )}
      </div>
    </AppLayout>
  )
}
