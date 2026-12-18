import type { ReactNode } from 'react';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="pw-auth font-sans">
      <div className="pw-auth-panel">
        <div className="pw-auth-brand">
          <span className="pw-brand">PathWise</span>
        </div>
        {children}
      </div>
    </main>
  );
}
