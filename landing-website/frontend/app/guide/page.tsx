'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import { getBlockTradingCopy } from '@/lib/block-trading'
import { safeJsonLd } from '@/lib/seo'
import { 
  Rocket, 
  Settings, 
  HelpCircle,
  ChevronDown,
  ChevronRight,
  CheckCircle
} from 'lucide-react'
import { useI18n } from '@/lib/i18n'

const sections = [
  { id: 'quickstart', icon: Rocket },
  { id: 'operations', icon: Settings },
  { id: 'faq', icon: HelpCircle },
]

export default function GuidePage() {
  const { t, messages, locale } = useI18n()
  const quickStart = messages.guide.quickStart ?? []
  const operations = messages.guide.operations ?? []
  const generalFaqs = messages.guide.faqs ?? []
  const blockTradingCopy = getBlockTradingCopy(locale)
  const institutionalFaqs = blockTradingCopy.faq ?? []
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      ...generalFaqs.map((faq: any) => ({
        '@type': 'Question',
        name: faq.q ?? faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.a ?? faq.answer,
        },
      })),
      ...institutionalFaqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.a,
        },
      })),
    ].filter((item) => item.name && item.acceptedAnswer.text),
  }
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null)

  return (
    <main className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }}
      />
      <Header />
      
      <div className="pt-24 pb-16">
        <div className="container-main">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-gradient mb-4">
              {t('guide.title')}
            </h1>
            <p className="text-lg text-text-secondary max-w-2xl mx-auto">
              {t('guide.subtitle')}
            </p>
          </motion.div>

          {/* Navigation */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-wrap justify-center gap-4 mb-12"
          >
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="flex items-center gap-2 px-4 py-2 bg-bg-card border border-border-primary rounded-lg text-text-secondary hover:text-primary-light hover:border-primary transition-all"
              >
                <section.icon size={18} />
                {t(`guide.nav.${section.id}`)}
              </a>
            ))}
          </motion.div>

          {/* Quick Start Section */}
          <motion.section
            id="quickstart"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-16 scroll-mt-24"
          >
            <div className="flex items-center gap-3 mb-8">
              <Rocket className="text-primary-light" size={28} />
              <h2 className="text-2xl font-bold text-text-primary">{t('guide.nav.quickstart')}</h2>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {messages.guide.quickStart.map((item: any, index: number) => (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="card relative"
                >
                  {/* Step Number */}
                  <div className="absolute -top-4 left-6 w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-bold">
                    {index + 1}
                  </div>
                  
                  <div className="pt-4">
                    <h3 className="text-lg font-bold text-text-primary mb-2">
                      {item.title}
                    </h3>
                    <p className="text-text-secondary text-sm">
                      {item.desc}
                    </p>
                  </div>

                  {/* Arrow (except last) */}
                  {index < quickStart.length - 1 && (
                    <ChevronRight className="hidden md:block absolute -right-5 top-1/2 -translate-y-1/2 text-primary-light" size={24} />
                  )}
                </motion.div>
              ))}
            </div>
          </motion.section>

          {/* Operations Section */}
          <motion.section
            id="operations"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-16 scroll-mt-24"
          >
            <div className="flex items-center gap-3 mb-8">
              <Settings className="text-primary-light" size={28} />
              <h2 className="text-2xl font-bold text-text-primary">{t('guide.nav.operations')}</h2>
            </div>

            <div className="card overflow-hidden">
              <table className="w-full">
                <thead className="bg-bg-hover">
                  <tr>
                    <th className="text-left p-4 text-text-primary font-semibold">{t('guide.nav.operations')}</th>
                    <th className="text-left p-4 text-text-primary font-semibold">Steps</th>
                  </tr>
                </thead>
                <tbody>
                  {messages.guide.operations.map((op: any, index: number) => (
                    <tr key={index} className="border-t border-border-secondary hover:bg-bg-hover transition-colors">
                      <td className="p-4 text-text-primary font-medium">{op.action}</td>
                      <td className="p-4 text-text-secondary">
                        <code className="text-primary-light">{op.steps}</code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.section>

          {/* FAQ Section */}
          <motion.section
            id="faq"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="scroll-mt-24"
          >
            <div className="flex flex-col gap-2 mb-8">
              <div className="flex items-center gap-3">
                <HelpCircle className="text-primary-light" size={28} />
                <h2 className="text-2xl font-bold text-text-primary">
                  {t('guide.faqTitle')}
                </h2>
              </div>
              <p className="text-text-secondary text-sm ml-11">
                {t('guide.faqSubtitle')}
              </p>
            </div>

            <div className="space-y-3">
              {generalFaqs.map((faq: any, index: number) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.05 }}
                  className="card p-0 overflow-hidden"
                >
                  <button
                    onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                    className="w-full flex items-center justify-between p-5 text-left hover:bg-bg-hover transition-colors"
                  >
                    {/*
                      q/a are stored in locale messages; keep backward fallback
                      to question/answer in case of future schema changes.
                    */}
                    {(() => {
                      const question = faq.q ?? faq.question
                      const answer = faq.a ?? faq.answer
                      return (
                    <span className="font-medium text-text-primary pr-4">
                      Q: {question}
                    </span>
                      )
                    })()}
                    <ChevronDown
                      size={20}
                      className={`text-primary-light transition-transform flex-shrink-0 ${
                        expandedFaq === index ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  
                  <AnimatePresence>
                    {expandedFaq === index && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        {(() => {
                          const answer = faq.a ?? faq.answer
                          return (
                            <div className="p-5 pt-0 text-text-secondary leading-relaxed border-t border-border-secondary">
                              A: {answer}
                            </div>
                          )
                        })()}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </div>

            {institutionalFaqs.length ? (
              <div className="mt-10">
                <div className="mb-5 flex items-center gap-3">
                  <CheckCircle size={18} className="text-primary-light" />
                  <h3 className="text-lg font-semibold text-text-primary">
                    {blockTradingCopy.hero.title}
                  </h3>
                </div>

                <div className="space-y-3">
                  {institutionalFaqs.map((faq, offset) => {
                    const index = generalFaqs.length + offset
                    return (
                      <motion.div
                        key={`${faq.q}-${offset}`}
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: offset * 0.05 }}
                        className="card p-0 overflow-hidden"
                      >
                        <button
                          onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                          className="w-full flex items-center justify-between p-5 text-left hover:bg-bg-hover transition-colors"
                        >
                          <span className="font-medium text-text-primary pr-4">
                            Q: {faq.q}
                          </span>
                          <ChevronDown
                            size={20}
                            className={`text-primary-light transition-transform flex-shrink-0 ${
                              expandedFaq === index ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        <AnimatePresence>
                          {expandedFaq === index ? (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden"
                            >
                              <div className="p-5 pt-0 text-text-secondary leading-relaxed border-t border-border-secondary">
                                A: {faq.a}
                              </div>
                            </motion.div>
                          ) : null}
                        </AnimatePresence>
                      </motion.div>
                    )
                  })}
                </div>
              </div>
            ) : null}
          </motion.section>
        </div>
      </div>
      
      <Footer />
    </main>
  )
}
