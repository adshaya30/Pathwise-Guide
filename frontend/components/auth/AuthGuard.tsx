'use client';

import { RooLoader } from '@/components/common/RooLoader';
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
      if (adminOnly || isUserRegistered()) {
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
    return <RooLoader size="page" label="Verifying access..." />;
  }

  return <>{children}</>;
};
