'use client'

import { motion, type Variants } from 'framer-motion'
import { 
  LayoutDashboard,
  Activity,
  Bell,
  BarChart3,
  Brain,
  LineChart,
  TrendingUp,
  Settings,
  ArrowRight,
  Sparkles
} from 'lucide-react'
import Link from '@/components/i18n/LocalizedLink'
import { useI18n } from '@/lib/i18n'

const features = [
  { icon: LayoutDashboard, slug: 'dashboard', color: 'from-amber-500 to-orange-600', accent: '#F59E0B' },
  { icon: Activity, slug: 'monitoring', color: 'from-red-500 to-rose-600', accent: '#EF4444' },
  { icon: Bell, slug: 'signals', color: 'from-emerald-500 to-green-600', accent: '#10B981' },
  { icon: BarChart3, slug: 'netPosition', color: 'from-blue-500 to-indigo-600', accent: '#3B82F6' },
  { icon: Brain, slug: 'eagleDecision', color: 'from-violet-500 to-purple-600', accent: '#8B5CF6' },
  { icon: LineChart, slug: 'visualization', color: 'from-cyan-500 to-teal-600', accent: '#06B6D4' },
  { icon: TrendingUp, slug: 'quantTrading', color: 'from-green-500 to-emerald-600', accent: '#22C55E' },
  { icon: Settings, slug: 'configuration', color: 'from-slate-500 to-gray-600', accent: '#64748B' },
]

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
    },
  },
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 40, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
}

export default function Features() {
  const { t, messages, locale } = useI18n()
  const i18nItems = messages.home.features.items ?? []
  
  return (
    <section className="section relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 -left-32 w-96 h-96 bg-gradient-to-br from-emerald-500/10 to-transparent rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-gradient-to-br from-blue-500/10 to-transparent rounded-full blur-3xl" />
      </div>
      
      <div className="container-main relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-emerald-500/20 to-blue-500/20 border border-emerald-500/30 mb-6"
          >
            <Sparkles size={16} className="text-emerald-400" />
            <span className="text-sm font-medium text-emerald-300">{t('home.features.badge')}</span>
          </motion.div>
          
          <h2 className="section-title text-gradient mb-4">{t('home.features.title')}</h2>
          <p className="section-subtitle max-w-3xl mx-auto mb-10">
            {t('home.features.subtitle')}
          </p>
          
          {/* Feature Pills */}
          <div className="flex flex-wrap justify-center gap-3 max-w-4xl mx-auto">
            {features.map((feature, index) => {
              const item = i18nItems[index]
              const title = item?.title ?? feature.slug
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: index * 0.06 }}
                  className="group relative"
                >
                  <div 
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r ${feature.color} bg-opacity-10 border border-white/10 backdrop-blur-sm hover:border-white/20 transition-all cursor-pointer`}
                    style={{ boxShadow: `0 0 20px ${feature.accent}15` }}
                  >
                    <feature.icon size={16} className="text-white" />
                    <span className="text-sm font-semibold text-white whitespace-nowrap">
                      {title}
                    </span>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </motion.div>

        {/* Features Grid - Professional Card Layout */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6"
        >
          {features.map((feature, index) => {
            const item = i18nItems[index]
            const title = item?.title ?? feature.slug
            const desc = item?.desc ?? ''
            const anchor = encodeURIComponent(item?.title ?? feature.slug)
            
            return (
              <motion.div
                key={index}
                variants={itemVariants}
                className="group relative"
              >
                {/* Card */}
                <div 
                  className="relative h-full p-6 lg:p-8 rounded-2xl bg-gradient-to-br from-slate-900/80 to-slate-900/40 border border-white/[0.08] backdrop-blur-xl hover:border-white/[0.15] transition-all duration-500"
                  style={{ 
                    boxShadow: `0 4px 40px ${feature.accent}08`,
                  }}
                >
                  {/* Glow effect on hover */}
                  <div 
                    className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                    style={{ 
                      background: `radial-gradient(circle at 50% 0%, ${feature.accent}15, transparent 70%)`,
                    }}
                  />
                  
                  <div className="relative z-10">
                    {/* Icon with gradient background */}
                    <div className="relative mb-6">
                      <div 
                        className={`w-14 h-14 rounded-xl bg-gradient-to-br ${feature.color} p-3.5 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}
                        style={{ boxShadow: `0 8px 24px ${feature.accent}30` }}
                      >
                        <feature.icon className="w-full h-full text-white" strokeWidth={1.5} />
                      </div>
                      {/* Number badge */}
                      <div 
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center text-xs font-bold"
                        style={{ color: feature.accent }}
                      >
                        {index + 1}
                      </div>
                    </div>

                    {/* Content */}
                    <h3 className="text-xl font-bold text-white mb-3 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r transition-all duration-300"
                        style={{ '--tw-gradient-stops': `${feature.accent}, white` } as React.CSSProperties}>
                      {title}
                    </h3>
                    <p className="text-slate-400 text-sm leading-relaxed mb-5 line-clamp-3">
                      {desc}
                    </p>

                    {/* Learn More Link */}
                    <Link
                      href={`/features#${anchor}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold transition-all duration-300 group-hover:gap-3"
                      style={{ color: feature.accent }}
                    >
                      {t('home.features.learnMore')}
                      <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </motion.div>

        {/* CTA Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="text-center mt-14"
        >
          <Link 
            href="/features" 
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-emerald-600 to-green-500 text-white font-semibold shadow-lg hover:shadow-emerald-500/25 hover:scale-105 transition-all duration-300"
          >
            {t('home.features.cta')}
            <ArrowRight size={18} />
          </Link>
        </motion.div>
      </div>
    </section>
  )
}
