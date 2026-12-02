import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // Heideger系统配色方案 - 墨绿色专业金融风格 (与 Streamlit 版本完全一致)
      colors: {
        primary: {
          DEFAULT: '#2E7D32',
          light: '#4CAF50',
          dark: '#1B5E20',
        },
        accent: {
          DEFAULT: '#FFC107',
          glow: 'rgba(255, 193, 7, 0.18)',
        },
        bg: {
          primary: '#0a0a0a',
          secondary: '#141414',
          card: 'rgba(20, 20, 20, 0.6)',
          hover: 'rgba(46, 125, 50, 0.08)',
        },
        text: {
          primary: '#E8F5E8',
          secondary: 'rgba(232, 245, 232, 0.7)',
          muted: 'rgba(232, 245, 232, 0.5)',
        },
        border: {
          primary: 'rgba(46, 125, 50, 0.2)',
          secondary: 'rgba(46, 125, 50, 0.1)',
          accent: 'rgba(255, 193, 7, 0.3)',
        },
        success: '#4CAF50',
        warning: '#FFC107',
        error: '#F44336',
        info: '#2196F3',
        call: '#00cc44',
        put: '#ff073a',
      },
      backgroundImage: {
        'gradient-main': 'linear-gradient(135deg, #0a0a0a 0%, #111111 25%, #0d1a14 50%, #0a0a0a 100%)',
        'gradient-sidebar': 'linear-gradient(180deg, rgba(10, 10, 10, 0.98) 0%, rgba(20, 30, 20, 0.95) 30%, rgba(13, 26, 20, 0.95) 70%, rgba(10, 10, 10, 0.98) 100%)',
        'gradient-header': 'linear-gradient(135deg, rgba(27, 94, 32, 0.9) 0%, rgba(13, 79, 60, 0.9) 100%)',
        'gradient-button': 'linear-gradient(135deg, #2E7D32 0%, #4CAF50 100%)',
        'gradient-button-gold': 'linear-gradient(135deg, rgba(255, 193, 7, 0.9) 0%, rgba(255, 152, 0, 0.9) 50%, rgba(251, 140, 0, 0.9) 100%)',
        'gradient-card': 'linear-gradient(135deg, rgba(27, 62, 27, 0.6) 0%, rgba(10, 31, 10, 0.4) 100%)',
        'gradient-glow': 'radial-gradient(circle at center, rgba(46, 125, 50, 0.3) 0%, transparent 70%)',
        'gradient-nav-active': 'linear-gradient(135deg, #2E7D32 0%, #388E3C 100%)',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Noto Sans SC', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'slide-up': 'slide-up 0.5s ease-out',
        'fade-in': 'fade-in 0.5s ease-out',
        'scale-in': 'scale-in 0.3s ease-out',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(46, 125, 50, 0.3)' },
          '50%': { boxShadow: '0 0 40px rgba(46, 125, 50, 0.6)' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      boxShadow: {
        'glow': '0 0 20px rgba(46, 125, 50, 0.3)',
        'glow-lg': '0 0 40px rgba(46, 125, 50, 0.4)',
        'glow-accent': '0 0 20px rgba(255, 193, 7, 0.2)',
        'card': '0 4px 12px rgba(46, 125, 50, 0.2)',
        'card-hover': '0 6px 16px rgba(46, 125, 50, 0.3)',
      },
      borderRadius: {
        'xl': '12px',
        '2xl': '16px',
        '3xl': '24px',
      },
    },
  },
  plugins: [],
}

export default config
