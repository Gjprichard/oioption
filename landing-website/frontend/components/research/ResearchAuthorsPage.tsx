import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import Link from '@/components/i18n/LocalizedLink'
import type { Locale } from '@/lib/locales/config'
import { getInsightBySlug } from '@/lib/insights'
import { getAllResearchAuthors, getResearchAuthorsUi } from '@/lib/research-authors'

export default function ResearchAuthorsPage({ locale }: { locale: Locale }) {
  const authors = getAllResearchAuthors(locale)
  const copy = getResearchAuthorsUi(locale)

  return (
    <main className="min-h-screen">
      <Header />

      <div className="relative overflow-hidden pt-24 pb-16">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
        </div>

        <div className="container-main relative z-10 max-w-6xl space-y-10">
          <header className="rounded-[2rem] border border-border-primary bg-gradient-to-br from-bg-card via-bg-primary/80 to-bg-card px-6 py-12 md:px-10">
            <div className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
              {copy.pageBadge}
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-[-0.03em] text-gradient md:text-5xl">{copy.pageTitle}</h1>
            <p className="mt-5 max-w-4xl text-lg leading-8 text-text-secondary">{copy.pageDescription}</p>
          </header>

          <section className="grid gap-6 lg:grid-cols-2">
            {authors.map((author) => (
              <article
                key={author.slug}
                className="rounded-[1.75rem] border border-border-primary bg-[linear-gradient(180deg,rgba(10,18,10,0.88),rgba(11,20,11,0.62))] p-7 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-xl"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-text-primary">{author.name}</h2>
                    <p className="mt-2 text-sm font-semibold uppercase tracking-[0.16em] text-primary-light">{author.role}</p>
                  </div>
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-lg font-bold text-primary-light">
                    {author.name
                      .split(' ')
                      .map((part) => part[0])
                      .join('')
                      .slice(0, 2)}
                  </div>
                </div>

                <p className="mt-5 text-text-secondary leading-8">{author.shortBio}</p>

                <div className="mt-6 flex flex-wrap gap-2">
                  {author.focusAreas.map((item) => (
                    <span key={item} className="rounded-full border border-border-secondary bg-bg-secondary/50 px-3 py-1.5 text-xs font-medium text-text-secondary">
                      {item}
                    </span>
                  ))}
                </div>

                {author.featuredSlugs.length ? (
                  <div className="mt-6 rounded-[1.25rem] border border-border-secondary bg-bg-secondary/40 p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-light">{copy.profileNotesTitle}</div>
                    <div className="mt-3 space-y-2">
                      {author.featuredSlugs.slice(0, 2).map((slug) => {
                        const article = getInsightBySlug(slug, locale)
                        if (!article) {
                          return null
                        }

                        return (
                          <Link key={slug} href={`/insights/${slug}`} className="block text-sm leading-7 text-text-secondary transition-colors hover:text-primary-light">
                            {article.title}
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                ) : null}

                <div className="mt-6">
                  <Link href={`/authors/${author.slug}`} className="text-sm font-semibold text-primary-light hover:text-primary">
                    {copy.profileBadge}
                  </Link>
                </div>
              </article>
            ))}
          </section>
        </div>
      </div>

      <Footer />
    </main>
  )
}
