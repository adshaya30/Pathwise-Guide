'use client';

import { usePathname } from 'next/navigation';
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { authApiService, type UserDto, type AuthResponseDto } from '@/services/authApiService';
import { queryClient } from '@/lib/queryClient';
import { notify } from '@/lib/notifications';

interface AuthContextType {
  user: UserDto | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  sessionWarning: boolean;
  sessionExpired: boolean;
  warningSecondsLeft: number;
  extendSession: () => void;
  login: (email: string, password: string, rememberMe?: boolean, otp?: string) => Promise<AuthResponseDto>;
  register: (email: string, password: string) => Promise<AuthResponseDto>;
  verifyOtp: (email: string, otp: string, type?: 'EMAIL_VERIFICATION' | 'PASSWORD_RESET') => Promise<AuthResponseDto>;
  resendOtp: (email: string, type?: 'EMAIL_VERIFICATION' | 'PASSWORD_RESET') => Promise<string>;
  forgotPassword: (email: string) => Promise<string>;
  resetPassword: (email: string, otp: string, newPassword: string) => Promise<string>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);


function LoginRouteTiming() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || pathname === '/login') return;
    const mark = performance.getEntriesByName('pathwise.login.start', 'mark').pop();
    if (!mark) return;
    performance.clearMarks('pathwise.login.start');
    if (performance.now() - mark.startTime < 60000) {
      performance.measure('pathwise.login.submit_to_route', { start: mark.startTime });
    }
  }, [pathname]);
  return null;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const initialSession = React.useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    initialSession.current = controller;
    authApiService.refreshToken(controller.signal).then(data => {
      if (!controller.signal.aborted) setUser(data?.user ?? null);
    }).finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, []);
  const isAuthenticated = Boolean(user);
  const isAdmin = Boolean(isAuthenticated && user?.role === 'ADMIN');
  const sessionWarning = false;
  const [sessionExpired, setSessionExpired] = useState(false);
  useEffect(() => {
    const expired = () => { setUser(null); queryClient.clear(); setSessionExpired(true); };
    window.addEventListener('pathwise:session-expired', expired);
    try {
      for (const key of ['pathwise_saved_courses','pathwise_anon_id','pathwise_remembered_email']) localStorage.removeItem(key);
    } catch { /* Cookie-only session when storage is unavailable. */ }
    return () => window.removeEventListener('pathwise:session-expired', expired);
  }, []);
  const warningSecondsLeft = 120;

  const logout = useCallback(async () => {
    await authApiService.logout();
    queryClient.clear();
    try {
      (typeof window !== "undefined" && localStorage.removeItem('pathwise_saved_courses'));
      (typeof window !== "undefined" && localStorage.removeItem('pathwise_chat_session_id'));
    } catch {
      // ignore
    }
    setUser(null);
    notify.info('Signed out successfully', { description: 'You have been safely signed out.' });
  }, []);

  const extendSession = useCallback(() => {
    // no-op
  }, []);

  const login = async (email: string, password: string, rememberMe = false, otp?: string): Promise<AuthResponseDto> => {
    // An old anonymous /me response must not replace a fresh password login.
    initialSession.current?.abort();
    setIsLoading(true);
    try {
      const data = await authApiService.login(email, password, rememberMe, otp);
      queryClient.clear();
      setSessionExpired(false);
      setUser(data.user);
      return data;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (email: string, password: string): Promise<AuthResponseDto> => {
    setIsLoading(true);
    try {
      const data = await authApiService.register(email, password);
      notify.success('Account registered successfully', {
        description: data.verificationRequired === false ? 'Welcome to PathWise! You can now sign in.' : 'Welcome to PathWise! Please verify your email.',
      });
      return data;
    } finally {
      setIsLoading(false);
    }
  };

  const verifyOtp = async (email: string, otp: string, type: 'EMAIL_VERIFICATION' | 'PASSWORD_RESET' = 'EMAIL_VERIFICATION'): Promise<AuthResponseDto> => {
    setIsLoading(true);
    try {
      const data = await authApiService.verifyOtp(email, otp, type);
      queryClient.clear();
      setUser(null);
      notify.success('Verification successful', {
        description: 'Your account has been verified.',
      });
      return data;
    } finally {
      setIsLoading(false);
    }
  };

  const resendOtp = async (email: string, type: 'EMAIL_VERIFICATION' | 'PASSWORD_RESET' = 'EMAIL_VERIFICATION') => {
    try {
      const msg = await authApiService.resendOtp(email, type);
      notify.info('Verification code resent', {
        description: 'Please check your email inbox for the new code.',
      });
      return msg;
    } catch (error) {
      throw error;
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      const res = await authApiService.forgotPassword(email);
      notify.info('Password reset instructions sent', {
        description: 'Check your email inbox for reset instructions.',
      });
      return res;
    } catch (error) {
      throw error;
    }
  };

  const resetPassword = async (email: string, otp: string, newPassword: string) => {
    try {
      const res = await authApiService.resetPassword(email, otp, newPassword);
      notify.success('Password updated successfully', {
        description: 'You can now sign in with your new password.',
      });
      return res;
    } catch (error) {
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isAdmin,
        isLoading,
        sessionWarning,
        sessionExpired,
        warningSecondsLeft,
        extendSession,
        login,
        register,
        verifyOtp,
        resendOtp,
        forgotPassword,
        resetPassword,
        logout,
      }}
    >
      <React.Suspense fallback={null}><LoginRouteTiming /></React.Suspense>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
