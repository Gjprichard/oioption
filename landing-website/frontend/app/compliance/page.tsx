'use client'

import Link from '@/components/i18n/LocalizedLink'
import { useI18n } from '@/lib/i18n'

export default function CompliancePage() {
  const { messages } = useI18n()
  const compliance = messages.compliance
  
  return (
    <main className="min-h-screen py-16 px-4">
      <div className="container-main max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gradient mb-4">{compliance.title}</h1>
          <p className="text-text-secondary text-sm mb-4">{compliance.lastUpdated}</p>
          <p className="text-text-secondary leading-relaxed">{compliance.intro}</p>
        </div>
        
        {/* Sections */}
        <div className="space-y-8">
          {compliance.sections.map((section: any, sectionIdx: number) => (
            <div key={sectionIdx} className="card">
              {/* Section Header */}
              <h2 className="text-xl font-semibold text-text-primary mb-6 pb-3 border-b border-dark-border">
                {section.title}
              </h2>
              
              {/* Section Content */}
              <div className="space-y-6">
                {section.content.map((subsection: any, subIdx: number) => (
                  <div key={subIdx}>
                    <h3 className="text-lg font-medium text-primary-light mb-3">
                      {subsection.subtitle}
                    </h3>
                    <ul className="space-y-2 text-text-secondary">
                      {subsection.items.map((item: string, itemIdx: number) => (
                        <li key={itemIdx} className="flex items-start gap-2">
                          <span className="text-primary mt-1.5 flex-shrink-0">•</span>
                          <span className="leading-relaxed">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        
        {/* Disclaimer */}
        <div className="mt-8 card bg-dark-hover border-yellow-500/30">
          <h3 className="text-lg font-semibold text-yellow-400 mb-3">
            {compliance.disclaimer.title}
          </h3>
          <p className="text-text-secondary leading-relaxed">
            {compliance.disclaimer.content}
          </p>
        </div>
        
        {/* Contact */}
        <div className="mt-8 card">
          <h3 className="text-lg font-semibold text-text-primary mb-3">
            {compliance.contact.title}
          </h3>
          <div className="space-y-2 text-text-secondary">
            <p>
              <span className="text-text-primary">Compliance: </span>
              <a href={`mailto:${compliance.contact.email}`} className="text-primary-light hover:text-primary">
                {compliance.contact.email}
              </a>
            </p>
            <p>
              <span className="text-text-primary">General: </span>
              <a href={`mailto:${compliance.contact.general}`} className="text-primary-light hover:text-primary">
                {compliance.contact.general}
              </a>
            </p>
          </div>
        </div>
        
        {/* Back Link */}
        <div className="mt-8">
          <Link href="/" className="text-primary-light hover:text-primary transition-colors">
            {compliance.back}
          </Link>
        </div>
      </div>
    </main>
  )
}
