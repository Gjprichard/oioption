import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // Heideger系统配色方案 - 墨绿色专业金融风格
      colors: {
        // 主色调
        primary: {
          DEFAULT: '#2E7D32',
          light: '#4CAF50',
          dark: '#1B5E20',
        },
        // 强调色 - 金色 (与Logo呼应)
        accent: {
          DEFAULT: '#FFC107',
          glow: 'rgba(255, 193, 7, 0.18)',
        },
        // 背景色
        bg: {
          primary: '#0A0A0A',
          secondary: '#0A1F0A',
          card: 'rgba(27, 62, 27, 0.3)',
          hover: 'rgba(46, 125, 50, 0.1)',
        },
        // 文字色
        text: {
          primary: '#E8F5E8',
          secondary: 'rgba(232, 245, 232, 0.7)',
          muted: 'rgba(232, 245, 232, 0.5)',
        },
        // 边框色
        border: {
          primary: 'rgba(46, 125, 50, 0.2)',
          secondary: 'rgba(46, 125, 50, 0.1)',
        },
        // 状态色
        success: '#4CAF50',
        warning: '#FFC107',
        error: '#F44336',
        info: '#2196F3',
        // 期权专用色
        call: '#00cc44',
        put: '#ff073a',
      },
      // 渐变背景
      backgroundImage: {
        'gradient-main': 'linear-gradient(135deg, #0A1F0A 0%, #0A0A0A 70%)',
        'gradient-button': 'linear-gradient(135deg, #2E7D32 0%, #4CAF50 100%)',
        'gradient-card': 'linear-gradient(135deg, rgba(27, 62, 27, 0.6) 0%, rgba(10, 31, 10, 0.4) 100%)',
        'gradient-glow': 'radial-gradient(circle at center, rgba(46, 125, 50, 0.3) 0%, transparent 70%)',
      },
      // 字体
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Noto Sans SC', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      // 动画
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'slide-up': 'slide-up 0.5s ease-out',
        'slide-down': 'slide-down 0.5s ease-out',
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
        'slide-down': {
          '0%': { transform: 'translateY(-20px)', opacity: '0' },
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
      // 阴影
      boxShadow: {
        'glow': '0 0 20px rgba(46, 125, 50, 0.3)',
        'glow-lg': '0 0 40px rgba(46, 125, 50, 0.4)',
        'glow-accent': '0 0 20px rgba(255, 193, 7, 0.2)', // 金色光晕
        'card': '0 8px 32px rgba(0, 0, 0, 0.37)',
      },
      // 滤镜
      dropShadow: {
        'logo': [
            '0 18px 54px rgba(46, 125, 50, 0.35)',
            '0 4px 12px rgba(255, 193, 7, 0.18)'
        ], // 模仿 auth.py 中的 Logo 阴影
      },
      // 边框圆角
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

