'use client';
import { useTranslation } from 'react-i18next';

import React, { useState } from 'react';
import { Mail, Lock, ArrowLeft, Loader2 } from 'lucide-react';
import { Link, useNavigate, useLocation } from '@/lib/routerCompat';
import { InputField } from '@/components/InputField';
import { prefetchLoginCsrf } from '@/services/authApiService';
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
  const { login, isLoading } = useAuth();
  const toast = useToast();

  const searchParams = new URLSearchParams(location.search);
  const redirectQuery = searchParams.get('redirect');
  const isSessionExpired = searchParams.get('session') === 'expired';
  const navigationState = location.state as { from?: { pathname?: string } } | null;
  const requestedPath = navigationState?.from?.pathname || redirectQuery;
  const fromPath = requestedPath && /^\/(after-al|before-al|after-ol|admin)(?:\/|\?|$)/.test(requestedPath) && !requestedPath.includes('\\') ? requestedPath : null;

  const [email, setEmail] = useState('');
  React.useEffect(() => {
    localStorage.removeItem('pathwise_remembered_email');
    prefetchLoginCsrf();
  }, []);
  const [password, setPassword] = useState('');
  const [otpRequired, setOtpRequired] = useState(false);
  const [otp, setOtp] = useState('');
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || (otpRequired && !/^[0-9]{6}$/.test(otp))) return;

    try {
      setFieldErrors({});
      const started = performance.now();
      const authData = await login(email, password, rememberMe, otpRequired ? otp : undefined);
      if (typeof window !== 'undefined') {
        localStorage.setItem('pathwise_has_registered', 'true');
      }

      performance.clearMarks('pathwise.login.start');
      performance.mark('pathwise.login.start', { startTime: started });
      toast.success(t('authUi.k22'));

      // Check role & redirect to Admin dashboard, intended fromPath, or User's stage page
      if (authData.user.role === 'ADMIN') {
        navigate(typeof fromPath === 'string' && fromPath.startsWith('/admin/') ? fromPath : '/admin/documents');
      } else if (fromPath && !fromPath.startsWith('/admin')) {
        navigate(fromPath);
      } else {
        const savedStage = typeof window !== 'undefined' ? localStorage.getItem('pathwise_education_stage') : null;
        if (savedStage === 'al') {
          navigate('/after-al/results');
        } else {
          navigate('/before-al');
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('authUi.k24');
      if (msg === 'ADMIN_OTP_REQUIRED') {
        setOtpRequired(true);
        toast.info(t('authUi.k23'));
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
    }
  };

  const registerLink = redirectQuery ? `/register?redirect=${encodeURIComponent(redirectQuery)}` : '/register';

  return (
    <div className="min-h-screen bg-bg-main flex flex-col justify-center items-center px-4 py-12 relative font-sans">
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
        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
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

          {otpRequired && <InputField label={t('authUi.k17')} type="text" required value={otp} onChange={e => setOtp(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))} placeholder={t('authUi.k18')} />}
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
            className="w-full py-3.5 px-4 bg-deep-blue hover:bg-[#153860] disabled:opacity-70 disabled:cursor-not-allowed text-white font-semibold rounded-xl shadow-md shadow-deep-blue/20 transition-all active:scale-[0.99] mt-2 text-[15px] flex items-center justify-center gap-2 cursor-pointer"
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

        {/* Divider */}
        <div className="relative flex items-center justify-center my-7">
          <div className="border-t border-slate-200 w-full"></div>
          <span className="bg-bg-main px-3 text-xs text-slate-400 font-medium whitespace-nowrap">
            {t('authUi.k12')}
          </span>
          <div className="border-t border-slate-200 w-full"></div>
        </div>

        {/* Google Login Button */}
        <button
          type="button"
          onClick={() => toast.info(t('authUi.k25'))}
          className="w-full py-3 px-4 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-text-main font-semibold text-sm flex items-center justify-center gap-3 transition-colors shadow-xs cursor-pointer"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>{t('authUi.k13')}</span>
        </button>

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
    </div>
  );
}
