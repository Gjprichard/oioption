import type { MetadataRoute } from 'next'
import { absoluteUrl, siteOrigin } from '@/lib/seo'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/login',
          '/checkout',
          '/dashboard',
          '/admin',
          '/forgot-password',
          '/reset-password',
        ],
      },
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
    host: siteOrigin,
  }
}
