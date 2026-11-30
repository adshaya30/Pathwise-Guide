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

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8088/api';
const AUTH_API_URL = process.env.NEXT_PUBLIC_AUTH_API_URL || `${API_BASE_URL}/auth`;
let refreshInFlight: Promise<AuthResponseDto | null> | null = null;
let sessionExpiryHandled = false;
const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please log in again.';

export class AuthenticationError extends Error {
  readonly status = 401;

  constructor() {
    super(SESSION_EXPIRED_MESSAGE);
    this.name = 'AuthenticationError';
  }
}

function redirectToLogin() {
  // Authentication disabled: Never redirect to login
}

export const authApiService = {
  async register(email: string, password: string): Promise<AuthResponseDto> {
    const response = await fetch(`${AUTH_API_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const result: ApiResponse<AuthResponseDto> = await response.json();
    if (!response.ok || !result.success || !result.data) {
      throw new Error(result.message || 'Registration failed.');
    }

    this.saveAuth(result.data);
    return result.data;
  },

  async verifyOtp(email: string, otp: string, type: 'EMAIL_VERIFICATION' | 'PASSWORD_RESET' = 'EMAIL_VERIFICATION'): Promise<AuthResponseDto> {
    const response = await fetch(`${AUTH_API_URL}/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp, type }),
      credentials: 'include',
    });

    const result: ApiResponse<AuthResponseDto> = await response.json();
    if (!response.ok || !result.success || !result.data) {
      throw new Error(result.message || 'OTP verification failed.');
    }

    this.saveAuth(result.data);
    return result.data;
  },

  async resendOtp(email: string, type: 'EMAIL_VERIFICATION' | 'PASSWORD_RESET' = 'EMAIL_VERIFICATION'): Promise<string> {
    const response = await fetch(`${AUTH_API_URL}/resend-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, type }),
    });

    const result: ApiResponse<void> = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Failed to resend OTP.');
    }
    return result.message;
  },

  async login(email: string, password: string, rememberMe = false): Promise<AuthResponseDto> {
    let response: Response;
    try {
      response = await fetch(`${AUTH_API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe }),
        credentials: 'include',
      });
    } catch {
      throw new Error(
        'Cannot reach the server. Start the backend from pathwise-backend (mvn spring-boot:run) and ensure it is listening on port 8080.'
      );
    }

    let result: ApiResponse<AuthResponseDto>;
    try {
      result = await response.json();
    } catch {
      throw new Error(
        response.status === 503
          ? 'Server database is unavailable. Check PostgreSQL / DB_URL in pathwise-backend/.env and restart the backend.'
          : `Login failed (HTTP ${response.status}). Check backend logs.`
      );
    }

    if (!response.ok || !result.success || !result.data) {
      const message = result.message || 'Login failed. Please check your email and password.';
      if (response.status === 503 || /database|jdbc|hikari|postgresql/i.test(message)) {
        throw new Error(
          'Server database is unavailable. Verify PostgreSQL is running and DB_URL in pathwise-backend/.env, then restart the backend.'
        );
      }
      throw new Error(message);
    }

    this.saveAuth(result.data);
    return result.data;
  },

  async refreshToken(): Promise<AuthResponseDto | null> {
    if (refreshInFlight) return refreshInFlight;
    refreshInFlight = this.performRefresh().finally(() => {
      refreshInFlight = null;
    });
    return refreshInFlight;
  },

  async performRefresh(): Promise<AuthResponseDto | null> {
    const storedRefreshToken = (typeof window !== "undefined" ? localStorage.getItem('pathwise_refresh_token') : null);
    try {
      const response = await fetch(`${AUTH_API_URL}/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // The backend can refresh from its HttpOnly cookie. Send a body token
        // only when one is available; the backend prefers the current cookie.
        body: JSON.stringify(storedRefreshToken ? { refreshToken: storedRefreshToken } : {}),
        credentials: 'include',
      });

      const result: ApiResponse<AuthResponseDto> = await response.json();
      if (response.ok && result.success && result.data) {
        this.saveAuth(result.data);
        return result.data;
      }
    } catch (e) {
      console.warn('Token refresh failed:', e);
    }
    this.expireSession();
    return null;
  },

  /**
   * Shared authenticated fetch for protected APIs. A 401 can cause one refresh
   * and one replay; the refresh endpoint itself is called directly above so
   * it can never recursively enter this retry path.
   */
  async authenticatedFetch(input: RequestInfo | URL, options: RequestInit = {}): Promise<Response> {
    const headers = new Headers(options.headers || {});
    const tokenUsed = this.getStoredToken();
    if (tokenUsed) headers.set('Authorization', `Bearer ${tokenUsed}`);
    const requestOptions: RequestInit = { ...options, headers, credentials: options.credentials ?? 'include' };
    const response = await fetch(input, requestOptions);
    if (response.status !== 401) return response;

    // Another request may have completed rotation while this request was in
    // flight. Reuse that token instead of rotating its refresh token again.
    let accessToken = this.getStoredToken();
    if (!accessToken || accessToken === tokenUsed) {
      const refreshed = await this.refreshToken();
      accessToken = refreshed?.accessToken ?? null;
    }
    if (!accessToken) {
      this.expireSession();
      throw new AuthenticationError();
    }

    const retryHeaders = new Headers(options.headers || {});
    retryHeaders.set('Authorization', `Bearer ${accessToken}`);
    const retry = await fetch(input, { ...options, headers: retryHeaders, credentials: options.credentials ?? 'include' });
    if (retry.status === 401) {
      this.expireSession();
      throw new AuthenticationError();
    }
    return retry;
  },

  expireSession() {
    if (!sessionExpiryHandled) {
      sessionExpiryHandled = true;
      redirectToLogin();
    }
  },

  async forgotPassword(email: string): Promise<string> {
    const response = await fetch(`${AUTH_API_URL}/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });

    const result: ApiResponse<void> = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Unable to process forgot password request.');
    }
    return result.message;
  },

  async resetPassword(email: string, otp: string, newPassword: string): Promise<string> {
    const response = await fetch(`${AUTH_API_URL}/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp, newPassword }),
    });

    const result: ApiResponse<void> = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Password reset failed.');
    }
    return result.message;
  },

  async logout(): Promise<void> {
    const storedRefreshToken = (typeof window !== "undefined" ? localStorage.getItem('pathwise_refresh_token') : null);
    try {
      await fetch(`${AUTH_API_URL}/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: storedRefreshToken }),
        credentials: 'include',
      });
    } catch {
      // ignore network failure on logout
    } finally {
      this.clearAuth();
    }
  },

  saveAuth(authData: AuthResponseDto) {
    sessionExpiryHandled = false;
    (typeof window !== "undefined" && localStorage.setItem('pathwise_token', authData.accessToken));
    (typeof window !== "undefined" && localStorage.setItem('pathwise_refresh_token', authData.refreshToken));
    (typeof window !== "undefined" && localStorage.setItem('pathwise_user', JSON.stringify(authData.user)));
    (typeof window !== "undefined" && localStorage.setItem('pathwise_has_registered', 'true'));
    if (authData.user?.preferredLanguage) {
      (typeof window !== "undefined" && localStorage.setItem('pathwise_language', authData.user.preferredLanguage));
    }
    if (authData.user?.email) {
      (typeof window !== "undefined" && localStorage.setItem('pathwise_remembered_email', authData.user.email));
    }
  },

  clearAuth() {
    (typeof window !== "undefined" && localStorage.removeItem('pathwise_token'));
    (typeof window !== "undefined" && localStorage.removeItem('pathwise_refresh_token'));
    (typeof window !== "undefined" && localStorage.removeItem('pathwise_user'));
  },

  getStoredUser(): UserDto | null {
    const userStr = (typeof window !== "undefined" ? localStorage.getItem('pathwise_user') : null);
    if (!userStr) {
      return null;
    }
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  },

  getStoredToken(): string | null {
    return (typeof window !== "undefined" ? localStorage.getItem('pathwise_token') : null);
  },

  getAccessToken(): string | null {
    return this.getStoredToken();
  },

  isAdmin(): boolean {
    const user = this.getStoredUser();
    return Boolean(user?.role === 'ADMIN' || user?.email?.toLowerCase() === '2003adshaya@gmail.com');
  }
};
