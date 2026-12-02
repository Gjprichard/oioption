'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import Link from '@/components/i18n/LocalizedLink'
import { Check, X, ArrowRight, Star, Zap, Crown, Clock, Mail, BookOpen, Building2, Code2, ShieldCheck } from 'lucide-react'
import { useI18n } from '@/lib/i18n'

type BillingCycle = string
const planIcons = {
  basic: Star,
  professional: Zap,
  enterprise: Crown,
}

const productAccessIcons = {
  public: BookOpen,
  workspace: ShieldCheck,
  enterprise: Building2,
  api: Code2,
}

export default function PricingPage() {
  const { t, messages } = useI18n()
  const pricing = messages.pricing
  const billingCycles: Array<{ key: string; label: string; discount?: string }> = [
    { key: 'permanent', label: t('pricing.freeForever') },
  ]
  const sourcePlan = pricing.plans?.[0]
  const plans = sourcePlan ? [{
    ...sourcePlan,
    id: 'free',
    name: t('pricing.freeName'),
    description: t('pricing.freeDescription'),
    prices: { permanent: 0 },
    popular: true,
    features: sourcePlan.features.slice(0, 5),
  }] : []
  const refundPolicy: typeof pricing.refundPolicy = []
  const labels = pricing.labels ?? {}

  const defaultCycle = useMemo(() => billingCycles[0]?.key ?? '1month', [billingCycles])
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(defaultCycle)

  useEffect(() => {
    if (!billingCycles.find((c) => c.key === billingCycle) && billingCycles[0]?.key) {
      setBillingCycle(billingCycles[0].key)
    }
  }, [billingCycles, billingCycle])

  return (
    <main className="min-h-screen">
      <Header />
      
      <div className="pt-24 pb-16">
        <div className="container-main">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="hidden"
          >
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
              <h3 className="text-xl font-bold text-text-primary">{t('home.purchaseSteps.title')}</h3>
              <Link href="/refund" className="text-sm text-primary-light hover:text-primary">
                {t('home.purchaseSteps.viewRefund')}
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {messages.home.purchaseSteps.steps.map((item, idx) => (
                <div key={item.title} className="p-4 rounded-xl bg-bg-card border border-border-secondary">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-full bg-primary/20 text-primary font-bold flex items-center justify-center">
                      {idx + 1}
                    </div>
                    <h4 className="font-semibold text-text-primary">{item.title}</h4>
                  </div>
                  <p className="text-sm text-text-secondary leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
            <div className="text-sm text-text-secondary mt-4">
              {t('home.purchaseSteps.refundSummary')}
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-gradient mb-4">
              {t('pricing.freeTitle')}
            </h1>
            <p className="text-lg text-text-secondary max-w-2xl mx-auto">
              {t('pricing.freeSubtitle')}
            </p>
          </motion.div>

          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mb-10 border-y border-border-primary py-8"
            aria-labelledby="product-access-title"
          >
            <div className="mb-6">
              <h2 id="product-access-title" className="text-2xl font-bold text-text-primary">
                {messages.productAccess.title}
              </h2>
              <p className="mt-2 text-sm text-text-secondary">{messages.productAccess.subtitle}</p>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {messages.productAccess.items.map((item) => {
                const Icon = productAccessIcons[item.id as keyof typeof productAccessIcons] ?? ShieldCheck
                return (
                  <div key={item.id} className="flex items-start gap-3">
                    <Icon size={20} className="mt-0.5 flex-shrink-0 text-primary-light" aria-hidden="true" />
                    <div>
                      <h3 className="font-semibold text-text-primary">{item.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-text-secondary">{item.description}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </motion.section>

          {/* Billing Cycle Selector */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-wrap justify-center gap-2 mb-12"
          >
            {billingCycles.map((cycle) => (
              <button
                key={cycle.key}
                onClick={() => setBillingCycle(cycle.key)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  billingCycle === cycle.key
                    ? 'bg-primary text-white shadow-glow'
                    : 'bg-bg-card text-text-secondary hover:bg-bg-hover border border-border-primary'
                }`}
              >
                {cycle.label}
                {cycle.discount && (
                  <span className="ml-1 text-xs text-call">
                    {labels.discountPrefix}
                    {cycle.discount}
                  </span>
                )}
              </button>
            ))}
          </motion.div>

          {/* Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {plans.map((plan, index) => {
              const Icon = planIcons[plan.id as keyof typeof planIcons] ?? Star
              return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + index * 0.1 }}
                className={`relative card ${
                  plan.popular ? 'border-primary shadow-glow' : ''
                }`}
              >
                {/* Popular Badge */}
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 bg-primary text-white text-xs font-bold rounded-full">
                    {labels.popular}
                  </div>
                )}

                {/* Plan Header */}
                <div className="text-center mb-6">
                  <div className={`w-14 h-14 mx-auto rounded-xl bg-gradient-to-br ${
                    plan.id === 'basic' ? 'from-emerald-500 to-green-600' :
                    plan.id === 'professional' ? 'from-green-500 to-teal-600' :
                    'from-amber-500 to-orange-600'
                  } p-3 mb-4`}>
                    <Icon className="w-full h-full text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-text-primary">{plan.name}</h3>
                  <p className="text-sm text-text-secondary">{plan.description}</p>
                </div>

                {/* Price */}
                <div className="text-center mb-6">
                  {plan.isOneTime ? (
                    <>
                      <span className="text-4xl font-bold text-primary-light">${plan.price}</span>
                      <span className="text-text-muted ml-2">{labels.oneTime}</span>
                    </>
                  ) : (
                    <>
                      <span className="text-4xl font-bold text-primary-light">
                        ${plan.prices?.[billingCycle as keyof typeof plan.prices]}
                      </span>
                      <span className="text-text-muted ml-2">
                        / {billingCycles.find((c) => c.key === billingCycle)?.label}
                      </span>
                    </>
                  )}
                </div>

                {/* Features */}
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-3">
                      {feature.included ? (
                        <Check size={18} className="text-call flex-shrink-0" />
                      ) : (
                        <X size={18} className="text-text-muted flex-shrink-0" />
                      )}
                      <span className={feature.included ? 'text-text-primary' : 'text-text-muted'}>
                        {feature.name}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* CTA Button */}
                <Link
                  href={plan.id === 'enterprise' ? '/contact' : '/register'}
                  className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-all ${
                    plan.popular
                      ? 'btn-primary'
                      : 'btn-secondary'
                  }`}
                >
                  {plan.id === 'enterprise' ? labels.contactUs : t('pricing.freeCta')}
                  <ArrowRight size={18} />
                </Link>

                {/* Delivery Note */}
                <div className="mt-4 p-3 rounded-lg bg-bg-hover text-xs text-text-secondary flex items-start gap-2">
                  <Clock size={16} className="text-primary-light flex-shrink-0 mt-0.5" />
                  <div>
                    <div>{t('pricing.freeDeliveryTitle')}：{t('pricing.freeDeliveryDescription')}</div>
                    <div className="mt-1 flex items-center gap-2">
                      <Mail size={14} className="text-primary-light" />
                      <span>{t('pricing.freeDeliveryDescription')}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )})}
          </div>

          {/* Refund Policy */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="hidden"
          >
            <h3 className="text-lg font-bold text-text-primary mb-4 text-center">
              {t('pricing.refundTitle')}
            </h3>
            <div className="grid grid-cols-3 gap-4 text-center">
              {refundPolicy.map((policy, idx) => (
                <div key={idx}>
                  <div className="text-primary-light font-bold">{policy.time}</div>
                  <div className="text-2xl font-bold text-text-primary">{policy.fee}</div>
                  <div className="text-xs text-text-muted">{policy.desc}</div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Payment Methods */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="hidden"
          >
            <p className="text-text-secondary text-sm">
              {t('pricing.payMethods')}
            </p>
          </motion.div>

          {/* Disclaimer */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="mt-12 p-4 bg-bg-card border border-border-primary rounded-xl text-center"
          >
            <p className="text-text-muted text-sm">
              {t('pricing.freeDisclaimer')}
            </p>
          </motion.div>
        </div>
      </div>
      
      <Footer />
    </main>
  )
}
