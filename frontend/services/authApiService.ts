export interface UserDto {
  id: string;
  email: string;
  fullName?: string;
  role: 'USER' | 'ADMIN';
  emailVerified: boolean;
  accountLocked: boolean;
  preferredLanguage?: string;
  pendingGuides?: string[];
  createdAt?: string;
}

export interface AuthResponseDto {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserDto;
  verificationRequired?: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

import { API_BASE_URL } from '@/lib/apiConfig';
const AUTH_API_URL = `${API_BASE_URL}/auth`;
let currentUser: UserDto | null = null;
export class AdminOtpRequired extends Error {
  readonly expiresAt: number;
  readonly resendAt: number;
  readonly sent: boolean;
  constructor(window?: { expiresIn: number; resendIn: number; sent: boolean }) {
    super('ADMIN_OTP_REQUIRED');
    const now = Date.now();
    this.expiresAt = now + (window?.expiresIn ?? 300) * 1000;
    this.resendAt = now + (window?.resendIn ?? 60) * 1000;
    this.sent = window?.sent ?? true;
  }
}

export class RegistrationConflictError extends Error {
  constructor() { super('This email is already in use. Sign in or use a different email.'); }
}
export class AuthenticationError extends Error {
  readonly status = 401;
  constructor() { super('Your session has expired. Please log in again.'); }
}
type Csrf = { headerName: string; token: string };
let pendingLogin: { expires: number; token: Promise<Csrf | null> } | undefined;

async function requestCsrf(): Promise<Csrf> {
  const start = performance.now();
  const csrf = await fetch(AUTH_API_URL + '/csrf', { credentials: 'include', cache: 'no-store' });
  if (!csrf.ok) throw new Error('Unable to initialize secure request');
  const token: Csrf = await csrf.json();
  if (!token.headerName || !token.token) throw new Error('Missing CSRF token');
  performance.measure('pathwise.csrf', { start });
  return token;
}

// Keep one short-lived request in memory. Never replay a password or OTP submission.
export function prefetchLoginCsrf() {
  if (pendingLogin && pendingLogin.expires > Date.now()) return;
  pendingLogin = { expires: Date.now() + 60000, token: requestCsrf().catch(() => null) };
}

export async function sessionFetch(input: RequestInfo | URL, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  const method = (options.method || 'GET').toUpperCase();
  if (!['GET','HEAD','OPTIONS'].includes(method)) {
    const start = performance.now();
    const login = String(input) === AUTH_API_URL + '/login';
    const prepared = pendingLogin;
    pendingLogin = undefined;
    const cached = login && prepared && prepared.expires > Date.now() ? await prepared.token : null;
    const token = cached ?? await requestCsrf();
    if (login) performance.measure('pathwise.login.csrf_wait', { start });
    headers.set(token.headerName, token.token);
  }
  headers.delete('Authorization');
  const response = await fetch(input, { ...options, headers, credentials: 'include' });
  if (!options.signal?.aborted && response.status === 401 && currentUser && !String(input).includes('/auth/login')) authApiService.expireSession();
  return response;
}
async function post<T>(path: string, body: object): Promise<ApiResponse<T>> {
  const response = await sessionFetch(AUTH_API_URL + path, {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body)
  });
  if (path === '/register' && response.status === 409) throw new RegistrationConflictError();
  const result = await response.json().catch(() => ({success:false,message:'Request failed'}));
  if (path === '/login' && response.status === 428 && result.message === 'ADMIN_OTP_REQUIRED') {
    throw new AdminOtpRequired(result.challenge);
  }
  if (!response.ok || !result.success) throw new Error(result.message || 'Request failed');
  return result;
}
export const authApiService = {
  async login(email: string, password: string, rememberMe = false, otp?: string): Promise<AuthResponseDto> {
    const start = performance.now();
    const result = await post<AuthResponseDto>('/login', {email,password,rememberMe,otp});
    if (!result.data?.user) throw new AuthenticationError();
    performance.measure('pathwise.login.submit_to_response', { start });
    this.saveAuth(result.data); return result.data;
  },
  async register(email: string, password: string): Promise<AuthResponseDto> {
    const result = await post<AuthResponseDto>('/register',{email,password});
    if (!result.data) throw new Error('Registration incomplete'); return result.data;
  },
  async verifyOtp(email: string, otp: string, type: 'EMAIL_VERIFICATION' | 'PASSWORD_RESET' = 'EMAIL_VERIFICATION'): Promise<AuthResponseDto> {
    const result = await post<AuthResponseDto>('/verify-otp',{email,otp,type});
    if (!result.data) throw new Error('Verification incomplete'); return result.data;
  },
  async resendOtp(email: string, type: 'EMAIL_VERIFICATION' | 'PASSWORD_RESET' = 'EMAIL_VERIFICATION') {
    return (await post('/resend-otp',{email,type})).message;
  },
  async forgotPassword(email: string) { return (await post('/forgot-password',{email})).message; },
  async resetPassword(email: string, otp: string, newPassword: string) { return (await post('/reset-password',{email,otp,newPassword})).message; },
  async refreshToken(signal?: AbortSignal): Promise<AuthResponseDto | null> {
    try {
      const response = await sessionFetch(AUTH_API_URL + '/me', {cache:'no-store',signal});
      if (response.ok) {
        const result: ApiResponse<AuthResponseDto> = await response.json();
        if (!signal?.aborted && result.data?.user) { this.saveAuth(result.data); return result.data; }
      }
    } catch { /* fail closed */ }
    if (!signal?.aborted) this.clearAuth();
    return null;
  },
  async performRefresh() { return this.refreshToken(); },
  async authenticatedFetch(input: RequestInfo | URL, options: RequestInit = {}) {
    const response = await sessionFetch(input, options);
    if (response.status === 401) { this.expireSession(); throw new AuthenticationError(); }
    return response;
  },
  expireSession() { this.clearAuth(); if (typeof window !== 'undefined') window.dispatchEvent(new Event('pathwise:session-expired')); },
  async logout() { await post('/logout',{}); this.clearAuth(); },
  saveAuth(data: AuthResponseDto) { pendingLogin = undefined; this.clearAuth(); currentUser = data.user; },
  clearAuth() {
    if (currentUser) pendingLogin = undefined;
    currentUser = null;
    if (typeof window !== 'undefined') {
      try {
        for (const key of ['pathwise_token','pathwise_refresh_token','pathwise_user']) localStorage.removeItem(key);
      } catch { /* No authentication state depends on local storage. */ }
    }
  },
  getStoredUser() { return currentUser; },
  getStoredToken(): string | null { return null; },
  getAccessToken(): string | null { return null; },
  isAdmin() { return currentUser?.role === 'ADMIN'; }
};
