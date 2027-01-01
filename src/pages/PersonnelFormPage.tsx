import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Save } from 'lucide-react';
import { Layout } from '../components/Layout';
import { PersonnelFormFields } from '../components/PersonnelFormFields';
import { UnsavedChangesPrompt, useUnsavedChangesPrompt } from '../components/UnsavedChangesPrompt';
import { useAppData } from '../context/AppDataContext';
import { MAIN_ADMIN_SCOPE } from '../data/initialData';
import { getDisplayMilitaryCode } from '../utils/subjectUtils';
import { apiGetOrgUnitHierarchy } from '../utils/apiClient';
import { getHiddenSingleTopLevelUnit, getOrgUnitFilterOptions } from '../utils/orgUnitDisplay';
import { userHasStrictlyHigherScope, userHasSuperiorScope } from '../utils/scopeUtils';
import type { SubjectRecord, SubjectStatus } from '../types/emulation';

function getMainSubjectCode(p: SubjectRecord): string {
  if (p.subjectCode) return p.subjectCode;
  if (p.id.startsWith('QNCN')) return 'QNCN';
  return 'SQ';
}

function formatDateVN(iso: string): string {
  if (!iso || !iso.includes('-')) return iso || '';
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

export function PersonnelFormPage() {
  const {
    subjects,
    users,
    isAdmin,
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

  const [unitHierarchy, setUnitHierarchy] = useState<
    Array<{ name: string; parentName: string | null }>
  >([]);
  useEffect(() => {
    let active = true;
    apiGetOrgUnitHierarchy()
      .then((items) => {
        if (active) setUnitHierarchy(items);
      })
      .catch(() => {
        if (active) setUnitHierarchy(orgUnits.map((name) => ({ name, parentName: null })));
      });
    return () => {
      active = false;
    };
  }, [orgUnits]);
  const hiddenTopLevelUnit = getHiddenSingleTopLevelUnit(orgUnits, unitHierarchy);
  const selectableOrgUnits = getOrgUnitFilterOptions(orgUnits, hiddenTopLevelUnit);
  const [formError, setFormError] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const unsavedPrompt = useUnsavedChangesPrompt(hasUnsavedChanges);
  const [editDiffPreview, setEditDiffPreview] = useState('');
  const [fSubjectCode, setFSubjectCode] = useState<string>('SQ');
  const fCodeRef = useRef<HTMLInputElement>(null);
  const [fStatus, setFStatus] = useState<SubjectStatus>('Đang hoạt động');
  const [fScoringLocked, setFScoringLocked] = useState(false);
  const [fManualScorerIds, setFManualScorerIds] = useState<string[]>([]);
  const fNameRef = useRef<HTMLInputElement>(null);
  const fRankRef = useRef<HTMLInputElement>(null);
  const [rankDropdownOpen, setRankDropdownOpen] = useState(false);
  const fPositionRef = useRef<HTMLInputElement>(null);
  const [fGroup, setFGroup] = useState<string>(() => orgUnits[0] ?? '');
  const isTopLevelUnit = (unitName: string) =>
    unitHierarchy.some((unit) => unit.name === unitName && !unit.parentName);
  const isTopLevelGroup = isTopLevelUnit(fGroup);
  const isEligibleManualScorer = (userScope: string, targetUnit: string) => {
    const isTopLevel = unitHierarchy.some((unit) => unit.name === targetUnit && !unit.parentName);
    return isTopLevel
      ? userHasSuperiorScope(userScope, targetUnit)
      : userHasStrictlyHigherScope(userScope, targetUnit);
  };
  const eligibleManualScorerIds = users
    .filter((user) => user.active && isEligibleManualScorer(user.scope, fGroup))
    .map((user) => user.id);
  const selectedEligibleScorerIds = fManualScorerIds.filter((id) =>
    eligibleManualScorerIds.includes(id)
  );
  const retainEligibleScorerIds = (ids: string[], targetUnit: string) =>
    ids.filter((id) =>
      users.some(
        (user) => user.id === id && user.active && isEligibleManualScorer(user.scope, targetUnit)
      )
    );
  const fNoteRef = useRef<HTMLInputElement>(null);
  const fTransferDateRef = useRef<HTMLInputElement>(null);
  const fTransferDestRef = useRef<HTMLInputElement>(null);
  const fTransferReasonRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setFormError('');
    setRankDropdownOpen(false);
    if (editingSubject) {
      setEditDiffPreview(`Thông tin hiện tại: ${editingSubject.rank} · ${editingSubject.group}`);
      setFSubjectCode(getMainSubjectCode(editingSubject) === 'SQ' ? 'SQ' : 'QNCN');
      setFStatus(editingSubject.status);
      setFGroup(editingSubject.group);
      setFScoringLocked(
        Boolean(editingSubject.scoringLocked) && !isTopLevelUnit(editingSubject.group)
      );
      setFManualScorerIds(
        retainEligibleScorerIds(editingSubject.manualScorerIds ?? [], editingSubject.group)
      );
    } else {
      setEditDiffPreview('');
      setFSubjectCode('SQ');
      setFStatus('Đang hoạt động');
      const defaultGroup = selectableOrgUnits[0] ?? MAIN_ADMIN_SCOPE;
      setFGroup(defaultGroup);
      setFScoringLocked(false);
      setFManualScorerIds([]);
    }
    if (fCodeRef.current)
      fCodeRef.current.value = editingSubject ? getDisplayMilitaryCode(editingSubject) : '';
    if (fNameRef.current) fNameRef.current.value = editingSubject?.name ?? '';
    if (fRankRef.current) fRankRef.current.value = editingSubject?.rank ?? '';
    if (fPositionRef.current)
      fPositionRef.current.value =
        editingSubject?.position === '—' ? '' : (editingSubject?.position ?? '');
    if (fNoteRef.current) fNoteRef.current.value = editingSubject?.note ?? '';
    if (fTransferDateRef.current) fTransferDateRef.current.value = '2026-11-30';
    if (fTransferDestRef.current) fTransferDestRef.current.value = '';
    if (fTransferReasonRef.current) fTransferReasonRef.current.value = '';
  }, [editingSubject, orgUnits, unitHierarchy, users]);

  const handleCancelChanges = () => {
    setFormError('');
    setRankDropdownOpen(false);
    setEditDiffPreview(
      editingSubject ? `Thông tin hiện tại: ${editingSubject.rank} · ${editingSubject.group}` : ''
    );
    setFSubjectCode(
      editingSubject ? (getMainSubjectCode(editingSubject) === 'SQ' ? 'SQ' : 'QNCN') : 'SQ'
    );
    setFStatus(editingSubject?.status ?? 'Đang hoạt động');
    setFGroup(editingSubject?.group ?? selectableOrgUnits[0] ?? MAIN_ADMIN_SCOPE);
    setFScoringLocked(
      Boolean(editingSubject?.scoringLocked) && !isTopLevelUnit(editingSubject?.group ?? '')
    );
    setFManualScorerIds(
      retainEligibleScorerIds(editingSubject?.manualScorerIds ?? [], editingSubject?.group ?? '')
    );
    if (fCodeRef.current)
      fCodeRef.current.value = editingSubject ? getDisplayMilitaryCode(editingSubject) : '';
    if (fNameRef.current) fNameRef.current.value = editingSubject?.name ?? '';
    if (fRankRef.current) fRankRef.current.value = editingSubject?.rank ?? '';
    if (fPositionRef.current)
      fPositionRef.current.value =
        editingSubject?.position === '—' ? '' : (editingSubject?.position ?? '');
    if (fNoteRef.current) fNoteRef.current.value = editingSubject?.note ?? '';
    if (fTransferDateRef.current) fTransferDateRef.current.value = '2026-11-30';
    if (fTransferDestRef.current) fTransferDestRef.current.value = '';
    if (fTransferReasonRef.current) fTransferReasonRef.current.value = '';
    unsavedPrompt.markClean();
    setHasUnsavedChanges(false);
  };

  const handleSubmit = async (e: FormEvent) => {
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
      setFormError('Vui lòng nhập đầy đủ Họ và tên, Cấp bậc và Chức vụ.');
      return;
    }

    if (code) {
      const duplicate = subjects.some(
        (s) =>
          s.id !== editingSubject?.id &&
          getDisplayMilitaryCode(s).toLowerCase() === code.toLowerCase()
      );
      if (duplicate) {
        setFormError(`Mã số quân nhân ${code} đã tồn tại.`);
        return;
      }
    }

    if (fScoringLocked && isTopLevelGroup && selectedEligibleScorerIds.length === 0) {
      setFormError(
        'Vui lòng chỉ định ít nhất một tài khoản được phép chấm quân nhân thuộc đơn vị cấp cao nhất.'
      );
      return;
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
      scoringLocked: fScoringLocked && !isTopLevelGroup,
      manualScorerIds: fScoringLocked && isTopLevelGroup ? selectedEligibleScorerIds : [],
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
      title={
        isEditing
          ? 'Danh sách quân nhân / Cập nhật hồ sơ quân nhân'
          : 'Danh sách quân nhân / Thêm quân nhân mới'
      }
      backAction={{
        label: 'Quay lại Danh sách quân nhân',
        onClick: () => goBack('personnel'),
      }}
      maxWidthClass="max-w-4xl"
    >
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6">
        <form
          onSubmit={handleSubmit}
          onChangeCapture={() => setHasUnsavedChanges(true)}
          className="flex flex-col gap-5"
        >
          {formError && (
            <div className="rounded-lg bg-error-container p-3 font-body text-[13px] text-on-error-container">
              {formError}
            </div>
          )}
          <PersonnelFormFields
            editingSubject={editingSubject}
            editDiffPreview={editDiffPreview}
            fStatus={fStatus}
            setFStatus={setFStatus}
            fSubjectCode={fSubjectCode}
            setFSubjectCode={setFSubjectCode}
            fGroup={fGroup}
            setFGroup={(value) => {
              setFGroup(value);
              if (isTopLevelUnit(value)) setFScoringLocked(false);
              setFManualScorerIds((prev) => retainEligibleScorerIds(prev, value));
            }}
            orgUnits={orgUnits}
            hiddenTopLevelUnit={hiddenTopLevelUnit}
            fCodeRef={fCodeRef}
            fNameRef={fNameRef}
            fRankRef={fRankRef}
            fPositionRef={fPositionRef}
            fNoteRef={fNoteRef}
            fTransferDateRef={fTransferDateRef}
            fTransferDestRef={fTransferDestRef}
            fTransferReasonRef={fTransferReasonRef}
          />
          {isAdmin && (
            <div className="rounded-xl border border-outline-variant bg-surface-container-low p-4 flex flex-col gap-2">
              <label className="inline-flex items-center gap-2 font-label text-[13px] font-semibold text-on-surface">
                <input
                  type="checkbox"
                  checked={fScoringLocked && !isTopLevelGroup}
                  disabled={isTopLevelGroup}
                  onChange={(event) => setFScoringLocked(event.target.checked)}
                  className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary"
                />
                Khóa chấm điểm quân nhân
              </label>
              {isTopLevelGroup && (
                <p className="font-body text-[12px] leading-5 text-on-surface-variant">
                  Không thể khóa chấm điểm đối với quân nhân thuộc đơn vị cấp cao nhất.
                </p>
              )}
              <p className="font-body text-[12px] leading-5 text-on-surface-variant">
                Khi bật, quân nhân sẽ chuyển sang hình thức nhập một điểm tổng kết. Với đơn vị cấp
                dưới, mọi tài khoản có phạm vi phụ trách cấp trên đều được chấm; riêng đơn vị cấp
                cao nhất phải chỉ định tài khoản được chấm.
              </p>
            </div>
          )}
          {isAdmin && fScoringLocked && isTopLevelGroup && (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 flex flex-col gap-3">
              <div>
                <h3 className="font-label text-[13px] font-semibold text-on-surface">
                  Tài khoản được chỉ định chấm điểm
                </h3>
                <p className="mt-1 font-body text-[12px] leading-5 text-on-surface-variant">
                  {isTopLevelGroup
                    ? 'Chỉ tài khoản thuộc đơn vị cấp cao nhất này hoặc cấp quản lý cao hơn mới được chọn.'
                    : 'Chỉ tài khoản thuộc đơn vị cấp trên mới được chọn; tài khoản cùng cấp không được chấm.'}{' '}
                  Những tài khoản được chọn mới được nhập hoặc sửa điểm tổng kết cho quân nhân đã
                  khóa.
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {users
                  .filter((user) => user.active && isEligibleManualScorer(user.scope, fGroup))
                  .map((user) => (
                    <label
                      key={user.id}
                      className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-[13px] text-on-surface"
                    >
                      <input
                        type="checkbox"
                        checked={fManualScorerIds.includes(user.id)}
                        onChange={(event) =>
                          setFManualScorerIds((prev) =>
                            event.target.checked
                              ? [...prev, user.id]
                              : prev.filter((id) => id !== user.id)
                          )
                        }
                        className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary"
                      />
                      <span className="min-w-0">
                        <span className="block font-medium">{user.name}</span>
                        <span className="block text-[11px] text-on-surface-variant">
                          {user.username} · {user.scope}
                        </span>
                      </span>
                    </label>
                  ))}
              </div>
              {selectedEligibleScorerIds.length === 0 && (
                <p className="text-[12px] font-medium text-error">
                  Chưa chỉ định tài khoản chấm. Cần chọn ít nhất một tài khoản trước khi lưu.
                </p>
              )}
            </div>
          )}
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
      <UnsavedChangesPrompt
        open={unsavedPrompt.isBlocked}
        onStay={unsavedPrompt.stay}
        onLeave={unsavedPrompt.leave}
      />
    </Layout>
  );
}
