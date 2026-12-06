export interface UserDto {
  id: string;
  email: string;
  fullName?: string;
  role: 'USER' | 'ADMIN';
  emailVerified: boolean;
  accountLocked: boolean;
  preferredLanguage?: string;
  createdAt?: string;
}

export interface AuthResponseDto {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserDto;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

import { API_BASE_URL } from '@/lib/apiConfig';
const AUTH_API_URL = `${API_BASE_URL}/auth`;
let currentUser: UserDto | null = null;
export class AuthenticationError extends Error {
  readonly status = 401;
  constructor() { super('Your session has expired. Please log in again.'); }
}
export async function sessionFetch(input: RequestInfo | URL, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  const method = (options.method || 'GET').toUpperCase();
  if (!['GET','HEAD','OPTIONS'].includes(method)) {
    const csrf = await fetch(AUTH_API_URL + '/csrf', { credentials: 'include', cache: 'no-store' });
    if (!csrf.ok) throw new Error('Unable to initialize secure request');
    const token = await csrf.json();
    headers.set(token.headerName, token.token);
  }
  headers.delete('Authorization');
  const response = await fetch(input, { ...options, headers, credentials: 'include', cache: 'no-store' });
  if (response.status === 401 && currentUser && !String(input).includes('/auth/')) authApiService.expireSession();
  return response;
}
async function post<T>(path: string, body: object): Promise<ApiResponse<T>> {
  const response = await sessionFetch(AUTH_API_URL + path, {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body)
  });
  const result = await response.json().catch(() => ({success:false,message:'Request failed'}));
  if (!response.ok || !result.success) throw new Error(result.message || 'Request failed');
  return result;
}
export const authApiService = {
  async login(email: string, password: string, rememberMe = false, otp?: string): Promise<AuthResponseDto> {
    const result = await post<AuthResponseDto>('/login', {email,password,rememberMe,otp});
    if (!result.data?.user) throw new AuthenticationError();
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
  async refreshToken(): Promise<AuthResponseDto | null> {
    try {
      const response = await sessionFetch(AUTH_API_URL + '/me', {cache:'no-store'});
      if (response.ok) {
        const result: ApiResponse<AuthResponseDto> = await response.json();
        if (result.data?.user) { this.saveAuth(result.data); return result.data; }
      }
    } catch { /* fail closed */ }
    this.clearAuth(); return null;
  },
  async performRefresh() { return this.refreshToken(); },
  async authenticatedFetch(input: RequestInfo | URL, options: RequestInit = {}) {
    const response = await sessionFetch(input, options);
    if (response.status === 401) { this.expireSession(); throw new AuthenticationError(); }
    return response;
  },
  expireSession() { this.clearAuth(); if (typeof window !== 'undefined') window.dispatchEvent(new Event('pathwise_session_expired')); },
  async logout() { await post('/logout',{}); this.clearAuth(); },
  saveAuth(data: AuthResponseDto) { this.clearAuth(); currentUser = data.user; },
  clearAuth() {
    currentUser = null;
    if (typeof window !== 'undefined') {
      for (const key of ['pathwise_token','pathwise_refresh_token','pathwise_user']) localStorage.removeItem(key);
    }
  },
  getStoredUser() { return currentUser; },
  getStoredToken(): string | null { return null; },
  getAccessToken(): string | null { return null; },
  isAdmin() { return currentUser?.role === 'ADMIN'; }
};
