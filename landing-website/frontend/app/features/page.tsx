'use client'

import { motion } from 'framer-motion'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import { useI18n } from '@/lib/i18n'
import { 
  LayoutDashboard,
  Activity,
  Bell,
  BarChart3,
  Brain,
  LineChart,
  TrendingUp,
  Settings,
  Zap,
  CheckCircle,
  Users,
  Clock,
  MapPin,
  BarChart2,
  Terminal,
  Monitor,
  ArrowRight,
  Layers
} from 'lucide-react'
import Link from '@/components/i18n/LocalizedLink'

const features = [
  { id: 'dashboard', icon: LayoutDashboard, color: 'from-amber-500 to-orange-600', accent: '#F59E0B' },
  { id: 'monitoring', icon: Activity, color: 'from-red-500 to-rose-600', accent: '#EF4444' },
  { id: 'signals', icon: Bell, color: 'from-emerald-500 to-green-600', accent: '#10B981' },
  { id: 'netPosition', icon: BarChart3, color: 'from-blue-500 to-indigo-600', accent: '#3B82F6' },
  { id: 'eagleDecision', icon: Brain, color: 'from-violet-500 to-purple-600', accent: '#8B5CF6' },
  { id: 'visualization', icon: LineChart, color: 'from-cyan-500 to-teal-600', accent: '#06B6D4' },
  { id: 'quantTrading', icon: TrendingUp, color: 'from-green-500 to-emerald-600', accent: '#22C55E' },
  { id: 'configuration', icon: Settings, color: 'from-slate-500 to-gray-600', accent: '#64748B' },
]

export default function FeaturesPage() {
  const { t, messages } = useI18n()
  const labels = (messages as any).features.labels || {}
  
  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <Header />
      
      <div className="pt-24 pb-16">
        <div className="container-main">
          {/* Hero Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-20"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-emerald-500/20 to-blue-500/20 border border-emerald-500/30 mb-6"
            >
              <BarChart2 size={16} className="text-emerald-400" />
              <span className="text-sm font-medium text-emerald-300">{t('home.features.badge')}</span>
            </motion.div>
            
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gradient mb-6">
              {t('home.features.title')}
            </h1>
            <p className="text-lg md:text-xl text-slate-400 max-w-3xl mx-auto leading-relaxed">
              {t('home.features.subtitle')}
            </p>
            
            {/* Quick Nav Pills */}
            <div className="flex flex-wrap justify-center gap-3 mt-10">
              {features.map((feature) => {
                const content = (messages as any).features[feature.id] || {}
                return (
                  <motion.a
                    key={feature.id}
                    href={`#${feature.id}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="px-4 py-2 rounded-lg bg-slate-800/50 border border-slate-700/50 hover:border-slate-600 transition-all text-sm font-medium text-slate-300 hover:text-white"
                  >
                    {content.title || feature.id}
                  </motion.a>
                )
              })}
            </div>
          </motion.div>

          {/* Features List */}
          <div className="space-y-20">
            {features.map((feature, index) => {
              const content = (messages as any).features[feature.id] || {}
              const isEven = index % 2 === 0
              
              return (
                <motion.section
                  key={feature.id}
                  id={feature.id}
                  initial={{ opacity: 0, y: 40 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 0.6 }}
                  className="scroll-mt-28"
                >
                  <div 
                    className="relative rounded-3xl overflow-hidden"
                    style={{ 
                      background: `linear-gradient(135deg, ${feature.accent}08, transparent 50%)`,
                    }}
                  >
                    {/* Decorative border */}
                    <div 
                      className="absolute inset-0 rounded-3xl border border-white/[0.05]"
                      style={{ boxShadow: `0 0 60px ${feature.accent}10` }}
                    />
                    
                    <div className="relative p-8 md:p-10 lg:p-12">
                      {/* Feature Number & Header */}
                      <div className="flex items-start gap-5 mb-8">
                        {/* Number Badge */}
                        <div 
                          className="hidden md:flex w-12 h-12 rounded-full items-center justify-center text-2xl font-bold border-2"
                          style={{ borderColor: feature.accent, color: feature.accent }}
                        >
                          {index + 1}
                        </div>
                        
                        {/* Icon */}
                        <div 
                          className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${feature.color} p-4 flex-shrink-0 shadow-lg`}
                          style={{ boxShadow: `0 8px 32px ${feature.accent}40` }}
                        >
                          <feature.icon className="w-full h-full text-white" strokeWidth={1.5} />
                        </div>
                        
                        {/* Title & Subtitle */}
                        <div className="flex-1">
                          <h2 className="text-2xl md:text-3xl font-bold text-white mb-1">
                            {content.title}
                          </h2>
                          <p className="text-lg" style={{ color: feature.accent }}>
                            {content.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
                        {/* Left Column */}
                        <div className="space-y-6">
                          {/* What Is */}
                          <div>
                            <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                              <Zap size={18} style={{ color: feature.accent }} />
                              {labels.whatIs || 'What is it?'}
                            </h3>
                            <p className="text-slate-400 leading-relaxed">
                              {content.whatIs}
                            </p>
                          </div>

                          {/* System Menu Location */}
                          {content.systemMenu && (
                            <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
                              <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
                                <MapPin size={16} style={{ color: feature.accent }} />
                                {labels.systemMenu || 'System Menu Location'}
                              </h4>
                              <p className="text-slate-400 text-sm font-mono">{content.systemMenu}</p>
                            </div>
                          )}

                          {/* Key Metrics */}
                          {content.keyMetrics && (
                            <div>
                              <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                                <BarChart2 size={16} style={{ color: feature.accent }} />
                                {labels.keyMetrics || 'Key Metrics'}
                              </h4>
                              <div className="flex flex-wrap gap-2">
                                {content.keyMetrics.map((metric: string, idx: number) => (
                                  <span 
                                    key={idx}
                                    className="px-3 py-1.5 rounded-lg text-sm font-medium border"
                                    style={{ 
                                      backgroundColor: `${feature.accent}15`,
                                      borderColor: `${feature.accent}30`,
                                      color: feature.accent
                                    }}
                                  >
                                    {metric}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Sub-Menus */}
                          {content.subMenus && (
                            <div>
                              <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                                <Monitor size={16} style={{ color: feature.accent }} />
                                {labels.subMenus || 'Sub-Menus'}
                              </h4>
                              <div className="space-y-2">
                                {content.subMenus.map((menu: any, idx: number) => (
                                  <div 
                                    key={idx} 
                                    className="flex items-start gap-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700/50"
                                  >
                                    <div 
                                      className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5"
                                      style={{ 
                                        backgroundColor: `${feature.accent}20`,
                                        color: feature.accent
                                      }}
                                    >
                                      {idx + 1}
                                    </div>
                                    <div>
                                      <span className="text-sm font-medium text-white">{menu.name}</span>
                                      <p className="text-slate-500 text-xs mt-0.5">{menu.desc}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* For Who */}
                          <div className="p-5 rounded-xl bg-gradient-to-br from-slate-800/80 to-slate-800/40 border border-slate-700/50">
                            <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
                              <Users size={16} style={{ color: feature.accent }} />
                              {labels.forWho || 'Who is it for?'}
                            </h4>
                            <p className="text-slate-400 text-sm leading-relaxed">{content.forWho}</p>
                          </div>
                        </div>

                        {/* Right Column */}
                        <div className="space-y-6">
                          {/* How to Use */}
                          {content.howToUse && (
                            <div>
                              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                                <Clock size={18} style={{ color: feature.accent }} />
                                {labels.howToUse || 'How to use?'}
                              </h3>
                              <ul className="space-y-3">
                                {content.howToUse.map((step: string, idx: number) => (
                                  <li key={idx} className="flex items-start gap-3">
                                    <CheckCircle 
                                      size={18} 
                                      className="flex-shrink-0 mt-0.5" 
                                      style={{ color: feature.accent }} 
                                    />
                                    <span className="text-slate-400 text-sm leading-relaxed">{step}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Web Features (for monitor) */}
                          {content.webFeatures && (
                            <div>
                              <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                                <Monitor size={16} style={{ color: feature.accent }} />
                                Web Dashboard Features
                              </h4>
                              <ul className="space-y-2">
                                {content.webFeatures.map((feat: string, idx: number) => (
                                  <li key={idx} className="flex items-center gap-2 text-slate-400 text-sm">
                                    <div 
                                      className="w-1.5 h-1.5 rounded-full"
                                      style={{ backgroundColor: feature.accent }}
                                    />
                                    {feat}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Exchanges Grid */}
                          {content.exchanges && (
                            <div>
                              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                                <Layers size={18} style={{ color: feature.accent }} />
                                {labels.exchanges || 'Supported exchanges'}
                              </h3>
                              <div className="grid grid-cols-2 gap-3">
                                {content.exchanges.map((ex: any, idx: number) => (
                                  <div 
                                    key={idx} 
                                    className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50"
                                  >
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="font-semibold text-white">{ex.name}</span>
                                      <div className="flex gap-1">
                                        {ex.options && (
                                          <span className="px-2 py-0.5 text-xs font-medium rounded bg-emerald-500/20 text-emerald-400">
                                            {labels.optionsBadge}
                                          </span>
                                        )}
                                        {ex.futures && (
                                          <span className="px-2 py-0.5 text-xs font-medium rounded bg-blue-500/20 text-blue-400">
                                            {labels.futuresBadge}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <p className="text-slate-500 text-xs">{ex.desc}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Telegram Commands */}
                          {content.telegramCommands && (
                            <div>
                              <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                                <Terminal size={16} style={{ color: feature.accent }} />
                                {labels.telegram || 'Telegram commands'}
                              </h4>
                              <div className="space-y-2">
                                {content.telegramCommands.map((cmd: any, idx: number) => (
                                  <div 
                                    key={idx} 
                                    className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700/50"
                                  >
                                    <code 
                                      className="font-mono text-sm font-semibold"
                                      style={{ color: feature.accent }}
                                    >
                                      {cmd.cmd}
                                    </code>
                                    <span className="text-slate-500 text-sm">{cmd.desc}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.section>
              )
            })}
          </div>
          
          {/* CTA Section */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-20 text-center"
          >
            <div className="p-10 rounded-3xl bg-gradient-to-br from-emerald-500/10 to-blue-500/10 border border-emerald-500/20">
              <h3 className="text-2xl md:text-3xl font-bold text-white mb-4">
                {t('home.cta.title')}
              </h3>
              <p className="text-slate-400 mb-8 max-w-xl mx-auto">
                {t('home.cta.desc')}
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link 
                  href="/pricing"
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-emerald-600 to-green-500 text-white font-semibold shadow-lg hover:shadow-emerald-500/25 hover:scale-105 transition-all"
                >
                  {t('home.cta.primary')}
                  <ArrowRight size={18} />
                </Link>
                <Link 
                  href="/guide"
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-slate-800 border border-slate-700 text-white font-semibold hover:bg-slate-700 transition-all"
                >
                  {t('home.cta.secondary')}
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
      
      <Footer />
    </main>
  )
}
