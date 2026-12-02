'use client'

import { motion } from 'framer-motion'
import Image from 'next/image'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import Link from '@/components/i18n/LocalizedLink'
import { useI18n } from '@/lib/i18n'

export default function AboutPage() {
  const { messages } = useI18n()
  const about = messages.about

  return (
    <main className="min-h-screen">
      <Header />
      
      {/* Hero Section */}
      <section className="pt-32 pb-16">
        <div className="container-main">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-3xl mx-auto"
          >
            <div className="mb-6">
              <Image src="/logo.png" alt="OIOption" width={80} height={80} priority className="mx-auto" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-gradient mb-4">
              {about.title}
            </h1>
            <p className="text-xl text-text-secondary">
              {about.subtitle}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Origin Section */}
      <section className="section">
        <div className="container-main">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="card max-w-4xl mx-auto"
          >
            <h2 className="text-2xl font-bold text-text-primary mb-4 flex items-center gap-3">
              <span className="text-3xl">📜</span>
              {about.origin.title}
            </h2>
            <p className="text-text-secondary leading-relaxed text-lg">
              {about.origin.content}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Vision Section */}
      <section className="section">
        <div className="container-main">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="card max-w-4xl mx-auto"
          >
            <h2 className="text-2xl font-bold text-text-primary mb-4 flex items-center gap-3">
              <span className="text-3xl">🔭</span>
              {about.vision.title}
            </h2>
            <p className="text-text-secondary leading-relaxed text-lg mb-6">
              {about.vision.content}
            </p>
            <p className="text-text-secondary leading-relaxed text-lg mb-6">
              {about.vision.contentAddon}
            </p>
            <div className="grid md:grid-cols-3 gap-4">
              {about.vision.points.map((item, idx) => (
                <div 
                  key={idx}
                  className="p-5 rounded-xl bg-gradient-to-br from-blue-500/10 to-transparent border border-border-primary hover:border-blue-500/50 transition-colors"
                >
                  <span className="text-3xl mb-3 block">{item.icon}</span>
                  <h3 className="font-bold text-primary-light mb-2">{item.title}</h3>
                  <p className="text-sm text-text-secondary">{item.desc}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Philosophy Section */}
      <section className="section">
        <div className="container-main">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="card max-w-4xl mx-auto"
          >
            <h2 className="text-2xl font-bold text-text-primary mb-4 flex items-center gap-3">
              <span className="text-3xl">🏛️</span>
              {about.philosophy.title}
            </h2>
            <p className="text-text-secondary leading-relaxed mb-6">
              {about.philosophy.intro}
            </p>
            <div className="space-y-3">
              {about.philosophy.points.map((point, idx) => (
                <div 
                  key={idx}
                  className="flex items-start gap-3 p-4 rounded-lg bg-bg-secondary/50"
                >
                  <span className="text-primary-light font-bold">•</span>
                  <span className="text-text-secondary">{point}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Paoding Section */}
      <section className="section">
        <div className="container-main">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="card max-w-4xl mx-auto"
          >
            <h2 className="text-2xl font-bold text-text-primary mb-4 flex items-center gap-3">
              <span className="text-3xl">🔪</span>
              {about.paoding.title}
            </h2>
            <p className="text-text-secondary leading-relaxed mb-6">
              {about.paoding.intro}
            </p>
            <div className="grid md:grid-cols-3 gap-4">
              {about.paoding.points.map((item, idx) => (
                <div 
                  key={idx}
                  className="p-5 rounded-xl bg-gradient-to-br from-primary/10 to-transparent border border-border-primary"
                >
                  <h3 className="font-bold text-primary-light mb-2">{item.term}</h3>
                  <p className="text-sm text-text-secondary">{item.desc}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Principles Section */}
      <section className="section">
        <div className="container-main">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="card max-w-4xl mx-auto"
          >
            <h2 className="text-2xl font-bold text-text-primary mb-4 flex items-center gap-3">
              <span className="text-3xl">💡</span>
              {about.principles.title}
            </h2>
            <p className="text-text-secondary leading-relaxed mb-6">
              {about.principles.intro}
            </p>
            <div className="grid md:grid-cols-2 gap-4">
              {about.principles.items.map((item, idx) => (
                <div 
                  key={idx}
                  className="flex items-start gap-4 p-5 rounded-xl bg-bg-secondary/50 border border-border-secondary hover:border-primary/50 transition-colors"
                >
                  <span className="text-2xl">{item.icon}</span>
                  <div>
                    <h3 className="font-semibold text-text-primary mb-1">{item.title}</h3>
                    <p className="text-sm text-text-secondary">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Slogan Section */}
      <section className="section pb-20">
        <div className="container-main">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <div className="inline-block px-8 py-6 rounded-2xl bg-gradient-to-r from-primary/20 to-primary-light/20 border border-primary/30">
              <p className="text-2xl md:text-3xl font-bold text-gradient">
                {about.slogan}
              </p>
            </div>
            
            <div className="mt-8">
              <Link 
                href="/" 
                className="text-text-secondary hover:text-primary-light transition-colors"
              >
                {about.back}
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  )
}
