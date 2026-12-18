import React, { Suspense } from 'react';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { FloatingChatWidget } from '@/components/chat/FloatingChatWidget';
import { AdminLayoutClient } from '@/components/admin/AdminLayoutClient';

export const metadata = {
  title: 'PathWise UGC Admin Portal',
  description: 'PathWise University Admissions Handbook Admin Portal & Academic Management',
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminLayoutClient>
      <div className="pw-admin flex flex-col lg:flex-row h-screen bg-[#F8FAFC] text-slate-900 font-sans overflow-hidden relative">
        <Suspense fallback={<aside className="w-64 bg-white border-r border-slate-200/80 hidden lg:flex" />}>
          <AdminSidebar />
        </Suspense>
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          <main className="flex-1 p-3 sm:p-5 md:p-8 max-w-7xl w-full mx-auto pb-16">
            <Suspense
              fallback={
                <div className="space-y-6 animate-pulse">
                  <div className="h-10 w-52 bg-slate-200/80 rounded-xl" />
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="h-24 bg-slate-100 rounded-xl border border-slate-200/60" />
                    ))}
                  </div>
                  <div className="h-96 bg-slate-100/80 rounded-2xl border border-slate-200/60" />
                </div>
              }
            >
              {children}
            </Suspense>
          </main>
        </div>

        {/* Floating Admin Assistant */}
        <FloatingChatWidget themeColor="admin" />
      </div>
    </AdminLayoutClient>
  );
}
