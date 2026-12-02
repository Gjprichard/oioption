'use client'

import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Calendar, Clock } from 'lucide-react'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import Link from '@/components/i18n/LocalizedLink'
import { useI18n } from '@/lib/i18n'
import type { InsightArticle } from '@/lib/insights'
import { getInsightsUi } from '@/lib/insights'
import {
  createRuntimeArticleComment,
  getRuntimeArticleComments,
  getRuntimeInsightBySlug,
  type ArticleComment,
} from '@/lib/insights-api'
import { getResearchAuthorProfilePath } from '@/lib/research-authors'
import { getPrimaryTopicClusterForArticle, getTopicClustersForArticle } from '@/lib/topic-clusters'

function formatDate(localeTag: string, value?: string | null) {
  if (!value) {
    return null
  }

  const normalized = value.slice(0, 10)
  return new Intl.DateTimeFormat(localeTag, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${normalized}T00:00:00Z`))
}

function createAnchorId(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function MetaRow({
  label,
  value,
}: {
  label: string
  value: ReactNode
}) {
  return (
    <div className="border-t border-border-secondary pt-4 first:border-t-0 first:pt-0">
      <dt className="text-[11px] font-semibold uppercase tracking-[0.18em] text-text-muted">{label}</dt>
      <dd className="mt-2 text-sm font-medium text-text-primary">{value}</dd>
    </div>
  )
}

export default function InsightArticleContent({
  slug,
  initialArticle,
}: {
  slug: string
  initialArticle: InsightArticle
}) {
  const { locale, localeTag } = useI18n()
  const copy = getInsightsUi(locale)
  const [article, setArticle] = useState<InsightArticle | null>(initialArticle)
  const [comments, setComments] = useState<ArticleComment[]>([])
  const [commentName, setCommentName] = useState('')
  const [commentEmail, setCommentEmail] = useState('')
  const [commentWebsite, setCommentWebsite] = useState('')
  const [commentBody, setCommentBody] = useState('')
  const [commentError, setCommentError] = useState('')
  const [commentSuccess, setCommentSuccess] = useState('')
  const [isSubmittingComment, setIsSubmittingComment] = useState(false)

  useEffect(() => {
    let cancelled = false

    void getRuntimeInsightBySlug(slug, locale).then((item) => {
      if (!cancelled && item) {
        setArticle(item)
      }
    })

    return () => {
      cancelled = true
    }
  }, [locale, slug])

  useEffect(() => {
    let cancelled = false

    if (!article?.commentsEnabled) {
      setComments([])
      return () => {
        cancelled = true
      }
    }

    void getRuntimeArticleComments(article.slug, locale).then((items) => {
      if (!cancelled) {
        setComments(items)
      }
    })

    return () => {
      cancelled = true
    }
  }, [article?.commentsEnabled, article?.slug, locale])

  if (!article) {
    return null
  }

  const publishedAt = formatDate(localeTag, article.publishedAt)
  const updatedAt = formatDate(localeTag, article.updatedAt)
  const disclaimerTitle = article.disclaimerTitle ?? copy.disclosureFallbackTitle
  const authorProfilePath = article.authorSlug ? getResearchAuthorProfilePath(article.authorSlug, locale) : null
  const topicClusters = getTopicClustersForArticle(article, locale)
  const primaryTopic = getPrimaryTopicClusterForArticle(article, locale)
  const topicLabel = locale === 'zh' ? '主题入口' : 'Topic Hub'
  const topicSectionTitle = locale === 'zh' ? '沿主题继续阅读' : 'Continue by topic'
  const introId = 'executive-summary'
  const takeawayId = createAnchorId(article.takeawayTitle || copy.takeawaysLabel)
  const disclaimerId = article.disclaimer?.length ? createAnchorId(disclaimerTitle) : null
  const sectionIds = article.sections.map((section, index) => createAnchorId(`${index + 1}-${section.heading}`))
  const outlineItems = [
    { id: introId, label: copy.introLabel },
    ...article.sections.map((section, index) => ({ id: sectionIds[index], label: section.heading })),
    { id: takeawayId, label: article.takeawayTitle || copy.takeawaysLabel },
    ...(disclaimerId ? [{ id: disclaimerId, label: disclaimerTitle }] : []),
  ]
  const commentCopy = locale === 'zh'
    ? {
        title: '评论',
        subtitle: '留下你对这篇文章的观点。',
        name: '昵称',
        email: '邮箱（可选）',
        body: '评论内容',
        submit: '提交评论',
        submitting: '提交中...',
        empty: '还没有评论。',
        error: '评论提交失败，请稍后再试。',
        success: '评论已提交。',
      }
    : {
        title: 'Comments',
        subtitle: 'Leave your view on this article.',
        name: 'Name',
        email: 'Email (optional)',
        body: 'Comment',
        submit: 'Post comment',
        submitting: 'Posting...',
        empty: 'No comments yet.',
        error: 'Comment submission failed. Please try again later.',
        success: 'Comment submitted.',
      }

  const submitComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!commentName.trim() || !commentBody.trim()) {
      setCommentError(commentCopy.error)
      return
    }

    setIsSubmittingComment(true)
    setCommentError('')
    setCommentSuccess('')
    const created = await createRuntimeArticleComment(article.slug, locale, {
      authorName: commentName.trim(),
      email: commentEmail.trim() || undefined,
      body: commentBody.trim(),
      website: commentWebsite.trim() || undefined,
    })
    setIsSubmittingComment(false)

    if (!created) {
      setCommentError(commentCopy.error)
      return
    }

    setCommentBody('')
    setCommentWebsite('')
    setCommentSuccess(commentCopy.success)
  }

  return (
    <main className="min-h-screen">
      <Header />

      <div className="relative overflow-hidden pt-24 pb-16">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute bottom-10 -right-12 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />
        </div>

        <article className="container-main relative z-10 max-w-6xl space-y-10">
          <header className="relative overflow-hidden rounded-[2rem] border border-border-primary bg-gradient-to-br from-bg-card via-bg-primary/80 to-bg-card px-6 py-12 md:px-10">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(76,175,80,0.15),transparent_55%)]" />
            <div className="relative">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
                  {article.heroEyebrow}
                </span>
                <span className="inline-flex rounded-full border border-border-secondary bg-black/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-text-secondary">
                  {article.category}
                </span>
              </div>
              <h1 className="mt-4 text-4xl md:text-5xl font-bold tracking-[-0.03em] text-gradient">{article.title}</h1>
              <p className="mt-5 max-w-3xl text-lg leading-8 text-text-secondary">{article.description}</p>
              <div className="mt-8 flex flex-wrap gap-4 text-sm text-text-secondary">
                <div className="flex items-center gap-2">
                  <Calendar size={15} className="text-primary-light" />
                  <span>{publishedAt}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock size={15} className="text-primary-light" />
                  <span>{article.readTime}</span>
                </div>
                {authorProfilePath ? (
                  <Link href={authorProfilePath} className="text-text-primary transition-colors hover:text-primary-light">
                    {article.author}
                  </Link>
                ) : (
                  <div className="text-text-primary">{article.author}</div>
                )}
                {article.reportType ? <div className="text-primary-light">{article.reportType}</div> : null}
              </div>

              <div className="mt-10 grid gap-6 xl:grid-cols-[minmax(0,1fr),320px]">
                <section className="rounded-[1.75rem] border border-border-primary bg-[linear-gradient(180deg,rgba(11,24,11,0.82),rgba(11,20,11,0.55))] p-6 shadow-[0_24px_70px_rgba(0,0,0,0.24)] backdrop-blur-xl">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-light">
                    {copy.introLabel}
                  </div>
                  <div className="mt-5 space-y-4 text-base leading-8 text-text-secondary">
                    {article.intro.slice(0, 2).map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                </section>

                <section className="rounded-[1.75rem] border border-border-secondary bg-[linear-gradient(180deg,rgba(12,22,12,0.88),rgba(9,15,9,0.62))] p-6 backdrop-blur-xl">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-light">
                    {copy.articleDossierTitle}
                  </div>
                  <dl className="mt-5 space-y-4">
                    <MetaRow label={copy.publishedLabel} value={publishedAt} />
                    {updatedAt ? <MetaRow label={copy.updatedLabel} value={updatedAt} /> : null}
                    <MetaRow
                      label={copy.authorLabel}
                      value={
                        authorProfilePath ? (
                          <Link href={authorProfilePath} className="transition-colors hover:text-primary-light">
                            {article.author}
                          </Link>
                        ) : (
                          article.author
                        )
                      }
                    />
                    {primaryTopic ? (
                      <MetaRow
                        label={topicLabel}
                        value={
                          <Link href={primaryTopic.path} className="transition-colors hover:text-primary-light">
                            {primaryTopic.title}
                          </Link>
                        }
                      />
                    ) : null}
                    <MetaRow label={copy.readTimeLabel} value={article.readTime} />
                    {article.reportType ? <MetaRow label={copy.reportTypeLabel} value={article.reportType} /> : null}
                    {article.marketStance ? (
                      <MetaRow
                        label={locale === 'zh' ? '市场判断' : 'Market stance'}
                        value={`${article.marketStance}${article.stanceConfidence != null ? ` (${article.stanceConfidence}%)` : ''}`}
                      />
                    ) : null}
                  </dl>
                </section>
              </div>
            </div>
          </header>

          <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr),280px]">
            <div className="space-y-8">
              <section
                id={introId}
                className="rounded-[1.75rem] border border-border-primary bg-[linear-gradient(180deg,rgba(10,18,10,0.88),rgba(11,20,11,0.62))] p-7 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-xl"
              >
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-light">
                  {copy.introLabel}
                </div>
                <div className="mt-5 space-y-5 text-text-secondary leading-8">
                  {article.intro.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>

              {article.charts?.length ? (
                <section className="rounded-[1.75rem] border border-border-primary bg-[linear-gradient(180deg,rgba(8,16,10,0.92),rgba(10,18,10,0.68))] p-7 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-xl">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-light">
                    {locale === 'zh' ? '图表快照' : 'Chart Snapshot'}
                  </div>
                  <div className="mt-6 space-y-6">
                    {article.charts.map((chart) => (
                      <figure key={chart.imageUrl} className="overflow-hidden rounded-[1.5rem] border border-border-secondary bg-black/20">
                        <img src={chart.imageUrl} alt={chart.alt} className="w-full bg-[#06100b]" loading="lazy" />
                        <figcaption className="border-t border-border-secondary p-5">
                          <div className="text-lg font-semibold text-text-primary">{chart.title}</div>
                          <p className="mt-2 text-sm leading-7 text-text-secondary">{chart.description}</p>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </section>
              ) : null}

              {article.sections.map((section, index) => (
                <section
                  key={section.heading}
                  id={sectionIds[index]}
                  className="relative overflow-hidden rounded-[1.75rem] border border-border-primary bg-[linear-gradient(180deg,rgba(10,18,10,0.88),rgba(11,20,11,0.62))] p-7 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-xl"
                >
                  <div className="absolute right-6 top-6 text-5xl font-bold tracking-[-0.05em] text-primary/10">
                    {String(index + 1).padStart(2, '0')}
                  </div>
                  <div className="relative">
                    <h2 className="max-w-3xl text-2xl font-bold text-text-primary">{section.heading}</h2>
                    <div className="mt-5 space-y-4 text-text-secondary leading-8">
                      {section.paragraphs.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
                    </div>
                    {section.bullets?.length ? (
                      <ul className="mt-6 space-y-3 text-text-secondary">
                        {section.bullets.map((bullet) => (
                          <li key={bullet} className="flex items-start gap-3">
                            <span className="mt-1 text-primary-light">-</span>
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </section>
              ))}

              <section
                id={takeawayId}
                className="rounded-[1.75rem] border border-primary/30 bg-[linear-gradient(135deg,rgba(76,175,80,0.12),rgba(255,255,255,0.02))] p-7 shadow-[0_18px_50px_rgba(0,0,0,0.18)] backdrop-blur-xl"
              >
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-light">
                  {copy.takeawaysLabel}
                </div>
                <h2 className="mt-3 text-2xl font-bold text-text-primary">{article.takeawayTitle}</h2>
                <ul className="mt-5 space-y-3 text-text-secondary">
                  {article.takeaways.map((takeaway) => (
                    <li key={takeaway} className="flex items-start gap-3">
                      <span className="mt-1 text-primary-light">-</span>
                      <span>{takeaway}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {article.disclaimer?.length ? (
                <section
                  id={disclaimerId ?? undefined}
                  className="rounded-[1.75rem] border border-amber-500/25 bg-[linear-gradient(135deg,rgba(255,193,7,0.08),rgba(255,255,255,0.02))] p-7 shadow-[0_18px_50px_rgba(0,0,0,0.18)] backdrop-blur-xl"
                >
                  <h2 className="text-2xl font-bold text-text-primary">{disclaimerTitle}</h2>
                  <div className="mt-5 space-y-4 text-text-secondary leading-8">
                    {article.disclaimer.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                </section>
              ) : null}

              {topicClusters.length ? (
                <section className="rounded-[1.75rem] border border-border-primary bg-[linear-gradient(180deg,rgba(10,18,10,0.88),rgba(11,20,11,0.62))] p-7 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-xl">
                  <h2 className="text-2xl font-bold text-text-primary">{topicSectionTitle}</h2>
                  <div className="mt-6 grid gap-4 md:grid-cols-2">
                    {topicClusters.map((cluster) => (
                      <Link
                        key={cluster.path}
                        href={cluster.path}
                        className="rounded-2xl border border-border-secondary bg-black/10 p-5 transition-colors hover:border-primary/50"
                      >
                        <div className="text-lg font-semibold text-text-primary">{cluster.title}</div>
                        <div className="mt-3 text-sm leading-7 text-text-secondary">{cluster.description}</div>
                        <div className="mt-4 text-sm text-primary-light">{copy.openPage}</div>
                      </Link>
                    ))}
                  </div>
                </section>
              ) : null}

              {article.commentsEnabled ? (
                <section className="rounded-[1.75rem] border border-border-primary bg-[linear-gradient(180deg,rgba(10,18,10,0.88),rgba(11,20,11,0.62))] p-7 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-xl">
                  <h2 className="text-2xl font-bold text-text-primary">{commentCopy.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-text-secondary">{commentCopy.subtitle}</p>

                  <form onSubmit={submitComment} className="mt-6 grid gap-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <input
                        value={commentName}
                        onChange={(event) => setCommentName(event.target.value)}
                        maxLength={80}
                        required
                        placeholder={commentCopy.name}
                        className="rounded-2xl border border-border-secondary bg-black/20 px-4 py-3 text-sm text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-primary/60"
                      />
                      <input
                        value={commentEmail}
                        onChange={(event) => setCommentEmail(event.target.value)}
                        type="email"
                        maxLength={255}
                        placeholder={commentCopy.email}
                        className="rounded-2xl border border-border-secondary bg-black/20 px-4 py-3 text-sm text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-primary/60"
                      />
                      <input
                        value={commentWebsite}
                        onChange={(event) => setCommentWebsite(event.target.value)}
                        tabIndex={-1}
                        autoComplete="off"
                        className="hidden"
                      />
                    </div>
                    <textarea
                      value={commentBody}
                      onChange={(event) => setCommentBody(event.target.value)}
                      maxLength={2000}
                      required
                      rows={5}
                      placeholder={commentCopy.body}
                      className="resize-none rounded-2xl border border-border-secondary bg-black/20 px-4 py-3 text-sm leading-7 text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-primary/60"
                    />
                    {commentError ? <div className="text-sm text-red-300">{commentError}</div> : null}
                    {commentSuccess ? <div className="text-sm text-primary-light">{commentSuccess}</div> : null}
                    <button
                      type="submit"
                      disabled={isSubmittingComment}
                      className="w-fit rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmittingComment ? commentCopy.submitting : commentCopy.submit}
                    </button>
                  </form>

                  <div className="mt-8 space-y-4">
                    {comments.length ? comments.map((comment) => (
                      <article key={comment.id} className="rounded-2xl border border-border-secondary bg-black/15 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="font-semibold text-text-primary">{comment.authorName}</div>
                          <time className="text-xs text-text-muted">{formatDate(localeTag, comment.createdAt)}</time>
                        </div>
                        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-text-secondary">{comment.body}</p>
                      </article>
                    )) : (
                      <div className="rounded-2xl border border-border-secondary bg-black/10 p-5 text-sm text-text-secondary">
                        {commentCopy.empty}
                      </div>
                    )}
                  </div>
                </section>
              ) : null}

              <section className="rounded-[1.75rem] border border-border-primary bg-[linear-gradient(180deg,rgba(10,18,10,0.88),rgba(11,20,11,0.62))] p-7 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-xl">
                <h2 className="text-2xl font-bold text-text-primary">{copy.relatedPagesTitle}</h2>
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  {article.relatedPages.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="rounded-2xl border border-border-secondary bg-black/10 p-5 transition-colors hover:border-primary/50"
                    >
                      <div className="text-lg font-semibold text-text-primary">{item.title}</div>
                      <div className="mt-3 text-sm text-primary-light">{copy.openPage}</div>
                    </Link>
                  ))}
                </div>
                <div className="mt-6">
                  <Link href="/insights" className="text-sm font-semibold text-primary-light hover:text-primary">
                    {copy.backToInsights}
                  </Link>
                </div>
              </section>
            </div>

            <aside className="space-y-5 xl:sticky xl:top-28 self-start">
              <section className="rounded-[1.5rem] border border-border-secondary bg-[linear-gradient(180deg,rgba(12,22,12,0.88),rgba(9,15,9,0.62))] p-5 backdrop-blur-xl">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-light">
                  {copy.articleOutlineTitle}
                </div>
                <nav className="mt-4 space-y-2">
                  {outlineItems.map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      className="block rounded-xl border border-transparent px-3 py-2 text-sm text-text-secondary transition-colors hover:border-border-secondary hover:bg-white/5 hover:text-text-primary"
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>
              </section>
            </aside>
          </div>
        </article>
      </div>

      <Footer />
    </main>
  )
}
