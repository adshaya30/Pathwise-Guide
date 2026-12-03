// Next.js inlines public environment variables at build time.
const production = process.env.NODE_ENV === 'production';
const fallback = production
  ? 'https://pathwise-guide.onrender.com/api'
  : 'http://localhost:8088/api';
const configured = (process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || fallback).trim().replace(/\/+$/, '');
const safeBase = production && /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?(?:\/|$)/i.test(configured)
  ? fallback
  : configured || fallback;
export const API_BASE_URL = safeBase.endsWith('/api') ? safeBase : safeBase + '/api';
