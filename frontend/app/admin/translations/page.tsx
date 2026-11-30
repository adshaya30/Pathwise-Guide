'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Modal } from '@/components/admin/Modal';
import { Pagination } from '@/components/admin/Pagination';
import { notify } from '@/lib/notifications';
import {
  Globe,
  Search,
  CheckCircle2,
  AlertCircle,
  Edit,
  Plus,
  RefreshCw,
  BookOpen,
  Landmark,
  Layers,
  FileText,
} from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8088/api';

interface CourseTranslation {
  id: string;
  courseId: string;
  courseCode: string;
  originalCourseName: string;
  languageCode: 'en' | 'ta' | 'si';
  courseName: string;
  degreeTitle?: string;
  description?: string;
  minimumEligibility?: string;
  status: 'DRAFT' | 'APPROVED';
}

interface UniversityTranslation {
  id: string;
  universityName: string;
  languageCode: 'en' | 'ta' | 'si';
  displayName: string;
  description?: string;
  status: 'DRAFT' | 'APPROVED';
}

interface TranslationStats {
  totalCourses: number;
  approvedTamilCourses: number;
  approvedSinhalaCourses: number;
  draftCourseTranslations: number;
  totalUniversities: number;
  approvedTamilUniversities: number;
  approvedSinhalaUniversities: number;
  draftUniversityTranslations: number;
}

export default function AdminTranslationsPage() {
  const [activeTab, setActiveTab] = useState<'courses' | 'universities' | 'missing'>('courses');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);

  const [stats, setStats] = useState<TranslationStats | null>(null);
  const [courses, setCourses] = useState<CourseTranslation[]>([]);
  const [universities, setUniversities] = useState<UniversityTranslation[]>([]);
  const [missingData, setMissingData] = useState<{
    missingCourses: any[];
    missingUniversities: string[];
  }>({ missingCourses: [], missingUniversities: [] });

  const [page, setPage] = useState(1);
  const pageSize = 15;

  // Edit / Add Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'course' | 'university'>('course');
  const [editingItem, setEditingItem] = useState<any>(null);
  const [formData, setFormData] = useState({
    courseId: '',
    courseCode: '',
    universityName: '',
    languageCode: 'ta',
    translatedName: '',
    degreeTitle: '',
    description: '',
    status: 'APPROVED',
  });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [statsRes, coursesRes, unisRes, missingTaRes] = await Promise.all([
        fetch(`${API_BASE_URL}/admin/translations/stats`),
        fetch(`${API_BASE_URL}/admin/translations/courses`),
        fetch(`${API_BASE_URL}/admin/translations/universities`),
        fetch(`${API_BASE_URL}/admin/translations/missing?language=ta`),
      ]);

      if (statsRes.ok) setStats(await statsRes.json());
      if (coursesRes.ok) setCourses(await coursesRes.json());
      if (unisRes.ok) setUniversities(await unisRes.json());
      if (missingTaRes.ok) setMissingData(await missingTaRes.json());
    } catch (err: any) {
      notify.error('Failed to load translations', { description: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleStatusChange = async (
    type: 'course' | 'university',
    id: string,
    newStatus: 'APPROVED' | 'DRAFT'
  ) => {
    try {
      const url = `${API_BASE_URL}/admin/translations/${type === 'course' ? 'courses' : 'universities'}/${id}/status?status=${newStatus}`;
      const res = await fetch(url, { method: 'PUT' });
      if (!res.ok) throw new Error('Status update failed');

      notify.success(`Translation marked as ${newStatus}`);
      fetchData();
    } catch (err: any) {
      notify.error('Error updating status', { description: err.message });
    }
  };

  const handleOpenEdit = (item: any, type: 'course' | 'university') => {
    setModalType(type);
    setEditingItem(item);
    if (type === 'course') {
      setFormData({
        courseId: item.courseId || '',
        courseCode: item.courseCode || '',
        universityName: '',
        languageCode: item.languageCode || 'ta',
        translatedName: item.courseName || '',
        degreeTitle: item.degreeTitle || '',
        description: item.description || '',
        status: item.status || 'APPROVED',
      });
    } else {
      setFormData({
        courseId: '',
        courseCode: '',
        universityName: item.universityName || '',
        languageCode: item.languageCode || 'ta',
        translatedName: item.displayName || '',
        degreeTitle: '',
        description: item.description || '',
        status: item.status || 'APPROVED',
      });
    }
    setIsModalOpen(true);
  };

  const handleSaveModal = async () => {
    try {
      if (!formData.translatedName.trim()) {
        notify.warning('Translated name is required');
        return;
      }

      if (modalType === 'course') {
        const payload = {
          courseId: formData.courseId,
          courseCode: formData.courseCode,
          languageCode: formData.languageCode,
          courseName: formData.translatedName,
          degreeTitle: formData.degreeTitle,
          description: formData.description,
          status: formData.status,
        };
        const res = await fetch(`${API_BASE_URL}/admin/translations/courses`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Failed to save course translation');
      } else {
        const payload = {
          universityName: formData.universityName,
          languageCode: formData.languageCode,
          displayName: formData.translatedName,
          description: formData.description,
          status: formData.status,
        };
        const res = await fetch(`${API_BASE_URL}/admin/translations/universities`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Failed to save university translation');
      }

      notify.success('Translation saved successfully!');
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      notify.error('Error saving translation', { description: err.message });
    }
  };

  // Filtered lists
  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      const matchesLang = selectedLanguage === 'all' || c.languageCode === selectedLanguage;
      const matchesStatus = selectedStatus === 'all' || c.status === selectedStatus;
      const matchesQuery =
        !searchQuery ||
        (c.courseCode && c.courseCode.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (c.originalCourseName && c.originalCourseName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (c.courseName && c.courseName.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesLang && matchesStatus && matchesQuery;
    });
  }, [courses, selectedLanguage, selectedStatus, searchQuery]);

  const filteredUniversities = useMemo(() => {
    return universities.filter((u) => {
      const matchesLang = selectedLanguage === 'all' || u.languageCode === selectedLanguage;
      const matchesStatus = selectedStatus === 'all' || u.status === selectedStatus;
      const matchesQuery =
        !searchQuery ||
        (u.universityName && u.universityName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (u.displayName && u.displayName.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesLang && matchesStatus && matchesQuery;
    });
  }, [universities, selectedLanguage, selectedStatus, searchQuery]);

  const currentList = activeTab === 'courses' ? filteredCourses : filteredUniversities;
  const totalPages = Math.ceil(currentList.length / pageSize) || 1;
  const paginatedList = currentList.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Multilingual Translation Management"
        description="Review, edit, draft, and approve official English, Tamil, and Sinhala translations for courses and universities."
      />

      {/* Top Stats Overview */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Total Courses</span>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.totalCourses}</div>
            <div className="text-xs text-slate-500 mt-1 flex gap-2">
              <span className="text-blue-600 font-semibold">{stats.approvedTamilCourses} Tamil</span> ·{' '}
              <span className="text-teal-600 font-semibold">{stats.approvedSinhalaCourses} Sinhala</span>
            </div>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Universities</span>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.totalUniversities}</div>
            <div className="text-xs text-slate-500 mt-1 flex gap-2">
              <span className="text-blue-600 font-semibold">{stats.approvedTamilUniversities} Tamil</span> ·{' '}
              <span className="text-teal-600 font-semibold">{stats.approvedSinhalaUniversities} Sinhala</span>
            </div>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Draft Translations</span>
            <div className="text-2xl font-bold text-amber-600 mt-1">
              {stats.draftCourseTranslations + stats.draftUniversityTranslations}
            </div>
            <span className="text-xs text-amber-600/80 font-medium mt-1 block">Awaiting admin approval</span>
          </div>

          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Languages Supported</span>
            <div className="text-2xl font-bold text-emerald-600 mt-1">3</div>
            <span className="text-xs text-slate-500 mt-1 block">English, தமிழ், සිංහල</span>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Navigation Tabs */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 pt-4">
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => {
                setActiveTab('courses');
                setPage(1);
              }}
              className={`pb-3 text-sm font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'courses'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Courses ({courses.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('universities');
                setPage(1);
              }}
              className={`pb-3 text-sm font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'universities'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Landmark className="w-4 h-4" />
              <span>Universities ({universities.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('missing');
                setPage(1);
              }}
              className={`pb-3 text-sm font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'missing'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <AlertCircle className="w-4 h-4" />
              <span>Missing ({missingData.missingCourses.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={fetchData}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors mb-2 cursor-pointer"
            title="Refresh translations"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Filters and Search Bar */}
        {activeTab !== 'missing' && (
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by code or translated name..."
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={selectedLanguage}
                onChange={(e) => {
                  setSelectedLanguage(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="all">All Languages</option>
                <option value="ta">Tamil (தமிழ்)</option>
                <option value="si">Sinhala (සිංහල)</option>
                <option value="en">English</option>
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="all">All Statuses</option>
                <option value="APPROVED">Approved Only</option>
                <option value="DRAFT">Draft Only</option>
              </select>
            </div>
          </div>
        )}

        {/* Table Content */}
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Loading translations...</div>
        ) : activeTab === 'missing' ? (
          <div className="p-6 space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2">Missing Course Translations ({missingData.missingCourses.length})</h3>
              {missingData.missingCourses.length === 0 ? (
                <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  All courses have approved translations!
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {missingData.missingCourses.slice(0, 20).map((c) => (
                    <div key={c.courseId} className="p-3 flex items-center justify-between text-xs hover:bg-slate-50">
                      <div>
                        <span className="font-mono font-bold text-blue-700 mr-2">{c.code}</span>
                        <span className="font-semibold text-slate-800">{c.name}</span>
                        <span className="text-slate-400 ml-2">({c.stream})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenEdit(
                            {
                              courseId: c.courseId,
                              courseCode: c.code,
                              originalCourseName: c.name,
                              languageCode: 'ta',
                              courseName: '',
                            },
                            'course'
                          )
                        }
                        className="px-3 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg font-bold cursor-pointer"
                      >
                        + Add Translation
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Identifier / Code</th>
                  <th className="py-3 px-4">Original (English)</th>
                  <th className="py-3 px-4">Language</th>
                  <th className="py-3 px-4">Translated Name</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400 font-medium">
                      No translations matching criteria.
                    </td>
                  </tr>
                ) : (
                  paginatedList.map((item: any) => {
                    const isApproved = item.status === 'APPROVED';
                    const langBadge =
                      item.languageCode === 'ta'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : item.languageCode === 'si'
                        ? 'bg-teal-50 text-teal-700 border-teal-200'
                        : 'bg-slate-100 text-slate-700 border-slate-200';

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">
                          {item.courseCode || item.universityName}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-800">
                          {item.originalCourseName || item.universityName}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border tracking-wide uppercase ${langBadge}`}
                          >
                            {item.languageCode === 'ta' ? 'தமிழ்' : item.languageCode === 'si' ? 'සිංහල' : 'EN'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900 text-sm">
                          {item.courseName || item.displayName}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border tracking-wider uppercase ${
                              isApproved
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item, activeTab === 'courses' ? 'course' : 'university')}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit Translation"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          {isApproved ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(
                                  activeTab === 'courses' ? 'course' : 'university',
                                  item.id,
                                  'DRAFT'
                                )
                              }
                              className="px-2.5 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-50 rounded-md transition-colors cursor-pointer border border-amber-200"
                            >
                              Mark Draft
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(
                                  activeTab === 'courses' ? 'course' : 'university',
                                  item.id,
                                  'APPROVED'
                                )
                              }
                              className="px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors cursor-pointer border border-emerald-200"
                            >
                              Approve
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {activeTab !== 'missing' && totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex justify-end">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={currentList.length}
              pageSize={pageSize}
              onPageChange={(p) => setPage(p)}
            />
          </div>
        )}
      </div>

      {/* Edit / Add Modal */}
      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={`Edit ${modalType === 'course' ? 'Course' : 'University'} Translation`}
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {modalType === 'course' ? 'Original Course' : 'University Name'}
              </label>
              <input
                type="text"
                disabled
                value={editingItem?.originalCourseName || editingItem?.universityName || ''}
                className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-500 font-medium"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Language</label>
                <select
                  value={formData.languageCode}
                  onChange={(e) => setFormData({ ...formData, languageCode: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-medium text-slate-800"
                >
                  <option value="ta">Tamil (தமிழ்)</option>
                  <option value="si">Sinhala (සිංහල)</option>
                  <option value="en">English</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-medium text-slate-800"
                >
                  <option value="APPROVED">APPROVED (Visible to students)</option>
                  <option value="DRAFT">DRAFT (Review only)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Translated Name *</label>
              <input
                type="text"
                value={formData.translatedName}
                onChange={(e) => setFormData({ ...formData, translatedName: e.target.value })}
                placeholder="Enter translated name in native script..."
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-medium text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            {modalType === 'course' && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">Degree Title</label>
                <input
                  type="text"
                  value={formData.degreeTitle}
                  onChange={(e) => setFormData({ ...formData, degreeTitle: e.target.value })}
                  placeholder="Official degree title..."
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-medium text-slate-900"
                />
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">Educational Description / Notes</label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Explanatory notes or handbook description..."
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-medium text-slate-900"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg font-bold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveModal}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-xs cursor-pointer"
              >
                Save Translation
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
