'use client'

import { motion } from 'framer-motion'
import { useI18n } from '@/lib/i18n'
import { 
  Clock, 
  Database, 
  TrendingUp, 
  Shield,
  Zap,
  Globe,
  Users,
  BarChart3
} from 'lucide-react'

export default function SocialProof() {
  const { messages } = useI18n()
  const proof = messages.home?.socialProof ?? {}
  
  const stats = [
    { 
      icon: Clock, 
      value: proof.uptime?.value ?? '99.9%', 
      label: proof.uptime?.label ?? 'System Uptime',
      color: 'from-emerald-500 to-green-600'
    },
    { 
      icon: Database, 
      value: proof.dataPoints?.value ?? '10M+', 
      label: proof.dataPoints?.label ?? 'Daily Data Points',
      color: 'from-blue-500 to-indigo-600'
    },
    { 
      icon: TrendingUp, 
      value: proof.signals?.value ?? '5000+', 
      label: proof.signals?.label ?? 'Signals Generated',
      color: 'from-amber-500 to-orange-600'
    },
    { 
      icon: Globe, 
      value: proof.exchanges?.value ?? '4', 
      label: proof.exchanges?.label ?? 'Exchanges Supported',
      color: 'from-violet-500 to-purple-600'
    },
  ]

  const features = [
    { icon: Shield, text: proof.features?.[0] ?? 'Institutional Security' },
    { icon: Zap, text: proof.features?.[1] ?? 'Millisecond Response' },
    { icon: Users, text: proof.features?.[2] ?? 'Built by Pro Traders' },
    { icon: BarChart3, text: proof.features?.[3] ?? 'Bloomberg-Grade Analytics' },
  ]

  return (
    <section className="py-16 md:py-24 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-to-br from-primary/5 to-transparent rounded-full blur-3xl" />
      </div>
      
      <div className="container-main relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-primary/20 to-primary-light/20 border border-primary/30 mb-6"
          >
            <Shield size={16} className="text-primary-light" />
            <span className="text-sm font-medium text-primary-light">
              {proof.badge ?? 'Professional & Reliable'}
            </span>
          </motion.div>
          
          <h2 className="text-3xl md:text-4xl font-bold text-gradient mb-4">
            {proof.title ?? 'Why Choose Us'}
          </h2>
          <p className="text-lg text-text-secondary max-w-2xl mx-auto">
            {proof.subtitle ?? 'Institutional technology built for professional traders'}
          </p>
        </motion.div>

        {/* Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mb-12"
        >
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="relative p-6 rounded-2xl bg-slate-900/50 border border-white/[0.05] backdrop-blur-sm text-center group hover:border-primary/30 transition-all"
            >
              <div className={`w-12 h-12 mx-auto mb-4 rounded-xl bg-gradient-to-br ${stat.color} p-3`}>
                <stat.icon className="w-full h-full text-white" />
              </div>
              <div className="text-3xl md:text-4xl font-bold text-white mb-1">{stat.value}</div>
              <div className="text-sm text-text-secondary">{stat.label}</div>
            </motion.div>
          ))}
        </motion.div>

        {/* Feature Tags */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="flex flex-wrap justify-center gap-3"
        >
          {features.map((feature, index) => (
            <div
              key={index}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-bg-card border border-border-primary"
            >
              <feature.icon size={16} className="text-primary-light" />
              <span className="text-sm text-text-primary">{feature.text}</span>
            </div>
          ))}
        </motion.div>

        {/* Trust Badges */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 }}
          className="mt-12 text-center"
        >
          <p className="text-text-muted text-sm mb-4">
            {proof.trustText ?? 'Supported Exchanges'}
          </p>
          <div className="flex justify-center items-center gap-8 flex-wrap opacity-60">
            {['Deribit', 'OKX', 'Binance', 'Delta'].map((name) => (
              <span key={name} className="text-lg font-semibold text-text-secondary">
                {name}
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
