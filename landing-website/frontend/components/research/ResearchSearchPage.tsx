import { ArrowRight, FileSearch, FileText, Layers3, UserRound } from 'lucide-react'
import Link from '@/components/i18n/LocalizedLink'
import Footer from '@/components/layout/Footer'
import Header from '@/components/layout/Header'
import { getResearchSearchCopy, getResearchSearchExamples, type ResearchSearchResults } from '@/lib/research-search'
import type { Locale } from '@/lib/locales/config'

export default function ResearchSearchPage({
  locale,
  searchPath,
  results,
}: {
  locale: Locale
  searchPath: string
  results: ResearchSearchResults
}) {
  const copy = getResearchSearchCopy(locale)
  const examples = getResearchSearchExamples(locale)

  return (
    <main className="min-h-screen">
      <Header />

      <div className="relative overflow-hidden pt-24 pb-16">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-6 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute bottom-16 right-0 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />
        </div>

        <div className="container-main relative z-10 max-w-6xl space-y-8">
          <section className="rounded-[2rem] border border-border-primary bg-gradient-to-br from-bg-card via-bg-primary/80 to-bg-card px-6 py-12 md:px-10">
            <div className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
              {copy.pageBadge}
            </div>
            <h1 className="mt-5 max-w-4xl text-4xl font-bold tracking-[-0.03em] text-gradient md:text-6xl">{copy.pageTitle}</h1>
            <p className="mt-5 max-w-4xl text-lg leading-8 text-text-secondary">{copy.pageDescription}</p>

            <form action={searchPath} method="get" className="mt-8 rounded-[1.5rem] border border-border-secondary bg-black/20 p-4 backdrop-blur-sm">
              <label htmlFor="research-search-input" className="block text-sm font-medium text-text-secondary">
                {copy.searchLabel}
              </label>
              <div className="mt-3 flex flex-col gap-3 md:flex-row">
                <input
                  id="research-search-input"
                  name="q"
                  defaultValue={results.query}
                  placeholder={copy.searchPlaceholder}
                  className="min-h-[54px] flex-1 rounded-xl border border-border-primary bg-bg-card px-4 text-text-primary outline-none transition-colors focus:border-primary"
                />
                <button type="submit" className="btn-primary min-h-[54px] px-8">
                  {copy.searchButton}
                </button>
              </div>
              <p className="mt-3 text-sm text-text-secondary">{copy.helperText}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="text-xs uppercase tracking-[0.18em] text-text-muted">{copy.exampleLabel}</span>
                {examples.map((example) => (
                  <Link
                    key={example}
                    href={`/search?q=${encodeURIComponent(example)}`}
                    className="rounded-full border border-border-secondary bg-bg-card/80 px-3 py-1.5 text-sm text-text-secondary transition-colors hover:border-primary/50 hover:text-primary-light"
                  >
                    {example}
                  </Link>
                ))}
              </div>
            </form>

            <div className="mt-6 flex items-center gap-3 text-sm text-text-secondary">
              <FileSearch size={16} className="text-primary-light" />
              <span>
                {results.hasQuery ? `${results.total} ${copy.resultsSummary}` : copy.latestState}
              </span>
            </div>
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.2fr,0.8fr]">
            <div className="space-y-6">
              <section className="rounded-[1.75rem] border border-border-primary bg-bg-card/80 p-7">
                <div className="flex items-center gap-3">
                  <FileText size={18} className="text-primary-light" />
                  <h2 className="text-2xl font-bold text-text-primary">{copy.articlesTitle}</h2>
                </div>
                <div className="mt-6 space-y-4">
                  {results.articles.length ? (
                    results.articles.map((article) => (
                      <Link
                        key={article.slug}
                        href={article.href}
                        className="block rounded-[1.25rem] border border-border-secondary bg-bg-secondary/40 p-5 transition-colors hover:border-primary/50"
                      >
                        <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.16em] text-text-muted">
                          <span>{article.publishedAt}</span>
                          <span>{article.author}</span>
                          <span>{article.category}</span>
                        </div>
                        <h3 className="mt-3 text-xl font-semibold text-text-primary">{article.title}</h3>
                        <p className="mt-3 text-sm leading-7 text-text-secondary">{article.description}</p>
                        <div className="mt-4 flex flex-wrap gap-2">
                          {article.topicTitles.slice(0, 3).map((topic) => (
                            <span
                              key={`${article.slug}-${topic}`}
                              className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs text-primary-light"
                            >
                              {topic}
                            </span>
                          ))}
                        </div>
                        <div className="mt-4 inline-flex items-center gap-2 text-sm text-primary-light">
                          <span>{copy.openResult}</span>
                          <ArrowRight size={15} />
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="rounded-[1.25rem] border border-dashed border-border-secondary bg-bg-secondary/20 p-6">
                      <h3 className="text-lg font-semibold text-text-primary">{copy.emptyTitle}</h3>
                      <p className="mt-3 text-sm leading-7 text-text-secondary">{copy.emptyDescription}</p>
                    </div>
                  )}
                </div>
              </section>
            </div>

            <div className="space-y-6">
              <section className="rounded-[1.75rem] border border-border-primary bg-bg-card/80 p-7">
                <div className="flex items-center gap-3">
                  <Layers3 size={18} className="text-primary-light" />
                  <h2 className="text-2xl font-bold text-text-primary">{copy.topicsTitle}</h2>
                </div>
                <div className="mt-6 grid gap-4">
                  {results.topics.map((topic) => (
                    <Link
                      key={topic.key}
                      href={topic.href}
                      className="rounded-[1.25rem] border border-border-secondary bg-bg-secondary/40 p-5 transition-colors hover:border-primary/50"
                    >
                      <h3 className="text-lg font-semibold text-text-primary">{topic.title}</h3>
                      <p className="mt-2 text-sm leading-7 text-text-secondary">{topic.description}</p>
                    </Link>
                  ))}
                </div>
              </section>

              <section className="rounded-[1.75rem] border border-border-primary bg-bg-card/80 p-7">
                <div className="flex items-center gap-3">
                  <UserRound size={18} className="text-primary-light" />
                  <h2 className="text-2xl font-bold text-text-primary">{copy.authorsTitle}</h2>
                </div>
                <div className="mt-6 grid gap-4">
                  {results.authors.map((author) => (
                    <Link
                      key={author.slug}
                      href={author.href}
                      className="rounded-[1.25rem] border border-border-secondary bg-bg-secondary/40 p-5 transition-colors hover:border-primary/50"
                    >
                      <h3 className="text-lg font-semibold text-text-primary">{author.name}</h3>
                      <div className="mt-2 text-sm text-primary-light">{author.role}</div>
                      <p className="mt-3 text-sm leading-7 text-text-secondary">{author.shortBio}</p>
                    </Link>
                  ))}
                </div>
              </section>
            </div>
          </section>
        </div>
      </div>

      <Footer />
    </main>
  )
}
