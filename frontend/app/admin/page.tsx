'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  UploadCloud,
  FileCheck2,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Files,
  ArrowUpRight,
  BookOpen,
  SlidersHorizontal,
  GraduationCap,
  RefreshCw,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { useDashboardStatsQuery } from '@/hooks/useAdminQueries';
import { DashboardStats } from '@/types/admin';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { TableSkeletonRows } from '@/components/admin/Skeleton';

export default function AdminDashboardPage() {
  const { data: stats, isLoading: isQueryLoading, isFetching, error: queryError, refetch } = useDashboardStatsQuery();

  const isLoading = isQueryLoading && !stats;
  const error = queryError instanceof Error ? queryError.message : null;

  return (
    <div className="pw-control space-y-7">
      <AdminHeader
        title="Admin Control Center"
        description="University Grants Commission (UGC) Handbook Extraction & Academic Data Management"
      />

      {/* Error Alert */}
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200/90 bg-red-50/80 p-4 text-sm text-red-700 flex flex-wrap gap-3 items-center justify-between shadow-xs"
        >
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-red-200 rounded-xl text-xs font-bold text-red-700 hover:bg-red-50 transition-all shadow-2xs cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Metrics Grid */}
      <section>
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Handbook Extraction Metrics
          </h2>
          <button
            type="button"
            onClick={() => refetch()}
            title="Refresh metrics"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200/90 bg-white text-[11px] font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-all shadow-2xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin text-blue-600' : ''}`} />
            <span>{isFetching ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>

        <div className="pw-metrics grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-7 gap-3.5">
          {/* Total Uploaded */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Total Uploaded
              </span>
              <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                <Files className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl md:text-3xl font-extrabold mt-3 text-slate-900 font-heading">
              {isLoading ? (
                <span className="inline-block w-8 h-7 bg-slate-200/70 animate-pulse rounded" />
              ) : (
                stats?.totalUploaded ?? 0
              )}
            </p>
          </div>

          {/* Completed */}
          <div className="bg-white rounded-2xl border border-emerald-200/80 p-4 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                Completed
              </span>
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl md:text-3xl font-extrabold mt-3 text-emerald-800 font-heading">
              {isLoading ? (
                <span className="inline-block w-8 h-7 bg-emerald-100 animate-pulse rounded" />
              ) : (
                stats?.completed ?? 0
              )}
            </p>
          </div>

          {/* Processing */}
          <div className="bg-white rounded-2xl border border-blue-200/80 p-4 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">
                Processing
              </span>
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#2563eb] flex items-center justify-center">
                <Clock className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl md:text-3xl font-extrabold mt-3 text-[#2563eb] font-heading">
              {isLoading ? (
                <span className="inline-block w-8 h-7 bg-blue-100 animate-pulse rounded" />
              ) : (
                stats?.processing ?? 0
              )}
            </p>
          </div>

          {/* Failed */}
          <div className="bg-white rounded-2xl border border-rose-200/80 p-4 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">
                Failed
              </span>
              <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl md:text-3xl font-extrabold mt-3 text-rose-700 font-heading">
              {isLoading ? (
                <span className="inline-block w-8 h-7 bg-rose-100 animate-pulse rounded" />
              ) : (
                stats?.failed ?? 0
              )}
            </p>
          </div>

          {/* Pending Review */}
          <div className="bg-white rounded-2xl border border-amber-200/80 p-4 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">
                Pending Review
              </span>
              <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl md:text-3xl font-extrabold mt-3 text-amber-800 font-heading">
              {isLoading ? (
                <span className="inline-block w-8 h-7 bg-amber-100 animate-pulse rounded" />
              ) : (
                stats?.pendingVerification ?? 0
              )}
            </p>
          </div>

          {/* Approved */}
          <div className="bg-white rounded-2xl border border-emerald-200/80 p-4 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                Approved
              </span>
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <FileCheck2 className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl md:text-3xl font-extrabold mt-3 text-emerald-800 font-heading">
              {isLoading ? (
                <span className="inline-block w-8 h-7 bg-emerald-100 animate-pulse rounded" />
              ) : (
                stats?.approved ?? 0
              )}
            </p>
          </div>

          {/* Rejected */}
          <div className="bg-white rounded-2xl border border-rose-200/80 p-4 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">
                Rejected
              </span>
              <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                <XCircle className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl md:text-3xl font-extrabold mt-3 text-rose-700 font-heading">
              {isLoading ? (
                <span className="inline-block w-8 h-7 bg-rose-100 animate-pulse rounded" />
              ) : (
                stats?.rejected ?? 0
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Quick Action Navigation Cards */}
      <section>
        <div className="mb-3.5">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Administrative Modules
          </h2>
        </div>

        <div className="pw-modules grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Upload Handbook */}
          <Link
            href="/admin/documents"
            className="group p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs hover:shadow-xl hover:border-slate-300 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between cursor-pointer"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200/60 text-[#2563eb] flex items-center justify-center mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                <UploadCloud className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 font-heading group-hover:text-[#2563eb] transition-colors">
                  Upload Handbook
                </h3>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#2563eb] transition-colors" />
              </div>
              <p className="text-xs text-slate-500 leading-relaxed mt-2 font-normal">
                Upload UGC PDF handbooks for automated AI extraction.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-bold text-[#2563eb]">
              <span>Manage Documents</span>
              <span>→</span>
            </div>
          </Link>

          {/* Review Staged Data */}
          <Link
            href="/admin/extracted-records"
            className="group p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs hover:shadow-xl hover:border-slate-300 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between cursor-pointer"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200/60 text-amber-700 flex items-center justify-center mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                <FileCheck2 className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 font-heading group-hover:text-amber-700 transition-colors">
                  Review Staged Data
                </h3>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-amber-700 transition-colors" />
              </div>
              <p className="text-xs text-slate-500 leading-relaxed mt-2 font-normal">
                Validate, edit and approve extracted academic records.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-bold text-amber-800">
              <span>Inspect Records</span>
              <span>→</span>
            </div>
          </Link>

          {/* 25-District Cutoffs */}
          <Link
            href="/admin/cutoffs"
            className="group p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs hover:shadow-xl hover:border-slate-300 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between cursor-pointer"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#E6F5F2] border border-[#B3E5DC]/80 text-[#0D645B] flex items-center justify-center mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                <SlidersHorizontal className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 font-heading group-hover:text-[#0D645B] transition-colors">
                  25-District Cutoffs
                </h3>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#0D645B] transition-colors" />
              </div>
              <p className="text-xs text-slate-500 leading-relaxed mt-2 font-normal">
                View & edit Z-scores across all 25 Sri Lankan administrative districts.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-bold text-[#0D645B]">
              <span>Configure Z-Scores</span>
              <span>→</span>
            </div>
          </Link>

          {/* Academic Courses */}
          <Link
            href="/admin/courses"
            className="group p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs hover:shadow-xl hover:border-slate-300 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between cursor-pointer"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 text-[#2563eb] flex items-center justify-center mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                <GraduationCap className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 font-heading group-hover:text-[#2563eb] transition-colors">
                  Academic Courses
                </h3>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#2563eb] transition-colors" />
              </div>
              <p className="text-xs text-slate-500 leading-relaxed mt-2 font-normal">
                Manage course offerings, durations, university intakes & requirements.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-bold text-[#2563eb]">
              <span>Browse Offerings</span>
              <span>→</span>
            </div>
          </Link>
        </div>
      </section>

      {/* Recent Handbook Activity Table */}
      <section className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200/60 text-[#2563eb] flex items-center justify-center shadow-2xs">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 font-heading">
                Recent Handbook Activity
              </h3>
              <p className="text-[11px] text-slate-500">Latest official UGC handbooks in the pipeline</p>
            </div>
          </div>
          <Link
            href="/admin/documents"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#2563eb] hover:text-[#153860] hover:underline transition-colors font-heading"
          >
            <span>View All Documents</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm min-w-[640px]">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-3.5">Handbook Title</th>
                <th className="px-6 py-3.5">Academic Year</th>
                <th className="px-6 py-3.5">Pages</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <TableSkeletonRows rows={5} cols={5} />
              ) : !stats?.recentDocuments?.length ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-500 text-sm">
                    <p className="font-semibold text-slate-700">No documents uploaded yet.</p>
                    <p className="text-xs text-slate-400 mt-1">Start by uploading a UGC Handbook in the documents section.</p>
                  </td>
                </tr>
              ) : (
                stats.recentDocuments.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4 font-semibold text-slate-900 font-heading">
                      {doc.title}
                    </td>
                    <td className="px-6 py-4 text-slate-600 font-mono text-xs font-medium">
                      {doc.academicYear}
                    </td>
                    <td className="px-6 py-4 text-slate-600 font-mono text-xs">
                      <span className="font-bold text-slate-900">{doc.processedPages}</span> / {doc.totalPages}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={doc.status} size="sm" />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/admin/documents/${doc.id}/pages`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#2563eb] hover:text-[#153860] hover:underline transition-colors"
                      >
                        <span>Inspect Pages</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
