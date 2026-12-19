import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Job pages are dynamic (data refreshes every 2h); the CDN still caches
  // them per the revalidate settings on each page.
};

export default nextConfig;
