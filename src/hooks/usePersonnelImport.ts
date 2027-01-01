import { useState, useRef } from 'react';
import type { ChangeEvent } from 'react';
import type { AppDataContextValue } from '../context/appDataTypes';
import type { SubjectRecord } from '../types/emulation';
import type { PersonnelUnitHierarchyNode } from '../utils/personnelGrouping';
import { parsePersonnelExcelFile, type PersonnelImportRow } from '../utils/personnelExcelImport';

interface UsePersonnelImportArgs {
  subjects: SubjectRecord[];
  unitHierarchy: PersonnelUnitHierarchyNode[];
  orgUnits: string[];
  addSubject: AppDataContextValue['addSubject'];
  showToast: AppDataContextValue['showToast'];
}

/** Owns Excel import preview, validation feedback, and sequential personnel creation. */
export function usePersonnelImport({
  subjects,
  unitHierarchy,
  orgUnits,
  addSubject,
  showToast,
}: UsePersonnelImportArgs) {
  const [importHelpOpen, setImportHelpOpen] = useState(false);
  const [importLoading, setImportLoading] = useState<'reading' | 'saving' | null>(null);
  const [importProgress, setImportProgress] = useState<{
    current: number;
    total: number;
    imported: number;
    failed: number;
  } | null>(null);
  const [pendingImport, setPendingImport] = useState<Array<Omit<SubjectRecord, 'id' | 'changes'>>>(
    []
  );
  const [importFileName, setImportFileName] = useState('');
  const [importRows, setImportRows] = useState<PersonnelImportRow[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleImportExcel = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setImportLoading('reading');
    setImportHelpOpen(true);
    try {
      const parsed = await parsePersonnelExcelFile(file, subjects, unitHierarchy, orgUnits);
      if (!parsed) {
        showToast('File Excel không có dữ liệu.', 'error');
        return;
      }

      setImportFileName(file.name);
      setImportRows(parsed.rows);
      setPendingImport(parsed.preview);
      const errorCount = parsed.rows.filter((row) => row.errors.length > 0).length;
      if (errorCount) {
        showToast(
          `Đã đọc ${parsed.rows.length} dòng: ${parsed.preview.length} hợp lệ, ${errorCount} dòng lỗi. Xem chi tiết trong bảng xem trước.`,
          'error'
        );
      } else if (!parsed.preview.length) {
        showToast('File không có dòng dữ liệu để nhập.', 'error');
      }
    } catch {
      showToast('Không thể đọc file Excel. Vui lòng kiểm tra đúng định dạng .xlsx.', 'error');
      setImportHelpOpen(false);
    } finally {
      setImportLoading(null);
    }
  };

  const clearSelectedImportFile = () => {
    setPendingImport([]);
    setImportRows([]);
    setImportFileName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const confirmImportExcel = async () => {
    const total = pendingImport.length;
    setImportLoading('saving');
    setImportProgress({ current: 0, total, imported: 0, failed: 0 });
    let imported = 0;
    let failed = 0;
    try {
      for (let index = 0; index < total; index += 1) {
        const result = await addSubject(pendingImport[index], { suppressLoading: true });
        if (result.ok) imported += 1;
        else failed += 1;
        setImportProgress({ current: index + 1, total, imported, failed });
      }
      const summary = imported
        ? 'Đã nhập ' +
          imported +
          ' quân nhân từ file Excel' +
          (failed ? ', ' + failed + ' dòng không nhập được' : '') +
          '.'
        : 'Không có dòng hợp lệ nào được nhập từ file Excel.';
      showToast(summary, imported ? 'success' : 'error');
      setPendingImport([]);
      setImportRows([]);
      setImportFileName('');
      setImportHelpOpen(false);
    } finally {
      setImportLoading(null);
      setImportProgress(null);
    }
  };

  return {
    importHelpOpen,
    setImportHelpOpen,
    importLoading,
    importProgress,
    pendingImport,
    importFileName,
    importRows,
    fileInputRef,
    handleImportExcel,
    clearSelectedImportFile,
    confirmImportExcel,
  };
}
