'use client'

import Link from '@/components/i18n/LocalizedLink'
import { useI18n } from '@/lib/i18n'

export default function TermsPage() {
  const { messages } = useI18n()
  const terms = messages.terms
  
  return (
    <main className="min-h-screen py-16 px-4">
      <div className="container-main max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gradient mb-4">{terms.title}</h1>
          <p className="text-text-secondary text-sm">{terms.lastUpdated}</p>
        </div>
        
        {/* Sections */}
        <div className="space-y-8">
          {terms.sections.map((section: any, sectionIdx: number) => (
            <div key={sectionIdx} className="card">
              <h2 className="text-xl font-semibold text-text-primary mb-4 pb-2 border-b border-dark-border">
                {section.title}
              </h2>
              <div className="space-y-3 text-text-secondary leading-relaxed">
                {section.content.map((paragraph: string, pIdx: number) => (
                  <p key={pIdx} className={paragraph.startsWith('(') ? 'pl-4' : ''}>
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
        
        {/* Back Link */}
        <div className="mt-8">
          <Link href="/" className="text-primary-light hover:text-primary transition-colors">
            {terms.back}
          </Link>
        </div>
      </div>
    </main>
  )
}
