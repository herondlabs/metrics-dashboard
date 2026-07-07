import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // The Vercel project still has its Output Directory overridden to "build" (left over
  // from the Evidence setup and sticky in the dashboard). Emit the Next.js build output
  // there so Vercel finds routes-manifest.json etc. instead of the default ".next".
  distDir: "build",
}

export default nextConfig
