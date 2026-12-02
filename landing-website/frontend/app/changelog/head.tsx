import PageHead from '@/components/seo/PageHead'
import { getLocalizedChangelog } from '@/lib/changelog-copy'
import { getRequestLocale } from '@/lib/request-locale'
import { PAGE_SEO } from '@/lib/seo'

export default async function Head() {
  const locale = await getRequestLocale()
  const changelog = getLocalizedChangelog(locale)

  return (
    <PageHead
      path={PAGE_SEO.changelog.path}
      title={changelog.title}
      description={changelog.subtitle}
    />
  )
}
