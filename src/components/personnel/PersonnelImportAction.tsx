import { CheckCircle2, LoaderCircle, Trash2, Upload, XCircle } from 'lucide-react';
import { Modal } from '../Modal';
import { useAppData } from '../../context/AppDataContext';
import { MILITARY_RANKS } from '../../data/initialData';
import { usePersonnelImport } from '../../hooks/usePersonnelImport';
import type { SubjectRecord } from '../../types/emulation';

function getCompactOrgUnitLabels(
  orgUnits: string[],
  unitHierarchy: PersonnelUnitHierarchyEntry[]
): string {
  const hierarchyByName = new Map(unitHierarchy.map((unit) => [unit.name, unit]));
  const getPath = (name: string, seen = new Set<string>()): string[] => {
    if (seen.has(name))
      return [
        name
          .split(/\s*\/\s*/)
          .filter(Boolean)
          .slice(-1)[0] || name,
      ];
    seen.add(name);

    const storedParts = name
      .split(/\s*\/\s*/)
      .map((part) => part.trim())
      .filter(Boolean);
    if (storedParts.length > 1) return storedParts;

    const unit = hierarchyByName.get(name);
    if (!unit?.parentName) return [name];
    const parent = hierarchyByName.get(unit.parentName);
    return parent ? [...getPath(parent.name, seen), name] : [name];
  };

  const paths = orgUnits.map((unit) => getPath(unit));
  return paths
    .map((parts) => {
      const leaf = parts[parts.length - 1] ?? '';
      const duplicates = paths.filter(
        (candidate) => candidate[candidate.length - 1] === leaf
      ).length;
      if (duplicates <= 1) return leaf;

      // Use the shortest suffix that uniquely identifies this unit.
      for (let depth = 2; depth <= parts.length; depth += 1) {
        const suffix = parts.slice(-depth);
        const matches = paths.filter(
          (candidate) =>
            candidate.length >= depth &&
            candidate.slice(-depth).every((part, partIndex) => part === suffix[partIndex])
        );
        if (matches.length === 1) return suffix.join(' / ');
      }
      return parts.join(' / ');
    })
    .join('; ');
}

interface PersonnelUnitHierarchyEntry {
  name: string;
  parentName: string | null;
}

interface PersonnelImportActionProps {
  subjects: SubjectRecord[];
  unitHierarchy: PersonnelUnitHierarchyEntry[];
  orgUnits: string[];
}

export function PersonnelImportAction({
  subjects,
  unitHierarchy,
  orgUnits,
}: PersonnelImportActionProps) {
  const { addSubject, showToast } = useAppData();
  const {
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
  } = usePersonnelImport({ subjects, unitHierarchy, orgUnits, addSubject, showToast });

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx"
        onChange={handleImportExcel}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => {
          clearSelectedImportFile();
          setImportHelpOpen(true);
        }}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#1D4ED8] bg-[#2563EB] text-white font-label text-[13px] font-semibold hover:bg-[#1D4ED8] hover:border-[#1E40AF] shadow-xs transition-colors whitespace-nowrap"
      >
        <Upload className="w-4 h-4 shrink-0" />
        <span>Nhập Excel</span>
      </button>
      <Modal
        open={importHelpOpen}
        onClose={() => {
          setImportHelpOpen(false);
          clearSelectedImportFile();
        }}
        title={importRows.length ? 'Xem trước dữ liệu Excel' : 'Hướng dẫn nhập file Excel'}
        subtitle={
          importRows.length
            ? importFileName
            : 'File .xlsx cần có đúng thứ tự cột như mẫu dưới đây. Dòng đầu tiên là tiêu đề.'
        }
        maxWidthClass="max-w-[calc(100vw-2rem)]"
        heightClass={importLoading ? 'h-[calc(100vh-2rem)]' : ''}
        maxHeightClass="max-h-[calc(100vh-2rem)]"
        dismissible={!importLoading}
        footer={
          importLoading ? null : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface text-[13px] font-medium hover:bg-surface-container-low"
                >
                  {importRows.length ? 'Thay file Excel' : 'Chọn file Excel'}
                </button>
                {importFileName && (
                  <button
                    type="button"
                    onClick={clearSelectedImportFile}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-error text-[13px] font-medium hover:bg-error/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    Xóa file đã chọn
                  </button>
                )}
              </div>
              {pendingImport.length > 0 && (
                <button
                  type="button"
                  onClick={confirmImportExcel}
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary text-[13px] font-semibold"
                >
                  Xác nhận nhập {pendingImport.length} dòng
                </button>
              )}
            </>
          )
        }
      >
        {importLoading === 'saving' && importProgress ? (
          <div
            className="min-h-64 flex flex-col items-center justify-center gap-5 px-4 text-center"
            role="status"
            aria-live="polite"
          >
            <div className="w-full max-w-md space-y-3">
              <div className="flex items-end justify-between gap-3">
                <div className="text-left space-y-1">
                  <p className="text-[14px] font-semibold text-on-surface">
                    Đang nhập dữ liệu vào hệ thống…
                  </p>
                  <p className="text-[12.5px] text-on-surface-variant">
                    Đang xử lý từng bản ghi, vui lòng không đóng cửa sổ.
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[20px] font-bold tabular-nums text-primary">
                  {importProgress.current}/{importProgress.total}
                </span>
              </div>
              <div
                className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container-high"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={importProgress.total}
                aria-valuenow={importProgress.current}
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-150 ease-out"
                  style={{
                    width: `${importProgress.total ? (importProgress.current / importProgress.total) * 100 : 0}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between gap-3 text-[12px]">
                <span className="text-success">Thành công: {importProgress.imported}</span>
                <span className="text-error">Thất bại: {importProgress.failed}</span>
                <span className="text-on-surface-variant tabular-nums">
                  {importProgress.total
                    ? Math.round((importProgress.current / importProgress.total) * 100)
                    : 0}
                  %
                </span>
              </div>
            </div>
          </div>
        ) : importLoading === 'reading' ? (
          <div
            className="min-h-64 flex flex-col items-center justify-center gap-4 text-center"
            role="status"
            aria-live="polite"
          >
            <LoaderCircle className="w-9 h-9 text-primary animate-spin" />
            <div className="space-y-1">
              <p className="text-[14px] font-semibold text-on-surface">
                Đang đọc và kiểm tra file Excel…
              </p>
              <p className="text-[12.5px] text-on-surface-variant">
                Vui lòng giữ cửa sổ này mở trong khi xử lý.
              </p>
            </div>
          </div>
        ) : importRows.length > 0 ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <span className="text-on-surface-variant">
                Đã đọc {importRows.length} dòng dữ liệu từ Excel
              </span>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-success">{pendingImport.length} hợp lệ</span>
                <span className="font-semibold text-error">
                  {importRows.filter((row) => row.errors.length > 0).length} lỗi
                </span>
              </div>
            </div>
            <div className="max-h-[55vh] overflow-auto rounded-lg border border-outline-variant">
              <table className="w-max min-w-[1050px] text-left text-[12px]">
                <thead className="sticky top-0 z-10 bg-surface-container text-on-surface-variant">
                  <tr>
                    {[
                      'Dòng Excel',
                      'Nhóm',
                      'Họ và tên',
                      'Cấp bậc',
                      'Chức vụ',
                      'Đơn vị',
                      'Trạng thái',
                      'Ghi chú',
                      'Kết quả',
                    ].map((v) => (
                      <th key={v} className="px-3 py-2 font-semibold whitespace-nowrap">
                        {v}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {importRows.map((row) => (
                    <tr key={row.rowNumber} className={row.errors.length ? 'bg-error/5' : ''}>
                      <td className="px-3 py-2 tabular-nums">{row.rowNumber}</td>
                      {row.cells.map((cell, index) => (
                        <td key={index} className="px-3 py-2 whitespace-nowrap">
                          {index === 4 ? row.unitDisplay || cell || '—' : cell || '—'}
                        </td>
                      ))}
                      <td className="px-3 py-2 min-w-[220px]">
                        {row.errors.length ? (
                          <ul className="space-y-1 text-error">
                            {row.errors.map((error, index) => (
                              <li key={index} className="flex items-start gap-1.5 leading-4">
                                <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <span>{error}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-success">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Hợp lệ
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-on-surface-variant">
              Số dòng hiển thị là số dòng thực tế trong Excel, bao gồm dòng tiêu đề. Các dòng lỗi
              được giữ lại để đối chiếu nhưng sẽ không được nhập.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-lg border border-outline-variant">
              <table className="w-full text-left text-[12px] min-w-[760px]">
                <thead className="bg-surface-container text-on-surface-variant">
                  <tr>
                    {['Cột', 'Tên trường', 'Giới hạn dữ liệu'].map((v) => (
                      <th key={v} className="px-3 py-2 font-semibold">
                        {v}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {[
                    ['A', 'Nhóm', 'Sĩ quan (SQ); Quân nhân chuyên nghiệp (QNCN)'],
                    ['B', 'Họ và tên', 'Nhập họ tên đầy đủ'],
                    ['C', 'Cấp bậc', `Cấp bậc: ${MILITARY_RANKS.join(', ')}`],
                    ['D', 'Chức vụ', 'Tên chức vụ'],
                    ['E', 'Đơn vị', getCompactOrgUnitLabels(orgUnits, unitHierarchy)],
                    [
                      'F',
                      'Trạng thái',
                      'Đang hoạt động; Mới tiếp nhận; Đã chuyển công tác; Ngừng quản lý',
                    ],
                    ['G', 'Ghi chú', 'Nội dung tự do'],
                  ].map((r) => (
                    <tr key={r[0]}>
                      <td className="px-3 py-2 font-mono">{r[0]}</td>
                      {r.slice(1).map((v, i) => (
                        <td key={i} className="px-3 py-2">
                          {v || '—'}
                          {i === 1 && (r[0] === 'F' || r[0] === 'G') && (
                            <span className="block mt-1 text-[11px] text-on-surface-variant">
                              {r[0] === 'F'
                                ? '(Có thể để trống; mặc định Đang hoạt động)'
                                : '(Có thể để trống)'}
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[12px] text-on-surface-variant">
              Các trường phải dùng đúng giá trị trong danh mục giới hạn ở trên. Có thể nhập tên đơn
              vị hoặc đường dẫn từ đơn vị cha đến đơn vị con, ví dụ: Tiểu đoàn 93 / Đại đội 1. Nếu
              hệ thống chỉ có một đơn vị cấp cao nhất, không cần nhập tên đơn vị đó ở đầu đường dẫn;
              hệ thống sẽ tự bổ sung và hiển thị đường dẫn đầy đủ trong bảng xem trước. Nếu có nhiều
              đơn vị cấp cao nhất, cần nhập rõ đường dẫn để tránh nhầm lẫn.
            </p>
          </div>
        )}
      </Modal>
    </>
  );
}
