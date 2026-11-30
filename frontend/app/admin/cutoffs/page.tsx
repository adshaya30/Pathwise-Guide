'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useCutoffsQuery, useUniCodesQuery, queryKeys } from '@/hooks/useAdminQueries';
import {
  createCutoff,
  updateCutoff,
  deleteCutoff,
  deleteAllCutoffs,
  importCutoffsSpreadsheet,
  getCutoffTemplateXlsxUrl,
  getCutoffTemplateCsvUrl,
  getCutoffExportXlsxUrl,
  getCutoffExportCsvUrl,
} from '@/services/adminApi';
import { Cutoff, UniCode } from '@/types/admin';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Modal } from '@/components/admin/Modal';
import { Pagination } from '@/components/admin/Pagination';
import { TableSkeletonRows } from '@/components/admin/Skeleton';
import { RefreshCw, Trash2 } from 'lucide-react';
import { notify } from '@/lib/notifications';

const DISTRICT_KEYS: { key: keyof Cutoff; label: string }[] = [
  { key: 'colombo', label: 'Colombo' },
  { key: 'gampaha', label: 'Gampaha' },
  { key: 'kalutara', label: 'Kalutara' },
  { key: 'kandy', label: 'Kandy' },
  { key: 'matale', label: 'Matale' },
  { key: 'nuwaraEliya', label: 'Nuwara Eliya' },
  { key: 'galle', label: 'Galle' },
  { key: 'matara', label: 'Matara' },
  { key: 'hambantota', label: 'Hambantota' },
  { key: 'jaffna', label: 'Jaffna' },
  { key: 'kilinochchi', label: 'Kilinochchi' },
  { key: 'mannar', label: 'Mannar' },
  { key: 'vavuniya', label: 'Vavuniya' },
  { key: 'mullaitivu', label: 'Mullaitivu' },
  { key: 'batticaloa', label: 'Batticaloa' },
  { key: 'ampara', label: 'Ampara' },
  { key: 'trincomalee', label: 'Trincomalee' },
  { key: 'kurunegala', label: 'Kurunegala' },
  { key: 'puttalam', label: 'Puttalam' },
  { key: 'anuradhapura', label: 'Anuradhapura' },
  { key: 'polonnaruwa', label: 'Polonnaruwa' },
  { key: 'badulla', label: 'Badulla' },
  { key: 'monaragala', label: 'Monaragala' },
  { key: 'ratnapura', label: 'Ratnapura' },
  { key: 'kegalle', label: 'Kegalle' },
];

export default function CutoffsPage() {
  const queryClient = useQueryClient();
  const [academicYear, setAcademicYear] = useState<string>('');
  const { data: rawCutoffs, isLoading: isCutoffsLoading, isFetching: isCutoffsFetching, refetch: refetchCutoffs } = useCutoffsQuery(academicYear);
  const { data: rawUniCodes, isLoading: isUniCodesLoading } = useUniCodesQuery();

  const [cutoffs, setCutoffs] = useState<Cutoff[]>([]);
  const [uniCodes, setUniCodes] = useState<UniCode[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Sync state with TanStack Query cache
  useEffect(() => {
    if (rawCutoffs) {
      setCutoffs(rawCutoffs);
    }
  }, [rawCutoffs]);

  useEffect(() => {
    if (rawUniCodes) {
      setUniCodes(rawUniCodes);
    }
  }, [rawUniCodes]);

  const isLoading = (isCutoffsLoading && (!cutoffs || cutoffs.length === 0)) ||
                    (isUniCodesLoading && (!uniCodes || uniCodes.length === 0));

  const loadData = () => {
    refetchCutoffs();
  };

  // Live status for direct inline cell saving: [cutoffId-field]: 'saving' | 'saved' | 'error'
  const [cellStatus, setCellStatus] = useState<Record<string, 'saving' | 'saved' | 'error'>>({});

  // Direct In-Table Row Addition State
  const [isAddingRow, setIsAddingRow] = useState(false);
  const [newRowData, setNewRowData] = useState<Partial<Cutoff>>({
    academicYear: '',
    uniCode: '',
    courseName: '',
    universityName: '',
    nvqDistricts: null,
  });
  const [isSavingNewRow, setIsSavingNewRow] = useState(false);

  // Modal form states for creating new cutoff entry (optional fallback)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<Cutoff>>({
    academicYear: '',
    uniCode: '',
    courseName: '',
    universityName: '',
  });

  // Spreadsheet Import Modal States
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importYear, setImportYear] = useState<string>('');

  // Non-blocking Background Import State
  const [bgImport, setBgImport] = useState<{
    status: 'idle' | 'uploading' | 'success' | 'error';
    fileName: string;
    totalRows?: number;
    created?: number;
    updated?: number;
    message?: string;
    errors?: string[];
  }>({
    status: 'idle',
    fileName: '',
  });

  // Dynamically extract distinct academic years from existing cutoffs
  const distinctYears = Array.from(new Set(cutoffs.map((c) => c.academicYear).filter(Boolean))).sort().reverse();

  const handleUniCodeChange = (codeVal: string) => {
    const match = uniCodes.find((u) => u.code.toLowerCase() === codeVal.trim().toLowerCase());
    if (match) {
      setFormData((prev) => ({
        ...prev,
        uniCodeId: match.id,
        uniCode: match.code,
        courseName: match.courseName,
        universityName: match.universityName,
      }));
    } else {
      setFormData((prev) => ({ ...prev, uniCode: codeVal }));
    }
  };

  const handleOpenCreate = () => {
    setFormData({
      academicYear: academicYear || (distinctYears[0] || ''),
      uniCode: '',
      courseName: '',
      universityName: '',
    });
    setIsModalOpen(true);
  };

  // Direct In-Table Row Addition Handlers
  const handleStartAddRow = () => {
    const initialYear = academicYear || distinctYears[0] || '2024/2025';
    const initialDistricts: Record<string, any> = {};
    DISTRICT_KEYS.forEach((d) => {
      initialDistricts[d.key] = null;
    });
    setNewRowData({
      academicYear: initialYear,
      uniCode: '',
      courseName: '',
      universityName: '',
      nvqDistricts: null,
      ...initialDistricts,
    });
    setIsAddingRow(true);
    setTimeout(() => {
      const el = document.getElementById('new-row-unicode-input');
      if (el) el.focus();
    }, 50);
  };

  const handleCancelAddRow = () => {
    setIsAddingRow(false);
  };

  const handleNewRowUniCodeChange = (codeVal: string) => {
    const clean = codeVal.trim();
    const match = uniCodes.find((u) => u.code.toLowerCase() === clean.toLowerCase());
    if (match) {
      setNewRowData((prev) => ({
        ...prev,
        uniCodeId: match.id,
        uniCode: match.code,
        courseName: match.courseName,
        universityName: match.universityName,
      }));
    } else {
      setNewRowData((prev) => ({
        ...prev,
        uniCode: codeVal,
      }));
    }
  };

  const isNewRowDistrictNvq = (dKey: string): boolean => {
    const nvqList = (newRowData.nvqDistricts || '').split(',').map((s) => s.trim().toLowerCase());
    return nvqList.includes(dKey.toLowerCase());
  };

  const handleNewRowDistrictChange = (dKey: string, inputVal: string) => {
    const upper = inputVal.trim().toUpperCase();
    let currentNvq = (newRowData.nvqDistricts || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (upper === 'NVQ') {
      if (!currentNvq.includes(dKey.toLowerCase())) {
        currentNvq.push(dKey.toLowerCase());
      }
      setNewRowData((prev) => ({
        ...prev,
        [dKey]: null,
        nvqDistricts: currentNvq.join(','),
      }));
    } else {
      currentNvq = currentNvq.filter((k) => k !== dKey.toLowerCase());
      setNewRowData((prev) => ({
        ...prev,
        [dKey]: inputVal,
        nvqDistricts: currentNvq.length ? currentNvq.join(',') : null,
      }));
    }
  };

  const handleToggleNewRowDistrictNvq = (dKey: string) => {
    let currentNvq = (newRowData.nvqDistricts || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (currentNvq.includes(dKey.toLowerCase())) {
      currentNvq = currentNvq.filter((k) => k !== dKey.toLowerCase());
      setNewRowData((prev) => ({
        ...prev,
        [dKey]: null,
        nvqDistricts: currentNvq.length ? currentNvq.join(',') : null,
      }));
    } else {
      currentNvq.push(dKey.toLowerCase());
      setNewRowData((prev) => ({
        ...prev,
        [dKey]: null,
        nvqDistricts: currentNvq.join(','),
      }));
    }
  };

  const handleToggleNewRowDistrictNqc = (dKey: string) => {
    let currentNvq = (newRowData.nvqDistricts || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    currentNvq = currentNvq.filter((k) => k !== dKey.toLowerCase());
    setNewRowData((prev) => ({
      ...prev,
      [dKey]: null,
      nvqDistricts: currentNvq.length ? currentNvq.join(',') : null,
    }));
  };

  const handleSaveNewRow = async () => {
    if (!newRowData.uniCode?.trim()) {
      notify.warning('Validation Required', { description: 'Please enter a Uni-Code (e.g. 103C or 001A).' });
      return;
    }
    if (!newRowData.courseName?.trim()) {
      notify.warning('Validation Required', { description: 'Please enter a Course Name.' });
      return;
    }
    if (!newRowData.universityName?.trim()) {
      notify.warning('Validation Required', { description: 'Please enter a University Name.' });
      return;
    }
    const yearToUse = (newRowData.academicYear?.trim()) || academicYear || distinctYears[0] || '2024/2025';
    if (!yearToUse) {
      notify.warning('Validation Required', { description: 'Please specify an Academic Year.' });
      return;
    }

    const payload: Record<string, any> = {
      ...newRowData,
      academicYear: yearToUse,
      uniCode: newRowData.uniCode.trim().toUpperCase(),
      courseName: newRowData.courseName.trim(),
      universityName: newRowData.universityName.trim(),
    };

    for (const d of DISTRICT_KEYS) {
      const raw = payload[d.key];
      if (raw !== null && raw !== undefined && raw !== '') {
        const strVal = String(raw).trim().toUpperCase();
        if (strVal === 'NVQ' || strVal === 'NQC' || strVal === 'N.Q.C.' || strVal === '-') {
          payload[d.key] = null;
        } else {
          const num = parseFloat(strVal);
          if (isNaN(num) || num < -4.0 || num > 4.0) {
            notify.error('Invalid Cutoff Value', {
              description: `Invalid cutoff for ${d.label}: "${strVal}". Must be between -3.0000 and 3.5000, or NQC/NVQ.`,
            });
            return;
          }
          payload[d.key] = num;
        }
      } else {
        payload[d.key] = null;
      }
    }

    setIsSavingNewRow(true);
    try {
      const saved = await createCutoff(payload);
      setCutoffs((prev) => [saved, ...prev]);
      queryClient.invalidateQueries({ queryKey: ['admin', 'cutoffs'] });
      setIsAddingRow(false);
      notify.success('Cutoff row created', {
        description: `${saved.uniCode} (${saved.courseName}) saved for ${saved.academicYear}.`,
      });
      const cellKey = `${saved.id}-uniCode`;
      setCellStatus((prev) => ({ ...prev, [cellKey]: 'saved' }));
      setTimeout(() => {
        setCellStatus((prev) => {
          const next = { ...prev };
          delete next[cellKey];
          return next;
        });
      }, 2500);
    } catch (err: any) {
      notify.error('Failed to save cutoff', { description: err.message });
    } finally {
      setIsSavingNewRow(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this cutoff entry?')) return;
    try {
      await deleteCutoff(id);
      setCutoffs((prev) => prev.filter((c) => c.id !== id));
      queryClient.setQueryData<Cutoff[]>(queryKeys.cutoffs(academicYear), (old) =>
        old ? old.filter((c) => c.id !== id) : []
      );
      notify.success('Cutoff record deleted');
    } catch (err: any) {
      notify.error('Failed to delete cutoff', { description: err.message });
    }
  };

  const handleDeleteAll = async () => {
    const scope = academicYear ? `for academic year "${academicYear}"` : 'across ALL academic years';
    if (!confirm(`Are you sure you want to delete ALL cutoff records ${scope}? This action cannot be undone.`)) {
      return;
    }
    try {
      await deleteAllCutoffs(academicYear || undefined);
      if (academicYear) {
        setCutoffs((prev) => prev.filter((c) => c.academicYear !== academicYear));
      } else {
        setCutoffs([]);
      }
      queryClient.invalidateQueries({ queryKey: ['admin', 'cutoffs'] });
      notify.success('All cutoff records deleted', { description: `Cleared records ${scope}.` });
    } catch (err: any) {
      notify.error('Failed to delete records', { description: err.message });
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Validate all district entries to ensure [0.0000 - 3.0000, NQC, NVQ]
    for (const d of DISTRICT_KEYS) {
      const val = (formData as Record<string, any>)[d.key];
      if (val !== null && val !== undefined && val !== '') {
        const strVal = String(val).trim().toUpperCase();
        if (strVal === 'NVQ' || strVal === 'NQC' || strVal === 'N.Q.C.' || strVal === '-') {
          continue;
        }
        const num = parseFloat(strVal);
        if (isNaN(num) || num < -4.0 || num > 4.0) {
          notify.error('Invalid Cutoff Value', {
            description: `Invalid cutoff for ${d.label}: "${strVal}". Must be between -3.0000 and 3.5000, or NQC/NVQ.`,
          });
          return;
        }
      }
    }
    try {
      await createCutoff(formData);
      setIsModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin', 'cutoffs'] });
      notify.success('Cutoff created successfully');
    } catch (err: any) {
      notify.error('Failed to save cutoff', { description: err.message });
    }
  };

  const handleDownloadTemplateXlsx = () => {
    window.open(getCutoffTemplateXlsxUrl(), '_blank');
  };

  const handleDownloadTemplateCsv = () => {
    window.open(getCutoffTemplateCsvUrl(), '_blank');
  };

  const handleExportXlsx = () => {
    window.open(getCutoffExportXlsxUrl(academicYear || undefined), '_blank');
  };

  const handleExportCsv = () => {
    window.open(getCutoffExportCsvUrl(academicYear || undefined), '_blank');
  };

  const handleOpenImport = () => {
    setImportFile(null);
    setImportYear(academicYear || distinctYears[0] || '2023/2024');
    setIsImportModalOpen(true);
  };

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) {
      notify.warning('File Required', { description: 'Please select an Excel (.xlsx) or CSV file to upload.' });
      return;
    }

    const fileToUpload = importFile;
    const yearToUpload = importYear || undefined;
    const fileName = fileToUpload.name;

    // Immediately close modal so user is not blocked and doesn't have to wait
    setIsImportModalOpen(false);
    setImportFile(null);

    notify.loading(`Uploading ${fileName}...`, { id: 'import-cutoffs' });

    // Trigger non-blocking background import
    setBgImport({
      status: 'uploading',
      fileName,
    });

    importCutoffsSpreadsheet(fileToUpload, yearToUpload)
      .then(async (res) => {
        if (res.success) {
          notify.success('Cutoffs imported successfully', {
            id: 'import-cutoffs',
            description: `${res.created ?? 0} created, ${res.updated ?? 0} updated (${res.totalRows ?? 0} total rows).`,
          });
          setBgImport({
            status: 'success',
            fileName,
            totalRows: res.totalRows,
            created: res.created,
            updated: res.updated,
            message: res.message || 'Cutoffs spreadsheet imported successfully.',
            errors: res.errors,
          });
          queryClient.invalidateQueries({ queryKey: ['admin', 'cutoffs'] });
          setTimeout(() => {
            setBgImport((cur) => (cur.status === 'success' ? { status: 'idle', fileName: '' } : cur));
          }, 8000);
        } else {
          notify.error('Spreadsheet import failed', {
            id: 'import-cutoffs',
            description: res.message || 'An error occurred during import.',
          });
          setBgImport({
            status: 'error',
            fileName,
            message: res.message || 'Spreadsheet import failed.',
            errors: res.errors,
          });
        }
      })
      .catch((err: any) => {
        notify.error('File upload failed', {
          id: 'import-cutoffs',
          description: err.message || 'Network or server error during upload.',
        });
        setBgImport({
          status: 'error',
          fileName,
          message: err.message || 'File upload failed.',
          errors: [err.message || 'Unknown error occurred during spreadsheet processing'],
        });
      });
  };

  // Helper to test if a district cell has NVQ requirement
  const isDistrictCellNvq = (c: Cutoff, dKey: string): boolean => {
    const nvqList = (c.nvqDistricts || '').split(',').map((s) => s.trim().toLowerCase());
    const rawVal = (c as Record<string, any>)[dKey];
    return nvqList.includes(dKey.toLowerCase()) || String(rawVal || '').toUpperCase() === 'NVQ';
  };

  // Helper to format the displayed string in a district input (strictly 0.0000 - 3.0000, NQC, or NVQ)
  const getDistrictInputValue = (c: Cutoff, dKey: string): string => {
    if (isDistrictCellNvq(c, dKey)) return 'NVQ';
    const rawVal = (c as Record<string, any>)[dKey];
    if (rawVal === null || rawVal === undefined || rawVal === '') return 'NQC';
    if (typeof rawVal === 'number') {
      return Number.isInteger(rawVal) ? rawVal.toFixed(4) : String(rawVal);
    }
    return String(rawVal);
  };

  // Direct edit: on input change in table
  const handleDistrictCellChange = (cutoffId: string, dKey: string, inputVal: string) => {
    setCutoffs((prev) =>
      prev.map((c) => {
        if (c.id !== cutoffId) return c;
        const upper = inputVal.trim().toUpperCase();
        let currentNvq = (c.nvqDistricts || '')
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);

        if (upper === 'NVQ') {
          if (!currentNvq.includes(dKey.toLowerCase())) {
            currentNvq.push(dKey.toLowerCase());
          }
          return {
            ...c,
            [dKey]: null,
            nvqDistricts: currentNvq.join(','),
          };
        } else {
          currentNvq = currentNvq.filter((k) => k !== dKey.toLowerCase());
          return {
            ...c,
            [dKey]: inputVal, // keep local input value while editing
            nvqDistricts: currentNvq.length ? currentNvq.join(',') : null,
          };
        }
      })
    );
  };

  // Direct edit: on blur or Enter save to backend with UGC Handbook validation [0.0000 - 3.0000, NQC, NVQ]
  const handleDistrictCellBlur = async (cutoff: Cutoff, dKey: string, inputVal: string) => {
    const trimmed = String(inputVal ?? '').trim();
    let currentNvq = (cutoff.nvqDistricts || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    let newDistrictVal: number | null = null;
    let newNvqString: string | null = null;

    if (trimmed.toUpperCase() === 'NVQ') {
      if (!currentNvq.includes(dKey.toLowerCase())) {
        currentNvq.push(dKey.toLowerCase());
      }
      newDistrictVal = null;
      newNvqString = currentNvq.join(',');
    } else if (
      trimmed === '' ||
      trimmed === '-' ||
      trimmed.toUpperCase() === 'NQC' ||
      trimmed.toUpperCase() === 'N.Q.C.' ||
      trimmed.toUpperCase() === 'N.Q.C' ||
      trimmed.toUpperCase() === 'N/A'
    ) {
      currentNvq = currentNvq.filter((k) => k !== dKey.toLowerCase());
      newDistrictVal = null;
      newNvqString = currentNvq.length ? currentNvq.join(',') : null;
    } else {
      const parsed = parseFloat(trimmed);
      if (isNaN(parsed) || parsed < -4.0 || parsed > 4.0) {
        notify.error('Invalid Cutoff Value', {
          description: `"${trimmed}" is not a valid UGC cutoff. Must be a decimal Z-score between -3.0000 and 3.5000, "NQC", or "NVQ".`,
        });
        loadData();
        return;
      }
      currentNvq = currentNvq.filter((k) => k !== dKey.toLowerCase());
      newDistrictVal = parsed;
      newNvqString = currentNvq.length ? currentNvq.join(',') : null;
    }

    const cellKey = `${cutoff.id}-${dKey}`;
    setCellStatus((prev) => ({ ...prev, [cellKey]: 'saving' }));

    try {
      const payload: Partial<Cutoff> = {
        ...cutoff,
        [dKey]: newDistrictVal,
        nvqDistricts: newNvqString,
      };
      const saved = await updateCutoff(cutoff.id, payload);
      setCutoffs((prev) => prev.map((item) => (item.id === cutoff.id ? { ...item, ...saved } : item)));
      queryClient.setQueryData<Cutoff[]>(queryKeys.cutoffs(academicYear), (old) =>
        old ? old.map((item) => (item.id === cutoff.id ? { ...item, ...saved } : item)) : []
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
      console.error('Failed to update cutoff district:', err);
    }
  };

  // Direct edit: metadata change
  const handleMetadataCellChange = (
    cutoffId: string,
    field: 'uniCode' | 'courseName' | 'universityName',
    value: string
  ) => {
    setCutoffs((prev) =>
      prev.map((c) => (c.id === cutoffId ? { ...c, [field]: value } : c))
    );
  };

  // Direct edit: metadata blur save
  const handleMetadataCellBlur = async (
    cutoff: Cutoff,
    field: 'uniCode' | 'courseName' | 'universityName',
    value: string
  ) => {
    const trimmed = value.trim();
    const cellKey = `${cutoff.id}-${field}`;
    setCellStatus((prev) => ({ ...prev, [cellKey]: 'saving' }));

    try {
      const payload: Partial<Cutoff> = {
        ...cutoff,
        [field]: trimmed,
      };
      const saved = await updateCutoff(cutoff.id, payload);
      setCutoffs((prev) => prev.map((item) => (item.id === cutoff.id ? { ...item, ...saved } : item)));
      queryClient.setQueryData<Cutoff[]>(queryKeys.cutoffs(academicYear), (old) =>
        old ? old.map((item) => (item.id === cutoff.id ? { ...item, ...saved } : item)) : []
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
      console.error(`Failed to update cutoff ${field}:`, err);
    }
  };

  // Modal helpers for Create
  const isFormDistrictNvq = (dKey: string) => {
    const list = (formData.nvqDistricts || '').split(',').map((s: string) => s.trim().toLowerCase());
    return list.includes(dKey.toLowerCase()) || String((formData as Record<string, any>)[dKey] || '').toUpperCase() === 'NVQ';
  };

  const getFormDistrictDisplayVal = (dKey: string) => {
    if (isFormDistrictNvq(dKey)) return 'NVQ';
    const v = (formData as Record<string, any>)[dKey];
    if (v !== undefined && v !== null && v !== '') return String(v);
    return 'NQC';
  };

  const handleFormDistrictValChange = (dKey: string, inputVal: string) => {
    const trimmed = inputVal.trim();
    let currentNvq = (formData.nvqDistricts || '')
      .split(',')
      .map((s: string) => s.trim().toLowerCase())
      .filter(Boolean);

    if (trimmed.toUpperCase() === 'NVQ') {
      if (!currentNvq.includes(dKey.toLowerCase())) {
        currentNvq.push(dKey.toLowerCase());
      }
      setFormData({
        ...formData,
        [dKey]: null,
        nvqDistricts: currentNvq.join(','),
      });
    } else if (
      trimmed === '' ||
      trimmed === '-' ||
      trimmed.toUpperCase() === 'NQC' ||
      trimmed.toUpperCase() === 'N.Q.C.' ||
      trimmed.toUpperCase() === 'N/A'
    ) {
      currentNvq = currentNvq.filter((k: string) => k !== dKey.toLowerCase());
      setFormData({
        ...formData,
        [dKey]: null,
        nvqDistricts: currentNvq.length ? currentNvq.join(',') : null,
      });
    } else {
      const parsed = parseFloat(trimmed);
      currentNvq = currentNvq.filter((k: string) => k !== dKey.toLowerCase());
      setFormData({
        ...formData,
        [dKey]: isNaN(parsed) ? trimmed : parsed,
        nvqDistricts: currentNvq.length ? currentNvq.join(',') : null,
      });
    }
  };

  const toggleFormDistrictNvq = (dKey: string) => {
    let currentNvq = (formData.nvqDistricts || '')
      .split(',')
      .map((s: string) => s.trim().toLowerCase())
      .filter(Boolean);

    if (isFormDistrictNvq(dKey)) {
      currentNvq = currentNvq.filter((k: string) => k !== dKey.toLowerCase());
      setFormData({
        ...formData,
        [dKey]: null,
        nvqDistricts: currentNvq.length ? currentNvq.join(',') : null,
      });
    } else {
      if (!currentNvq.includes(dKey.toLowerCase())) {
        currentNvq.push(dKey.toLowerCase());
      }
      setFormData({
        ...formData,
        [dKey]: null,
        nvqDistricts: currentNvq.join(','),
      });
    }
  };

  const filteredCutoffs = cutoffs.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    if (q === 'nvq') {
      return Boolean(c.nvqDistricts && c.nvqDistricts.trim().length > 0);
    }
    return (
      c.uniCode.toLowerCase().includes(q) ||
      c.courseName.toLowerCase().includes(q) ||
      c.universityName.toLowerCase().includes(q) ||
      (c.nvqDistricts && c.nvqDistricts.toLowerCase().includes(q))
    );
  });

  const totalPages = Math.ceil(filteredCutoffs.length / pageSize) || 1;
  const paginatedCutoffs = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCutoffs.slice(start, start + pageSize);
  }, [filteredCutoffs, currentPage, pageSize]);

  const totalNvqCount = cutoffs.filter((c) => Boolean(c.nvqDistricts && c.nvqDistricts.trim().length > 0)).length;

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Cutoff (Z-Score) Management"
        description="Single-table design with direct inline cell editing for all 25 districts, university courses, and cutoffs with automatic saving."
      />

      {/* Action & Filter Toolbar */}
      <div className="bg-white p-4 border border-gray-200 rounded-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold text-gray-500">Academic Year:</label>
          <select
            value={academicYear}
            onChange={(e) => {
              setAcademicYear(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-xs font-semibold bg-gray-50 border border-gray-200 rounded-md text-gray-800"
          >
            <option value="">All Academic Years</option>
            {distinctYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by Uni-Code, Course, University or 'NVQ'..."
            className="px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-md w-full sm:w-72 md:w-80 text-gray-900"
          />

          {totalNvqCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery(searchQuery === 'nvq' ? '' : 'nvq');
                setCurrentPage(1);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors ${
                searchQuery.toLowerCase() === 'nvq'
                  ? 'bg-amber-500 text-white border-amber-600'
                  : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
              }`}
              title="Filter cutoffs with NVQ requirements"
            >
              <span className="font-bold">NVQ Pathways:</span> {totalNvqCount}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetchCutoffs()}
            title="Refresh cutoffs from server"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200/90 rounded-lg text-xs font-semibold shadow-2xs transition active:scale-95 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCutoffsFetching ? 'animate-spin text-indigo-600' : ''}`} />
            <span>{isCutoffsFetching ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenImport}
            title="Upload Cutoffs Spreadsheet (.xlsx or .csv)"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
          >
            <span>📥 Upload Excel (.xlsx)</span>
          </button>

            {bgImport.status === 'uploading' && (
              <div
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs font-semibold animate-pulse"
                title={`Importing ${bgImport.fileName} in background`}
              >
                <span className="w-2.5 h-2.5 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                <span className="truncate max-w-[150px]">Importing {bgImport.fileName}...</span>
              </div>
            )}

            {cutoffs.length > 0 && (
              <button
                type="button"
                onClick={handleDeleteAll}
                title="Delete all displayed cutoffs"
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-2xs"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete All</span>
              </button>
            )}

            <button
              onClick={handleStartAddRow}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
              title="Add a new cutoff row directly into the table"
            >
              <span>+ Add Cutoff Row</span>
            </button>
          </div>
      </div>

      {/* Datalist for fast autocomplete of Uni-Codes, Course Name & University */}
      <datalist id="available-unicodes-list">
        {uniCodes.map((u) => (
          <option key={u.id} value={u.code}>
            {u.courseName} - {u.universityName}
          </option>
        ))}
      </datalist>

      {/* 25-District Horizontal Scrolling Table with Direct Inline Editing */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto max-w-full">
          <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-3 py-3 sticky left-0 bg-slate-50 z-20 w-[96px] min-w-[96px] max-w-[96px] border-r border-slate-200">
                  Uni-Code
                </th>
                <th className="px-3.5 py-3 sticky left-[96px] bg-slate-50 z-20 min-w-[260px] max-w-[340px] border-r border-slate-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">
                  Course &amp; University
                </th>
                {DISTRICT_KEYS.map((d) => (
                  <th key={d.key} className="px-2 py-3 text-center min-w-[72px]">
                    {d.label}
                  </th>
                ))}
                <th className="px-3 py-3 text-center sticky right-0 bg-slate-50 z-20 w-16 min-w-[64px] max-w-[64px] border-l border-slate-200">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {/* Direct In-Table Add Row */}
              {isAddingRow && (
                <tr className="bg-indigo-50 border-y-2 border-indigo-500 shadow-sm transition-all animate-fadeIn">
                  {/* New Row Uni-Code */}
                  <td className="px-2 py-2 sticky left-0 bg-indigo-50 z-10 w-[96px] min-w-[96px] max-w-[96px] border-r border-indigo-200">
                    <div className="space-y-1">
                      <input
                        id="new-row-unicode-input"
                        type="text"
                        list="available-unicodes-list"
                        value={newRowData.uniCode || ''}
                        onChange={(e) => handleNewRowUniCodeChange(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveNewRow();
                          if (e.key === 'Escape') handleCancelAddRow();
                        }}
                        placeholder="e.g. 103C"
                        className="w-full px-2 py-1 font-bold font-mono text-indigo-700 bg-white border border-indigo-400 rounded text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                        title="Type Uni-Code (autofills Course & University if found in handbook)"
                      />
                      <div className="text-[9px] text-indigo-600 font-medium truncate">
                        autofills Course & Univ
                      </div>
                    </div>
                  </td>

                  {/* New Row Course & University combined */}
                  <td className="px-2 py-2 sticky left-[96px] bg-indigo-50 z-10 min-w-[260px] max-w-[340px] border-r border-indigo-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">
                    <div className="space-y-1">
                      <input
                        type="text"
                        value={newRowData.courseName || ''}
                        onChange={(e) => setNewRowData({ ...newRowData, courseName: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveNewRow();
                          if (e.key === 'Escape') handleCancelAddRow();
                        }}
                        placeholder="Course Name..."
                        className="w-full px-2 py-1 font-semibold text-gray-900 bg-white border border-indigo-400 rounded text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <input
                        type="text"
                        value={newRowData.universityName || ''}
                        onChange={(e) => setNewRowData({ ...newRowData, universityName: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveNewRow();
                          if (e.key === 'Escape') handleCancelAddRow();
                        }}
                        placeholder="University Name..."
                        className="w-full px-2 py-1 text-xs text-gray-800 bg-white border border-indigo-400 rounded outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      {!academicYear && (
                        <div className="flex items-center gap-1 text-[10px] text-gray-500">
                          <span>Year:</span>
                          <input
                            type="text"
                            value={newRowData.academicYear || ''}
                            onChange={(e) => setNewRowData({ ...newRowData, academicYear: e.target.value })}
                            placeholder="e.g. 2024/2025"
                            className="px-1.5 py-0.5 text-[10px] w-24 bg-white border border-gray-300 rounded"
                          />
                        </div>
                      )}
                    </div>
                  </td>

                  {/* New Row 25 District cells */}
                  {DISTRICT_KEYS.map((d) => {
                    const isNvq = isNewRowDistrictNvq(d.key);
                    const rawVal = (newRowData as Record<string, any>)[d.key];
                    const val = isNvq
                      ? 'NVQ'
                      : rawVal !== null && rawVal !== undefined
                      ? String(rawVal)
                      : '';

                    return (
                      <td key={d.key} className="px-1 py-1.5 text-center">
                        <div className="relative inline-block">
                          <input
                            type="text"
                            value={val}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => handleNewRowDistrictChange(d.key, e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveNewRow();
                              if (e.key === 'Escape') handleCancelAddRow();
                            }}
                            placeholder="NQC"
                            className={`w-[68px] px-1.5 py-1 text-center font-mono text-[11px] rounded transition-all outline-none border ${
                              isNvq
                                ? 'bg-amber-100 text-amber-900 border-amber-400 font-bold'
                                : val.toUpperCase() === 'NQC'
                                ? 'bg-white text-zinc-400 border-gray-300 font-semibold'
                                : val
                                ? 'bg-white text-indigo-950 border-indigo-400 font-bold'
                                : 'bg-white text-gray-800 border-gray-300 focus:border-indigo-500'
                            } focus:ring-2 focus:ring-indigo-500`}
                          />
                        </div>
                      </td>
                    );
                  })}

                  {/* New Row Actions: Save & Cancel */}
                  <td className="px-2 py-2 text-center sticky right-0 bg-indigo-50 z-10 w-16 min-w-[64px] max-w-[64px] border-l border-indigo-200">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleSaveNewRow}
                        disabled={isSavingNewRow}
                        className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-xs shadow-xs transition-colors disabled:opacity-50 inline-flex items-center gap-1"
                        title="Save this cutoff row directly"
                      >
                        {isSavingNewRow ? (
                          <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin inline-block" />
                        ) : (
                          <span>✓ Add</span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelAddRow}
                        className="px-1.5 py-1 bg-gray-200 hover:bg-gray-300 text-gray-600 rounded font-bold text-xs transition-colors"
                        title="Cancel"
                      >
                        ✕
                      </button>
                    </div>
                  </td>
                </tr>
              )}

              {isLoading ? (
                <TableSkeletonRows rows={8} cols={28} />
              ) : filteredCutoffs.length === 0 && !isAddingRow ? (
                <tr>
                  <td colSpan={28} className="px-6 py-12 text-center text-gray-500">
                    <div className="space-y-3">
                      <p>No cutoff records found for {academicYear || 'selected filters'}.</p>
                      <button
                        type="button"
                        onClick={handleStartAddRow}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                      >
                        <span>+ Add Cutoff Row Directly in Table</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedCutoffs.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 group">
                    {/* Uni-Code direct editable cell */}
                    <td className="px-2 py-1.5 sticky left-0 bg-white group-hover:bg-slate-50 z-10 w-[96px] min-w-[96px] max-w-[96px] border-r border-slate-100">
                      <div className="relative inline-block w-full">
                        <input
                          type="text"
                          value={c.uniCode}
                          onChange={(e) => handleMetadataCellChange(c.id, 'uniCode', e.target.value)}
                          onBlur={(e) => handleMetadataCellBlur(c, 'uniCode', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                          }}
                          placeholder="e.g. 103C"
                          className={`w-full px-2 py-1 font-bold font-mono text-indigo-700 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded text-xs outline-none transition-all ${
                            cellStatus[`${c.id}-uniCode`] === 'saving'
                              ? 'ring-2 ring-indigo-400 animate-pulse'
                              : cellStatus[`${c.id}-uniCode`] === 'saved'
                              ? 'ring-2 ring-emerald-500 bg-emerald-50'
                              : ''
                          }`}
                          title="Click to edit Uni-Code directly. Press Enter or click away to save."
                        />
                        {cellStatus[`${c.id}-uniCode`] === 'saved' && (
                          <span className="absolute -top-1 right-0 text-[8px] font-bold text-emerald-600 bg-white rounded-full px-0.5 shadow-xs">
                            ✓
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Course & University combined direct editable cell */}
                    <td className="px-2 py-1 sticky left-[96px] bg-white group-hover:bg-slate-50 z-10 min-w-[260px] max-w-[340px] border-r border-slate-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">
                      <div className="space-y-0.5">
                        <div className="relative">
                          <input
                            type="text"
                            value={c.courseName || ''}
                            onChange={(e) => handleMetadataCellChange(c.id, 'courseName', e.target.value)}
                            onBlur={(e) => handleMetadataCellBlur(c, 'courseName', e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                            }}
                            placeholder="Course Name..."
                            className={`w-full px-1.5 py-0.5 font-semibold text-gray-900 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded text-xs outline-none transition-all truncate ${
                              cellStatus[`${c.id}-courseName`] === 'saving'
                                ? 'ring-2 ring-indigo-400 animate-pulse'
                                : cellStatus[`${c.id}-courseName`] === 'saved'
                                ? 'ring-2 ring-emerald-500 bg-emerald-50'
                                : ''
                            }`}
                            title="Click to edit Course Name directly"
                          />
                          {cellStatus[`${c.id}-courseName`] === 'saved' && (
                            <span className="absolute -top-1 right-0 text-[8px] font-bold text-emerald-600 bg-white rounded-full px-0.5 shadow-xs">
                              ✓
                            </span>
                          )}
                        </div>
                        <div className="relative">
                          <input
                            type="text"
                            value={c.universityName || ''}
                            onChange={(e) => handleMetadataCellChange(c.id, 'universityName', e.target.value)}
                            onBlur={(e) => handleMetadataCellBlur(c, 'universityName', e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                            }}
                            placeholder="University Name..."
                            className={`w-full px-1.5 py-0.5 text-[11px] text-gray-500 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded outline-none transition-all truncate ${
                              cellStatus[`${c.id}-universityName`] === 'saving'
                                ? 'ring-2 ring-indigo-400 animate-pulse'
                                : cellStatus[`${c.id}-universityName`] === 'saved'
                                ? 'ring-2 ring-emerald-500 bg-emerald-50'
                                : ''
                            }`}
                            title="Click to edit University Name directly"
                          />
                          {cellStatus[`${c.id}-universityName`] === 'saved' && (
                            <span className="absolute -top-1 right-0 text-[8px] font-bold text-emerald-600 bg-white rounded-full px-0.5 shadow-xs">
                              ✓
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* All 25 District direct editable cells */}
                    {DISTRICT_KEYS.map((d) => {
                      const cellKey = `${c.id}-${d.key}`;
                      const status = cellStatus[cellKey];
                      const isNvq = isDistrictCellNvq(c, d.key);
                      const val = getDistrictInputValue(c, d.key);
                      const isNqc = !isNvq && val === 'NQC';

                      return (
                        <td key={d.key} className="px-1 py-1.5 text-center">
                          <div className="relative inline-block">
                            <input
                              type="text"
                              value={val}
                              onFocus={(e) => e.target.select()}
                              onChange={(e) => handleDistrictCellChange(c.id, d.key, e.target.value)}
                              onBlur={(e) => handleDistrictCellBlur(c, d.key, e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                              }}
                              placeholder="NQC"
                              className={`w-[68px] px-1.5 py-1 text-center font-mono text-[11px] rounded transition-all outline-none ${
                                isNvq
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300 font-bold tracking-wider'
                                  : isNqc
                                  ? 'bg-transparent hover:bg-white focus:bg-white text-zinc-400 font-semibold border border-transparent hover:border-gray-200 focus:border-indigo-500'
                                  : 'bg-transparent hover:bg-white focus:bg-white text-indigo-950 font-bold border border-transparent hover:border-gray-200 focus:border-indigo-500'
                              } ${
                                status === 'saving'
                                  ? 'ring-2 ring-indigo-400 animate-pulse'
                                  : status === 'saved'
                                  ? 'ring-2 ring-emerald-500 bg-emerald-50'
                                  : status === 'error'
                                  ? 'ring-2 ring-red-500 bg-red-50'
                                  : ''
                              }`}
                              title={
                                isNvq
                                  ? `${d.label}: NVQ Pathway`
                                  : isNqc
                                  ? `${d.label}: NQC (No Qualified Candidates)`
                                  : `${d.label}: Minimum Z-Score ${val}`
                              }
                            />
                            {status === 'saved' && (
                              <span className="absolute -top-1 -right-1 text-[8px] font-bold text-emerald-600 bg-white rounded-full px-0.5 shadow-xs">
                                ✓
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}

                    {/* Actions: Delete only (no edit button needed) */}
                    <td className="px-3 py-2.5 text-center sticky right-0 bg-white group-hover:bg-slate-50 z-10 w-16 min-w-[64px] max-w-[64px] border-l border-slate-100">
                      <button
                        onClick={() => handleDelete(c.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete this cutoff row"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination (10 records per page) */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredCutoffs.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* Add Cutoff Entry Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Cutoff Entry"
        maxWidth="4xl"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Academic Year *
              </label>
              <input
                type="text"
                required
                value={formData.academicYear || ''}
                onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                placeholder="e.g. 2024/2025"
                className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900"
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
                onChange={(e) => handleUniCodeChange(e.target.value)}
                placeholder="e.g. 103C (autofills Course & University)..."
                className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Course Name *
              </label>
              <input
                type="text"
                required
                value={formData.courseName || ''}
                onChange={(e) => setFormData({ ...formData, courseName: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                University Name *
              </label>
              <input
                type="text"
                required
                value={formData.universityName || ''}
                onChange={(e) => setFormData({ ...formData, universityName: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                District Minimum Z-Scores (All 25 Districts)
              </label>
              <div className="text-[11px] text-gray-500">
                Values must be a valid <span className="font-mono font-bold text-emerald-700">Z-score</span> (e.g. 1.8500 or -0.2511), or <span className="font-mono font-bold text-zinc-700">NQC</span>, or <span className="font-mono font-bold text-amber-700">NVQ</span>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200 max-h-60 overflow-y-auto">
              {DISTRICT_KEYS.map((d) => {
                const isNvq = isFormDistrictNvq(d.key);
                const dispVal = getFormDistrictDisplayVal(d.key);
                const isNqc = !isNvq && dispVal === 'NQC';
                return (
                  <div key={d.key}>
                    <div className="flex items-center justify-between mb-0.5">
                      <label className="text-[11px] font-semibold text-gray-600 truncate pr-1">
                        {d.label}
                      </label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setFormData({
                              ...formData,
                              [d.key]: null,
                              nvqDistricts: (formData.nvqDistricts || '')
                                .split(',')
                                .map((s: string) => s.trim().toLowerCase())
                                .filter((k: string) => k !== d.key.toLowerCase())
                                .join(','),
                            });
                          }}
                          className={`text-[9px] px-1 py-0.5 rounded font-bold cursor-pointer transition-colors ${
                            isNqc
                              ? 'bg-zinc-600 text-white shadow-xs'
                              : 'bg-gray-200 text-gray-500 hover:bg-zinc-300'
                          }`}
                          title="Set as NQC (No Qualified Candidates)"
                        >
                          NQC
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFormDistrictNvq(d.key)}
                          className={`text-[9px] px-1 py-0.5 rounded font-bold cursor-pointer transition-colors ${
                            isNvq
                              ? 'bg-amber-500 text-white shadow-xs'
                              : 'bg-gray-200 text-gray-500 hover:bg-amber-100 hover:text-amber-800'
                          }`}
                          title="Click to toggle NVQ qualification for this district"
                        >
                          NVQ
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={dispVal}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => handleFormDistrictValChange(d.key, e.target.value)}
                      placeholder="NQC"
                      className={`w-full px-2 py-1 text-xs font-mono rounded-md border transition-colors ${
                        isNvq
                          ? 'bg-amber-50 border-amber-400 text-amber-900 font-bold'
                          : isNqc
                          ? 'bg-gray-100/70 border-gray-200 text-zinc-500 font-semibold'
                          : 'bg-white border-gray-300 text-gray-900 font-bold'
                      }`}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
            >
              Create Cutoff
            </button>
          </div>
        </form>
      </Modal>

      {/* Import Excel / CSV Modal */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        title="Import Cutoff Marks (Excel / CSV Spreadsheet)"
      >
        <form onSubmit={handleImportSubmit} className="space-y-4">
          <div className="bg-indigo-50/60 p-3.5 rounded-xl border border-indigo-100 text-xs text-indigo-900 space-y-2">
            <p className="font-semibold text-indigo-950 flex items-center gap-1.5">
              <span>💡</span>
              <span>How Excel / CSV Import Works:</span>
            </p>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-gray-600">
              <li>
                Upload an <strong>.xlsx (Excel)</strong> or <strong>.csv</strong> file formatted with <strong>Course &amp; University</strong> (or Course, University, Uni-Code) and all 25 districts.
              </li>
              <li>
                You can create, edit, or save this file directly in <strong>Microsoft Excel</strong>, <strong>Google Sheets</strong>, or LibreOffice.
              </li>
              <li>
                In the official UGC Handbook, district cutoff cells are strictly:
                <div className="mt-1 flex flex-wrap gap-2 text-[10px]">
                  <span className="font-mono bg-emerald-100 text-emerald-900 px-1.5 py-0.5 rounded font-bold">Z-Scores (e.g. 1.8500, -0.2511)</span> (Minimum Z-scores)
                  <span className="font-mono bg-zinc-200 text-zinc-800 px-1.5 py-0.5 rounded font-bold">NQC</span> (No Qualified Candidates / blank / -)
                  <span className="font-mono bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded font-bold">NVQ</span> (Vocational Quota)
                </div>
              </li>
              <li>
                Existing records matching Course &amp; University (or Uni Code) will be <strong>updated</strong>. New entries will be <strong>created</strong>.
              </li>
            </ul>
            <div className="pt-2 flex flex-wrap items-center gap-3 border-t border-indigo-100 mt-2">
              <button
                type="button"
                onClick={handleDownloadTemplateXlsx}
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
              >
                📊 Download Excel Template (.xlsx)
              </button>
              <span className="text-gray-300">|</span>
              <button
                type="button"
                onClick={handleDownloadTemplateCsv}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
              >
                📥 Download CSV Template (.csv)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Target Academic Year *
              </label>
              <input
                type="text"
                required
                value={importYear}
                onChange={(e) => setImportYear(e.target.value)}
                placeholder="e.g. 2023/2024"
                className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900"
              />
              <p className="text-[10px] text-gray-500 mt-1">
                Applied to rows that do not specify their own Academic Year column.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                CSV / Excel File *
              </label>
              <input
                type="file"
                required
                accept=".csv, text/csv, application/vnd.ms-excel, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, .xlsx"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setImportFile(e.target.files[0]);
                  }
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900 file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsImportModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!importFile}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs disabled:opacity-50 cursor-pointer transition-colors"
            >
              <span>Upload in Background</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Floating Non-Blocking Background Import Status Notifications */}
      {bgImport.status === 'uploading' && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3.5 px-4 py-3 bg-zinc-900/95 backdrop-blur-md text-white rounded-xl shadow-2xl border border-emerald-500/30 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <span className="w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin shrink-0" />
          <div className="text-xs">
            <p className="font-semibold text-emerald-400">Importing in background...</p>
            <p className="text-[11px] text-zinc-300 font-mono truncate max-w-[240px]">{bgImport.fileName}</p>
          </div>
          <button
            onClick={() => setBgImport((cur) => ({ ...cur, status: 'idle' }))}
            className="ml-2 text-zinc-400 hover:text-white p-1 rounded-md hover:bg-zinc-800 text-xs transition-colors"
            title="Dismiss notification"
          >
            ✕
          </button>
        </div>
      )}

      {bgImport.status === 'success' && (
        <div className="fixed bottom-6 right-6 z-50 flex items-start gap-3 p-4 bg-emerald-950/95 backdrop-blur-md border border-emerald-500 text-emerald-100 rounded-xl shadow-2xl max-w-sm animate-in fade-in slide-in-from-bottom-4 duration-200">
          <span className="text-lg">✅</span>
          <div className="text-xs flex-1">
            <p className="font-bold text-white">Import Complete!</p>
            <p className="mt-0.5 text-emerald-200">
              <strong>{bgImport.created ?? 0}</strong> new cutoffs created, <strong>{bgImport.updated ?? 0}</strong> updated ({bgImport.totalRows ?? 0} total).
            </p>
            <p className="text-[10px] text-emerald-400/80 mt-1 font-mono truncate">{bgImport.fileName}</p>
          </div>
          <button
            onClick={() => setBgImport({ status: 'idle', fileName: '' })}
            className="text-emerald-300 hover:text-white p-1 rounded hover:bg-emerald-900/50 text-xs transition-colors"
          >
            ✕
          </button>
        </div>
      )}

      {bgImport.status === 'error' && (
        <div className="fixed bottom-6 right-6 z-50 flex items-start gap-3 p-4 bg-red-950/95 backdrop-blur-md border border-red-500 text-red-100 rounded-xl shadow-2xl max-w-md animate-in fade-in slide-in-from-bottom-4 duration-200">
          <span className="text-lg">❌</span>
          <div className="text-xs flex-1">
            <p className="font-bold text-white">Import Failed</p>
            <p className="mt-0.5 text-red-200">{bgImport.message}</p>
            {bgImport.errors && bgImport.errors.length > 0 && (
              <ul className="mt-2 text-[10px] max-h-24 overflow-y-auto space-y-0.5 bg-red-900/40 p-2 rounded border border-red-800">
                {bgImport.errors.slice(0, 5).map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            )}
          </div>
          <button
            onClick={() => setBgImport({ status: 'idle', fileName: '' })}
            className="text-red-300 hover:text-white p-1 rounded hover:bg-red-900/50 text-xs transition-colors"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
