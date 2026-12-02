'use client'

import { motion } from 'framer-motion'
import { ArrowRight, CheckCircle, Sparkles, Clock } from 'lucide-react'
import Link from '@/components/i18n/LocalizedLink'
import { useI18n } from '@/lib/i18n'

export default function CTA() {
  const { messages, t } = useI18n()
  return (
    <section className="py-16 md:py-24">
      <div className="container-main">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative rounded-3xl overflow-hidden"
        >
          {/* Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary-dark via-primary to-primary-light opacity-90" />
          <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
          
          {/* Glow Effects */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary-light/20 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-primary-dark/30 rounded-full blur-3xl" />

          {/* Content */}
          <div className="relative z-10 px-6 py-16 md:px-12 md:py-20 text-center">
            {/* Urgency Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 mb-6"
            >
              <Sparkles size={16} className="text-amber-300" />
              <span className="text-sm font-medium text-white">
                {t('home.cta.urgency')}
              </span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">
                {messages.home.cta.title}
              </h2>
              <p className="text-lg md:text-xl text-white/80 mb-8 max-w-2xl mx-auto">
                {messages.home.cta.desc}
              </p>
            </motion.div>

            {/* Price Highlight */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="mb-8"
            >
              <div className="inline-flex items-baseline gap-2 px-6 py-3 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20">
                <span className="text-white/60 text-lg">{t('home.cta.startFrom')}</span>
                <span className="text-5xl md:text-6xl font-bold text-white">$99</span>
                <span className="text-white/60 text-lg">/ 7{t('home.cta.days')}</span>
              </div>
            </motion.div>

            {/* Benefits */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="flex flex-wrap justify-center gap-3 md:gap-4 mb-10"
            >
              {messages.home.cta.benefits.map((benefit, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2"
                >
                  <CheckCircle size={16} className="text-emerald-300" />
                  <span className="text-sm text-white">{benefit}</span>
                </div>
              ))}
            </motion.div>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <Link
                href="/features"
                className="group relative px-10 py-5 bg-white text-primary font-bold text-lg rounded-xl hover:bg-white/90 transition-all hover:shadow-xl hover:-translate-y-1 flex items-center gap-3"
              >
                <span>{t('home.cta.primaryNew')}</span>
                <ArrowRight size={22} className="group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href="/guide"
                className="px-8 py-5 bg-white/10 backdrop-blur-sm text-white font-semibold text-lg rounded-xl border border-white/20 hover:bg-white/20 transition-all flex items-center gap-2"
              >
                <Clock size={18} />
                {messages.home.cta.secondary}
              </Link>
            </motion.div>

            {/* Trust indicators */}
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="mt-8 flex flex-wrap justify-center gap-6 text-white/50 text-sm"
            >
              <span>✓ {t('home.cta.trust1')}</span>
              <span>✓ {t('home.cta.trust2')}</span>
              <span>✓ {t('home.cta.trust3')}</span>
            </motion.div>

            {/* Disclaimer */}
            <motion.p
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="text-white/40 text-xs mt-6"
            >
              {messages.home.cta.disclaimer}
            </motion.p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
