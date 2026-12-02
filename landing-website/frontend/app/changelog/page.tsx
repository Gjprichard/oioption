'use client'

import { motion } from 'framer-motion'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import { useI18n } from '@/lib/i18n'
import { getLocalizedChangelog } from '@/lib/changelog-copy'
import { 
  Sparkles, 
  Zap, 
  Bug,
  Calendar,
  Tag
} from 'lucide-react'

const changeTypeConfig = {
  feature: { 
    icon: Sparkles, 
    color: 'text-call',
    bg: 'bg-call/10',
    border: 'border-call/30'
  },
  improve: { 
    icon: Zap, 
    color: 'text-info',
    bg: 'bg-info/10',
    border: 'border-info/30'
  },
  fix: { 
    icon: Bug, 
    color: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/30'
  },
}

export default function ChangelogPage() {
  const { locale, messages } = useI18n()
  const localized = getLocalizedChangelog(locale)
  const baseChangelog = (messages as any).changelog
  const changelog = {
    ...baseChangelog,
    ...localized,
    versions: [
      localized.currentVersion,
      ...(baseChangelog?.versions ?? []).filter(
        (version: { version?: string }) => version.version !== localized.currentVersion.version,
      ),
    ],
  }

  return (
    <main className="min-h-screen">
      <Header />
      
      <div className="pt-24 pb-16">
        <div className="container-main max-w-4xl">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-gradient mb-4">
              {changelog.title}
            </h1>
            <p className="text-lg text-text-secondary max-w-2xl mx-auto">
              {changelog.subtitle}
            </p>
          </motion.div>

          {/* Legend */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-wrap justify-center gap-4 mb-12"
          >
            {Object.entries(changeTypeConfig).map(([type, config]) => (
              <div key={type} className="flex items-center gap-2">
                <config.icon size={16} className={config.color} />
                <span className="text-text-secondary text-sm">
                  {changelog.changeTypes[type]}
                </span>
              </div>
            ))}
          </motion.div>

          {/* Version Timeline */}
          <div className="relative">
            {/* Timeline Line */}
            <div className="absolute left-6 md:left-8 top-0 bottom-0 w-px bg-gradient-to-b from-primary via-primary/50 to-transparent" />

            {/* Versions */}
            <div className="space-y-8">
              {changelog.versions.map((version: any, vIdx: number) => (
                <motion.div
                  key={version.version}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: vIdx * 0.1 }}
                  className="relative pl-16 md:pl-20"
                >
                  {/* Timeline Dot */}
                  <div className="absolute left-4 md:left-6 top-2 w-4 h-4 rounded-full bg-primary border-4 border-bg-primary" />

                  {/* Version Card */}
                  <div className="card">
                    {/* Version Header */}
                    <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4">
                      <div className="flex items-center gap-3">
                        <h2 className="text-2xl font-bold text-gradient">{version.version}</h2>
                        <span className="px-3 py-1 text-xs font-medium rounded-full bg-primary/20 text-primary-light border border-primary/30">
                          {version.tag}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-text-muted text-sm md:ml-auto">
                        <Calendar size={14} />
                        {version.date}
                      </div>
                    </div>

                    {/* Changes */}
                    <div className="space-y-3">
                      {version.changes.map((change: any, cIdx: number) => {
                        const config = changeTypeConfig[change.type as keyof typeof changeTypeConfig]
                        return (
                          <div 
                            key={cIdx} 
                            className={`flex items-start gap-3 p-3 rounded-lg ${config.bg} border ${config.border}`}
                          >
                            <config.icon size={18} className={`${config.color} flex-shrink-0 mt-0.5`} />
                            <div className="flex-1">
                              <span className={`text-xs font-medium ${config.color} uppercase tracking-wide`}>
                                {changelog.changeTypes[change.type]}
                              </span>
                              <p className="text-text-primary text-sm mt-1">{change.text}</p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* End of Timeline */}
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="relative pl-16 md:pl-20 pt-8"
            >
              <div className="absolute left-4 md:left-6 top-8 w-4 h-4 rounded-full bg-bg-card border-2 border-border-primary" />
              <p className="text-text-muted text-sm italic">{changelog.more}</p>
            </motion.div>
          </div>
        </div>
      </div>
      
      <Footer />
    </main>
  )
}
