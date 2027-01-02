/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    const apiOrigin = new URL(process.env.ENKAJI_API_ORIGIN || "https://www.enkaji.co.ke")
    if (apiOrigin.hostname === "enkaji.co.ke" || apiOrigin.hostname === "enkaji.vercel.app") {
      apiOrigin.hostname = "www.enkaji.co.ke"
    }
    return [
      {
        source: "/api/:path*",
        destination: `${apiOrigin.origin}/api/:path*`,
      },
    ]
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
}

export default nextConfig