import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Save } from 'lucide-react';
import { Layout } from '../components/Layout';
import { UnsavedChangesPrompt, useUnsavedChangesPrompt } from '../components/UnsavedChangesPrompt';
import { useAppData } from '../context/AppDataContext';
import { PERSONNEL_GROUP_CODES, MAIN_ADMIN_SCOPE, MILITARY_RANKS } from '../data/initialData';
import type { SubjectRecord, SubjectStatus } from '../types/emulation';

function getMainSubjectCode(p: SubjectRecord): string {
  if (p.subjectCode) return p.subjectCode;
  if (p.id.startsWith('QNCN')) return 'QNCN';
  return 'SQ';
}

function getDisplayMilitaryCode(p: SubjectRecord): string {
  return p.militaryCode ?? '';
}

function formatDateVN(iso: string): string {
  if (!iso || !iso.includes('-')) return iso || '';
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

export function PersonnelFormPage() {
  const {
    subjects,
    orgUnits,
    selectedSubjectId,
    navigate,
    goBack,
    addSubject,
    updateSubject,
    showToast,
  } = useAppData();

  const editingSubject = selectedSubjectId
    ? subjects.find((s) => s.id === selectedSubjectId)
    : undefined;
  const isEditing = Boolean(editingSubject);

  const [formError, setFormError] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const unsavedPrompt = useUnsavedChangesPrompt(hasUnsavedChanges);
  const [editDiffPreview, setEditDiffPreview] = useState('');
  const [fSubjectCode, setFSubjectCode] = useState<string>('SQ');
  const fCodeRef = useRef<HTMLInputElement>(null);
  const [fStatus, setFStatus] = useState<SubjectStatus>('Đang hoạt động');
  const fNameRef = useRef<HTMLInputElement>(null);
  const fRankRef = useRef<HTMLInputElement>(null);
  const [rankDropdownOpen, setRankDropdownOpen] = useState(false);
  const fPositionRef = useRef<HTMLInputElement>(null);
  const [fGroup, setFGroup] = useState<string>(() => orgUnits[0] ?? '');
  const fNoteRef = useRef<HTMLInputElement>(null);
  const fTransferDateRef = useRef<HTMLInputElement>(null);
  const fTransferDestRef = useRef<HTMLInputElement>(null);
  const fTransferReasonRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setFormError('');
    setRankDropdownOpen(false);
    if (editingSubject) {
      setEditDiffPreview(
        `Thông tin hiện tại: ${editingSubject.rank
        } · ${editingSubject.group}`,
      );
      setFSubjectCode(getMainSubjectCode(editingSubject) === 'SQ' ? 'SQ' : 'QNCN');
      setFStatus(editingSubject.status);
      setFGroup(editingSubject.group);
    } else {
      setEditDiffPreview('');
      setFSubjectCode('SQ');
      setFStatus('Đang hoạt động');
      setFGroup(orgUnits[0] ?? MAIN_ADMIN_SCOPE);
    }
    if (fCodeRef.current) fCodeRef.current.value = editingSubject ? getDisplayMilitaryCode(editingSubject) : '';
    if (fNameRef.current) fNameRef.current.value = editingSubject?.name ?? '';
    if (fRankRef.current) fRankRef.current.value = editingSubject?.rank ?? '';
    if (fPositionRef.current) fPositionRef.current.value = editingSubject?.position === '—' ? '' : editingSubject?.position ?? '';
    if (fNoteRef.current) fNoteRef.current.value = editingSubject?.note ?? '';
    if (fTransferDateRef.current) fTransferDateRef.current.value = '2026-11-30';
    if (fTransferDestRef.current) fTransferDestRef.current.value = '';
    if (fTransferReasonRef.current) fTransferReasonRef.current.value = '';
  }, [editingSubject, orgUnits]);

  const handleCancelChanges = () => {
    setFormError('');
    setRankDropdownOpen(false);
    setEditDiffPreview(
      editingSubject ? `Thông tin hiện tại: ${editingSubject.rank} · ${editingSubject.group}` : '',
    );
    setFSubjectCode(editingSubject ? (getMainSubjectCode(editingSubject) === 'SQ' ? 'SQ' : 'QNCN') : 'SQ');
    setFStatus(editingSubject?.status ?? 'Đang hoạt động');
    setFGroup(editingSubject?.group ?? orgUnits[0] ?? MAIN_ADMIN_SCOPE);
    if (fCodeRef.current) fCodeRef.current.value = editingSubject ? getDisplayMilitaryCode(editingSubject) : '';
    if (fNameRef.current) fNameRef.current.value = editingSubject?.name ?? '';
    if (fRankRef.current) fRankRef.current.value = editingSubject?.rank ?? '';
    if (fPositionRef.current) fPositionRef.current.value = editingSubject?.position === '—' ? '' : editingSubject?.position ?? '';
    if (fNoteRef.current) fNoteRef.current.value = editingSubject?.note ?? '';
    if (fTransferDateRef.current) fTransferDateRef.current.value = '2026-11-30';
    if (fTransferDestRef.current) fTransferDestRef.current.value = '';
    if (fTransferReasonRef.current) fTransferReasonRef.current.value = '';
    unsavedPrompt.markClean();
    setHasUnsavedChanges(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = fCodeRef.current?.value.trim() ?? '';
    const name = fNameRef.current?.value.trim() ?? '';
    const rank = fRankRef.current?.value.trim() ?? '';
    const pos = fPositionRef.current?.value.trim() ?? '';
    const note = fNoteRef.current?.value.trim() ?? '';
    const transferDate = fTransferDateRef.current?.value ?? '';
    const transferDest = fTransferDestRef.current?.value.trim() ?? '';
    const transferReason = fTransferReasonRef.current?.value.trim() ?? '';

    if (!name || !rank || !pos) {
      setFormError(
        'Vui lòng nhập đầy đủ Họ và tên, Cấp bậc và Chức vụ.',
      );
      return;
    }

    if (code) {
      const duplicate = subjects.some(
        (s) =>
          s.id !== editingSubject?.id &&
          getDisplayMilitaryCode(s).toLowerCase() === code.toLowerCase(),
      );
      if (duplicate) {
        setFormError(`Mã số quân nhân ${code} đã tồn tại.`);
        return;
      }
    }

    if (fStatus === 'Đã chuyển công tác' && (!transferDate || !transferDest || !transferReason)) {
      setFormError('Vui lòng nhập đầy đủ Ngày chuyển, Đơn vị tiếp nhận và Lý do chuyển công tác.');
      return;
    }

    const prefix = fSubjectCode;

    const transferSummary =
      fStatus === 'Đã chuyển công tác'
        ? `Chuyển công tác ngày ${formatDateVN(transferDate)} đến ${transferDest} (Lý do: ${transferReason})`
        : '';
    const combinedNote = transferSummary
      ? note
        ? `${note}\n${transferSummary}`
        : transferSummary
      : note;

    const payload: Omit<SubjectRecord, 'id' | 'changes'> = {
      subjectCode: prefix,
      militaryCode: code || '',
      name,
      rank,
      orgLevel: '',
      position: pos,
      group: fGroup,
      joined: '',
      status: fStatus,
      note: combinedNote,
    };

    if (editingSubject) {
      updateSubject(editingSubject.id, payload);
      showToast(`Đã cập nhật hồ sơ quân nhân ${name}.`);
      unsavedPrompt.markClean();
      setHasUnsavedChanges(false);
      navigate('personnel');
    } else {
      const res = await addSubject(payload);
      if (!res.ok) {
        setFormError(res.error || 'Mã số quân nhân đã tồn tại.');
        return;
      }
      showToast(`Đã thêm ${name} vào danh sách quân nhân chấm điểm.`);
      unsavedPrompt.markClean();
      setHasUnsavedChanges(false);
      navigate('personnel');
    }
  };

  return (
    <Layout
      title={isEditing ? 'Danh sách quân nhân / Cập nhật hồ sơ quân nhân' : 'Danh sách quân nhân / Thêm quân nhân mới'}
      backAction={{
        label: 'Quay lại Danh sách quân nhân',
        onClick: () => goBack('personnel'),
      }}
      maxWidthClass="max-w-4xl"
    >
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6">
        <form onSubmit={handleSubmit} onChangeCapture={() => setHasUnsavedChanges(true)} className="flex flex-col gap-5">
          {formError && (
            <div className="rounded-lg bg-error-container p-3 font-body text-[13px] text-on-error-container">
              {formError}
            </div>
          )}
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
                    {unit}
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

          <div className="pt-4 border-t border-outline-variant flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleCancelChanges}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13.5px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Huỷ thay đổi
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 shadow-xs transition-all"
            >
              <Save className="w-4 h-4" />
              <span>{isEditing ? 'Cập nhật hồ sơ quân nhân' : 'Lưu hồ sơ quân nhân'}</span>
            </button>
          </div>
        </form>
      </section>
      <UnsavedChangesPrompt open={unsavedPrompt.isBlocked} onStay={unsavedPrompt.stay} onLeave={unsavedPrompt.leave} />
    </Layout>
  );
}
