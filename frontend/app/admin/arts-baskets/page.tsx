'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useArtsBasketsQuery, queryKeys } from '@/hooks/useAdminQueries';
import {
  getArtsBaskets,
  createArtsBasket,
  updateArtsBasket,
  deleteArtsBasket,
} from '@/services/adminApi';
import { ArtsBasket } from '@/types/admin';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Modal } from '@/components/admin/Modal';
import { Skeleton, TableSkeletonRows } from '@/components/admin/Skeleton';
import { RefreshCw, Pencil, Trash2 } from 'lucide-react';
import notify from '@/lib/notifications';

// Color themes for each basket matching Desktop PathWise styling
const BASKET_THEMES: Record<
  number,
  {
    badgeBg: string;
    badgeText: string;
    border: string;
    headerBg: string;
    accent: string;
    rulesBoxBg: string;
    rulesBoxBorder: string;
    rulesBoxText: string;
  }
> = {
  1: {
    badgeBg: 'bg-blue-50 border-blue-200',
    badgeText: 'text-[#1b497d]',
    border: 'border-blue-200/80',
    headerBg: 'bg-blue-50/50',
    accent: 'text-[#1b497d]',
    rulesBoxBg: 'bg-blue-50/40',
    rulesBoxBorder: 'border-blue-200/80',
    rulesBoxText: 'text-slate-900',
  },
  2: {
    badgeBg: 'bg-amber-50 border-amber-200',
    badgeText: 'text-amber-800',
    border: 'border-amber-200/80',
    headerBg: 'bg-amber-50/50',
    accent: 'text-amber-700',
    rulesBoxBg: 'bg-amber-50/40',
    rulesBoxBorder: 'border-amber-200/80',
    rulesBoxText: 'text-slate-900',
  },
  3: {
    badgeBg: 'bg-rose-50 border-rose-200',
    badgeText: 'text-rose-700',
    border: 'border-rose-200/80',
    headerBg: 'bg-rose-50/50',
    accent: 'text-rose-600',
    rulesBoxBg: 'bg-rose-50/40',
    rulesBoxBorder: 'border-rose-200/80',
    rulesBoxText: 'text-slate-900',
  },
  4: {
    badgeBg: 'bg-emerald-50 border-emerald-200',
    badgeText: 'text-[#0D645B]',
    border: 'border-emerald-200/80',
    headerBg: 'bg-emerald-50/50',
    accent: 'text-[#0D645B]',
    rulesBoxBg: 'bg-emerald-50/40',
    rulesBoxBorder: 'border-emerald-200/80',
    rulesBoxText: 'text-slate-900',
  },
};

const DEFAULT_THEME = {
  badgeBg: 'bg-slate-50 border-slate-200',
  badgeText: 'text-slate-700',
  border: 'border-slate-200/80',
  headerBg: 'bg-slate-50/60',
  accent: 'text-slate-600',
  rulesBoxBg: 'bg-slate-50/50',
  rulesBoxBorder: 'border-slate-200/80',
  rulesBoxText: 'text-slate-900',
};

// Helper to clean raw PDF artifacts and weird symbols
function cleanTextFormatting(text: string): string {
  if (!text) return '';
  return text
    .replace(/[\uF0B5\uF0B7\uF0A7ï‚µï‚§•*]+/g, '•') // Replace bullet artifacts
    .replace(/\t+/g, ' ') // Replace raw tabs
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n') // Normalize multiple line breaks
    .trim();
}

export default function ArtsBasketsPage() {
  const queryClient = useQueryClient();
  const { data: rawBaskets, isLoading: isBasketsLoading, isFetching: isBasketsFetching, refetch: refetchBaskets } = useArtsBasketsQuery();

  const [baskets, setBaskets] = useState<ArtsBasket[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBasketFilter, setSelectedBasketFilter] = useState<number | 'ALL'>('ALL');

  // Direct fetch fallback to guarantee immediate load
  useEffect(() => {
    getArtsBaskets()
      .then((data) => {
        if (data && data.length > 0) {
          setBaskets([...data].sort((a, b) => (a.basketNumber ?? 0) - (b.basketNumber ?? 0)));
        }
      })
      .catch((err) => console.error('Failed to load arts baskets:', err));
  }, []);

  // Sync state with TanStack Query cache
  useEffect(() => {
    if (rawBaskets && rawBaskets.length > 0) {
      const sorted = [...rawBaskets].sort((a, b) => (a.basketNumber ?? 0) - (b.basketNumber ?? 0));
      setBaskets(sorted);
    }
  }, [rawBaskets]);

  const isLoading = isBasketsLoading && (!baskets || baskets.length === 0);

  // Expanded cards state for table view or accordion
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBasket, setEditingBasket] = useState<ArtsBasket | null>(null);
  const [modalTab, setModalTab] = useState<'EDIT' | 'PREVIEW'>('EDIT');
  const [formData, setFormData] = useState({
    basketNumber: 1,
    basketName: '',
    availableSubjects: '',
    rulesDescription: '',
  });

  const handleOpenCreate = () => {
    setEditingBasket(null);
    setFormData({
      basketNumber: (baskets.length || 0) + 1,
      basketName: '',
      availableSubjects: '',
      rulesDescription: '',
    });
    setModalTab('EDIT');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (basket: ArtsBasket) => {
    setEditingBasket(basket);
    setFormData({
      basketNumber: basket.basketNumber ?? 1,
      basketName: basket.basketName,
      availableSubjects: basket.availableSubjects || '',
      rulesDescription: basket.rulesDescription || '',
    });
    setModalTab('EDIT');
    setIsModalOpen(true);
  };

  const handleDeleteBasket = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;
    try {
      await deleteArtsBasket(id);
      setBaskets((prev) => prev.filter((b) => b.id !== id));
      queryClient.setQueryData<ArtsBasket[]>(queryKeys.artsBaskets, (old) =>
        old ? old.filter((b) => b.id !== id) : []
      );
      notify.success('Arts basket deleted', { description: name });
    } catch (err: any) {
      notify.error('Failed to delete arts basket', { description: err.message });
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.basketName?.trim()) {
      notify.warning('Validation Required', { description: 'Basket Name is required.' });
      return;
    }
    try {
      if (editingBasket) {
        const saved = await updateArtsBasket(editingBasket.id, {
          basketNumber: formData.basketNumber,
          basketName: formData.basketName.trim(),
          availableSubjects: cleanTextFormatting(formData.availableSubjects),
          rulesDescription: cleanTextFormatting(formData.rulesDescription),
        });
        setBaskets((prev) => prev.map((b) => (b.id === editingBasket.id ? { ...b, ...saved } : b)));
        notify.success('Arts basket updated', { description: saved.basketName });
      } else {
        const created = await createArtsBasket({
          basketNumber: formData.basketNumber,
          basketName: formData.basketName.trim(),
          availableSubjects: cleanTextFormatting(formData.availableSubjects),
          rulesDescription: cleanTextFormatting(formData.rulesDescription),
        });
        setBaskets((prev) => [...prev, created]);
        notify.success('Arts basket created', { description: created.basketName });
      }
      setIsModalOpen(false);
      queryClient.invalidateQueries({ queryKey: queryKeys.artsBaskets });
    } catch (err: any) {
      notify.error('Failed to save arts basket', { description: err.message });
    }
  };

  const toggleRowExpanded = (id: string) => {
    setExpandedRows((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Filtered baskets
  const filteredBaskets = useMemo(() => {
    return baskets.filter((b) => {
      const matchFilter =
        selectedBasketFilter === 'ALL' || b.basketNumber === selectedBasketFilter;

      if (!matchFilter) return false;

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase();
      const nameMatch = (b.basketName || '').toLowerCase().includes(q);
      const subjectsMatch = (b.availableSubjects || '').toLowerCase().includes(q);
      const rulesMatch = (b.rulesDescription || '').toLowerCase().includes(q);

      return nameMatch || subjectsMatch || rulesMatch;
    });
  }, [baskets, selectedBasketFilter, searchQuery]);

  // Clean formatter to render subjects list nicely
  const renderFormattedSubjects = (text: string) => {
    const cleaned = cleanTextFormatting(text);
    if (!cleaned) {
      return <p className="text-slate-400 italic text-xs">No subjects recognized in this basket.</p>;
    }

    const lines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);

    return (
      <div className="space-y-1.5 text-xs">
        {lines.map((line, idx) => {
          const isSubHeader =
            line.endsWith(':') ||
            line.toLowerCase().startsWith('recognized classical languages') ||
            line.toLowerCase().startsWith('recognized national languages') ||
            line.toLowerCase().startsWith('recognized foreign languages');

          const isNumbered = /^[0-9]+\.\s/.test(line);
          const isBullet = line.startsWith('•') || line.startsWith('-') || line.startsWith('*');
          const isSubAlpha = /^\([a-z]\)\s/i.test(line) || /^[a-z]\.\s/i.test(line);

          if (isSubHeader) {
            return (
              <div
                key={idx}
                className="font-bold text-slate-900 pt-2 pb-0.5 first:pt-0 flex items-center gap-1.5 text-[12px] font-heading"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#1b497d] inline-block" />
                <span>{line}</span>
              </div>
            );
          }

          if (isBullet || isSubAlpha) {
            return (
              <div key={idx} className="pl-4 flex items-start gap-2 text-slate-700">
                <span className="text-[#1b497d] font-bold select-none text-[10px] mt-0.5">•</span>
                <span className="flex-1 font-medium">{line.replace(/^[•\-*]\s*/, '')}</span>
              </div>
            );
          }

          if (isNumbered) {
            const match = line.match(/^([0-9]+)\.\s*(.*)$/);
            if (match) {
              return (
                <div key={idx} className="flex items-start gap-2.5 py-0.5">
                  <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 shadow-2xs shrink-0">
                    {match[1].padStart(2, '0')}
                  </span>
                  <span className="font-semibold text-slate-800 mt-0.5">
                    {match[2]}
                  </span>
                </div>
              );
            }
          }

          return (
            <div key={idx} className="py-0.5 text-slate-700 font-medium">
              <span>{line}</span>
            </div>
          );
        })}
      </div>
    );
  };

  // Clean formatter to render rules & guidance line-by-line
  const renderFormattedRules = (text: string) => {
    const cleaned = cleanTextFormatting(text);
    if (!cleaned) {
      return <p className="text-slate-400 italic text-xs">No rules description provided.</p>;
    }

    const lines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);

    return (
      <div className="space-y-2 text-xs leading-relaxed text-slate-800">
        {lines.map((line, idx) => {
          const isSubHeader =
            line.toLowerCase().startsWith('exceptions to this rule') ||
            line.toLowerCase().startsWith('there are three exceptions') ||
            line.toLowerCase().startsWith('exemptions') ||
            line.endsWith(':');

          const isNumbered = /^[0-9]+\.\s/.test(line);
          const isBullet = line.startsWith('•') || line.startsWith('-') || line.startsWith('*');

          if (isSubHeader) {
            return (
              <div key={idx} className="font-bold pt-1.5 first:pt-0 text-[12px] flex items-center gap-1.5 text-slate-900 font-heading">
                <span className="text-amber-700 font-bold">§</span>
                <span>{line}</span>
              </div>
            );
          }

          if (isNumbered) {
            const match = line.match(/^([0-9]+)\.\s*(.*)$/);
            if (match) {
              return (
                <div key={idx} className="pl-2 flex items-start gap-2 py-0.5">
                  <span className="font-bold font-mono text-[11px] px-1.5 py-0.5 rounded bg-amber-100 border border-amber-200 text-amber-900 shrink-0 mt-0.5">
                    {match[1]}
                  </span>
                  <span className="flex-1 font-medium">{match[2]}</span>
                </div>
              );
            }
          }

          if (isBullet) {
            return (
              <div key={idx} className="flex items-start gap-2 py-0.5">
                <span className="text-amber-600 font-bold select-none text-[11px] mt-0.5">▶</span>
                <span className="flex-1 font-medium">{line.replace(/^[•\-*]\s*/, '')}</span>
              </div>
            );
          }

          return (
            <p key={idx} className="py-0.5 font-medium">
              {line}
            </p>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <AdminHeader title="Arts Stream Subject Baskets" />

      {/* Toolbar: Search, Filter Tabs & Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200/80 p-3.5 rounded-2xl shadow-xs">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Search Box */}
          <div className="relative w-full sm:w-auto">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search basket name, subjects, or rules..."
              className="pl-9 pr-8 py-2 text-xs bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200/90 rounded-xl w-full sm:w-72 md:w-80 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1b497d]/20 focus:border-[#1b497d] transition-all font-medium"
            />
            <svg
              className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* Basket Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5 border-l-0 sm:border-l border-slate-200 pl-0 sm:pl-3">
            <button
              onClick={() => setSelectedBasketFilter('ALL')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer ${
                selectedBasketFilter === 'ALL'
                  ? 'bg-[#1b497d] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 border border-transparent'
              }`}
            >
              All ({baskets.length})
            </button>
            {[1, 2, 3, 4].map((num) => (
              <button
                key={num}
                onClick={() => setSelectedBasketFilter(num)}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-xl font-mono transition cursor-pointer ${
                  selectedBasketFilter === num
                    ? 'bg-[#2563eb] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 border border-transparent'
                }`}
              >
                B{num}
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              refetchBaskets();
              getArtsBaskets().then((data) => {
                if (data && data.length > 0) {
                  setBaskets([...data].sort((a, b) => (a.basketNumber ?? 0) - (b.basketNumber ?? 0)));
                }
              });
            }}
            title="Refresh baskets from server"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200/90 rounded-xl text-xs font-semibold shadow-2xs transition active:scale-95 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isBasketsFetching ? 'animate-spin text-blue-600' : ''}`} />
            <span>{isBasketsFetching ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563eb] hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer"
          >
            <span>+ Add Arts Basket</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm min-w-[760px]">
              <thead className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5 w-24 text-center">Basket #</th>
                  <th className="px-5 py-3.5 w-64">Basket Name</th>
                  <th className="px-5 py-3.5">Available Subjects</th>
                  <th className="px-5 py-3.5 w-1/3">Selection Rules & Guidance</th>
                  <th className="px-5 py-3.5 text-right w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <TableSkeletonRows rows={4} cols={5} />
              </tbody>
            </table>
          </div>
        </div>
      ) : filteredBaskets.length === 0 ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-12 text-center text-slate-500 shadow-xs">
          <p className="text-sm font-bold text-slate-900 mb-1">No Arts Baskets Found</p>
          <p className="text-xs text-slate-400 mb-4">No basket matched your search filter query.</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedBasketFilter('ALL');
            }}
            className="px-3.5 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 rounded-xl font-bold text-slate-700 transition cursor-pointer"
          >
            Reset Search
          </button>
        </div>
      ) : (
        /* ================= TABLE VIEW ================= */
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm min-w-[760px]">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3.5 w-24 text-center">Basket #</th>
                  <th className="px-5 py-3.5 w-64">Basket Name</th>
                  <th className="px-5 py-3.5">Available Subjects</th>
                  <th className="px-5 py-3.5 w-1/3">Selection Rules & Guidance</th>
                  <th className="px-5 py-3.5 text-right w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBaskets.map((basket) => {
                  const bNum = basket.basketNumber || 1;
                  const theme = BASKET_THEMES[bNum] || DEFAULT_THEME;
                  const isExpanded = Boolean(expandedRows[basket.id]);

                  return (
                    <tr
                      key={basket.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      {/* Basket Number */}
                      <td className="px-5 py-4 text-center align-top">
                        <span
                          className={`inline-block font-mono font-bold text-xs px-2.5 py-1 rounded-lg border ${theme.badgeBg} ${theme.badgeText} shadow-2xs`}
                        >
                          B{bNum}
                        </span>
                      </td>

                      {/* Basket Name */}
                      <td className="px-5 py-4 align-top font-bold text-slate-900 text-xs font-heading">
                        {basket.basketName}
                      </td>

                      {/* Available Subjects formatted */}
                      <td className="px-5 py-4 align-top">
                        <div className={`overflow-hidden ${!isExpanded ? 'max-h-28' : ''}`}>
                          {renderFormattedSubjects(basket.availableSubjects || '')}
                        </div>
                        {(basket.availableSubjects || '').split('\n').length > 3 && (
                          <button
                            onClick={() => toggleRowExpanded(basket.id)}
                            className="mt-1 text-[11px] font-bold text-[#1b497d] hover:underline cursor-pointer"
                          >
                            {isExpanded ? '▲ Show less' : '▼ Show all subjects'}
                          </button>
                        )}
                      </td>

                      {/* Rules Description formatted */}
                      <td className="px-5 py-4 align-top">
                        <div
                          className={`p-3 rounded-xl ${theme.rulesBoxBg} border ${theme.rulesBoxBorder} ${theme.rulesBoxText} overflow-hidden ${
                            !isExpanded ? 'max-h-28' : ''
                          }`}
                        >
                          {renderFormattedRules(basket.rulesDescription || '')}
                        </div>
                        {(basket.rulesDescription || '').split('\n').length > 3 && (
                          <button
                            onClick={() => toggleRowExpanded(basket.id)}
                            className="mt-1 text-[11px] font-bold text-amber-700 hover:underline cursor-pointer"
                          >
                            {isExpanded ? '▲ Show less' : '▼ Show all rules'}
                          </button>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 align-top text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(basket)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#1b497d] hover:bg-slate-100 transition-colors cursor-pointer"
                            title="Edit Arts Basket"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteBasket(basket.id, basket.basketName)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete Arts Basket"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= EDIT / CREATE MODAL ================= */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingBasket ? `Edit Basket ${formData.basketNumber}: ${formData.basketName}` : 'Add Arts Stream Basket'}
        maxWidth="4xl"
      >
        <div className="flex border-b border-slate-200 px-6 pt-1 bg-slate-50/60">
          <button
            type="button"
            onClick={() => setModalTab('EDIT')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer ${
              modalTab === 'EDIT'
                ? 'border-[#1b497d] text-[#1b497d]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            ✏️ Edit Content
          </button>
          <button
            type="button"
            onClick={() => setModalTab('PREVIEW')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer ${
              modalTab === 'PREVIEW'
                ? 'border-[#1b497d] text-[#1b497d]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            👁️ Live Preview
          </button>
        </div>

        {modalTab === 'EDIT' ? (
          <form onSubmit={handleSaveModal} className="p-6 space-y-5 bg-white">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-1">
                <label className="block text-xs font-bold text-slate-900 mb-1.5">
                  Basket Number *
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={formData.basketNumber}
                  onChange={(e) =>
                    setFormData({ ...formData, basketNumber: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-xs font-mono font-bold bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1b497d]/20 focus:border-[#1b497d]"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-bold text-slate-900 mb-1.5">
                  Basket Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.basketName}
                  onChange={(e) => setFormData({ ...formData, basketName: e.target.value })}
                  placeholder="e.g. Social Sciences / Applied Social Studies"
                  className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1b497d]/20 focus:border-[#1b497d]"
                />
              </div>
            </div>

            {/* Available Subjects Textarea */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-900">
                  Available Subjects *
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      availableSubjects: cleanTextFormatting(formData.availableSubjects),
                    })
                  }
                  className="text-[11px] text-[#1b497d] hover:underline flex items-center gap-1 font-bold cursor-pointer"
                  title="Clean up stray PDF artifacts, bullet symbols and tabs"
                >
                  <span>✨ Clean & Normalize Formatting</span>
                </button>
              </div>
              <textarea
                rows={9}
                required
                value={formData.availableSubjects}
                onChange={(e) => setFormData({ ...formData, availableSubjects: e.target.value })}
                placeholder="Enter recognized subjects in this basket (one per line, numbered or bulleted)..."
                className="w-full p-3 font-mono text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-[#1b497d]/20 focus:border-[#1b497d] outline-none leading-relaxed"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Tip: You can use numbered lines (e.g. <code>1. Economics</code>) or bullets (<code>• Civil Technology</code>). Subheadings ending with <code>:</code> will be styled automatically.
              </p>
            </div>

            {/* Rules & Guidance Description Textarea */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-900">
                  Rules & Guidance Description
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      rulesDescription: cleanTextFormatting(formData.rulesDescription),
                    })
                  }
                  className="text-[11px] text-amber-700 hover:underline flex items-center gap-1 font-bold cursor-pointer"
                >
                  <span>✨ Clean Formatting</span>
                </button>
              </div>
              <textarea
                rows={7}
                value={formData.rulesDescription}
                onChange={(e) => setFormData({ ...formData, rulesDescription: e.target.value })}
                placeholder="Enter selection limits, subject combinations, exemptions and notes..."
                className="w-full p-3 font-mono text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none leading-relaxed"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Selection rules such as maximum subjects, exemptions for national languages, and prohibited combinations.
              </p>
            </div>

            {/* Modal Bottom Buttons */}
            <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-bold text-white bg-[#1b497d] hover:bg-[#153860] rounded-xl shadow-xs transition cursor-pointer"
              >
                {editingBasket ? 'Save Changes' : 'Create Arts Basket'}
              </button>
            </div>
          </form>
        ) : (
          /* Live Preview Tab inside Modal */
          <div className="p-6 space-y-4 bg-white">
            <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40">
              <span className="text-xs font-mono font-bold text-[#1b497d] uppercase">
                Basket {formData.basketNumber} Preview
              </span>
              <h2 className="text-lg font-bold text-slate-900 font-heading mt-0.5">
                {formData.basketName || 'Untitled Basket'}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 font-heading mb-2 pb-1 border-b border-slate-200">
                  Available Subjects
                </h4>
                {renderFormattedSubjects(formData.availableSubjects)}
              </div>

              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 text-slate-900">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 font-heading mb-2 pb-1 border-b border-amber-200">
                  Selection Rules & Guidance
                </h4>
                {renderFormattedRules(formData.rulesDescription)}
              </div>
            </div>

            <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setModalTab('EDIT')}
                className="px-4 py-2 text-xs font-bold text-[#1b497d] hover:underline cursor-pointer"
              >
                ← Back to Edit Form
              </button>
              <button
                type="button"
                onClick={handleSaveModal}
                className="px-5 py-2 text-xs font-bold text-white bg-[#1b497d] hover:bg-[#153860] rounded-xl shadow-xs transition cursor-pointer"
              >
                {editingBasket ? 'Save Changes' : 'Create Arts Basket'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
