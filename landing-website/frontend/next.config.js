const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline'",
  "connect-src 'self' https: ws: wss:",
].join('; ')

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: contentSecurityPolicy,
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'X-Frame-Options',
    value: 'SAMEORIGIN',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  // 输出模式：standalone 用于 Docker 部署
  output: 'standalone',
  poweredByHeader: false,
  
  // 国际化说明：项目使用 App Router + 自定义 I18nProvider（lib/i18n.tsx）
  // 不使用 next.config.js 的 i18n 配置（仅适用于 Pages Router）
  // 图片优化配置
  images: {
    domains: [],
    // 本地截图使用原生img标签，不经过Next.js优化
    // 这样可以保持原始清晰度
    // Standalone Docker image does not include sharp; keep image serving deterministic
    // and avoid runtime optimizer errors in production.
    unoptimized: true,
    // 设备尺寸断点
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    // 图片尺寸断点
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384, 512, 1024],
    // 高质量格式（仅用于非截图图片）
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60,
  },
  // 严格模式
  reactStrictMode: true,
  turbopack: {
    root: __dirname,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ]
  },
}

module.exports = nextConfig
