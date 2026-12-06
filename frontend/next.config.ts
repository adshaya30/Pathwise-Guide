import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const backend = process.env.PATHWISE_BACKEND_ORIGIN || (process.env.NODE_ENV === 'production' ? 'https://pathwise-guide.onrender.com' : 'http://localhost:8088');
    return [{ source: '/backend-api/:path*', destination: backend.replace(/\/+$/, '') + '/api/:path*' }];
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
