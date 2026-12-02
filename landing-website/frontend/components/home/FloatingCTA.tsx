'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from '@/components/i18n/LocalizedLink'
import { useI18n } from '@/lib/i18n'
import { ArrowRight, X, Sparkles } from 'lucide-react'

export default function FloatingCTA() {
  const { messages } = useI18n()
  const [isVisible, setIsVisible] = useState(false)
  const [isDismissed, setIsDismissed] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      // Show after scrolling 500px
      const shouldShow = window.scrollY > 500
      setIsVisible(shouldShow && !isDismissed)
    }

    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [isDismissed])

  const handleDismiss = () => {
    setIsDismissed(true)
    setIsVisible(false)
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 100, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 100, scale: 0.9 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2"
        >
          {/* Main CTA Button */}
          <Link
            href="/features"
            className="group flex items-center gap-3 px-6 py-4 rounded-2xl bg-gradient-to-r from-primary to-primary-light text-white font-bold shadow-2xl hover:shadow-primary/30 hover:scale-105 transition-all duration-300"
            style={{
              boxShadow: '0 10px 40px rgba(46, 125, 50, 0.4), 0 0 0 1px rgba(255,255,255,0.1)'
            }}
          >
            <Sparkles size={20} className="animate-pulse" />
            <div className="flex flex-col items-start">
              <span className="text-xs opacity-80">
                {messages.home.floatingCta.subtitle}
              </span>
              <span className="text-base">
                {messages.home.floatingCta.title}
              </span>
            </div>
            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </Link>

          {/* Dismiss Button */}
          <button
            onClick={handleDismiss}
            className="w-10 h-10 rounded-full bg-slate-800/80 backdrop-blur-sm border border-white/10 flex items-center justify-center text-white/60 hover:text-white hover:bg-slate-700 transition-all"
            aria-label="Dismiss"
          >
            <X size={18} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
