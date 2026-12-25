import type { RefObject } from 'react';
import { MILITARY_RANKS, PERSONNEL_GROUP_CODES } from '../data/initialData';
import type { SubjectRecord, SubjectStatus } from '../types/emulation';
import { getDisplayMilitaryCode } from '../utils/subjectUtils';

interface PersonnelFormFieldsProps {
  editingSubject?: SubjectRecord;
  editDiffPreview: string;
  fStatus: SubjectStatus;
  setFStatus: (value: SubjectStatus) => void;
  fSubjectCode: string;
  setFSubjectCode: (value: string) => void;
  fGroup: string;
  setFGroup: (value: string) => void;
  orgUnits: string[];
  displayUnitPrefix?: string;
  fCodeRef: RefObject<HTMLInputElement | null>;
  fNameRef: RefObject<HTMLInputElement | null>;
  fRankRef: RefObject<HTMLInputElement | null>;
  fPositionRef: RefObject<HTMLInputElement | null>;
  fNoteRef: RefObject<HTMLInputElement | null>;
  fTransferDateRef: RefObject<HTMLInputElement | null>;
  fTransferDestRef: RefObject<HTMLInputElement | null>;
  fTransferReasonRef: RefObject<HTMLTextAreaElement | null>;
}

export function PersonnelFormFields({
  editingSubject,
  editDiffPreview,
  fStatus,
  setFStatus,
  fSubjectCode,
  setFSubjectCode,
  fGroup,
  setFGroup,
  orgUnits,
  displayUnitPrefix,
  fCodeRef,
  fNameRef,
  fRankRef,
  fPositionRef,
  fNoteRef,
  fTransferDateRef,
  fTransferDestRef,
  fTransferReasonRef,
}: PersonnelFormFieldsProps) {
  return (
    <>
          {editDiffPreview && (
            <div className="rounded-lg bg-surface-container-low border border-outline-variant p-3 font-body text-[13px] text-on-surface-variant">
              {editDiffPreview}
            </div>
          )}

          <div>
            <label htmlFor="f-status" className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5">Trạng thái</label>
            <select id="f-status" value={fStatus} onChange={(e) => setFStatus(e.target.value as SubjectStatus)} className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5">
              <option value="Đang hoạt động">Đang hoạt động</option><option value="Mới tiếp nhận">Mới tiếp nhận</option><option value="Đã chuyển công tác">Đã chuyển công tác</option><option value="Ngừng quản lý">Ngừng quản lý</option>
            </select>
          </div>

          {fStatus === 'Đã chuyển công tác' && (
            <div className="rounded-xl border border-warning/30 bg-warning/5 p-4 flex flex-col gap-4">
              <p className="font-label text-[13px] font-semibold text-warning">
                Thông tin chuyển công tác
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="f-transfer-date"
                    className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                  >
                    Ngày chuyển <span className="text-error">*</span>
                  </label>
                  <input
                    id="f-transfer-date"
                    type="date"
                    ref={fTransferDateRef}
                    defaultValue="2026-11-30"
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest font-body text-[14px] py-2.5 px-3.5 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  />
                </div>
                <div>
                  <label
                    htmlFor="f-transfer-dest"
                    className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                  >
                    Đơn vị tiếp nhận <span className="text-error">*</span>
                  </label>
                  <input
                    id="f-transfer-dest"
                    type="text"
                    ref={fTransferDestRef}
                    defaultValue=""
                    placeholder="VD: Trung đoàn 2, Sư đoàn 3..."
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest font-body text-[14px] py-2.5 px-3.5 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="f-transfer-reason"
                  className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                >
                  Lý do <span className="text-error">*</span>
                </label>
                <textarea
                  id="f-transfer-reason"
                  rows={2}
                  ref={fTransferReasonRef}
                  defaultValue=""
                  placeholder="Nhập lý do chuyển công tác..."
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest font-body text-[14px] py-2.5 px-3.5 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
                <label
                  htmlFor="f-subject-code"
                  className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                >
                  Nhóm quân nhân <span className="text-error">*</span>
                </label>
                <select
                  id="f-subject-code"
                  value={fSubjectCode}
                  onChange={(e) => setFSubjectCode(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                >
                  {PERSONNEL_GROUP_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
            </div>
            <div>
              <label
                htmlFor="f-code"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Mã số quân nhân{' '}
                <span className="font-normal text-outline">(không bắt buộc)</span>
              </label>
              <input
                type="text"
                id="f-code"
                ref={fCodeRef}
                defaultValue={editingSubject ? getDisplayMilitaryCode(editingSubject) : ''}
                placeholder="Nhập mã số quân nhân"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-mono text-[13px] placeholder:font-body placeholder:text-[14px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="f-name"
              className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
            >
              Họ và tên <span className="text-error">*</span>
            </label>
            <input
              type="text"
              id="f-name"
              ref={fNameRef}
              defaultValue={editingSubject?.name ?? ''}
              placeholder="VD: Nguyễn Văn A"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="f-rank" className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5">Cấp bậc <span className="text-error">*</span></label>
              <input id="f-rank" list="military-ranks" ref={fRankRef} defaultValue={editingSubject?.rank ?? ''} placeholder="Chọn hoặc nhập cấp bậc..." className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all" />
              <datalist id="military-ranks">{MILITARY_RANKS.map((rank) => <option key={rank} value={rank} />)}</datalist>
            </div>
            <div>
              <label htmlFor="f-position" className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5">Chức vụ <span className="text-error">*</span></label>
              <input id="f-position" ref={fPositionRef} defaultValue={editingSubject?.position === '—' ? '' : editingSubject?.position ?? ''} placeholder="VD: Nhân viên nghiệp vụ" className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="f-group"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Đơn vị trực thuộc <span className="text-error">*</span>
              </label>
              <select
                id="f-group"
                value={fGroup}
                onChange={(e) => setFGroup(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              >
                {orgUnits.map((unit) => (
                  <option key={unit} value={unit}>
                    {displayUnitPrefix && unit.startsWith(`${displayUnitPrefix} / `) ? unit.slice(displayUnitPrefix.length + 3) : unit}
                  </option>
                ))}
              </select>
            </div>
</div>

          <div>
            <label
              htmlFor="f-note"
              className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
            >
              Ghi chú
            </label>
            <input
              type="text"
              id="f-note"
              ref={fNoteRef}
              defaultValue={editingSubject?.note ?? ''}
              placeholder="Thông tin bổ sung về quân nhân..."
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            />
          </div>

    </>
  );
}
