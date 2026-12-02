'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Calendar, ChevronDown, Clock } from 'lucide-react'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import Link from '@/components/i18n/LocalizedLink'
import { useI18n } from '@/lib/i18n'
import type { Locale } from '@/lib/locales/config'
import type { InsightArticle, InsightPillar } from '@/lib/insights'
import { getInsightArticlePillar, getInsightPillars, getInsightsUi, isInsightPillar } from '@/lib/insights'
import { getRuntimeInsights } from '@/lib/insights-api'
import { getFeaturedTopicClusters, getPrimaryTopicClusterForArticle } from '@/lib/topic-clusters'

const RECENT_ARTICLE_LIMIT = 10

function formatDate(localeTag: string, value: string) {
  return new Intl.DateTimeFormat(localeTag, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`))
}

function formatMonth(localeTag: string, value: string) {
  return new Intl.DateTimeFormat(localeTag, {
    year: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${value.slice(0, 7)}-01T00:00:00Z`))
}

function sortArticlesByDate(articles: InsightArticle[]) {
  return [...articles].sort((left, right) => right.publishedAt.localeCompare(left.publishedAt) || right.slug.localeCompare(left.slug))
}

function groupArticlesByMonth(articles: InsightArticle[], localeTag: string) {
  const groups = new Map<string, InsightArticle[]>()

  articles.forEach((article) => {
    const key = article.publishedAt.slice(0, 7)
    const current = groups.get(key) ?? []
    current.push(article)
    groups.set(key, current)
  })

  return Array.from(groups.entries()).map(([key, items]) => ({
    key,
    label: formatMonth(localeTag, `${key}-01`),
    articles: items,
  }))
}

function ArticleCard({
  article,
  locale,
  localeTag,
  readArticle,
}: {
  article: InsightArticle
  locale: Locale
  localeTag: string
  readArticle: string
}) {
  const primaryCluster = getPrimaryTopicClusterForArticle(article, locale)

  return (
    <article className="card">
      {primaryCluster ? (
        <Link
          href={primaryCluster.path}
          className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-light"
        >
          {primaryCluster.title}
        </Link>
      ) : null}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="max-w-3xl">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
            {article.category}
          </div>
          <h2 className="mt-3 text-2xl font-bold text-text-primary">
            <Link href={`/insights/${article.slug}`} className="hover:text-primary-light transition-colors">
              {article.title}
            </Link>
          </h2>
          <p className="mt-4 text-text-secondary leading-7">{article.description}</p>
        </div>
        <div className="min-w-[180px] rounded-2xl border border-border-secondary bg-bg-card p-4 text-sm text-text-secondary">
          <div className="flex items-center gap-2">
            <Calendar size={15} className="text-primary-light" />
            <span>{formatDate(localeTag, article.publishedAt)}</span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <Clock size={15} className="text-primary-light" />
            <span>{article.readTime}</span>
          </div>
          <div className="mt-4 text-text-primary">{article.author}</div>
        </div>
      </div>
      <div className="mt-6">
        <Link href={`/insights/${article.slug}`} className="text-sm font-semibold text-primary-light hover:text-primary">
          {readArticle}
        </Link>
      </div>
    </article>
  )
}

export default function InsightsPageContent({
  initialArticles,
  initialPillar,
}: {
  initialArticles: InsightArticle[]
  initialPillar?: InsightPillar
}) {
  const { locale, localeTag } = useI18n()
  const searchParams = useSearchParams()
  const copy = getInsightsUi(locale)
  const [articles, setArticles] = useState<InsightArticle[]>(initialArticles)
  const featuredClusters = getFeaturedTopicClusters(locale)
  const rawPillar = searchParams?.get('pillar')
  const selectedPillar = initialPillar ?? (isInsightPillar(rawPillar) ? rawPillar : 'daily_research')
  const pillarItems = getInsightPillars(locale)
  const selectedPillarItem = pillarItems.find((item) => item.key === selectedPillar)
  const { recentArticles, archiveGroups } = useMemo(() => {
    const filteredArticles = articles.filter((article) => getInsightArticlePillar(article) === selectedPillar)
    const sortedArticles = sortArticlesByDate(filteredArticles)
    const archivedArticles = sortedArticles.slice(RECENT_ARTICLE_LIMIT)

    return {
      recentArticles: sortedArticles.slice(0, RECENT_ARTICLE_LIMIT),
      archiveGroups: groupArticlesByMonth(archivedArticles, localeTag),
    }
  }, [articles, localeTag, selectedPillar])

  useEffect(() => {
    let cancelled = false

    void getRuntimeInsights(locale).then((items) => {
      if (!cancelled) {
        setArticles(items)
      }
    })

    return () => {
      cancelled = true
    }
  }, [locale])

  return (
    <main className="min-h-screen">
      <Header />

      <div className="relative overflow-hidden pt-24 pb-16">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-10 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute bottom-10 right-0 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />
        </div>

        <div className="container-main relative z-10 max-w-5xl space-y-12">
          <section className="relative overflow-hidden rounded-[2rem] border border-border-primary bg-gradient-to-br from-bg-card via-bg-primary/80 to-bg-card px-6 py-14 text-center md:px-10">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(76,175,80,0.15),transparent_55%)]" />
            <div className="relative">
              <div className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
                {copy.pageBadge}
              </div>
              <h1 className="mt-6 text-4xl md:text-5xl font-bold text-gradient">{copy.pageTitle}</h1>
              <p className="mx-auto mt-4 max-w-3xl text-lg leading-8 text-text-secondary">{copy.pageDescription}</p>
            </div>
          </section>

          <section className="grid gap-6">
            <div className="grid gap-4 md:grid-cols-3">
              {pillarItems.map((pillar) => {
                const isActive = selectedPillar === pillar.key
                return (
                  <Link
                    key={pillar.key}
                    href={pillar.href}
                    className={`rounded-[1.5rem] border p-5 transition-colors ${
                      isActive
                        ? 'border-primary/50 bg-primary/10'
                        : 'border-border-secondary bg-bg-card/70 hover:border-primary/40'
                    }`}
                  >
                    <div className="text-lg font-semibold text-text-primary">{pillar.title}</div>
                    <p className="mt-3 text-sm leading-7 text-text-secondary">{pillar.description}</p>
                  </Link>
                )
              })}
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {featuredClusters.map((cluster) => (
                <Link
                  key={cluster.path}
                  href={cluster.path}
                  className="rounded-[1.5rem] border border-border-secondary bg-bg-card/80 p-5 transition-colors hover:border-primary/50"
                >
                  <div className="text-lg font-semibold text-text-primary">{cluster.title}</div>
                  <p className="mt-3 text-sm leading-7 text-text-secondary">{cluster.description}</p>
                </Link>
              ))}
            </div>

            <div className="rounded-[1.75rem] border border-border-secondary bg-bg-card/60 p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-text-primary">
                    {selectedPillarItem?.title ?? copy.recentArticlesTitle}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-text-secondary">
                    {selectedPillarItem?.description ?? copy.recentArticlesDescription}
                  </p>
                </div>
                <div className="inline-flex w-fit rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary-light">
                  {recentArticles.length} {copy.articlesCountLabel}
                </div>
              </div>
            </div>

            {recentArticles.map((article) => (
              <ArticleCard
                key={article.slug}
                article={article}
                locale={locale}
                localeTag={localeTag}
                readArticle={copy.readArticle}
              />
            ))}

            {!recentArticles.length && !archiveGroups.length ? (
              <div className="rounded-[1.75rem] border border-border-secondary bg-bg-card/60 p-8 text-center text-text-secondary">
                {locale === 'zh' ? '暂无文章。' : 'No articles yet.'}
              </div>
            ) : null}

            {archiveGroups.length ? (
              <section className="grid gap-4 pt-4">
                <div className="rounded-[1.75rem] border border-border-secondary bg-bg-card/60 p-5">
                  <h2 className="text-2xl font-bold text-text-primary">{copy.archiveTitle}</h2>
                  <p className="mt-2 text-sm leading-6 text-text-secondary">{copy.archiveDescription}</p>
                </div>

                {archiveGroups.map((group) => (
                  <details key={group.key} className="group rounded-[1.5rem] border border-border-secondary bg-bg-card/70">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4">
                      <div className="flex items-center gap-3">
                        <Calendar size={17} className="text-primary-light" />
                        <span className="font-semibold text-text-primary">{group.label}</span>
                      </div>
                      <span className="rounded-full border border-border-secondary px-3 py-1 text-xs text-text-secondary">
                        {group.articles.length} {copy.articlesCountLabel}
                      </span>
                      <ChevronDown size={17} className="text-text-muted transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="grid gap-4 border-t border-border-secondary p-4">
                      {group.articles.map((article) => (
                        <ArticleCard
                          key={article.slug}
                          article={article}
                          locale={locale}
                          localeTag={localeTag}
                          readArticle={copy.readArticle}
                        />
                      ))}
                    </div>
                  </details>
                ))}
              </section>
            ) : null}
          </section>
        </div>
      </div>

      <Footer />
    </main>
  )
}
