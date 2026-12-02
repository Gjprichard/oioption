import PageHead from '@/components/seo/PageHead'
import { PAGE_SEO } from '@/lib/seo'

export default function Head() {
  return <PageHead {...PAGE_SEO.forgotPassword} />
}
