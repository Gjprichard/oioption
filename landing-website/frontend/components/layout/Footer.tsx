'use client'

import Image from 'next/image'
import { Mail, MessageCircle } from 'lucide-react'
import Link from '@/components/i18n/LocalizedLink'
import { useI18n } from '@/lib/i18n'

const footerLinks = {
  product: [
    { key: 'cryptoOptions', href: '/crypto-options' },
    { key: 'openInterest', href: '/crypto-open-interest' },
    { key: 'features', href: '/features' },
    { key: 'institutionalOptionsRfq', href: '/institutional/options-block-trading' },
    { key: 'institutionalOptionsExecution', href: '/institutional-crypto-execution' },
    { key: 'guide', href: '/guide' },
    { key: 'pricing', href: '/pricing' },
    { key: 'faq', href: '/guide#faq' },
  ],
  support: [
    { key: 'contact', href: '/contact' },
    { key: 'insights', href: '/insights' },
    { key: 'macroColumn', href: '/insights/macro' },
    { key: 'usEquityResearch', href: '/insights/us-equity' },
    { key: 'tradingCognition', href: '/insights/trading-cognition' },
    { key: 'authors', href: '/authors' },
    { key: 'docs', href: '/docs' },
    { key: 'changelog', href: '/changelog' },
    { key: 'about', href: '/about' },
    { key: 'businessCooperation', href: '/business-cooperation' },
  ],
  legal: [
    { key: 'terms', href: '/terms' },
    { key: 'privacy', href: '/privacy' },
    { key: 'compliance', href: '/compliance' },
    { key: 'refund', href: '/refund' },
  ],
}

const socialLinks = [
  {
    label: 'X',
    title: 'OIOption on X',
    href: 'https://x.com/OIOptions',
    icon: XIcon,
  },
  {
    label: 'YouTube',
    title: 'OIOption on YouTube',
    href: 'https://www.youtube.com/channel/UCK__-U7qpDxZG-vASPqKbhg',
    icon: YouTubeIcon,
  },
  {
    label: 'Reddit',
    title: 'OIOption on Reddit',
    href: 'https://www.reddit.com/user/OIOption/',
    icon: RedditIcon,
  },
]

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[18px] w-[18px]" fill="currentColor">
      <path d="M13.68 10.62 20.24 3h-1.55l-5.7 6.62L8.45 3H3.2l6.88 10.01L3.2 21h1.55l6.01-6.98L15.55 21h5.25l-7.12-10.38Zm-2.13 2.47-.7-1L5.31 4.17H7.7l4.48 6.4.7 1 5.82 8.31h-2.39l-4.76-6.79Z" />
    </svg>
  )
}

function YouTubeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[20px] w-[20px]" fill="currentColor">
      <path d="M21.58 7.19a2.58 2.58 0 0 0-1.82-1.82C18.16 4.94 12 4.94 12 4.94s-6.16 0-7.76.43a2.58 2.58 0 0 0-1.82 1.82C2 8.79 2 12.13 2 12.13s0 3.34.42 4.94a2.58 2.58 0 0 0 1.82 1.82c1.6.43 7.76.43 7.76.43s6.16 0 7.76-.43a2.58 2.58 0 0 0 1.82-1.82c.42-1.6.42-4.94.42-4.94s0-3.34-.42-4.94ZM10 15.18v-6.1l5.22 3.05L10 15.18Z" />
    </svg>
  )
}

function RedditIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[19px] w-[19px]" fill="currentColor">
      <path d="M22 12a2.34 2.34 0 0 0-3.95-1.69c-1.43-.98-3.36-1.62-5.49-1.73l.94-4.42 3.05.65a1.65 1.65 0 1 0 .24-1.14l-3.63-.77a.58.58 0 0 0-.69.45L11.36 8.6c-2.12.12-4.03.76-5.45 1.74A2.34 2.34 0 1 0 3.3 14.1a4.22 4.22 0 0 0-.06.72c0 3.43 3.93 6.22 8.76 6.22s8.76-2.79 8.76-6.22c0-.24-.02-.48-.06-.72A2.34 2.34 0 0 0 22 12Zm-14.76 1.7a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0Zm8.28 3.82c-.76.76-1.94 1.13-3.52 1.13s-2.76-.37-3.52-1.13a.58.58 0 0 1 .82-.82c.53.53 1.43.79 2.7.79s2.17-.26 2.7-.79a.58.58 0 1 1 .82.82Zm-.02-2.32a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z" />
    </svg>
  )
}

export default function Footer() {
  const { t } = useI18n()
  return (
    <footer className="border-t border-border-primary bg-bg-primary/50">
      <div className="container-main py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <div className="relative w-8 h-8">
                <Image
                  src="/logo.png"
                  alt={t('nav.brand')}
                  fill
                  className="object-contain"
                />
              </div>
              <span className="text-xl font-bold text-gradient">{t('nav.brand')}</span>
            </Link>
            <p className="text-text-secondary text-sm leading-relaxed mb-6 max-w-sm">
              {t('footer.desc')}
            </p>
            <div className="flex gap-4">
              <a
                href="mailto:richard@oioption.com"
                className="w-10 h-10 rounded-lg bg-bg-card border border-border-primary flex items-center justify-center text-text-secondary hover:text-primary-light hover:border-primary transition-all"
                aria-label="Email OIOption"
                title="richard@oioption.com"
              >
                <Mail size={18} />
              </a>
              <a
                href="https://t.me/heideger_support"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-lg bg-bg-card border border-border-primary flex items-center justify-center text-text-secondary hover:text-primary-light hover:border-primary transition-all"
                aria-label="OIOption Telegram support"
                title="@heideger_support"
              >
                <MessageCircle size={18} />
              </a>
              {socialLinks.map(({ label, title, href, icon: Icon }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg bg-bg-card border border-border-primary flex items-center justify-center text-text-secondary hover:text-primary-light hover:border-primary transition-all"
                  aria-label={title}
                  title={label}
                >
                  <Icon />
                </a>
              ))}
            </div>
          </div>

          {/* Product Links */}
          <div>
            <h4 className="text-text-primary font-semibold mb-4">{t('footer.product')}</h4>
            <ul className="space-y-3">
              {footerLinks.product.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-text-secondary text-sm hover:text-primary-light transition-colors"
                  >
                    {t(`footer.links.${link.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support Links */}
          <div>
            <h4 className="text-text-primary font-semibold mb-4">{t('footer.support')}</h4>
            <ul className="space-y-3">
              {footerLinks.support.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-text-secondary text-sm hover:text-primary-light transition-colors"
                  >
                    {t(`footer.links.${link.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Links */}
          <div>
            <h4 className="text-text-primary font-semibold mb-4">{t('footer.legal')}</h4>
            <ul className="space-y-3">
              {footerLinks.legal.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-text-secondary text-sm hover:text-primary-light transition-colors"
                  >
                    {t(`footer.links.${link.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="divider my-8" />
        
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-text-muted text-sm">
            © {new Date().getFullYear()} {t('nav.brand')}. All rights reserved.
          </p>
          <p className="text-text-muted text-sm">
            {t('footer.risk')}
          </p>
        </div>
      </div>
    </footer>
  )
}
