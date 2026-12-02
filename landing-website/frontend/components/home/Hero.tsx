'use client'

import { motion } from 'framer-motion'
import Image from 'next/image'
import { ArrowRight, Zap, Shield, Clock, Play, Sparkles } from 'lucide-react'
import Link from '@/components/i18n/LocalizedLink'
import { useI18n } from '@/lib/i18n'

export default function Hero() {
  const { messages, t } = useI18n()
  return (
    <section className="min-h-screen flex items-center justify-center pt-20 pb-8 overflow-hidden">
      <div className="container-main relative">
        {/* Background Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-glow opacity-30 blur-3xl pointer-events-none" />

        <div className="relative z-10 text-center max-w-5xl mx-auto">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 mb-6"
          >
            <Sparkles size={14} className="text-amber-400" />
            <span className="text-sm text-amber-300 font-medium">{messages.home.hero.badge}</span>
          </motion.div>

          {/* Main Title */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-4 flex flex-col items-center">
              <div className="relative w-16 h-16 md:w-20 md:h-20 lg:w-24 lg:h-24 mb-4">
                <Image
                  src="/logo.png"
                  alt="OIOption"
                  fill
                  className="object-contain"
                  priority
                />
              </div>
              <span className="text-gradient">{messages.home.hero.title}</span>
            </h1>
          </motion.div>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-xl md:text-2xl text-text-secondary mb-6 leading-relaxed"
          >
            {messages.home.hero.subtitle}
          </motion.p>

          {/* Highlights */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-wrap justify-center gap-4 md:gap-6 mb-8"
          >
            {[Clock, Shield, Zap].map((Icon, index) => (
              <div
                key={index}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-bg-card border border-border-secondary"
              >
                <Icon size={16} className="text-primary-light" />
                <span className="text-sm text-text-primary">{messages.home.hero.highlights[index]}</span>
              </div>
            ))}
          </motion.div>

          {/* CTA Buttons - 优化文案增加紧迫感 */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-6"
          >
            <Link 
              href="/features" 
              className="group relative px-8 py-4 rounded-xl bg-gradient-to-r from-primary to-primary-light text-white font-bold text-lg shadow-lg hover:shadow-primary/30 hover:scale-105 transition-all duration-300 flex items-center gap-3"
            >
              <span>{t('home.hero.ctaPrimaryNew')}</span>
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              {/* Urgency tag */}
              <span className="absolute -top-2 -right-2 px-2 py-0.5 bg-amber-500 text-xs font-bold rounded-full text-black">
                HOT
              </span>
            </Link>
            <Link 
              href="#showcase" 
              className="btn-secondary text-lg px-8 py-4 flex items-center gap-2"
            >
              <Play size={18} />
              {t('home.hero.ctaDemo')}
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="mb-12 flex justify-center"
          >
            <Link
              href="/crypto-open-interest"
              className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-medium text-primary-light transition-colors hover:border-primary hover:text-white"
            >
              <span>{t('home.hero.ctaOpenInterest')}</span>
              <ArrowRight size={16} />
            </Link>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.6 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6"
          >
            {messages.home.hero.stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.7 + index * 0.1 }}
                className="p-4 rounded-xl bg-slate-900/30 border border-white/[0.05] text-center"
              >
                <div className="text-2xl md:text-3xl font-bold text-primary-light mb-1">
                  {stat.value}
                </div>
                <div className="text-text-secondary text-xs md:text-sm">
                  {stat.label}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 0.5 }}
          className="absolute bottom-4 left-1/2 -translate-x-1/2"
        >
          <div className="flex flex-col items-center gap-2 text-text-muted">
            <span className="text-xs">{messages.home.hero.scrollHint}</span>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="w-5 h-8 border-2 border-border-primary rounded-full flex justify-center pt-2"
            >
              <div className="w-1 h-2 bg-primary-light rounded-full" />
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
