import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import Link from '@/components/i18n/LocalizedLink'
import type { Locale } from '@/lib/locales/config'
import { getInsightBySlug } from '@/lib/insights'
import type { ResearchAuthorProfile } from '@/lib/research-authors'
import { getResearchAuthorsUi } from '@/lib/research-authors'
import { getTopicClustersForAuthor } from '@/lib/topic-clusters'

export default function ResearchAuthorProfilePage({
  locale,
  author,
}: {
  locale: Locale
  author: ResearchAuthorProfile
}) {
  const copy = getResearchAuthorsUi(locale)
  const coverageClusters = getTopicClustersForAuthor(author.slug, locale)

  return (
    <main className="min-h-screen">
      <Header />

      <div className="relative overflow-hidden pt-24 pb-16">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute bottom-10 -right-12 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />
        </div>

        <div className="container-main relative z-10 max-w-5xl space-y-8">
          <header className="rounded-[2rem] border border-border-primary bg-gradient-to-br from-bg-card via-bg-primary/80 to-bg-card px-6 py-12 md:px-10">
            <div className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
              {copy.profileBadge}
            </div>
            <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
              <div className="max-w-3xl">
                <h1 className="text-4xl font-bold tracking-[-0.03em] text-gradient md:text-5xl">{author.name}</h1>
                <p className="mt-3 text-sm font-semibold uppercase tracking-[0.16em] text-primary-light">{author.role}</p>
                <p className="mt-5 text-lg leading-8 text-text-secondary">{author.longBio}</p>
              </div>
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-3xl font-bold text-primary-light">
                {author.name
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)}
              </div>
            </div>
          </header>

          <section className="grid gap-6 md:grid-cols-2">
            <div className="rounded-[1.75rem] border border-border-primary bg-bg-card/80 p-7">
              <h2 className="text-2xl font-bold text-text-primary">{copy.focusAreasTitle}</h2>
              <ul className="mt-5 space-y-3 text-text-secondary">
                {author.focusAreas.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-1 text-primary-light">-</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[1.75rem] border border-border-primary bg-bg-card/80 p-7">
              <h2 className="text-2xl font-bold text-text-primary">{copy.credentialsTitle}</h2>
              <ul className="mt-5 space-y-3 text-text-secondary">
                {author.credentials.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-1 text-primary-light">-</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {coverageClusters.length ? (
            <section className="rounded-[1.75rem] border border-border-primary bg-bg-card/80 p-7">
              <h2 className="text-2xl font-bold text-text-primary">{copy.coverageTitle}</h2>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {coverageClusters.map((cluster) => (
                  <Link
                    key={cluster.path}
                    href={cluster.path}
                    className="rounded-[1.25rem] border border-border-secondary bg-bg-secondary/40 p-5 transition-colors hover:border-primary/50"
                  >
                    <h3 className="text-lg font-semibold text-text-primary">{cluster.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-text-secondary">{cluster.description}</p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {author.featuredSlugs.length ? (
            <section className="rounded-[1.75rem] border border-border-primary bg-bg-card/80 p-7">
              <h2 className="text-2xl font-bold text-text-primary">{copy.profileNotesTitle}</h2>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {author.featuredSlugs.map((slug) => {
                  const article = getInsightBySlug(slug, locale)
                  if (!article) {
                    return null
                  }

                  return (
                    <Link
                      key={slug}
                      href={`/insights/${slug}`}
                      className="rounded-[1.25rem] border border-border-secondary bg-bg-secondary/40 p-5 transition-colors hover:border-primary/50"
                    >
                      <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-light">{article.category}</div>
                      <h3 className="mt-3 text-lg font-semibold text-text-primary">{article.title}</h3>
                      <p className="mt-3 text-sm leading-7 text-text-secondary">{article.description}</p>
                    </Link>
                  )
                })}
              </div>
            </section>
          ) : null}

          <div>
            <Link href="/authors" className="text-sm font-semibold text-primary-light hover:text-primary">
              {copy.backToAuthors}
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  )
}
