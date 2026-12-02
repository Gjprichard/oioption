'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ChevronLeft, 
  ChevronRight, 
  Activity, 
  TrendingUp, 
  BarChart3, 
  Target, 
  Bell,
  LineChart,
  Shield,
  Zap,
  AreaChart,
  Brain,
  LayoutDashboard,
  Maximize2,
  X,
  Pause,
  Play,
  Eye
} from 'lucide-react'
import { useI18n } from '@/lib/i18n'

// Define showcase items matching system frontend navigation pages
const showcaseItems = [
  { 
    id: 'dashboard',
    image: '/screenshots/dashboard.png',
    icon: LayoutDashboard,
    color: 'from-amber-500 to-orange-500',
    accent: '#F59E0B'
  },
  { 
    id: 'monitoring',
    image: '/screenshots/monitoring.png',
    icon: Activity,
    color: 'from-red-500 to-rose-500',
    accent: '#EF4444'
  },
  { 
    id: 'signalsReflexivity',
    image: '/screenshots/signals-reflexivity.png',
    icon: Target,
    color: 'from-lime-500 to-green-500',
    accent: '#84CC16'
  },
  { 
    id: 'signalsMonitoring',
    image: '/screenshots/signals-monitoring.png',
    icon: Bell,
    color: 'from-emerald-500 to-teal-500',
    accent: '#10B981'
  },
  { 
    id: 'netPositionBasic',
    image: '/screenshots/net-position-basic.png',
    icon: BarChart3,
    color: 'from-blue-500 to-indigo-500',
    accent: '#3B82F6'
  },
  { 
    id: 'netPosition3D',
    image: '/screenshots/net-position-3d.png',
    icon: AreaChart,
    color: 'from-violet-500 to-purple-500',
    accent: '#8B5CF6'
  },
  { 
    id: 'netPositionGamma',
    image: '/screenshots/net-position-gamma.png',
    icon: Zap,
    color: 'from-orange-500 to-red-500',
    accent: '#F97316'
  },
  { 
    id: 'eagleFusion',
    image: '/screenshots/eagle-fusion.png',
    icon: Brain,
    color: 'from-cyan-500 to-blue-500',
    accent: '#06B6D4'
  },
  { 
    id: 'eagleSupport',
    image: '/screenshots/eagle-support.png',
    icon: Shield,
    color: 'from-rose-500 to-pink-500',
    accent: '#F43F5E'
  },
  { 
    id: 'visualization',
    image: '/screenshots/visualization.png',
    icon: LineChart,
    color: 'from-teal-500 to-cyan-500',
    accent: '#14B8A6'
  },
  { 
    id: 'quantStrategic',
    image: '/screenshots/quant-strategic.png',
    icon: TrendingUp,
    color: 'from-green-500 to-emerald-500',
    accent: '#22C55E'
  },
]

const AUTOPLAY_INTERVAL = 5000

// 高清图片组件 - 绕过Next.js压缩
function CrispImage({ 
  src, 
  alt, 
  className = '',
  priority = false,
  onLoad
}: { 
  src: string
  alt: string
  className?: string
  priority?: boolean
  onLoad?: () => void
}) {
  const imgRef = useRef<HTMLImageElement>(null)
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    if (priority && imgRef.current) {
      const link = document.createElement('link')
      link.rel = 'preload'
      link.as = 'image'
      link.href = src
      document.head.appendChild(link)
      return () => {
        document.head.removeChild(link)
      }
    }
  }, [src, priority])

  return (
    <div className={`relative w-full h-full ${className}`}>
      {/* Loading skeleton */}
      {!isLoaded && (
        <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900 animate-pulse" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => {
          setIsLoaded(true)
          onLoad?.()
        }}
        className={`
          w-full h-full object-contain
          transition-opacity duration-300
          ${isLoaded ? 'opacity-100' : 'opacity-0'}
        `}
        style={{
          imageRendering: 'auto',
          WebkitFontSmoothing: 'antialiased',
          backfaceVisibility: 'hidden',
          transform: 'translateZ(0)',
        }}
      />
    </div>
  )
}

export default function ProductShowcase() {
  const { t, messages } = useI18n()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isAutoPlaying, setIsAutoPlaying] = useState(true)
  const [direction, setDirection] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [imagesPreloaded, setImagesPreloaded] = useState(false)

  // Get i18n showcase content
  const showcaseContent = messages.home?.showcase?.items ?? []

  // Preload all images
  useEffect(() => {
    const preloadImages = async () => {
      const promises = showcaseItems.map((item) => {
        return new Promise<void>((resolve) => {
          const img = new Image()
          img.onload = () => resolve()
          img.onerror = () => resolve()
          img.src = item.image
        })
      })
      await Promise.all(promises)
      setImagesPreloaded(true)
    }
    preloadImages()
  }, [])

  // Handle fullscreen
  const openFullscreen = () => {
    setIsAutoPlaying(false)
    setIsFullscreen(true)
    document.body.style.overflow = 'hidden'
  }

  const closeFullscreen = () => {
    setIsFullscreen(false)
    document.body.style.overflow = ''
  }

  // Handle escape key for fullscreen
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        closeFullscreen()
      }
      // Arrow keys for navigation
      if (e.key === 'ArrowLeft') goToPrevious()
      if (e.key === 'ArrowRight') goToNext()
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isFullscreen])

  const goToSlide = useCallback((index: number) => {
    setDirection(index > currentIndex ? 1 : -1)
    setCurrentIndex(index)
  }, [currentIndex])

  const goToPrevious = useCallback(() => {
    setDirection(-1)
    setCurrentIndex((prev) => (prev === 0 ? showcaseItems.length - 1 : prev - 1))
  }, [])

  const goToNext = useCallback(() => {
    setDirection(1)
    setCurrentIndex((prev) => (prev === showcaseItems.length - 1 ? 0 : prev + 1))
  }, [])

  // Autoplay
  useEffect(() => {
    if (!isAutoPlaying) return
    const timer = setInterval(goToNext, AUTOPLAY_INTERVAL)
    return () => clearInterval(timer)
  }, [isAutoPlaying, goToNext])

  // Pause autoplay on hover
  const handleMouseEnter = () => setIsAutoPlaying(false)
  const handleMouseLeave = () => setIsAutoPlaying(true)

  const currentItem = showcaseItems[currentIndex]
  const currentContent = showcaseContent[currentIndex] ?? { title: '', description: '', badge: '' }
  const IconComponent = currentItem.icon

  const slideVariants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 300 : -300,
      opacity: 0,
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1,
    },
    exit: (direction: number) => ({
      zIndex: 0,
      x: direction < 0 ? 300 : -300,
      opacity: 0,
    }),
  }

  return (
    <section id="showcase" className="py-16 md:py-24 relative overflow-hidden scroll-mt-20">
      {/* Background Effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-gradient-to-br from-emerald-500/5 to-transparent rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-gradient-to-br from-blue-500/5 to-transparent rounded-full blur-3xl" />
      </div>

      <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 mb-6"
          >
            <Eye size={16} className="text-amber-400" />
            <span className="text-sm font-medium text-amber-300">
              {t('home.showcase.badge')}
            </span>
          </motion.div>

          <h2 className="text-3xl md:text-4xl font-bold text-center mb-4 text-gradient">
            {t('home.showcase.title')}
          </h2>
          <p className="text-lg text-white/70 text-center mb-12 max-w-3xl mx-auto">
            {t('home.showcase.subtitle')}
          </p>
        </motion.div>

        {/* Main Carousel */}
        <div 
          className="relative"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          {/* Carousel Container */}
          <div 
            className="relative rounded-2xl overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(15, 23, 42, 0.8) 100%)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
            }}
          >
            {/* Top Info Bar */}
            <div className="relative z-20 p-4 md:p-6 border-b border-white/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div 
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${currentItem.color} p-2.5 shadow-lg flex-shrink-0`}
                    style={{ boxShadow: `0 4px 20px ${currentItem.accent}40` }}
                  >
                    <IconComponent className="w-full h-full text-white" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <AnimatePresence mode="wait">
                      <motion.h3
                        key={currentIndex}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                        className="text-lg md:text-xl font-bold text-white truncate"
                      >
                        {currentContent.title}
                      </motion.h3>
                    </AnimatePresence>
                    {currentContent.badge && (
                      <span 
                        className="inline-block text-xs px-2 py-0.5 rounded-full mt-1"
                        style={{ 
                          backgroundColor: `${currentItem.accent}20`,
                          color: currentItem.accent
                        }}
                      >
                        {currentContent.badge}
                      </span>
                    )}
                  </div>
                </div>
                {/* Controls */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setIsAutoPlaying(!isAutoPlaying)}
                    className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 hover:text-white text-sm transition-all"
                  >
                    {isAutoPlaying ? <Pause size={14} /> : <Play size={14} />}
                    <span className="hidden lg:inline">
                      {isAutoPlaying ? 'Pause' : 'Play'}
                    </span>
                  </button>
                  <div className="flex items-center gap-2 text-sm text-white/60">
                    <span className="font-mono font-bold text-white">{String(currentIndex + 1).padStart(2, '0')}</span>
                    <span>/</span>
                    <span className="font-mono">{String(showcaseItems.length).padStart(2, '0')}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Image Container - 固定高度，保持清晰 */}
            <div 
              className="relative bg-black/40"
              style={{ 
                height: 'clamp(300px, 50vw, 700px)',
              }}
            >
              <AnimatePresence initial={false} custom={direction} mode="wait">
                <motion.div
                  key={currentIndex}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    x: { type: "tween", duration: 0.3, ease: "easeInOut" },
                    opacity: { duration: 0.2 },
                  }}
                  className="absolute inset-0 flex items-center justify-center p-4"
                >
                  <CrispImage
                    src={currentItem.image}
                    alt={currentContent.title || `Feature ${currentIndex + 1}`}
                    priority={currentIndex < 2}
                  />
                </motion.div>
              </AnimatePresence>
              
              {/* Navigation Arrows */}
              <button
                onClick={goToPrevious}
                className="absolute left-3 md:left-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 md:w-12 md:h-12 rounded-full bg-black/60 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white/80 hover:text-white hover:bg-black/80 hover:border-white/30 hover:scale-110 transition-all duration-200"
                aria-label="Previous slide"
              >
                <ChevronLeft size={22} />
              </button>
              <button
                onClick={goToNext}
                className="absolute right-3 md:right-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 md:w-12 md:h-12 rounded-full bg-black/60 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white/80 hover:text-white hover:bg-black/80 hover:border-white/30 hover:scale-110 transition-all duration-200"
                aria-label="Next slide"
              >
                <ChevronRight size={22} />
              </button>
              
              {/* Fullscreen Button */}
              <button
                onClick={openFullscreen}
                className="absolute right-3 md:right-6 bottom-4 z-30 w-10 h-10 rounded-lg bg-black/60 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white/60 hover:text-white hover:bg-black/80 hover:border-white/30 transition-all duration-200"
                aria-label="View fullscreen"
                title="Fullscreen (F)"
              >
                <Maximize2 size={18} />
              </button>
            </div>

            {/* Bottom Description Bar */}
            <div className="relative z-20 p-4 md:p-6 border-t border-white/5 bg-black/20">
              <AnimatePresence mode="wait">
                <motion.p
                  key={currentIndex}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2, delay: 0.1 }}
                  className="text-sm md:text-base text-white/80 max-w-4xl leading-relaxed"
                >
                  {currentContent.description}
                </motion.p>
              </AnimatePresence>
            </div>

            {/* Progress Bar */}
            {isAutoPlaying && (
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/5">
                <motion.div
                  className="h-full"
                  style={{ backgroundColor: currentItem.accent }}
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  transition={{ duration: AUTOPLAY_INTERVAL / 1000, ease: 'linear' }}
                  key={`progress-${currentIndex}`}
                />
              </div>
            )}
          </div>

          {/* Thumbnail Navigation */}
          <div className="mt-6 flex justify-center">
            <div className="flex gap-1.5 md:gap-2 p-2 md:p-3 rounded-2xl bg-slate-900/50 backdrop-blur-sm border border-white/[0.05] flex-wrap justify-center max-w-full">
              {showcaseItems.map((item, index) => {
                const ItemIcon = item.icon
                const isActive = index === currentIndex
                return (
                  <button
                    key={item.id}
                    onClick={() => goToSlide(index)}
                    className={`relative w-9 h-9 md:w-11 md:h-11 rounded-lg md:rounded-xl flex items-center justify-center transition-all duration-200 ${
                      isActive 
                        ? 'scale-110' 
                        : 'hover:scale-105 opacity-40 hover:opacity-70'
                    }`}
                    style={{
                      background: isActive ? `linear-gradient(135deg, ${item.accent}30, ${item.accent}10)` : 'transparent',
                      border: isActive ? `1px solid ${item.accent}50` : '1px solid transparent',
                      boxShadow: isActive ? `0 4px 20px ${item.accent}30` : 'none',
                    }}
                    aria-label={`Go to slide ${index + 1}`}
                    title={showcaseContent[index]?.title || `Slide ${index + 1}`}
                  >
                    <ItemIcon 
                      size={16} 
                      className="md:w-[18px] md:h-[18px]"
                      style={{ color: isActive ? item.accent : 'rgba(255,255,255,0.5)' }}
                    />
                  </button>
                )
              })}
            </div>
          </div>

          {/* Keyboard hint */}
          <div className="mt-3 text-center">
            <span className="text-xs text-white/30">
              ← → {t('home.showcase.navigateHint')}
            </span>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4"
        >
          {[
            { icon: Activity, label: t('home.showcase.highlights.realtime'), value: '24/7' },
            { icon: Shield, label: t('home.showcase.highlights.riskControl'), value: '3-Layer' },
            { icon: BarChart3, label: t('home.showcase.highlights.exchanges'), value: '4+' },
            { icon: Zap, label: t('home.showcase.highlights.automation'), value: '100%' },
          ].map((stat, index) => (
            <div 
              key={index}
              className="p-4 rounded-xl bg-slate-900/30 border border-white/[0.05] backdrop-blur-sm text-center hover:border-emerald-500/30 transition-all duration-300"
            >
              <stat.icon className="w-6 h-6 mx-auto mb-2 text-emerald-400" />
              <div className="text-2xl font-bold text-white mb-1">{stat.value}</div>
              <div className="text-xs text-white/60">{stat.label}</div>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Fullscreen Modal */}
      <AnimatePresence>
        {isFullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] bg-black flex items-center justify-center"
            onClick={closeFullscreen}
          >
            {/* Close Button */}
            <button
              onClick={closeFullscreen}
              className="absolute top-4 right-4 z-[110] w-12 h-12 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition-all duration-200"
              aria-label="Close fullscreen"
            >
              <X size={24} />
            </button>

            {/* Navigation Arrows - Fullscreen */}
            <button
              onClick={(e) => { e.stopPropagation(); goToPrevious(); }}
              className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 z-[110] w-14 h-14 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition-all duration-200"
              aria-label="Previous slide"
            >
              <ChevronLeft size={28} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); goToNext(); }}
              className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 z-[110] w-14 h-14 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition-all duration-200"
              aria-label="Next slide"
            >
              <ChevronRight size={28} />
            </button>

            {/* Fullscreen Image - 原生img标签，最大清晰度 */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="relative w-[95vw] h-[80vh] flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentItem.image}
                alt={currentContent.title || `Feature ${currentIndex + 1}`}
                className="max-w-full max-h-full object-contain"
                style={{
                  imageRendering: 'auto',
                }}
              />
            </motion.div>

            {/* Fullscreen Info */}
            <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black via-black/80 to-transparent">
              <div className="max-w-4xl mx-auto text-center">
                <div className="flex items-center justify-center gap-3 mb-3">
                  <div 
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${currentItem.color} p-2.5`}
                  >
                    <IconComponent className="w-full h-full text-white" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-xl md:text-2xl font-bold text-white">{currentContent.title}</h3>
                  {currentContent.badge && (
                    <span 
                      className="text-sm px-3 py-1 rounded-full"
                      style={{ 
                        backgroundColor: `${currentItem.accent}30`,
                        color: currentItem.accent
                      }}
                    >
                      {currentContent.badge}
                    </span>
                  )}
                </div>
                <p className="text-white/80 text-base md:text-lg max-w-3xl mx-auto">{currentContent.description}</p>
                <div className="mt-4 text-white/40 text-sm">
                  {currentIndex + 1} / {showcaseItems.length} · ESC {t('home.showcase.closeHint')}
                </div>
              </div>
            </div>

            {/* Dot Navigation - Fullscreen */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-2 p-2 rounded-full bg-black/50 backdrop-blur-sm">
              {showcaseItems.map((item, index) => (
                <button
                  key={item.id}
                  onClick={(e) => { e.stopPropagation(); goToSlide(index); }}
                  className={`w-2.5 h-2.5 rounded-full transition-all duration-200 ${
                    index === currentIndex 
                      ? 'w-8 bg-white' 
                      : 'bg-white/30 hover:bg-white/50'
                  }`}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
