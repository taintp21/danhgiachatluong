import { Modal } from '../Modal';
import { useAppData } from '../../context/AppDataContext';
import type { SubjectRecord } from '../../types/emulation';
import type { Dispatch, SetStateAction } from 'react';
import { OrgUnitSelect } from '../OrgUnitSelect';
import { formatOrgUnitLeafLabel, formatOrgUnitDisplayName } from '../../utils/orgUnitDisplay';

interface PersonnelActionModalsProps {
  orgUnits: string[];
  hiddenTopLevelUnit: string | null;
  transferTarget: SubjectRecord | null;
  setTransferTarget: Dispatch<SetStateAction<SubjectRecord | null>>;
  trDate: string;
  setTrDate: (value: string) => void;
  trDest: string;
  setTrDest: (value: string) => void;
  trReason: string;
  setTrReason: (value: string) => void;
  onConfirmTransfer: () => void;
  archiveTarget: SubjectRecord | null;
  setArchiveTarget: Dispatch<SetStateAction<SubjectRecord | null>>;
  onConfirmArchive: () => void;
  bulkDeleteOpen: boolean;
  setBulkDeleteOpen: (open: boolean) => void;
  selectedSubjectIds: string[];
  setSelectedSubjectIds: Dispatch<SetStateAction<string[]>>;
  selectedSubjectsForDelete: SubjectRecord[];
  deleteTarget: SubjectRecord | null;
  setDeleteTarget: Dispatch<SetStateAction<SubjectRecord | null>>;
}

export function PersonnelActionModals({
  orgUnits,
  hiddenTopLevelUnit,
  transferTarget,
  setTransferTarget,
  trDate,
  setTrDate,
  trDest,
  setTrDest,
  trReason,
  setTrReason,
  onConfirmTransfer,
  archiveTarget,
  setArchiveTarget,
  onConfirmArchive,
  bulkDeleteOpen,
  setBulkDeleteOpen,
  selectedSubjectIds,
  setSelectedSubjectIds,
  selectedSubjectsForDelete,
  deleteTarget,
  setDeleteTarget,
}: PersonnelActionModalsProps) {
  const { deleteSubject, deleteSubjects, showToast } = useAppData();

  return (
    <>
      <Modal
        open={transferTarget !== null}
        onClose={() => setTransferTarget(null)}
        title="Điều chuyển đơn vị / Chuyển công tác"
        subtitle="Chuyển cá nhân sang đơn vị đang hoạt động khác hoặc chuyển ra ngoài hệ thống. Toàn bộ lịch sử điểm thi đua vẫn được giữ nguyên."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTransferTarget(null)}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={onConfirmTransfer}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all"
            >
              Xác nhận chuyển công tác
            </button>
          </>
        }
      >
        {transferTarget && (
          <div className="flex flex-col gap-4">
            <div className="bg-surface-container-low border border-outline-variant/60 rounded-lg p-3">
              <p className="font-label text-[12px] text-on-surface-variant">Quân nhân thực hiện</p>
              <p className="font-title text-[14px] font-semibold text-on-surface mt-0.5">
                {transferTarget.name} — Hiện tại:{' '}
                {transferTarget.group
                  ? formatOrgUnitLeafLabel(transferTarget.group, hiddenTopLevelUnit)
                  : '—'}
              </p>
            </div>
            <div>
              <label
                htmlFor="tr-date"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Ngày chuyển <span className="text-error">*</span>
              </label>
              <input
                type="date"
                id="tr-date"
                value={trDate}
                onChange={(e) => setTrDate(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>
            <div>
              <label
                htmlFor="tr-dest"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Đơn vị tiếp nhận <span className="text-error">*</span>
              </label>
              <OrgUnitSelect
                id="tr-dest"
                value={trDest}
                onChange={setTrDest}
                orgUnits={orgUnits.filter((unit) => unit !== transferTarget.group)}
                optionLabelPrefix="Điều chuyển nội bộ sang: "
                extraOptions={[
                  { value: '__EXTERNAL__', label: 'Chuyển công tác ra ngoài hệ thống' },
                ]}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>
            <div>
              <label
                htmlFor="tr-reason"
                className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
              >
                Lý do chuyển công tác <span className="text-error">*</span>
              </label>
              <textarea
                id="tr-reason"
                rows={2}
                value={trReason}
                onChange={(e) => setTrReason(e.target.value)}
                placeholder="Nhập lý do điều chuyển..."
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] p-2.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Archive ("Ngừng quản lý") Modal */}
      <Modal
        open={archiveTarget !== null}
        onClose={() => setArchiveTarget(null)}
        title="Xác nhận ngừng quản lý?"
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setArchiveTarget(null)}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={onConfirmArchive}
              className="px-4 py-2 rounded-lg bg-error text-on-error font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all"
            >
              Xác nhận ngừng quản lý
            </button>
          </>
        }
      >
        {archiveTarget && (
          <p className="font-body text-[14px] leading-relaxed text-on-surface-variant">
            Hồ sơ của {archiveTarget.name} sẽ chuyển sang trạng thái &quot;Ngừng quản lý&quot; và
            không hiển thị trong danh sách chấm điểm kỳ tới. Dữ liệu lịch sử vẫn được giữ nguyên.
          </p>
        )}
      </Modal>

      {/* Bulk Delete Confirmation Modal */}
      <Modal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        title="Xóa các hồ sơ đã chọn?"
        subtitle="Thao tác này không thể hoàn tác."
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setBulkDeleteOpen(false)}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') e.preventDefault();
              }}
              onClick={async (e) => {
                if (e.detail === 0) return;
                const ids = [...selectedSubjectIds];
                const result = await deleteSubjects(ids);
                if (result.ok) {
                  showToast(`Đã xóa ${ids.length} hồ sơ cùng dữ liệu chấm điểm liên quan.`);
                  setSelectedSubjectIds([]);
                  setBulkDeleteOpen(false);
                }
              }}
              className="px-4 py-2 rounded-lg bg-error text-on-error font-label text-[13px] font-semibold hover:opacity-95 shadow-xs transition-all"
            >
              Xác nhận xóa {selectedSubjectIds.length} hồ sơ
            </button>
          </>
        }
      >
        <div className="space-y-3 text-[13.5px] leading-relaxed text-on-surface-variant">
          <p>
            Bạn đang chọn{' '}
            <strong className="text-on-surface">{selectedSubjectsForDelete.length} hồ sơ</strong>{' '}
            sau đây:
          </p>
          <div className="max-h-56 overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-low/50 divide-y divide-outline-variant/70">
            {selectedSubjectsForDelete.map((subject, index) => (
              <div key={subject.id} className="flex items-start gap-3 px-3 py-2.5">
                <span className="mt-0.5 w-6 shrink-0 text-right font-mono text-[11px] text-on-surface-variant">
                  {index + 1}.
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-on-surface">{subject.name}</p>
                  <p className="mt-0.5 text-[11px] text-on-surface-variant">
                    {[
                      subject.rank,
                      subject.position,
                      subject.group
                        ? formatOrgUnitDisplayName(subject.group, hiddenTopLevelUnit)
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Chưa có thông tin bổ sung'}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <p>
            Toàn bộ hồ sơ trong danh sách, kết quả chấm điểm và lịch sử điểm gắn với từng hồ sơ sẽ
            bị xóa. Nhật ký hệ thống ghi nhận từng thao tác xóa vẫn được giữ lại.
          </p>
          <p className="text-error font-medium">Không thể khôi phục dữ liệu sau khi xác nhận.</p>
        </div>
      </Modal>

      {/* Permanent Delete Confirmation Modal */}
      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Xóa hồ sơ quân nhân?"
        subtitle="Thao tác này không thể hoàn tác."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') e.preventDefault();
              }}
              onClick={async (e) => {
                if (e.detail === 0 || !deleteTarget) return;
                const target = deleteTarget;
                const result = await deleteSubject(target.id);
                if (result.ok) {
                  showToast(`Đã xóa hồ sơ ${target.name} cùng dữ liệu chấm điểm liên quan.`);
                  setDeleteTarget(null);
                }
              }}
              className="px-4 py-2 rounded-lg bg-error text-on-error font-label text-[13px] font-semibold hover:opacity-95 shadow-xs transition-all"
            >
              Xác nhận xóa
            </button>
          </>
        }
      >
        {deleteTarget && (
          <div className="space-y-3 text-[13.5px] leading-relaxed text-on-surface-variant">
            <p>
              Bạn sắp xóa hồ sơ <strong className="text-on-surface">{deleteTarget.name}</strong>.
            </p>
            <p>
              Toàn bộ kết quả chấm điểm và lịch sử điểm gắn với hồ sơ này cũng sẽ bị xóa. Nhật ký hệ
              thống ghi nhận thao tác xóa vẫn được giữ lại.
            </p>
          </div>
        )}
      </Modal>
    </>
  );
}
