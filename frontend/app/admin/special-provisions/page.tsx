'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSpecialProvisionsQuery, queryKeys } from '@/hooks/useAdminQueries';
import {
  createSpecialProvision,
  updateSpecialProvision,
  deleteSpecialProvision,
} from '@/services/adminApi';
import { SpecialProvision } from '@/types/admin';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Modal } from '@/components/admin/Modal';
import { Pagination } from '@/components/admin/Pagination';
import { Skeleton, TableSkeletonRows } from '@/components/admin/Skeleton';
import { RefreshCw, Trash2 } from 'lucide-react';
import { notify } from '@/lib/notifications';

export default function SpecialProvisionsPage() {
  const queryClient = useQueryClient();
  const { data: rawProvisions, isLoading: isQueryLoading, isFetching, refetch } = useSpecialProvisionsQuery();

  const [provisions, setProvisions] = useState<SpecialProvision[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUniversity, setSelectedUniversity] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    if (rawProvisions) setProvisions(rawProvisions);
  }, [rawProvisions]);

  const isLoading = isQueryLoading && (!provisions || provisions.length === 0);

  // Single record Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<SpecialProvision>>({
    universityName: '',
    courseOfStudy: '',
    uniCode: '',
    differentlyAbled: 1,
    blindBraille: 0,
  });

  // Live status for direct inline cell saving: [spId-field]: 'saving' | 'saved' | 'error'
  const [cellStatus, setCellStatus] = useState<Record<string, 'saving' | 'saved' | 'error'>>({});

  // Direct edit: on input change in table
  const handleCellChange = (spId: string, field: keyof SpecialProvision, value: any) => {
    setProvisions((prev) =>
      prev.map((sp) => (sp.id === spId ? { ...sp, [field]: value } : sp))
    );
  };

  // Direct edit: on blur or Enter save to backend
  const handleCellBlur = async (sp: SpecialProvision, field: keyof SpecialProvision, value: any) => {
    let processedVal = value;
    if (typeof value === 'string') {
      processedVal = field === 'uniCode' ? value.trim().toUpperCase() : value.trim();
    } else if (field === 'differentlyAbled' || field === 'blindBraille') {
      processedVal = value === '' || value === null || isNaN(Number(value)) ? 0 : Number(value);
    }

    const cellKey = `${sp.id}-${String(field)}`;
    setCellStatus((prev) => ({ ...prev, [cellKey]: 'saving' }));

    try {
      const payload: Partial<SpecialProvision> = {
        ...sp,
        [field]: processedVal,
      };
      const saved = await updateSpecialProvision(sp.id, payload);
      setProvisions((prev) => prev.map((item) => (item.id === sp.id ? { ...item, ...saved } : item)));
      queryClient.setQueryData<SpecialProvision[]>(queryKeys.specialProvisions, (old) =>
        old ? old.map((item) => (item.id === sp.id ? { ...item, ...saved } : item)) : []
      );
      setCellStatus((prev) => ({ ...prev, [cellKey]: 'saved' }));
      setTimeout(() => {
        setCellStatus((prev) => {
          const next = { ...prev };
          delete next[cellKey];
          return next;
        });
      }, 1500);
    } catch (err: any) {
      setCellStatus((prev) => ({ ...prev, [cellKey]: 'error' }));
      console.error('Failed to update special provision:', err);
    }
  };


  const universitiesList = useMemo(() => {
    const unis = Array.from(new Set(provisions.map((p) => p.universityName).filter(Boolean))) as string[];
    return unis.sort();
  }, [provisions]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({
      universityName: '',
      courseOfStudy: '',
      uniCode: '',
      differentlyAbled: 1,
      blindBraille: 0,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (sp: SpecialProvision) => {
    setEditingId(sp.id);
    setFormData({
      universityName: sp.universityName || '',
      courseOfStudy: sp.courseOfStudy || '',
      uniCode: sp.uniCode || '',
      differentlyAbled: sp.differentlyAbled ?? 0,
      blindBraille: sp.blindBraille ?? 0,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this special provision allocation?')) return;
    try {
      await deleteSpecialProvision(id);
      setProvisions((prev) => prev.filter((p) => p.id !== id));
      queryClient.setQueryData<SpecialProvision[]>(queryKeys.specialProvisions, (old) =>
        old ? old.filter((p) => p.id !== id) : []
      );
      notify.success('Special Provision deleted');
    } catch (err: any) {
      notify.error('Failed to delete special provision', { description: err.message });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.universityName?.trim() || !formData.courseOfStudy?.trim() || !formData.uniCode?.trim()) {
      notify.warning('Validation Required', { description: 'University, Course of Study, and Uni-Code are required.' });
      return;
    }
    try {
      const payload: Partial<SpecialProvision> = {
        universityName: formData.universityName?.trim() || '',
        courseOfStudy: formData.courseOfStudy?.trim() || '',
        uniCode: formData.uniCode?.trim().toUpperCase() || '',
        differentlyAbled: Number(formData.differentlyAbled ?? 0),
        blindBraille: Number(formData.blindBraille ?? 0),
      };

      if (editingId) {
        await updateSpecialProvision(editingId, payload);
        notify.success('Special Provision updated');
      } else {
        await createSpecialProvision(payload);
        notify.success('Special Provision created');
      }
      setIsModalOpen(false);
      queryClient.invalidateQueries({ queryKey: queryKeys.specialProvisions });
    } catch (err: any) {
      notify.error('Failed to save special provision', { description: err.message });
    }
  };


  const filtered = useMemo(() => {
    return provisions.filter((p) => {
      const matchesUni = selectedUniversity === 'ALL' || p.universityName === selectedUniversity;
      if (!matchesUni) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (p.universityName || '').toLowerCase().includes(q) ||
        (p.courseOfStudy || '').toLowerCase().includes(q) ||
        (p.uniCode || '').toLowerCase().includes(q)
      );
    });
  }, [provisions, searchQuery, selectedUniversity]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginatedProvisions = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const stats = useMemo(() => {
    const totalAllocations = provisions.length;
    const totalDifferentlyAbled = provisions.reduce((sum, p) => sum + (p.differentlyAbled || 0), 0);
    const totalBlindBraille = provisions.reduce((sum, p) => sum + (p.blindBraille || 0), 0);
    const uniqueUnis = new Set(provisions.map((p) => p.universityName).filter(Boolean)).size;
    return { totalAllocations, totalDifferentlyAbled, totalBlindBraille, uniqueUnis };
  }, [provisions]);

  const formatSeats = (num?: number | null) => {
    if (num === undefined || num === null || num === 0) {
      return <span className="text-gray-500 font-bold">-</span>;
    }
    return String(num).padStart(2, '0');
  };

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Special Provisions Management"
      />

      {/* Quick Summary Cards */}
      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Allocations</span>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-heading tracking-tight mt-1">
            {isLoading ? <Skeleton className="h-8 w-14" /> : stats.totalAllocations}
          </div>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Differently Abled Seats</span>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#2563eb] font-heading tracking-tight mt-1">
            {isLoading ? <Skeleton className="h-8 w-14" /> : stats.totalDifferentlyAbled}
          </div>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Blind (Braille) Seats</span>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 font-heading tracking-tight mt-1">
            {isLoading ? <Skeleton className="h-8 w-14" /> : stats.totalBlindBraille}
          </div>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Universities</span>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-heading tracking-tight mt-1">
            {isLoading ? <Skeleton className="h-8 w-14" /> : stats.uniqueUnis}
          </div>
        </div>
      </div>

      {/* Search and Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search university, course of study or uni-code..."
            className="px-4 py-2.5 text-xs bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200/90 rounded-xl w-full max-w-sm text-slate-900 placeholder:text-slate-400 font-medium shadow-2xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none transition-all"
          />

          <select
            value={selectedUniversity}
            onChange={(e) => {
              setSelectedUniversity(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3.5 py-2.5 text-xs bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200/90 rounded-xl text-slate-800 font-semibold shadow-2xs focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Universities ({universitiesList.length})</option>
            {universitiesList.map((uni) => (
              <option key={uni} value={uni}>
                {uni}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => refetch()}
            title="Refresh special provisions from server"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200/90 rounded-xl text-xs font-semibold shadow-2xs transition active:scale-95 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin text-blue-600' : ''}`} />
            <span>{isFetching ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#2563eb] hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer"
          >
            <span>+ Add Allocation</span>
          </button>
        </div>
      </div>

      {/* UGC Handbook Format Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm min-w-[760px]">
            <thead>
              {/* Top Level Header */}
              <tr className="bg-slate-50/75 text-slate-500 font-bold border-b border-slate-200/80 text-[11px] uppercase tracking-wider">
                <th
                  rowSpan={2}
                  className="px-5 py-3.5 align-middle border-r border-slate-200/80 w-64"
                >
                  University
                </th>
                <th
                  rowSpan={2}
                  className="px-5 py-3.5 align-middle border-r border-slate-200/80"
                >
                  Course of Study
                </th>
                <th
                  rowSpan={2}
                  className="px-4 py-3.5 align-middle text-center border-r border-slate-200/80 w-32"
                >
                  Uni-Codes
                </th>
                <th
                  colSpan={2}
                  className="px-4 py-2 text-center border-b border-r border-slate-200/80"
                >
                  No of Students
                </th>
                <th rowSpan={2} className="px-5 py-3.5 text-right align-middle font-bold w-24">
                  Actions
                </th>
              </tr>
              {/* Sub-Header for No of Students */}
              <tr className="bg-slate-50/75 text-slate-500 font-bold border-b border-slate-200/80 text-[10px] uppercase tracking-wider">
                <th className="px-4 py-2 text-center border-r border-slate-200/80 w-32">
                  Differently abled
                </th>
                <th className="px-4 py-2 text-center border-r border-slate-200/80 w-32">
                  Blind (Braille)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <TableSkeletonRows rows={8} cols={6} />
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    No special provisions found. Click <strong>&quot;Paste Handbook Table / Import&quot;</strong> or <strong>&quot;+ Add Allocation&quot;</strong> to insert data dynamically.
                  </td>
                </tr>
              ) : (
                paginatedProvisions.map((sp) => {
                  const uniKey = `${sp.id}-universityName`;
                  const courseKey = `${sp.id}-courseOfStudy`;
                  const codeKey = `${sp.id}-uniCode`;
                  const daKey = `${sp.id}-differentlyAbled`;
                  const bbKey = `${sp.id}-blindBraille`;

                  return (
                    <tr
                      key={sp.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="px-3 py-2 border-r border-slate-100">
                        <input
                          type="text"
                          value={sp.universityName || ''}
                          onChange={(e) => handleCellChange(sp.id, 'universityName', e.target.value)}
                          onBlur={(e) => handleCellBlur(sp, 'universityName', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          placeholder="University Name"
                          className={`w-full font-medium text-slate-900 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-300 focus:border-indigo-500 rounded px-2 py-1 text-sm outline-none transition-all ${
                            cellStatus[uniKey] === 'saving'
                              ? 'ring-2 ring-indigo-400 animate-pulse'
                              : cellStatus[uniKey] === 'saved'
                              ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                              : cellStatus[uniKey] === 'error'
                              ? 'ring-2 ring-rose-500 bg-rose-50/50'
                              : ''
                          }`}
                          title="Click to edit University Name directly"
                        />
                      </td>

                      <td className="px-2 py-1.5 border-r border-slate-300">
                        <input
                          type="text"
                          value={sp.courseOfStudy || ''}
                          onChange={(e) => handleCellChange(sp.id, 'courseOfStudy', e.target.value)}
                          onBlur={(e) => handleCellBlur(sp, 'courseOfStudy', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          placeholder="Course of Study"
                          className={`w-full font-medium text-slate-900 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-300 focus:border-indigo-500 rounded px-2 py-1 text-sm outline-none transition-all ${
                            cellStatus[courseKey] === 'saving'
                              ? 'ring-2 ring-indigo-400 animate-pulse'
                              : cellStatus[courseKey] === 'saved'
                              ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                              : cellStatus[courseKey] === 'error'
                              ? 'ring-2 ring-rose-500 bg-rose-50/50'
                              : ''
                          }`}
                          title="Click to edit Course of Study directly"
                        />
                      </td>

                      <td className="px-2 py-1.5 text-center border-r border-slate-300">
                        <input
                          type="text"
                          value={sp.uniCode || ''}
                          onChange={(e) => handleCellChange(sp.id, 'uniCode', e.target.value)}
                          onBlur={(e) => handleCellBlur(sp, 'uniCode', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          placeholder="CODE"
                          className={`w-24 text-center font-mono font-semibold text-xs uppercase text-slate-900 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-300 focus:border-indigo-500 rounded px-1.5 py-1 outline-none transition-all ${
                            cellStatus[codeKey] === 'saving'
                              ? 'ring-2 ring-indigo-400 animate-pulse'
                              : cellStatus[codeKey] === 'saved'
                              ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                              : cellStatus[codeKey] === 'error'
                              ? 'ring-2 ring-rose-500 bg-rose-50/50'
                              : ''
                          }`}
                          title="Click to edit Uni-Code directly"
                        />
                      </td>

                      <td className="px-2 py-1.5 text-center border-r border-slate-300">
                        <input
                          type="number"
                          value={sp.differentlyAbled ?? 0}
                          onChange={(e) => handleCellChange(sp.id, 'differentlyAbled', e.target.value === '' ? 0 : Number(e.target.value))}
                          onBlur={(e) => handleCellBlur(sp, 'differentlyAbled', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          className={`w-16 text-center font-mono font-bold text-sm text-slate-900 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-300 focus:border-indigo-500 rounded px-1.5 py-1 outline-none transition-all ${
                            cellStatus[daKey] === 'saving'
                              ? 'ring-2 ring-indigo-400 animate-pulse'
                              : cellStatus[daKey] === 'saved'
                              ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                              : cellStatus[daKey] === 'error'
                              ? 'ring-2 ring-rose-500 bg-rose-50/50'
                              : ''
                          }`}
                          title="Click to edit Differently Abled seats directly"
                        />
                      </td>

                      <td className="px-2 py-1.5 text-center border-r border-slate-300">
                        <input
                          type="number"
                          value={sp.blindBraille ?? 0}
                          onChange={(e) => handleCellChange(sp.id, 'blindBraille', e.target.value === '' ? 0 : Number(e.target.value))}
                          onBlur={(e) => handleCellBlur(sp, 'blindBraille', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          className={`w-16 text-center font-mono font-bold text-sm text-amber-700 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-300 focus:border-indigo-500 rounded px-1.5 py-1 outline-none transition-all ${
                            cellStatus[bbKey] === 'saving'
                              ? 'ring-2 ring-indigo-400 animate-pulse'
                              : cellStatus[bbKey] === 'saved'
                              ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                              : cellStatus[bbKey] === 'error'
                              ? 'ring-2 ring-rose-500 bg-rose-50/50'
                              : ''
                          }`}
                          title="Click to edit Blind (Braille) seats directly"
                        />
                      </td>

                      <td className="px-4 py-1.5 text-right w-16">
                        <div className="flex items-center justify-end">
                          <button
                            onClick={() => handleDelete(sp.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete allocation"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination (10 records per page) */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* Create / Edit Single Record Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? 'Edit Special Provision Allocation' : 'Add Special Provision Allocation'}
        maxWidth="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              University *
            </label>
            <input
              type="text"
              required
              value={formData.universityName || ''}
              onChange={(e) => setFormData({ ...formData, universityName: e.target.value })}
              placeholder="Enter University Name"
              className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Course of Study *
            </label>
            <input
              type="text"
              required
              value={formData.courseOfStudy || ''}
              onChange={(e) => setFormData({ ...formData, courseOfStudy: e.target.value })}
              placeholder="Enter Course of Study"
              className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Uni-Code *
            </label>
            <input
              type="text"
              required
              value={formData.uniCode || ''}
              onChange={(e) => setFormData({ ...formData, uniCode: e.target.value.toUpperCase() })}
              placeholder="Enter Uni-Code"
              className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                No. of Differently Abled Students
              </label>
              <input
                type="number"
                min="0"
                value={formData.differentlyAbled ?? 0}
                onChange={(e) => setFormData({ ...formData, differentlyAbled: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                No. of Blind (Braille) Students
              </label>
              <input
                type="number"
                min="0"
                value={formData.blindBraille ?? 0}
                onChange={(e) => setFormData({ ...formData, blindBraille: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-xs"
            >
              {editingId ? 'Update Allocation' : 'Create Allocation'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
