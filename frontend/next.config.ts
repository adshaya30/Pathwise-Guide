import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [{
      source: '/sw.js',
      headers: [
        { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
        { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
        { key: 'Service-Worker-Allowed', value: '/' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
      ],
    }];
  },
  async redirects() {
    return [
      // Old admin bookmarks. Unavailable sections return to the dashboard.
      { source: '/admin/dashboard', destination: '/admin', permanent: false },
      { source: '/admin/upload', destination: '/admin/documents', permanent: false },
      { source: '/admin/document-preview', destination: '/admin/documents', permanent: false },
      { source: '/admin/data-quality', destination: '/admin/extracted-records', permanent: false },
      { source: '/admin/university-courses', destination: '/admin/courses', permanent: false },
      ...['universities', 'users', 'districts', 'audit-logs', 'settings'].map(section => ({
        source: `/admin/${section}`, destination: '/admin', permanent: false,
      })),
      { source: '/after-ol/goal', destination: '/before-al/career', permanent: false },
      { source: '/before-al/goal', destination: '/before-al/career', permanent: false },
      { source: '/after-ol/interests', destination: '/before-al/interest', permanent: false },
      { source: '/before-al/interests', destination: '/before-al/interest', permanent: false },
      { source: '/after-ol/subjects', destination: '/before-al/streams-and-subjects', permanent: false },
      { source: '/before-al/subjects', destination: '/before-al/streams-and-subjects', permanent: false },
      { source: '/after-ol/study-options', destination: '/before-al/course', permanent: false },
      { source: '/before-al/study-options', destination: '/before-al/course', permanent: false },
      { source: '/after-ol/saved', destination: '/before-al/saved-courses', permanent: false },
      { source: '/before-al/saved', destination: '/before-al/saved-courses', permanent: false },
      { source: '/after-ol/ai', destination: '/before-al/pathwise-ai', permanent: false },
      { source: '/before-al/ai', destination: '/before-al/pathwise-ai', permanent: false },
      { source: '/after-ol/pathways', destination: '/before-al/streams-and-subjects', permanent: false },
      { source: '/before-al/pathways', destination: '/before-al/streams-and-subjects', permanent: false },
      { source: '/after-ol/:path*', destination: '/before-al/:path*', permanent: false },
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
        // Preserve Next's scoped class exports for component CSS modules.
        condition: { not: { path: "*.module.css" } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
