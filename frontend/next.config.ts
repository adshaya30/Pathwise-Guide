import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: '/after-ol/goal', destination: '/after-ol/career', permanent: false },
      { source: '/after-ol/interests', destination: '/after-ol/interest', permanent: false },
      { source: '/after-ol/subjects', destination: '/after-ol/streams-and-subjects', permanent: false },
      { source: '/after-ol/study-options', destination: '/after-ol/course', permanent: false },
      { source: '/after-ol/saved', destination: '/after-ol/saved-courses', permanent: false },
      { source: '/after-ol/ai', destination: '/after-ol/pathwise-ai', permanent: false },
      { source: '/after-ol/pathways', destination: '/after-ol/streams-and-subjects', permanent: false },
    ];
  },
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
