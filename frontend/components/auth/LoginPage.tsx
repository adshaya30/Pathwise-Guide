'use client';
import { AuthLayout } from './AuthLayout';
import { useTranslation } from 'react-i18next';

import React, { useState } from 'react';
import { Mail, Lock, ArrowLeft, Loader2 } from 'lucide-react';
import { Link, useNavigate, useLocation } from '@/lib/routerCompat';
import { InputField } from '@/components/InputField';
import { AdminOtpStep } from './AdminOtpStep';
import { AdminOtpRequired, prefetchLoginCsrf } from '@/services/authApiService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface FieldErrors {
  email?: string;
  password?: string;
}

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const toast = useToast();

  const searchParams = new URLSearchParams(location.search);
  const redirectQuery = searchParams.get('redirect');
  const isSessionExpired = searchParams.get('session') === 'expired';
  const navigationState = location.state as { from?: { pathname?: string } } | null;
  const requestedPath = navigationState?.from?.pathname || redirectQuery;
  const fromPath = requestedPath && /^\/(after-al|before-al|after-ol|admin)(?:\/|\?|$)/.test(requestedPath) && !requestedPath.includes('\\') ? requestedPath : null;

  const [email, setEmail] = useState('');
  React.useEffect(() => {
    try { localStorage.removeItem('pathwise_remembered_email'); } catch { /* optional */ }
    prefetchLoginCsrf();
  }, []);
  const [password, setPassword] = useState('');
  const [challenge, setChallenge] = useState<AdminOtpRequired | null>(null);
  const [otpError, setOtpError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const validate = (): boolean => {
    const errors: FieldErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email.trim()) {
      errors.email = t('authUi.k19');
    } else if (!emailRegex.test(email.trim())) {
      errors.email = t('authUi.k20');
    }

    if (!password) {
      errors.password = t('authUi.k21');
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const submit = async (otp?: string) => {
    if (isLoading || !validate()) return;
    setIsLoading(true);
    setOtpError('');

    try {
      setFieldErrors({});
      const started = performance.now();
      const authData = await login(email, password, rememberMe, otp);
      let savedStage: string | null = null;
      try {
        localStorage.setItem('pathwise_has_registered', 'true');
        savedStage = localStorage.getItem('pathwise_education_stage');
      } catch { /* Keep navigation available with cookies only. */ }

      performance.clearMarks('pathwise.login.start');
      performance.mark('pathwise.login.start', { startTime: started });
      if (!authData.user.pendingGuides?.includes('language')) toast.success(t('authUi.k22'));

      // Check role & redirect to Admin dashboard, intended fromPath, or User's stage page
      if (authData.user.role === 'ADMIN') {
        navigate(fromPath && /^\/admin(?:\/|\?|$)/.test(fromPath) ? fromPath : '/admin/documents');
      } else if (fromPath && !fromPath.startsWith('/admin')) {
        navigate(fromPath);
      } else {
        if (savedStage === 'al') {
          navigate('/after-al/results');
        } else {
          navigate('/before-al');
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('authUi.k24');
      if (err instanceof AdminOtpRequired) {
        setChallenge(err);
      } else if (challenge) {
        setOtpError(msg === 'Invalid credentials' ? t('adminOtp.invalid') : msg);
      } else if (msg.toLowerCase().includes('locked')) {
        toast.error(msg, 6000);
        setFieldErrors({ password: msg });
      } else if (msg.toLowerCase().includes('attempts remaining') || msg.toLowerCase().includes('attempt remaining')) {
        setFieldErrors({ password: msg });
      } else if (msg.toLowerCase().includes('password') || msg.toLowerCase().includes('credentials')) {
        setFieldErrors({ password: t('authUi.k24') });
      } else if (msg.toLowerCase().includes('not found') || msg.toLowerCase().includes('sign up first')) {
        setFieldErrors({ email: 'No account found with this email. Please sign up.' });
      } else {
        toast.error(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (challenge) {
    return (
      <AuthLayout>
        <AdminOtpStep email={email} challenge={challenge} busy={isLoading}
          error={otpError} onSubmit={submit} onEdit={() => setOtpError('')}
          onBack={() => {
            setChallenge(null);
            setOtpError('');
            setPassword('');
          }} />
      </AuthLayout>
    );
  }

  const registerLink = redirectQuery ? `/register?redirect=${encodeURIComponent(redirectQuery)}` : '/register';

  return (
    <AuthLayout>
      {/* Back to Home Button */}
      <Link 
        to="/" 
        className="absolute top-6 left-6 flex items-center gap-2 text-secondary hover:text-text-main text-sm font-medium transition-colors"
      >
        <ArrowLeft size={16} />
        {t('authUi.k0')}
      </Link>

      <div className="w-full max-w-[460px] flex flex-col">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-[2rem] font-bold text-text-main mb-2 tracking-tight font-heading">
            {t('authUi.k2')}
          </h1>
          <p className="text-secondary text-[15px]">
            {t('authUi.k3')}{' '}
            <Link to={registerLink} className="text-deep-blue font-semibold hover:underline">
              {t('authUi.k4')}
            </Link>
          </p>
        </div>

        {isSessionExpired && (
          <div role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
            {t('authUi.k16')}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={event => { event.preventDefault(); void submit(); }} className="flex flex-col gap-5" noValidate>
          {/* Email Address */}
          <InputField
            label={t('authUi.k5')}
            type="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: undefined });
            }}
            placeholder="student@example.com"
            icon={<Mail size={18} />}
            error={fieldErrors.email}
          />

          {/* Password */}
          <InputField
            label={t('authUi.k7')}
            required
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: undefined });
            }}
            placeholder="••••••••••••"
            icon={<Lock size={18} />}
            showPasswordToggle
            error={fieldErrors.password}
          />

          {/* Remember me & Forgot password */}
          <div className="flex items-center justify-between mt-1 text-sm">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-deep-blue focus:ring-deep-blue/20"
              />
              <span className="text-secondary font-medium">{t('authUi.k8')}</span>
            </label>
            <Link to="/forgot-password" className="text-deep-blue font-semibold hover:underline">
              {t('authUi.k9')}
            </Link>
          </div>

          {/* Log In Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 px-4 bg-deep-blue hover:bg-deep-blue-hover disabled:opacity-70 disabled:cursor-not-allowed text-white font-semibold rounded-xl shadow-md shadow-deep-blue/20 transition-all active:scale-[0.99] mt-2 text-[15px] flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>{t('authUi.k11')}</span>
              </>
            ) : (
              t('authUi.k10')
            )}
          </button>
        </form>

        {/* Bottom Footer Link */}
        <div className="text-center mt-7">
          <p className="text-sm text-secondary">
            {t('authUi.k14')}{' '}
            <Link to={registerLink} className="text-deep-blue font-semibold hover:underline">
              {t('authUi.k15')}
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}
