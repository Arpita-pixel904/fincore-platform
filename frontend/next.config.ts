import type { NextConfig } from 'next';

const BACKEND_INTERNAL_URL =
  process.env.BACKEND_INTERNAL_URL || 'https://fincore-backend-enms.onrender.com';
const ANALYTICS_INTERNAL_URL =
  process.env.ANALYTICS_INTERNAL_URL || 'https://fincore-analytics-service.onrender.com';

const nextConfig: NextConfig = {
  skipTrailingSlashRedirect: true,
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${BACKEND_INTERNAL_URL}/api/:path*`,
      },
      {
        source: '/health',
        destination: `${BACKEND_INTERNAL_URL}/health`,
      },
      {
        source: '/analytics/:path*',
        destination: `${ANALYTICS_INTERNAL_URL}/:path*`,
      },
    ];
  },
};

export default nextConfig;