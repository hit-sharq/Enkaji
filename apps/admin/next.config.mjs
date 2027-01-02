/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    const origin = process.env.ENKAJI_API_ORIGIN || "https://enkaji.vercel.app"
    return [
      {
        source: "/api/:path*",
        destination: `${origin}/api/:path*`,
      },
    ]
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
}

export default nextConfig