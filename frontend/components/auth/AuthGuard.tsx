'use client';

import React, { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/routerCompat';
import { useAuth } from '@/context/AuthContext';
import { isUserRegistered } from '@/hooks/useAuthNavigation';

interface AuthGuardProps {
  children: React.ReactNode;
  adminOnly?: boolean;
}

export const AuthGuard: React.FC<AuthGuardProps> = ({ children, adminOnly = false }) => {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || isLoading) return;

    if (!isAuthenticated) {
      const currentPath = typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/';
      if (isUserRegistered()) {
        navigate(`/login?redirect=${encodeURIComponent(currentPath)}`, { replace: true });
      } else {
        navigate(`/register?redirect=${encodeURIComponent(currentPath)}`);
      }
      return;
    }

    if (adminOnly && !isAdmin) {
      navigate('/');
    }
  }, [mounted, isLoading, isAuthenticated, isAdmin, adminOnly, navigate]);

  if (!mounted || isLoading || !isAuthenticated || (adminOnly && !isAdmin)) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-deep-blue/20 border-t-deep-blue rounded-full animate-spin" />
          <p className="text-sm font-semibold text-slate-600">Verifying access...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
