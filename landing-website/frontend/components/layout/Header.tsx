'use client'

import { useState, useEffect } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, Globe, ChevronDown } from 'lucide-react'
import Link from '@/components/i18n/LocalizedLink'
import { useI18n } from '@/lib/i18n'
import { localizePath, stripLocalePrefix } from '@/lib/locale-routing'
import { LOCALE_LABELS, type Locale } from '@/lib/locales/config'
import { getSupportedLocalesForRoute } from '@/lib/public-locale-coverage'

const navItems = [
  { href: '/', key: 'home' },
  { href: '', key: 'institutionalDesk' },
  { href: '', key: 'markets' },
  { href: '', key: 'research' },
  { href: '/guide', key: 'guide' },
  { href: '/pricing', key: 'pricing' },
  { href: '/about', key: 'about' },
  { href: '/contact', key: 'contact' },
]

const marketLinks = [
  {
    href: '/markets/options',
    labelKey: 'optionsMarket',
    descKey: 'optionsMarketDesc',
  },
  {
    href: '/us-equity-options',
    labelKey: 'usEquityOptions',
    descKey: 'usEquityOptionsDesc',
  },
  {
    href: '/crypto-kline-analysis',
    labelKey: 'perpetualCfd',
    descKey: 'perpetualCfdDesc',
  },
]

const researchLinks = [
  {
    href: '/insights',
    labelKey: 'researchNotes',
    descKey: 'researchNotesDesc',
  },
  {
    href: '/insights/macro',
    labelKey: 'macroColumn',
    descKey: 'macroColumnDesc',
  },
  {
    href: '/insights/us-equity',
    labelKey: 'usEquityResearch',
    descKey: 'usEquityResearchDesc',
  },
  {
    href: '/macro-expectations',
    labelKey: 'macroExpectations',
    descKey: 'macroExpectationsDesc',
  },
  {
    href: '/macro-breaking-news',
    labelKey: 'macroBreakingNews',
    descKey: 'macroBreakingNewsDesc',
  },
  {
    href: '/market-research/whale-flow-radar',
    labelKey: 'whaleFlowRadar',
    descKey: 'whaleFlowRadarDesc',
  },
  {
    href: '/insights/trading-cognition',
    labelKey: 'tradingCognition',
    descKey: 'tradingCognitionDesc',
  },
]

const languageMenuLocales: Locale[] = ['en', 'ko', 'ja', 'es', 'fr', 'ru', 'pt', 'zh']

const institutionalDeskLinks = [
  {
    href: '/institutional/options-block-trading',
    labelKey: 'institutionalOptionsRfq',
    descKey: 'institutionalOptionsRfqDesc',
  },
]

export default function Header() {
  const { locale, setLocale, t } = useI18n()
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isLangOpen, setIsLangOpen] = useState(false)
  const [isInstitutionalOpen, setIsInstitutionalOpen] = useState(false)
  const [isMarketsOpen, setIsMarketsOpen] = useState(false)
  const [isResearchOpen, setIsResearchOpen] = useState(false)
  const currentPath = stripLocalePrefix(pathname || '/').pathname
  const supportedLocales = getSupportedLocalesForRoute(currentPath)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const toggleLang = (newLang: Locale) => {
    if (!supportedLocales.includes(newLang)) {
      return
    }

    const nextPath = localizePath(currentPath, newLang)
    const query = searchParams?.toString()

    setLocale(newLang)
    setIsLangOpen(false)
    setIsMobileMenuOpen(false)
    router.push(query ? `${nextPath}?${query}` : nextPath)
  }

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-bg-primary/90 backdrop-blur-lg border-b border-border-primary shadow-lg'
          : 'bg-transparent'
      }`}
    >
      <nav className="container-main">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="relative w-8 h-8 md:w-10 md:h-10"
            >
              <Image
                src="/logo.png"
                alt={t('nav.brand')}
                fill
                className="object-contain"
                priority
              />
            </motion.div>
            <span className="text-lg md:text-xl font-bold text-gradient">
              {t('nav.brand')}
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              item.key === 'institutionalDesk' ? (
                <div
                  key="institutional-desk-menu"
                  className="relative"
                  onMouseEnter={() => setIsInstitutionalOpen(true)}
                  onMouseLeave={() => setIsInstitutionalOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => setIsInstitutionalOpen((open) => !open)}
                    className="flex items-center gap-1 text-text-secondary hover:text-primary-light transition-colors duration-200 font-medium"
                    aria-expanded={isInstitutionalOpen}
                  >
                    {t('nav.institutionalDesk')}
                    <ChevronDown size={14} className={`transition-transform ${isInstitutionalOpen ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isInstitutionalOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        className="absolute left-1/2 top-full mt-4 w-[390px] -translate-x-1/2 rounded-2xl border border-border-primary bg-bg-card/95 p-4 shadow-2xl backdrop-blur-xl"
                      >
                        <div className="rounded-xl border border-border-secondary bg-black/20 p-4">
                          <p className="text-sm font-semibold text-primary-light">{t('nav.institutionalDesk')}</p>
                          <p className="mt-2 text-xs leading-6 text-text-secondary">{t('nav.institutionalDeskDesc')}</p>
                        </div>
                        <div className="mt-3 space-y-2">
                          {institutionalDeskLinks.map((link) => (
                            <Link
                              key={link.href}
                              href={link.href}
                              onClick={() => setIsInstitutionalOpen(false)}
                              className="block rounded-xl px-4 py-3 transition-colors hover:bg-bg-hover"
                            >
                              <span className="block text-sm font-semibold text-text-primary">
                                {t(`nav.${link.labelKey}`)}
                              </span>
                              <span className="mt-1 block text-xs leading-5 text-text-secondary">
                                {t(`nav.${link.descKey}`)}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : item.key === 'research' ? (
                <div
                  key="research-menu"
                  className="relative"
                  onMouseEnter={() => setIsResearchOpen(true)}
                  onMouseLeave={() => setIsResearchOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => setIsResearchOpen((open) => !open)}
                    className="flex items-center gap-1 text-text-secondary hover:text-primary-light transition-colors duration-200 font-medium"
                    aria-expanded={isResearchOpen}
                  >
                    {t('nav.research')}
                    <ChevronDown size={14} className={`transition-transform ${isResearchOpen ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isResearchOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        className="absolute left-1/2 top-full mt-4 w-[390px] -translate-x-1/2 rounded-2xl border border-border-primary bg-bg-card/95 p-4 shadow-2xl backdrop-blur-xl"
                      >
                        <div className="rounded-xl border border-border-secondary bg-black/20 p-4">
                          <p className="text-sm font-semibold text-primary-light">{t('nav.research')}</p>
                          <p className="mt-2 text-xs leading-6 text-text-secondary">{t('nav.researchDesc')}</p>
                        </div>
                        <div className="mt-3 space-y-2">
                          {researchLinks.map((link) => (
                            <Link
                              key={link.href}
                              href={link.href}
                              onClick={() => setIsResearchOpen(false)}
                              className="block rounded-xl px-4 py-3 transition-colors hover:bg-bg-hover"
                            >
                              <span className="block text-sm font-semibold text-text-primary">
                                {t(`nav.${link.labelKey}`)}
                              </span>
                              <span className="mt-1 block text-xs leading-5 text-text-secondary">
                                {t(`nav.${link.descKey}`)}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : item.key === 'markets' ? (
                <div
                  key="markets-menu"
                  className="relative"
                  onMouseEnter={() => setIsMarketsOpen(true)}
                  onMouseLeave={() => setIsMarketsOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => setIsMarketsOpen((open) => !open)}
                    className="flex items-center gap-1 text-text-secondary hover:text-primary-light transition-colors duration-200 font-medium"
                    aria-expanded={isMarketsOpen}
                  >
                    {t('nav.markets')}
                    <ChevronDown size={14} className={`transition-transform ${isMarketsOpen ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isMarketsOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        className="absolute left-1/2 top-full mt-4 w-[390px] -translate-x-1/2 rounded-2xl border border-border-primary bg-bg-card/95 p-4 shadow-2xl backdrop-blur-xl"
                      >
                        <div className="rounded-xl border border-border-secondary bg-black/20 p-4">
                          <p className="text-sm font-semibold text-primary-light">{t('nav.markets')}</p>
                          <p className="mt-2 text-xs leading-6 text-text-secondary">{t('nav.marketsDesc')}</p>
                        </div>
                        <div className="mt-3 space-y-2">
                          {marketLinks.map((link) => (
                            <Link
                              key={link.href}
                              href={link.href}
                              onClick={() => setIsMarketsOpen(false)}
                              className="block rounded-xl px-4 py-3 transition-colors hover:bg-bg-hover"
                            >
                              <span className="block text-sm font-semibold text-text-primary">
                                {t(`nav.${link.labelKey}`)}
                              </span>
                              <span className="mt-1 block text-xs leading-5 text-text-secondary">
                                {t(`nav.${link.descKey}`)}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-text-secondary hover:text-primary-light transition-colors duration-200 font-medium"
                >
                  {t(`nav.${item.key}`)}
                </Link>
              )
            ))}
          </div>

          {/* Right Side Actions */}
          <div className="hidden md:flex items-center gap-4">
            {/* Language Switcher */}
            <div className="relative">
              <button
                onClick={() => setIsLangOpen(!isLangOpen)}
                className="flex items-center gap-1 text-text-secondary hover:text-text-primary transition-colors p-2"
              >
                <Globe size={18} />
                <span className="text-sm">{LOCALE_LABELS[locale]}</span>
                <ChevronDown size={14} className={`transition-transform ${isLangOpen ? 'rotate-180' : ''}`} />
              </button>
              
              <AnimatePresence>
                {isLangOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute right-0 mt-2 w-36 glass rounded-lg overflow-hidden"
                  >
                    {languageMenuLocales.map((code) => (
                      <button
                        key={code}
                        onClick={() => toggleLang(code)}
                        disabled={!supportedLocales.includes(code)}
                        className={`w-full px-4 py-2 text-left text-sm transition-colors ${
                          locale === code ? 'text-primary-light' : 'text-text-secondary'
                        } ${
                          supportedLocales.includes(code)
                            ? 'hover:bg-bg-hover'
                            : 'cursor-not-allowed opacity-35'
                        }`}
                      >
                        {LOCALE_LABELS[code]}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Login Button */}
            <Link
              href="/login"
              className="btn-secondary text-sm px-4 py-2"
            >
              {t('nav.login')}
            </Link>

            {/* CTA Button */}
            <Link
              href="/pricing"
              className="btn-primary text-sm px-5 py-2"
            >
              {t('nav.buyNow')}
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 text-text-primary"
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden overflow-hidden"
            >
              <div className="py-4 space-y-4 border-t border-border-primary">
                {navItems.map((item) => (
                  item.key === 'institutionalDesk' ? (
                    <div key="mobile-institutional-desk-menu" className="rounded-xl border border-border-secondary bg-bg-card/60 p-4">
                      <div className="text-text-primary font-semibold">{t('nav.institutionalDesk')}</div>
                      <div className="mt-3 rounded-lg border border-border-secondary bg-black/20 p-3">
                        <div className="text-sm font-semibold text-primary-light">{t('nav.institutionalDesk')}</div>
                        <p className="mt-2 text-xs leading-6 text-text-secondary">{t('nav.institutionalDeskDesc')}</p>
                      </div>
                      <div className="mt-3 space-y-2">
                        {institutionalDeskLinks.map((link) => (
                          <Link
                            key={link.href}
                            href={link.href}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className="block rounded-lg px-3 py-2 text-sm text-text-secondary hover:bg-bg-hover hover:text-primary-light"
                          >
                            {t(`nav.${link.labelKey}`)}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : item.key === 'markets' ? (
                    <div key="mobile-markets-menu" className="rounded-xl border border-border-secondary bg-bg-card/60 p-4">
                      <div className="text-text-primary font-semibold">{t('nav.markets')}</div>
                      <div className="mt-3 rounded-lg border border-border-secondary bg-black/20 p-3">
                        <div className="text-sm font-semibold text-primary-light">{t('nav.markets')}</div>
                        <p className="mt-2 text-xs leading-6 text-text-secondary">{t('nav.marketsDesc')}</p>
                      </div>
                      <div className="mt-3 space-y-2">
                        {marketLinks.map((link) => (
                          <Link
                            key={link.href}
                            href={link.href}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className="block rounded-lg px-3 py-2 text-sm text-text-secondary hover:bg-bg-hover hover:text-primary-light"
                          >
                            {t(`nav.${link.labelKey}`)}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : item.key === 'research' ? (
                    <div key="mobile-research-menu" className="rounded-xl border border-border-secondary bg-bg-card/60 p-4">
                      <div className="text-text-primary font-semibold">{t('nav.research')}</div>
                      <div className="mt-3 rounded-lg border border-border-secondary bg-black/20 p-3">
                        <div className="text-sm font-semibold text-primary-light">{t('nav.research')}</div>
                        <p className="mt-2 text-xs leading-6 text-text-secondary">{t('nav.researchDesc')}</p>
                      </div>
                      <div className="mt-3 space-y-2">
                        {researchLinks.map((link) => (
                          <Link
                            key={link.href}
                            href={link.href}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className="block rounded-lg px-3 py-2 text-sm text-text-secondary hover:bg-bg-hover hover:text-primary-light"
                          >
                            {t(`nav.${link.labelKey}`)}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block text-text-secondary hover:text-primary-light transition-colors py-2"
                    >
                      {t(`nav.${item.key}`)}
                    </Link>
                  )
                ))}

                <div className="rounded-xl border border-border-secondary bg-bg-card/60 p-3">
                  <div className="mb-2 flex items-center gap-2 text-sm text-text-secondary">
                    <Globe size={16} />
                    <span>{LOCALE_LABELS[locale]}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {languageMenuLocales.map((code) => (
                      <button
                        key={code}
                        onClick={() => toggleLang(code)}
                        disabled={!supportedLocales.includes(code)}
                        className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                          locale === code
                            ? 'border-primary text-primary-light bg-primary/10'
                            : supportedLocales.includes(code)
                              ? 'border-border-secondary text-text-secondary hover:border-primary/50 hover:text-text-primary'
                              : 'border-border-secondary text-text-secondary/45 opacity-35 cursor-not-allowed'
                        }`}
                      >
                        {LOCALE_LABELS[code]}
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="flex gap-3 pt-4 border-t border-border-secondary">
                  <Link
                    href="/login"
                    className="btn-secondary flex-1 text-center text-sm py-2"
                  >
                {t('nav.login')}
                  </Link>
                  <Link
                    href="/pricing"
                    className="btn-primary flex-1 text-center text-sm py-2"
                  >
                {t('nav.buyNow')}
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  )
}
