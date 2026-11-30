'use client';

import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useStreamsQuery, useSubjectsQuery, queryKeys } from '@/hooks/useAdminQueries';
import {
  createStream,
  updateStream,
  deleteStream,
  createSubject,
  updateSubject,
  deleteSubject,
} from '@/services/adminApi';
import { Stream, Subject } from '@/types/admin';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Modal } from '@/components/admin/Modal';
import { TableSkeletonRows } from '@/components/admin/Skeleton';
import { RefreshCw, Pencil, Trash2 } from 'lucide-react';
import { notify } from '@/lib/notifications';

export default function StreamsPage() {
  const queryClient = useQueryClient();
  const { data: rawStreams, isLoading: isStreamsLoading, isFetching: isStreamsFetching, refetch: refetchStreams } = useStreamsQuery();
  const { data: rawSubjects, isLoading: isSubjectsLoading, isFetching: isSubjectsFetching, refetch: refetchSubjects } = useSubjectsQuery();

  const [streams, setStreams] = useState<Stream[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [activeTab, setActiveTab] = useState<'STREAMS' | 'SUBJECTS'>('STREAMS');

  useEffect(() => {
    if (rawStreams) setStreams(rawStreams);
  }, [rawStreams]);

  useEffect(() => {
    if (rawSubjects) setSubjects(rawSubjects);
  }, [rawSubjects]);

  const isLoading = (isStreamsLoading && (!streams || streams.length === 0)) ||
                    (isSubjectsLoading && (!subjects || subjects.length === 0));
  const isFetching = isStreamsFetching || isSubjectsFetching;
  const refetchAll = () => {
    refetchStreams();
    refetchSubjects();
  };

  // Inline cell save indicator state: [key]: 'saving' | 'saved' | 'error'
  const [cellStatus, setCellStatus] = useState<Record<string, 'saving' | 'saved' | 'error'>>({});

  // Stream subjects inline editing state
  const [editingStreamId, setEditingStreamId] = useState<string | null>(null);

  // Stream Modal (for creating new streams)
  const [isStreamModalOpen, setIsStreamModalOpen] = useState(false);
  const [streamFormData, setStreamFormData] = useState<Partial<Stream>>({
    name: '',
    description: '',
  });

  // Subject Modal (for creating new subjects)
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [subjectFormData, setSubjectFormData] = useState<Partial<Subject>>({
    code: '',
    name: '',
    basketCategory: 'GENERAL',
  });

  const handleOpenCreateStream = () => {
    setStreamFormData({ name: '', description: '' });
    setIsStreamModalOpen(true);
  };

  const handleDeleteStream = async (id: string) => {
    if (!confirm('Are you sure you want to delete this stream?')) return;
    try {
      await deleteStream(id);
      setStreams((prev) => prev.filter((s) => s.id !== id));
      queryClient.setQueryData<Stream[]>(queryKeys.streams, (old) =>
        old ? old.filter((s) => s.id !== id) : []
      );
      notify.success('Stream deleted successfully');
    } catch (err: any) {
      notify.error('Failed to delete stream', { description: err.message });
    }
  };

  const handleDeleteSubject = async (id: string) => {
    if (!confirm('Are you sure you want to delete this subject?')) return;
    try {
      await deleteSubject(id);
      setSubjects((prev) => prev.filter((s) => s.id !== id));
      queryClient.setQueryData<Subject[]>(queryKeys.subjects, (old) =>
        old ? old.filter((s) => s.id !== id) : []
      );
      notify.success('Subject deleted successfully');
    } catch (err: any) {
      notify.error('Failed to delete subject', { description: err.message });
    }
  };

  // Direct edit: Stream cell change
  const handleStreamCellChange = (id: string, field: 'name' | 'description', val: string) => {
    setStreams((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: val } : s))
    );
  };

  // Direct edit: Stream cell blur/enter save
  const handleStreamCellBlur = async (stream: Stream, field: 'name' | 'description', val: string) => {
    const trimmed = val.trim();
    const cellKey = `stream-${stream.id}-${field}`;
    setCellStatus((prev) => ({ ...prev, [cellKey]: 'saving' }));

    try {
      const payload: Partial<Stream> = {
        ...stream,
        [field]: trimmed,
      };
      if (field === 'name' && !payload.code) {
        payload.code = trimmed.toUpperCase().replace(/[^A-Z0-9]/g, '_');
      }
      const saved = await updateStream(stream.id, payload);
      setStreams((prev) => prev.map((s) => (s.id === stream.id ? { ...s, ...saved } : s)));
      queryClient.setQueryData<Stream[]>(queryKeys.streams, (old) =>
        old ? old.map((s) => (s.id === stream.id ? { ...s, ...saved } : s)) : []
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
      console.error('Failed to update stream:', err);
    }
  };

  // Direct edit: Subject cell change
  const handleSubjectCellChange = (id: string, field: 'name' | 'basketCategory', val: string) => {
    setSubjects((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: val } : s))
    );
  };

  // Direct edit: Subject cell blur/enter save
  const handleSubjectCellBlur = async (sub: Subject, field: 'name' | 'basketCategory', val: string) => {
    const trimmed = val.trim();
    const cellKey = `subject-${sub.id}-${field}`;
    setCellStatus((prev) => ({ ...prev, [cellKey]: 'saving' }));

    try {
      const payload: Partial<Subject> = {
        ...sub,
        [field]: trimmed,
      };
      const saved = await updateSubject(sub.id, payload);
      setSubjects((prev) => prev.map((s) => (s.id === sub.id ? { ...s, ...saved } : s)));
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
      console.error('Failed to update subject:', err);
    }
  };

  const handleSaveStream = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!streamFormData.name?.trim()) {
      notify.warning('Validation Required', { description: 'Stream Name is required.' });
      return;
    }
    try {
      const name = streamFormData.name.trim();
      const code = name.toUpperCase().replace(/[^A-Z0-9]/g, '_');
      await createStream({
        code,
        name,
        description: streamFormData.description?.trim() || '',
      });
      setIsStreamModalOpen(false);
      setStreamFormData({ name: '', description: '' });
      queryClient.invalidateQueries({ queryKey: queryKeys.streams });
      notify.success('Stream created successfully', { description: name });
    } catch (err: any) {
      notify.error('Failed to save stream', { description: err.message });
    }
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectFormData.name?.trim()) {
      notify.warning('Validation Required', { description: 'Subject Name is required.' });
      return;
    }
    try {
      const payload = { ...subjectFormData };
      if (!payload.code && payload.name) {
        payload.code = payload.name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      }
      await createSubject(payload);
      setIsSubjectModalOpen(false);
      setSubjectFormData({ code: '', name: '', basketCategory: 'GENERAL' });
      queryClient.invalidateQueries({ queryKey: queryKeys.subjects });
      notify.success('Subject created successfully', { description: payload.name });
    } catch (err: any) {
      notify.error('Failed to save subject', { description: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Streams & Recognized Subjects"
        description="Directly edit stream names, available subjects, and recognized academic subjects inline. Changes save automatically."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab('STREAMS')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors ${
              activeTab === 'STREAMS'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-gray-700 border-gray-200'
            }`}
          >
            A/L Streams ({streams.length})
          </button>
          <button
            onClick={() => setActiveTab('SUBJECTS')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors ${
              activeTab === 'SUBJECTS'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-gray-700 border-gray-200'
            }`}
          >
            Recognized Subjects ({subjects.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={refetchAll}
            title="Refresh streams and subjects from server"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200/90 rounded-lg text-xs font-semibold shadow-2xs transition active:scale-95 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin text-indigo-600' : ''}`} />
            <span>{isFetching ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-medium rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
            ⚡ Direct Edit Enabled
          </span>

          {activeTab === 'STREAMS' ? (
            <button
              onClick={handleOpenCreateStream}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs"
            >
              <span>+ Add Stream</span>
            </button>
          ) : (
            <button
              onClick={() => setIsSubjectModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs"
            >
              <span>+ Add Subject</span>
            </button>
          )}
        </div>
      </div>

      {activeTab === 'STREAMS' ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm min-w-[650px]">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-3.5 w-64">Stream Name</th>
                  <th className="px-6 py-3.5">Available Subjects</th>
                  <th className="px-6 py-3.5 text-right w-36">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <TableSkeletonRows rows={6} cols={3} />
                ) : streams.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-6 py-12 text-center text-gray-500">
                      No streams found.
                    </td>
                  </tr>
                ) : (
                  streams.map((s) => {
                    const nameKey = `stream-${s.id}-name`;
                    const descKey = `stream-${s.id}-description`;
                    const isEditing = editingStreamId === s.id;
                    const subjectTags = (s.description || '')
                      .split(/[,;\n]+/)
                      .map((t) => t.trim())
                      .filter(Boolean);

                    return (
                      <tr key={s.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-4 py-3 align-top">
                          <input
                            type="text"
                            value={s.name || ''}
                            onChange={(e) => handleStreamCellChange(s.id, 'name', e.target.value)}
                            onBlur={(e) => handleStreamCellBlur(s, 'name', e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                            }}
                            placeholder="Stream Name"
                            className={`w-full font-semibold text-gray-900 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded px-2.5 py-1.5 outline-none transition-all ${
                              cellStatus[nameKey] === 'saving'
                                ? 'ring-2 ring-indigo-400 animate-pulse'
                                : cellStatus[nameKey] === 'saved'
                                ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                                : cellStatus[nameKey] === 'error'
                                ? 'ring-2 ring-rose-500 bg-rose-50/50'
                                : ''
                            }`}
                            title="Click to edit Stream Name directly"
                          />
                        </td>
                        <td className="px-4 py-3 align-top">
                          {isEditing ? (
                            <div className="space-y-1.5">
                              <input
                                type="text"
                                autoFocus
                                value={s.description || ''}
                                onChange={(e) => handleStreamCellChange(s.id, 'description', e.target.value)}
                                onBlur={async (e) => {
                                  await handleStreamCellBlur(s, 'description', e.target.value);
                                  setEditingStreamId(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                                  if (e.key === 'Escape') setEditingStreamId(null);
                                }}
                                placeholder="Separate subjects with commas (e.g. Biology, Chemistry, Physics)"
                                className={`w-full text-xs font-medium text-slate-900 bg-white border border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 rounded-lg px-3 py-2 outline-none shadow-2xs transition-all ${
                                  cellStatus[descKey] === 'saving'
                                    ? 'ring-2 ring-indigo-400 animate-pulse'
                                    : cellStatus[descKey] === 'saved'
                                    ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                                    : cellStatus[descKey] === 'error'
                                    ? 'ring-2 ring-rose-500 bg-rose-50/50'
                                    : ''
                                }`}
                                title="Press Enter or click outside to save, Esc to cancel"
                              />
                              <div className="flex items-center justify-between text-[11px] text-slate-400">
                                <span>Separate with commas · Click outside or press Enter to save</span>
                                {cellStatus[descKey] === 'saving' && (
                                  <span className="text-indigo-600 font-medium animate-pulse">Saving...</span>
                                )}
                                {cellStatus[descKey] === 'saved' && (
                                  <span className="text-emerald-600 font-medium">Saved!</span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div
                              onClick={() => setEditingStreamId(s.id)}
                              className="group cursor-pointer rounded-lg p-2 -m-2 hover:bg-indigo-50/40 border border-transparent hover:border-indigo-200/60 transition-all"
                              title="Click to edit available subjects inline"
                            >
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                                  <span>{subjectTags.length} {subjectTags.length === 1 ? 'Subject' : 'Subjects'}</span>
                                </span>
                                <span className="text-[11px] font-medium text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                  </svg>
                                  Click to edit
                                </span>
                              </div>
                              {subjectTags.length === 0 ? (
                                <span className="text-xs italic text-gray-400">
                                  No subjects specified. Click here to add.
                                </span>
                              ) : (
                                <div className="flex flex-wrap gap-1.5">
                                  {subjectTags.map((subj, idx) => (
                                    <span
                                      key={idx}
                                      className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 hover:border-indigo-300 transition-colors shadow-2xs"
                                    >
                                      {subj}
                                    </span>
                                  ))}
                                </div>
                              )}
                              {cellStatus[descKey] && (
                                <div className="mt-1.5">
                                  {cellStatus[descKey] === 'saving' && (
                                    <span className="text-[11px] text-indigo-600 animate-pulse">Saving subjects...</span>
                                  )}
                                  {cellStatus[descKey] === 'saved' && (
                                    <span className="text-[11px] text-emerald-600 font-medium">Saved successfully!</span>
                                  )}
                                  {cellStatus[descKey] === 'error' && (
                                    <span className="text-[11px] text-rose-600 font-medium">Failed to save</span>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right align-top w-28">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => setEditingStreamId(editingStreamId === s.id ? null : s.id)}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                isEditing
                                  ? 'text-indigo-600 bg-indigo-50'
                                  : 'text-slate-400 hover:text-[#1b497d] hover:bg-slate-100'
                              }`}
                              title={isEditing ? 'Close editing' : 'Edit available subjects'}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteStream(s.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Delete stream"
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
        </div>
      ) : (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm min-w-[650px]">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-3.5 w-1/2">Subject Name</th>
                  <th className="px-6 py-3.5 w-1/3">Category</th>
                  <th className="px-6 py-3.5 text-right w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <TableSkeletonRows rows={8} cols={3} />
                ) : subjects.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-6 py-12 text-center text-gray-500">
                      No subjects added yet.
                    </td>
                  </tr>
                ) : (
                  subjects.map((sub) => {
                    const nameKey = `subject-${sub.id}-name`;
                    const catKey = `subject-${sub.id}-basketCategory`;

                    return (
                      <tr key={sub.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-4 py-2">
                          <input
                            type="text"
                            value={sub.name || ''}
                            onChange={(e) => handleSubjectCellChange(sub.id, 'name', e.target.value)}
                            onBlur={(e) => handleSubjectCellBlur(sub, 'name', e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                            }}
                            placeholder="Subject Name"
                            className={`w-full font-semibold text-gray-900 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded px-2.5 py-1.5 outline-none transition-all ${
                              cellStatus[nameKey] === 'saving'
                                ? 'ring-2 ring-indigo-400 animate-pulse'
                                : cellStatus[nameKey] === 'saved'
                                ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                                : cellStatus[nameKey] === 'error'
                                ? 'ring-2 ring-rose-500 bg-rose-50/50'
                                : ''
                            }`}
                            title="Click to edit Subject Name directly"
                          />
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="text"
                            value={sub.basketCategory || ''}
                            onChange={(e) => handleSubjectCellChange(sub.id, 'basketCategory', e.target.value)}
                            onBlur={(e) => handleSubjectCellBlur(sub, 'basketCategory', e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                            }}
                            placeholder="GENERAL"
                            className={`w-full text-xs text-gray-600 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded px-2.5 py-1.5 outline-none transition-all ${
                              cellStatus[catKey] === 'saving'
                                ? 'ring-2 ring-indigo-400 animate-pulse'
                                : cellStatus[catKey] === 'saved'
                                ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                                : cellStatus[catKey] === 'error'
                                ? 'ring-2 ring-rose-500 bg-rose-50/50'
                                : ''
                            }`}
                            title="Click to edit Category directly"
                          />
                        </td>
                        <td className="px-4 py-2 text-right w-16">
                          <div className="flex items-center justify-end">
                            <button
                              onClick={() => handleDeleteSubject(sub.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Delete subject"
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
        </div>
      )}

      {/* Create Stream Modal */}
      <Modal
        isOpen={isStreamModalOpen}
        onClose={() => setIsStreamModalOpen(false)}
        title="Create A/L Stream"
        maxWidth="md"
      >
        <form onSubmit={handleSaveStream} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Stream Name *
            </label>
            <input
              type="text"
              required
              value={streamFormData.name || ''}
              onChange={(e) => setStreamFormData({ ...streamFormData, name: e.target.value })}
              placeholder="e.g. Physical Science (Mathematics)"
              className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Available Subjects
            </label>
            <textarea
              rows={3}
              value={streamFormData.description || ''}
              onChange={(e) => setStreamFormData({ ...streamFormData, description: e.target.value })}
              placeholder="e.g. Combined Mathematics, Physics, Chemistry / Information Technology"
              className="w-full p-2.5 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900"
            />
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsStreamModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
            >
              Save Stream
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Subject Modal */}
      <Modal
        isOpen={isSubjectModalOpen}
        onClose={() => setIsSubjectModalOpen(false)}
        title="Add Recognized Subject"
        maxWidth="md"
      >
        <form onSubmit={handleSaveSubject} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Subject Code *
            </label>
            <input
              type="text"
              required
              value={subjectFormData.code || ''}
              onChange={(e) => setSubjectFormData({ ...subjectFormData, code: e.target.value.toUpperCase() })}
              placeholder="e.g. SUB01"
              className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Subject Name *
            </label>
            <input
              type="text"
              required
              value={subjectFormData.name || ''}
              onChange={(e) => setSubjectFormData({ ...subjectFormData, name: e.target.value })}
              placeholder="e.g. Higher Mathematics"
              className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Basket / Stream Category
            </label>
            <input
              type="text"
              value={subjectFormData.basketCategory || ''}
              onChange={(e) => setSubjectFormData({ ...subjectFormData, basketCategory: e.target.value })}
              placeholder="e.g. GENERAL"
              className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900"
            />
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsSubjectModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
            >
              Add Subject
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
