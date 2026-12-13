'use client';

import React from 'react';
import NextLink, { LinkProps as NextLinkProps } from 'next/link';
import { useRouter, usePathname, useSearchParams as useNextSearchParams } from 'next/navigation';

export function useNavigate() {
  const router = useRouter();
  return React.useCallback((to: string | number, options?: { replace?: boolean; state?: unknown }) => {
    if (typeof to === 'number') {
      if (typeof window !== 'undefined' && to === -1) {
        window.history.back();
      }
      return;
    }
    if (options?.replace) {
      router.replace(to);
    } else {
      router.push(to);
    }
  }, [router]);
}

export function useLocation() {
  const pathname = usePathname();
  const searchParams = useNextSearchParams();
  const queryString = searchParams?.toString();
  return {
    pathname: pathname || '',
    search: queryString ? `?${queryString}` : '',
    hash: '',
    state: null,
    key: 'default',
  };
}

export function useSearchParams() {
  const searchParams = useNextSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const setSearchParams = (
    nextInit: URLSearchParams | Record<string, string | string[]> | string,
    options?: { replace?: boolean }
  ) => {
    const params = new URLSearchParams(
      typeof nextInit === 'string'
        ? nextInit
        : nextInit instanceof URLSearchParams
        ? nextInit.toString()
        : Object.entries(nextInit).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
    );
    const url = `${pathname}?${params.toString()}`;
    if (options?.replace) {
      router.replace(url);
    } else {
      router.push(url);
    }
  };

  return [searchParams, setSearchParams] as const;
}

export interface LinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to?: string;
  href?: string;
}

export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(({ to, href, children, ...props }, ref) => {
  const target = to || href || '#';
  return (
    <NextLink ref={ref} href={target} {...props}>
      {children}
    </NextLink>
  );
});
Link.displayName = 'Link';

export interface NavLinkProps extends Omit<LinkProps, 'className'> {
  className?: string | ((props: { isActive: boolean }) => string);
}

export const Outlet: React.FC = () => null;

export const NavLink = React.forwardRef<HTMLAnchorElement, NavLinkProps>(
  ({ to, href, className, children, ...props }, ref) => {
    const pathname = usePathname();
    const target = to || href || '#';
    const isActive = pathname === target || (target !== '/' && pathname.startsWith(target));

    const computedClass = typeof className === 'function' ? className({ isActive }) : className;

    return (
      <NextLink ref={ref} href={target} className={computedClass} {...props}>
        {children}
      </NextLink>
    );
  }
);
NavLink.displayName = 'NavLink';
