/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const api = process.env.PUBLIC_API_URL || 'http://localhost:8001'
    return [{ source: '/api/:path*', destination: `${api}/api/:path*` }]
  },
}
module.exports = nextConfig
