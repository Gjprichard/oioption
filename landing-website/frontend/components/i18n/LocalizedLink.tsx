'use client'

import Link from 'next/link'
import { useI18n } from '@/lib/i18n'
import { localizeHref } from '@/lib/locale-routing'

type LocalizedLinkProps = React.ComponentProps<typeof Link>

export default function LocalizedLink({ href, ...props }: LocalizedLinkProps) {
  const { locale } = useI18n()

  return (
    <Link
      href={typeof href === 'string' ? localizeHref(href, locale) : href}
      {...props}
    />
  )
}
