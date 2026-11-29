'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useCoursesQuery, queryKeys } from '@/hooks/useAdminQueries';
import { createCourse, updateCourse, deleteCourse } from '@/services/adminApi';
import { Course, CourseOffering } from '@/types/admin';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Modal } from '@/components/admin/Modal';
import { Pagination } from '@/components/admin/Pagination';
import { TableSkeletonRows } from '@/components/admin/Skeleton';
import { RefreshCw, Trash2, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { notify } from '@/lib/notifications';

const compareCourseCodes = (a?: string, b?: string) => {
  const codeA = (a || '').trim();
  const codeB = (b || '').trim();

  const isStdA = /^\d{3}[A-Za-z]?$/.test(codeA);
  const isStdB = /^\d{3}[A-Za-z]?$/.test(codeB);

  if (isStdA && !isStdB) return -1;
  if (!isStdA && isStdB) return 1;

  if (isStdA && isStdB) {
    const numA = parseInt(codeA.substring(0, 3), 10);
    const numB = parseInt(codeB.substring(0, 3), 10);
    if (numA !== numB) return numA - numB;
    return codeA.localeCompare(codeB);
  }

  return codeA.localeCompare(codeB, undefined, { numeric: true, sensitivity: 'base' });
};

function FlexibleTextarea({
  value,
  onChange,
  onBlur,
  placeholder,
  className,
  title,
}: {
  value: string;
  onChange: (val: string) => void;
  onBlur: (val: string) => void;
  placeholder?: string;
  className?: string;
  title?: string;
}) {
  const ref = React.useRef<HTMLTextAreaElement>(null);

  const resize = () => {
    if (ref.current) {
      ref.current.style.height = 'auto';
      ref.current.style.height = `${Math.max(ref.current.scrollHeight, 32)}px`;
    }
  };

  React.useEffect(() => {
    resize();
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => {
        onChange(e.target.value);
        resize();
      }}
      onBlur={(e) => onBlur(e.target.value)}
      placeholder={placeholder}
      className={`w-full text-xs text-gray-700 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded px-2 py-1 outline-none transition-all resize-none overflow-hidden [field-sizing:content] ${className || ''}`}
      title={title}
    />
  );
}

export default function CoursesPage() {
  const queryClient = useQueryClient();
  const { data: rawCourses, isLoading: isQueryLoading, isFetching, refetch } = useCoursesQuery();

  type SortField = 'code' | 'intake';
  type SortOrder = 'asc' | 'desc';

  const [courses, setCourses] = useState<Course[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('code');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder(field === 'intake' ? 'desc' : 'asc');
    }
  };
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Sync courses with query data when loaded or updated
  useEffect(() => {
    if (rawCourses) {
      const sorted = [...rawCourses].sort((a, b) => {
        const comp = compareCourseCodes(a.code, b.code);
        if (comp !== 0) return comp;
        return (a.name || '').localeCompare(b.name || '');
      });
      setCourses(sorted);
    }
  }, [rawCourses]);

  // Live status for direct inline cell saving: [courseId-field]: 'saving' | 'saved' | 'error'
  const [cellStatus, setCellStatus] = useState<Record<string, 'saving' | 'saved' | 'error'>>({});

  // Modal State (for creating new course)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<Course>>({
    code: '',
    name: '',
    streamName: '',
    totalIntake: undefined,
    minimumEligibility: '',
    degreeTitle: '',
    details: '[]',
    minimumRequirements: '',
    isActive: true,
  });

  const isLoading = isQueryLoading && (!courses || courses.length === 0);

  const handleOpenCreate = () => {
    setFormData({
      code: '',
      name: '',
      streamName: '',
      totalIntake: undefined,
      minimumEligibility: '',
      degreeTitle: '',
      details: '[]',
      minimumRequirements: '',
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this course?')) return;
    try {
      await deleteCourse(id);
      setCourses((prev) => prev.filter((c) => c.id !== id));
      queryClient.setQueryData<Course[]>(queryKeys.courses, (old) =>
        old ? old.filter((c) => c.id !== id) : []
      );
      notify.success('Course deleted successfully');
    } catch (err: any) {
      notify.error('Failed to delete course', { description: err.message });
    }
  };

  // Direct edit: on input change in table
  const handleCellChange = (courseId: string, field: keyof Course, value: any) => {
    setCourses((prev) =>
      prev.map((c) => (c.id === courseId ? { ...c, [field]: value } : c))
    );
  };

  // Direct edit: on blur or Enter save to backend
  const handleCellBlur = async (course: Course, field: keyof Course, value: any) => {
    let processedVal = value;
    if (typeof value === 'string') {
      processedVal = field === 'code' ? value.trim().toUpperCase() : value.trim();
    } else if (field === 'totalIntake') {
      processedVal = value === '' || value === null || isNaN(Number(value)) ? null : Number(value);
    }

    const cellKey = `${course.id}-${String(field)}`;
    setCellStatus((prev) => ({ ...prev, [cellKey]: 'saving' }));

    try {
      const payload: Partial<Course> = {
        ...course,
        [field]: processedVal,
      };
      const saved = await updateCourse(course.id, payload);
      setCourses((prev) => prev.map((item) => (item.id === course.id ? { ...item, ...saved } : item)));
      queryClient.setQueryData<Course[]>(queryKeys.courses, (old) =>
        old ? old.map((item) => (item.id === course.id ? { ...item, ...saved } : item)) : []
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
      notify.error('Failed to update course', { description: err.message });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim() || !formData.code?.trim()) {
      notify.warning('Validation Required', { description: 'Course Name and Code are required.' });
      return;
    }
    try {
      let cleanDetails = formData.details || '[]';
      try {
        cleanDetails = JSON.stringify(JSON.parse(cleanDetails));
      } catch {}

      const payload: Partial<Course> = {
        ...formData,
        code: formData.code?.trim().toUpperCase(),
        name: formData.name?.trim(),
        streamName: formData.streamName?.trim(),
        totalIntake: formData.totalIntake ? Number(formData.totalIntake) : undefined,
        details: cleanDetails,
      };

      await createCourse(payload);
      setIsModalOpen(false);
      queryClient.invalidateQueries({ queryKey: queryKeys.courses });
      notify.success('Course created successfully', {
        description: `${payload.name} (${payload.code}) has been created.`,
      });
    } catch (err: any) {
      notify.error('Failed to create course', { description: err.message });
    }
  };

  const filtered = useMemo(() => {
    return courses
      .filter((c) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          (c.name || '').toLowerCase().includes(q) ||
          (c.code || '').toLowerCase().includes(q) ||
          (c.streamName || '').toLowerCase().includes(q) ||
          (c.degreeTitle || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortField === 'code') {
          const comp = compareCourseCodes(a.code, b.code);
          const direction = sortOrder === 'asc' ? 1 : -1;
          if (comp !== 0) return comp * direction;
          return (a.name || '').localeCompare(b.name || '') * direction;
        }
        if (sortField === 'intake') {
          const intakeA = Number(a.totalIntake) || 0;
          const intakeB = Number(b.totalIntake) || 0;
          const direction = sortOrder === 'asc' ? 1 : -1;
          if (intakeA !== intakeB) return (intakeA - intakeB) * direction;
          return compareCourseCodes(a.code, b.code);
        }
        return 0;
      });
  }, [courses, searchQuery, sortField, sortOrder]);

  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const paginatedCourses = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  return (
    <div className="space-y-6">
      <AdminHeader title="Academic Courses Management" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search by course code, name, or stream..."
          className="px-4 py-2.5 text-xs bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200/90 rounded-xl w-full sm:w-72 md:w-80 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1b497d]/20 focus:border-[#1b497d] transition-all font-medium shadow-2xs"
        />

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => refetch()}
            title="Refresh cached data from server"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200/90 rounded-xl text-xs font-semibold shadow-2xs transition active:scale-95 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin text-blue-600' : ''}`} />
            <span>{isFetching ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          {/* Interactive Sorting Dropdown */}
          <div className="flex items-center gap-2 bg-white border border-slate-200/90 px-3 py-2 rounded-xl shadow-2xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs font-semibold text-slate-500 hidden md:inline">Sort:</span>
            <select
              value={`${sortField}-${sortOrder}`}
              onChange={(e) => {
                const [f, o] = e.target.value.split('-') as [SortField, SortOrder];
                setSortField(f);
                setSortOrder(o);
              }}
              className="text-xs font-bold text-slate-800 bg-transparent outline-none cursor-pointer"
            >
              <option value="code-asc">Course Code (ASC: 001 → 999)</option>
              <option value="code-desc">Course Code (DESC: 999 → 001)</option>
              <option value="intake-desc">Intake Number (DESC: High → Low)</option>
              <option value="intake-asc">Intake Number (ASC: Low → High)</option>
            </select>
          </div>

          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2563eb] hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer"
          >
            <span>+ Add Course</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm min-w-[760px]">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                {/* Clickable Course Code Header */}
                <th
                  onClick={() => handleSort('code')}
                  className="px-4 py-3.5 w-36 cursor-pointer select-none hover:text-[#1b497d] transition-colors group"
                  title="Click to sort by Course Code (ASC / DESC)"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Course Code</span>
                    {sortField === 'code' ? (
                      sortOrder === 'asc' ? (
                        <ArrowUp className="w-3.5 h-3.5 text-[#1b497d]" />
                      ) : (
                        <ArrowDown className="w-3.5 h-3.5 text-[#1b497d]" />
                      )
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300 group-hover:text-slate-400" />
                    )}
                  </div>
                </th>
                <th className="px-4 py-3.5 w-60 md:w-72">Course Name</th>
                <th className="px-4 py-3.5 w-44">Stream</th>
                {/* Clickable Intake Header */}
                <th
                  onClick={() => handleSort('intake')}
                  className="px-4 py-3.5 w-28 text-center cursor-pointer select-none hover:text-[#1b497d] transition-colors group"
                  title="Click to sort by Intake Number (ASC / DESC)"
                >
                  <div className="flex items-center justify-center gap-1.5">
                    <span>Intake</span>
                    {sortField === 'intake' ? (
                      sortOrder === 'asc' ? (
                        <ArrowUp className="w-3.5 h-3.5 text-[#1b497d]" />
                      ) : (
                        <ArrowDown className="w-3.5 h-3.5 text-[#1b497d]" />
                      )
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300 group-hover:text-slate-400" />
                    )}
                  </div>
                </th>
                <th className="px-4 py-3.5">Minimum Requirement</th>
                <th className="px-4 py-3.5 text-right w-16">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <TableSkeletonRows rows={8} cols={6} />
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    No courses found. Click <strong>+ Add Course</strong> to create one.
                  </td>
                </tr>
              ) : (
                paginatedCourses.map((course) => {
                  const codeKey = `${course.id}-code`;
                  const nameKey = `${course.id}-name`;
                  const streamKey = `${course.id}-streamName`;
                  const intakeKey = `${course.id}-totalIntake`;
                  const reqKey = `${course.id}-minimumEligibility`;

                  return (
                    <tr key={course.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Course Code */}
                      <td className="px-2.5 py-2 align-top w-28 md:w-32">
                        <input
                          type="text"
                          value={course.code || ''}
                          onChange={(e) => handleCellChange(course.id, 'code', e.target.value)}
                          onBlur={(e) => handleCellBlur(course, 'code', e.target.value)}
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
                          title="Click to edit Course Code directly"
                        />
                      </td>

                      {/* Course Name */}
                      <td className="px-2.5 py-2 align-top w-60 md:w-72">
                        <input
                          type="text"
                          value={course.name || ''}
                          onChange={(e) => handleCellChange(course.id, 'name', e.target.value)}
                          onBlur={(e) => handleCellBlur(course, 'name', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          placeholder="Course of Study Name"
                          className={`w-full font-semibold text-gray-900 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded px-2 py-1 outline-none transition-all ${
                            cellStatus[nameKey] === 'saving'
                              ? 'ring-2 ring-indigo-400 animate-pulse'
                              : cellStatus[nameKey] === 'saved'
                              ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                              : cellStatus[nameKey] === 'error'
                              ? 'ring-2 ring-rose-500 bg-rose-50/50'
                              : ''
                          }`}
                          title="Click to edit Course Name directly"
                        />
                      </td>

                      {/* Stream */}
                      <td className="px-2.5 py-2 align-top w-44">
                        <input
                          type="text"
                          value={course.streamName || ''}
                          onChange={(e) => handleCellChange(course.id, 'streamName', e.target.value)}
                          onBlur={(e) => handleCellBlur(course, 'streamName', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          placeholder="Stream Name"
                          className={`w-full text-xs text-gray-700 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded px-2 py-1 outline-none transition-all ${
                            cellStatus[streamKey] === 'saving'
                              ? 'ring-2 ring-indigo-400 animate-pulse'
                              : cellStatus[streamKey] === 'saved'
                              ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                              : cellStatus[streamKey] === 'error'
                              ? 'ring-2 ring-rose-500 bg-rose-50/50'
                              : ''
                          }`}
                          title="Click to edit Stream Name directly"
                        />
                      </td>

                      {/* Intake */}
                      <td className="px-2.5 py-2 align-top text-center w-24">
                        <input
                          type="number"
                          value={course.totalIntake ?? ''}
                          onChange={(e) => handleCellChange(course.id, 'totalIntake', e.target.value === '' ? null : Number(e.target.value))}
                          onBlur={(e) => handleCellBlur(course, 'totalIntake', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          placeholder="—"
                          className={`w-20 text-center font-mono font-bold text-xs bg-transparent hover:bg-white focus:bg-white text-emerald-700 border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded px-2 py-1 outline-none transition-all ${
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

                      {/* Minimum Requirement */}
                      <td className="px-2.5 py-2 align-top">
                        <FlexibleTextarea
                          value={course.minimumEligibility || ''}
                          onChange={(val) => handleCellChange(course.id, 'minimumEligibility', val)}
                          onBlur={(val) => handleCellBlur(course, 'minimumEligibility', val)}
                          placeholder="Minimum eligibility requirements..."
                          className={
                            cellStatus[reqKey] === 'saving'
                              ? 'ring-2 ring-indigo-400 animate-pulse'
                              : cellStatus[reqKey] === 'saved'
                              ? 'ring-2 ring-emerald-500 bg-emerald-50/50'
                              : cellStatus[reqKey] === 'error'
                              ? 'ring-2 ring-rose-500 bg-rose-50/50'
                              : ''
                          }
                          title="Click to edit Minimum Requirement directly"
                        />
                      </td>

                      {/* Actions: Delete only */}
                      <td className="px-2.5 py-2 align-top text-right w-16">
                        <div className="flex items-center justify-end">
                          <button
                            onClick={() => handleDelete(course.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete course"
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
        title="Add Academic Course"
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
                Stream Name
              </label>
              <input
                type="text"
                value={formData.streamName || ''}
                onChange={(e) => setFormData({ ...formData, streamName: e.target.value })}
                placeholder="e.g. Physical Science, Arts"
                className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg text-gray-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Course Name *
            </label>
            <input
              type="text"
              required
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. MEDICINE, COMPUTER SCIENCE"
              className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg text-gray-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Total Intake
            </label>
            <input
              type="number"
              value={formData.totalIntake ?? ''}
              onChange={(e) => setFormData({ ...formData, totalIntake: e.target.value === '' ? undefined : Number(e.target.value) })}
              placeholder="e.g. 500"
              className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg text-gray-900 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Minimum Eligibility Requirements
            </label>
            <textarea
              rows={3}
              value={formData.minimumEligibility || ''}
              onChange={(e) => setFormData({ ...formData, minimumEligibility: e.target.value })}
              placeholder="e.g. At least three 'S' grades in Chemistry, Biology and Physics or Agricultural Science..."
              className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg text-gray-900"
            />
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
              Save Course
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
