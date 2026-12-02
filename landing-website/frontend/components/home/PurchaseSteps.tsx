'use client'

import { motion } from 'framer-motion'
import Link from '@/components/i18n/LocalizedLink'
import { useI18n } from '@/lib/i18n'
import { CreditCard, Mail, Rocket } from 'lucide-react'

const stepIcons = [CreditCard, Mail, Rocket]

export default function PurchaseSteps() {
  const { t, messages } = useI18n()
  
  return (
    <section className="py-16 md:py-20">
      <div className="container-main">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="card"
        >
          <div className="flex flex-col gap-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <h3 className="text-xl font-bold text-text-primary">{t('home.purchaseSteps.title')}</h3>
              <Link href="/refund" className="text-sm text-primary-light hover:text-primary">
                {t('home.purchaseSteps.viewRefund')}
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {messages.home.purchaseSteps.steps.map((item, idx) => {
                const Icon = stepIcons[idx]
                return (
                  <motion.div 
                    key={item.title} 
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.1 }}
                    className="p-5 rounded-xl bg-bg-card border border-border-secondary hover:border-primary/30 transition-all"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-light text-white font-bold flex items-center justify-center">
                        <Icon size={20} />
                      </div>
                      <div>
                        <div className="text-xs text-primary-light mb-0.5">Step {idx + 1}</div>
                        <h4 className="font-semibold text-text-primary">{item.title}</h4>
                      </div>
                    </div>
                    <p className="text-sm text-text-secondary leading-relaxed">{item.desc}</p>
                  </motion.div>
                )
              })}
            </div>
            <div className="text-sm text-text-secondary bg-bg-hover rounded-lg p-3">
              {t('home.purchaseSteps.refundSummary')}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
