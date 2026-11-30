'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useUniCodesQuery, useCoursesQuery, queryKeys } from '@/hooks/useAdminQueries';
import {
  createUniCode,
  updateUniCode,
  deleteUniCode,
} from '@/services/adminApi';
import { UniCode, Course } from '@/types/admin';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Modal } from '@/components/admin/Modal';
import { Pagination } from '@/components/admin/Pagination';
import { TableSkeletonRows } from '@/components/admin/Skeleton';
import { RefreshCw, Trash2 } from 'lucide-react';
import { notify } from '@/lib/notifications';

export default function UniCodesPage() {
  const queryClient = useQueryClient();
  const { data: rawUniCodes, isLoading: isUniCodesLoading, isFetching: isUniCodesFetching, refetch: refetchUniCodes } = useUniCodesQuery();
  const { data: rawCourses, isLoading: isCoursesLoading } = useCoursesQuery();

  const [uniCodes, setUniCodes] = useState<UniCode[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [aptitudeOnlyFilter, setAptitudeOnlyFilter] = useState(false);
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Sync with TanStack Query cache
  useEffect(() => {
    if (rawUniCodes) {
      const sortedUniCodes = [...rawUniCodes].sort((a, b) => {
        const comp = (a.code || '').localeCompare(b.code || '', undefined, { numeric: true, sensitivity: 'base' });
        if (comp !== 0) return comp;
        return (a.courseName || '').localeCompare(b.courseName || '');
      });
      setUniCodes(sortedUniCodes);
    }
  }, [rawUniCodes]);

  useEffect(() => {
    if (rawCourses) {
      setCourses(rawCourses);
    }
  }, [rawCourses]);

  const isLoading = (isUniCodesLoading && (!uniCodes || uniCodes.length === 0)) ||
                    (isCoursesLoading && (!courses || courses.length === 0));

  // Suggested Universities for autocompletion
  const suggestedUniversities = useMemo(() => {
    const defaultUnis = [
      'University of Colombo',
      'University of Peradeniya',
      'University of Sri Jayewardenepura',
      'University of Kelaniya',
      'University of Moratuwa',
      'University of Jaffna',
      'University of Ruhuna',
      'The Open University of Sri Lanka',
      'Eastern University, Sri Lanka',
      'South Eastern University of Sri Lanka',
      'Rajarata University of Sri Lanka',
      'Wayamba University of Sri Lanka',
      'Sabaragamuwa University of Sri Lanka',
      'Uva Wellassa University',
      'University of the Visual & Performing Arts',
      'Gampaha Wickramarachchi University',
      'University of Vavuniya',
    ];
    const existing = uniCodes.map((u) => u.universityName).filter(Boolean) as string[];
    return Array.from(new Set([...defaultUnis, ...existing])).sort();
  }, [uniCodes]);

  // Live status for direct inline cell saving: [uniCodeId-field]: 'saving' | 'saved' | 'error'
  const [cellStatus, setCellStatus] = useState<Record<string, 'saving' | 'saved' | 'error'>>({});

  // Modal (for creating new UniCode)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<UniCode>>({
    code: '',
    courseId: '',
    courseName: '',
    universityName: '',
    intake: undefined,
    degreeProgram: '',
    duration: '',
    aptitudeTest: false,
  });

  const handleOpenCreate = () => {
    setFormData({
      code: '',
      courseId: courses[0]?.id || '',
      courseName: courses[0]?.name || '',
      universityName: '',
      intake: undefined,
      degreeProgram: '',
      duration: '04 years',
      aptitudeTest: false,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this University Course? Connected cutoffs may be affected.')) return;
    try {
      await deleteUniCode(id);
      setUniCodes((prev) => prev.filter((u) => u.id !== id));
      queryClient.setQueryData<UniCode[]>(queryKeys.uniCodes, (old) =>
        old ? old.filter((u) => u.id !== id) : []
      );
      notify.success('Uni-Code deleted successfully');
    } catch (err: any) {
      notify.error('Failed to delete Uni-Code', { description: err.message });
    }
  };

  // Direct edit: on input change in table
  const handleCellChange = (uniCodeId: string, field: keyof UniCode, value: any) => {
    setUniCodes((prev) =>
      prev.map((u) => (u.id === uniCodeId ? { ...u, [field]: value } : u))
    );
  };

  // Direct edit: on blur or Enter save to backend
  const handleCellBlur = async (u: UniCode, field: keyof UniCode, value: any) => {
    let processedVal = value;
    if (typeof value === 'string') {
      processedVal = field === 'code' ? value.trim().toUpperCase() : value.trim();
    } else if (field === 'intake') {
      processedVal = value === '' || value === null || isNaN(Number(value)) ? null : Number(value);
    }

    const cellKey = `${u.id}-${String(field)}`;
    setCellStatus((prev) => ({ ...prev, [cellKey]: 'saving' }));

    try {
      const payload: Partial<UniCode> = {
        ...u,
        [field]: processedVal,
      };
      const saved = await updateUniCode(u.id, payload);
      setUniCodes((prev) => prev.map((item) => (item.id === u.id ? { ...item, ...saved } : item)));
      queryClient.setQueryData<UniCode[]>(queryKeys.uniCodes, (old) =>
        old ? old.map((item) => (item.id === u.id ? { ...item, ...saved } : item)) : []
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
      notify.error('Failed to update Uni-Code', { description: err.message });
    }
  };

  // Direct edit: toggle Aptitude Test directly in cell
  const handleToggleAptitude = async (u: UniCode) => {
    const nextVal = !u.aptitudeTest;
    const cellKey = `${u.id}-aptitudeTest`;
    setCellStatus((prev) => ({ ...prev, [cellKey]: 'saving' }));

    try {
      const payload: Partial<UniCode> = {
        ...u,
        aptitudeTest: nextVal,
      };
      const saved = await updateUniCode(u.id, payload);
      setUniCodes((prev) => prev.map((item) => (item.id === u.id ? { ...item, ...saved } : item)));
      queryClient.setQueryData<UniCode[]>(queryKeys.uniCodes, (old) =>
        old ? old.map((item) => (item.id === u.id ? { ...item, ...saved } : item)) : []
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
      notify.error('Failed to toggle aptitude test', { description: err.message });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.code?.trim()) {
      notify.warning('Validation Required', { description: 'Course Code is required.' });
      return;
    }
    if (!formData.courseId || !formData.universityName?.trim()) {
      notify.warning('Validation Required', { description: 'Please select a Course and specify a University.' });
      return;
    }

    try {
      const selectedCourse = courses.find((c) => c.id === formData.courseId);

      const payload: Partial<UniCode> = {
        code: formData.code.trim().toUpperCase(),
        courseId: formData.courseId,
        courseName: selectedCourse ? selectedCourse.name : formData.courseName || '',
        universityName: formData.universityName.trim(),
        intake: formData.intake != null && !isNaN(Number(formData.intake)) ? Number(formData.intake) : undefined,
        degreeProgram: formData.degreeProgram?.trim() || '',
        duration: formData.duration?.trim() || '',
        aptitudeTest: Boolean(formData.aptitudeTest),
      };

      await createUniCode(payload);
      setIsModalOpen(false);
      queryClient.invalidateQueries({ queryKey: queryKeys.uniCodes });
      notify.success('Uni-Code created successfully', {
        description: `${payload.code} - ${payload.universityName}`,
      });
    } catch (err: any) {
      notify.error('Failed to save Uni-Code', { description: err.message });
    }
  };

  const filtered = useMemo(() => {
    return uniCodes
      .filter((u) => {
        if (aptitudeOnlyFilter && !u.aptitudeTest) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          (u.code || '').toLowerCase().includes(q) ||
          (u.courseName || '').toLowerCase().includes(q) ||
          (u.universityName || '').toLowerCase().includes(q) ||
          (u.degreeProgram || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const codeA = a.code || '';
        const codeB = b.code || '';
        const comp = codeA.localeCompare(codeB, undefined, { numeric: true, sensitivity: 'base' });
        const direction = sortAsc ? 1 : -1;
        if (comp !== 0) return comp * direction;
        return (a.courseName || '').localeCompare(b.courseName || '') * direction;
      });
  }, [uniCodes, aptitudeOnlyFilter, searchQuery, sortAsc]);

  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const paginatedUniCodes = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  return (
    <div className="space-y-6">
      <AdminHeader
        title="University Courses"
        description="Directly edit university course offerings, courses, universities, intake, degree programs, and aptitude test flags inline. Changes save automatically."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by code, course, university, degree..."
            className="px-3.5 py-2 text-xs bg-white border border-gray-200 rounded-lg w-full sm:w-72 md:w-80 text-gray-900 shadow-xs"
          />

          <button
            type="button"
            onClick={() => {
              setAptitudeOnlyFilter(!aptitudeOnlyFilter);
              setCurrentPage(1);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition ${
              aptitudeOnlyFilter
                ? 'bg-amber-500 text-white border-amber-600'
                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
            }`}
          >
            <span>Aptitude Test Only</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => refetchUniCodes()}
            title="Refresh cached data from server"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200/90 rounded-lg text-xs font-semibold shadow-2xs transition active:scale-95 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isUniCodesFetching ? 'animate-spin text-indigo-600' : ''}`} />
            <span>{isUniCodesFetching ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
          >
            <span>+ Add University Course</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm min-w-[760px]">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th
                  onClick={() => setSortAsc(!sortAsc)}
                  className="px-5 py-3.5 w-32 cursor-pointer select-none hover:text-[#1b497d] transition-colors"
                  title="Click to toggle code sort order"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Code</span>
                    <span className="text-xs font-mono font-bold text-[#1b497d]">
                      {sortAsc ? '▲ ASC' : '▼ DESC'}
                    </span>
                  </div>
                </th>
                <th className="px-5 py-3.5">Course Name</th>
                <th className="px-5 py-3.5">University Name</th>
                <th className="px-5 py-3.5 w-20 text-center">Intake</th>
                <th className="px-5 py-3.5 min-w-[280px]">Degree Programme(s) Available</th>
                <th className="px-5 py-3.5 w-28">Duration</th>
                <th className="px-5 py-3.5 w-28 text-center">Aptitude Test</th>
                <th className="px-5 py-3.5 text-right w-20">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <TableSkeletonRows rows={8} cols={8} />
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    No university course records found. Click <strong>+ Add University Course</strong> to create one.
                  </td>
                </tr>
              ) : (
                paginatedUniCodes.map((u) => {
                  const codeKey = `${u.id}-code`;
                  const courseKey = `${u.id}-courseName`;
                  const uniKey = `${u.id}-universityName`;
                  const intakeKey = `${u.id}-intake`;
                  const degKey = `${u.id}-degreeProgram`;
                  const durKey = `${u.id}-duration`;
                  const aptKey = `${u.id}-aptitudeTest`;

                  return (
                    <tr key={u.id} className="hover:bg-gray-50/60 transition-colors">
                      {/* Uni-Code */}
                      <td className="px-2.5 py-2">
                        <input
                          type="text"
                          value={u.code || ''}
                          onChange={(e) => handleCellChange(u.id, 'code', e.target.value)}
                          onBlur={(e) => handleCellBlur(u, 'code', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          placeholder="CODE"
                          className={`w-full font-bold font-mono text-indigo-700 uppercase bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded px-2 py-1 outline-none transition-all ${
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

                      {/* Course Name */}
                      <td className="px-2.5 py-2">
                        <input
                          type="text"
                          value={u.courseName || ''}
                          onChange={(e) => handleCellChange(u.id, 'courseName', e.target.value)}
                          onBlur={(e) => handleCellBlur(u, 'courseName', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          placeholder="Course Name"
                          className={`w-full font-semibold text-gray-900 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded px-2 py-1 outline-none transition-all ${
                            cellStatus[courseKey] === 'saving'
                              ? 'ring-2 ring-indigo-400 animate-pulse'
                              : cellStatus[courseKey] === 'saved'
                              ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                              : cellStatus[courseKey] === 'error'
                              ? 'ring-2 ring-rose-500 bg-rose-50/50'
                              : ''
                          }`}
                          title="Click to edit Course Name directly"
                        />
                      </td>

                      {/* University Name */}
                      <td className="px-2.5 py-2">
                        <input
                          type="text"
                          value={u.universityName || ''}
                          onChange={(e) => handleCellChange(u.id, 'universityName', e.target.value)}
                          onBlur={(e) => handleCellBlur(u, 'universityName', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          placeholder="University Name"
                          className={`w-full text-xs text-gray-700 font-medium bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded px-2 py-1 outline-none transition-all ${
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

                      {/* Intake */}
                      <td className="px-2.5 py-2 text-center">
                        <input
                          type="number"
                          value={u.intake ?? ''}
                          onChange={(e) => handleCellChange(u.id, 'intake', e.target.value === '' ? null : Number(e.target.value))}
                          onBlur={(e) => handleCellBlur(u, 'intake', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          placeholder="—"
                          className={`w-16 text-center font-mono font-bold text-xs bg-transparent hover:bg-white focus:bg-white text-emerald-700 border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded px-1.5 py-1 outline-none transition-all ${
                            cellStatus[intakeKey] === 'saving'
                              ? 'ring-2 ring-indigo-400 animate-pulse'
                              : cellStatus[intakeKey] === 'saved'
                              ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                              : cellStatus[intakeKey] === 'error'
                              ? 'ring-2 ring-rose-500 bg-rose-50/50'
                              : ''
                          }`}
                          title="Click to edit Intake directly"
                        />
                      </td>

                      {/* Degree Program */}
                      <td className="px-2.5 py-2 min-w-[280px]">
                        <div className="relative space-y-1">
                          {u.degreeProgram && u.degreeProgram.includes(';') && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                                {u.degreeProgram.split(';').filter((s: string) => s.trim().length > 0).length} Degrees Available
                              </span>
                            </div>
                          )}
                          <textarea
                            value={u.degreeProgram || ''}
                            onChange={(e) => handleCellChange(u.id, 'degreeProgram', e.target.value)}
                            onBlur={(e) => handleCellBlur(u, 'degreeProgram', e.target.value)}
                            placeholder="Degree Programme(s) — separate with ';'"
                            rows={u.degreeProgram && u.degreeProgram.includes(';') ? 2 : 1}
                            className={`w-full text-xs text-gray-700 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded px-2 py-1 outline-none transition-all resize-none ${
                              cellStatus[degKey] === 'saving'
                                ? 'ring-2 ring-indigo-400 animate-pulse'
                                : cellStatus[degKey] === 'saved'
                                ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                                : cellStatus[degKey] === 'error'
                                ? 'ring-2 ring-rose-500 bg-rose-50/50'
                                : ''
                            }`}
                            title={u.degreeProgram || 'Click to edit Degree Programmes'}
                          />
                        </div>
                      </td>

                      {/* Duration */}
                      <td className="px-2.5 py-2">
                        <input
                          type="text"
                          value={u.duration || ''}
                          onChange={(e) => handleCellChange(u.id, 'duration', e.target.value)}
                          onBlur={(e) => handleCellBlur(u, 'duration', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          placeholder="04 years"
                          className={`w-full text-xs text-gray-600 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded px-2 py-1 outline-none transition-all ${
                            cellStatus[durKey] === 'saving'
                              ? 'ring-2 ring-indigo-400 animate-pulse'
                              : cellStatus[durKey] === 'saved'
                              ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                              : cellStatus[durKey] === 'error'
                              ? 'ring-2 ring-rose-500 bg-rose-50/50'
                              : ''
                          }`}
                          title="Click to edit Duration directly"
                        />
                      </td>

                      {/* Aptitude Test Toggle */}
                      <td className="px-2.5 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleAptitude(u)}
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                            u.aptitudeTest
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-gray-100 text-gray-500 border border-gray-200 hover:bg-gray-200'
                          } ${
                            cellStatus[aptKey] === 'saving'
                              ? 'ring-2 ring-indigo-400 animate-pulse'
                              : cellStatus[aptKey] === 'saved'
                              ? 'ring-2 ring-emerald-500'
                              : cellStatus[aptKey] === 'error'
                              ? 'ring-2 ring-rose-500'
                              : ''
                          }`}
                          title="Click to toggle Aptitude Test requirement directly"
                        >
                          {u.aptitudeTest ? 'Yes' : 'No'}
                        </button>
                      </td>

                      {/* Actions: Delete only */}
                      <td className="px-2.5 py-2 text-right w-16">
                        <div className="flex items-center justify-end">
                          <button
                            onClick={() => handleDelete(u.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete university course"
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

      {/* Create Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add University Course"
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Course Code *
              </label>
              <input
                type="text"
                required
                value={formData.code || ''}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="e.g. 001A"
                className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg text-gray-900 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Intake Capacity
              </label>
              <input
                type="number"
                value={formData.intake ?? ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    intake: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                placeholder="e.g. 250"
                className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg text-gray-900 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Course *
              </label>
              <select
                required
                value={formData.courseId || ''}
                onChange={(e) => {
                  const cId = e.target.value;
                  const found = courses.find((c) => c.id === cId);
                  setFormData({
                    ...formData,
                    courseId: cId,
                    courseName: found ? found.name : '',
                  });
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg text-gray-900"
              >
                <option value="">Select Course...</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} - {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                University *
              </label>
              <input
                type="text"
                required
                list="universities-datalist"
                placeholder="e.g. University of Moratuwa"
                value={formData.universityName || ''}
                onChange={(e) => setFormData({ ...formData, universityName: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg text-gray-900"
              />
              <datalist id="universities-datalist">
                {suggestedUniversities.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Degree Programme(s) Available
            </label>
            <textarea
              rows={2}
              value={formData.degreeProgram || ''}
              onChange={(e) => setFormData({ ...formData, degreeProgram: e.target.value })}
              placeholder="e.g. Bachelor of Business Administration Honours; BBA Hons in Finance; BBA Hons in Marketing (separate with ';')"
              className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg text-gray-900 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Duration
              </label>
              <input
                type="text"
                value={formData.duration || ''}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                placeholder="e.g. 04 years / 03 years"
                className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg text-gray-900"
              />
            </div>

            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(formData.aptitudeTest)}
                  onChange={(e) => setFormData({ ...formData, aptitudeTest: e.target.checked })}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-semibold text-gray-700">
                  Requires Aptitude Test
                </span>
              </label>
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition"
            >
              Save University Course
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
