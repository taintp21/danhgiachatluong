import React, { useEffect, useState } from 'react';
import { ChevronDown, Save } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useAppData } from '../context/AppDataContext';
import { INDIVIDUAL_SUBJECT_CODES, MAIN_ADMIN_SCOPE, MILITARY_RANKS } from '../data/initialData';
import type { SubjectRecord, SubjectStatus, SubjectType } from '../types/emulation';

function getMainSubjectCode(p: SubjectRecord): string {
  if (p.subjectCode) return p.subjectCode;
  if (p.type === 'Tập thể' || p.id.startsWith('TT-')) return 'TT';
  if (p.id.startsWith('HSQ-BS')) return 'HSQ-BS';
  if (p.id.startsWith('QNCN')) return 'QNCN';
  return 'SQ';
}

function getDisplayMilitaryCode(p: SubjectRecord): string {
  return p.militaryCode !== undefined ? p.militaryCode : p.id;
}

function formatDateVN(iso: string): string {
  if (!iso || !iso.includes('-')) return iso || '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function toIsoDate(value: string): string {
  if (!value) return new Date().toISOString().slice(0, 10);
  if (value.includes('-')) return value.slice(0, 10);
  if (value.includes('/')) {
    const [d, m, y] = value.split('/');
    if (d && m && y) return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return new Date().toISOString().slice(0, 10);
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
  const [editDiffPreview, setEditDiffPreview] = useState('');
  const [fType, setFType] = useState<SubjectType>('Cá nhân');
  const [fSubjectCode, setFSubjectCode] = useState<string>('SQ');
  const [fCode, setFCode] = useState('');
  const [fStatus, setFStatus] = useState<SubjectStatus>('Đang hoạt động');
  const [fName, setFName] = useState('');
  const [fRank, setFRank] = useState('');
  const [rankDropdownOpen, setRankDropdownOpen] = useState(false);
  const [fPosition, setFPosition] = useState('');
  const [fCollectiveLead, setFCollectiveLead] = useState('');
  const [fGroup, setFGroup] = useState<string>(() => orgUnits[0] ?? '');
  const [fJoined, setFJoined] = useState('2026-11-20');
  const [fNote, setFNote] = useState('');
  const [fTransferDate, setFTransferDate] = useState('2026-11-30');
  const [fTransferDest, setFTransferDest] = useState('');
  const [fTransferReason, setFTransferReason] = useState('');

  useEffect(() => {
    setFormError('');
    setRankDropdownOpen(false);
    if (editingSubject) {
      setEditDiffPreview(
        `Thông tin hiện tại: ${editingSubject.type} · ${
          editingSubject.type === 'Tập thể' ? 'Tập thể' : editingSubject.rank
        } · ${editingSubject.group}`,
      );
      setFType(editingSubject.type);
      setFSubjectCode(editingSubject.type === 'Cá nhân' ? getMainSubjectCode(editingSubject) : 'TT');
      setFCode(getDisplayMilitaryCode(editingSubject));
      setFStatus(editingSubject.status);
      setFName(editingSubject.name);
      setFRank(editingSubject.rank || '');
      setFPosition(editingSubject.position === '—' ? '' : editingSubject.position);
      setFCollectiveLead(editingSubject.collectiveLead || '');
      setFGroup(editingSubject.group);
      setFJoined(toIsoDate(editingSubject.joined));
      setFNote(editingSubject.note || '');
      setFTransferDate('2026-11-30');
      setFTransferDest('');
      setFTransferReason('');
    } else {
      setEditDiffPreview('');
      setFType('Cá nhân');
      setFSubjectCode('SQ');
      setFCode('');
      setFStatus('Đang hoạt động');
      setFName('');
      setFRank('');
      setFPosition('');
      setFCollectiveLead('');
      setFGroup(orgUnits[0] ?? MAIN_ADMIN_SCOPE);
      setFJoined('2026-11-20');
      setFNote('');
      setFTransferDate('2026-11-30');
      setFTransferDest('');
      setFTransferReason('');
    }
  }, [editingSubject, orgUnits]);

  const generateInternalId = (prefix: string): string => {
    let idx = subjects.length + 1;
    while (subjects.some((s) => s.id === `${prefix}-AUTO-${idx}`)) {
      idx += 1;
    }
    return `${prefix}-AUTO-${idx}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = fCode.trim();
    const name = fName.trim();
    const rank = fRank.trim();
    const pos = fPosition.trim();

    if (!name || (fType === 'Cá nhân' && (!rank || !pos))) {
      setFormError(
        fType === 'Cá nhân'
          ? 'Vui lòng nhập đầy đủ Họ và tên, Cấp bậc và Chức vụ.'
          : 'Vui lòng nhập Họ và tên.',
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

    if (fStatus === 'Đã chuyển công tác' && (!fTransferDate || !fTransferDest.trim() || !fTransferReason.trim())) {
      setFormError('Vui lòng nhập đầy đủ Ngày chuyển, Đơn vị tiếp nhận và Lý do chuyển công tác.');
      return;
    }

    const prefix = fType === 'Cá nhân' ? fSubjectCode : 'TT';
    const recordId =
      editingSubject?.id ??
      (code && !subjects.some((s) => s.id === code) ? code : generateInternalId(prefix));

    const transferSummary =
      fStatus === 'Đã chuyển công tác'
        ? `Chuyển công tác ngày ${formatDateVN(fTransferDate)} đến ${fTransferDest.trim()} (Lý do: ${fTransferReason.trim()})`
        : '';
    const combinedNote = transferSummary
      ? fNote.trim()
        ? `${fNote.trim()}\n${transferSummary}`
        : transferSummary
      : fNote.trim();

    const payload: Omit<SubjectRecord, 'changes'> = {
      id: recordId,
      subjectCode: prefix,
      militaryCode: code,
      type: fType,
      name,
      rank: fType === 'Cá nhân' ? rank : '',
      orgLevel: '',
      position: fType === 'Cá nhân' ? pos : '—',
      collectiveLead: fType === 'Tập thể' ? fCollectiveLead.trim() : '',
      group: fGroup,
      joined: formatDateVN(fJoined),
      status: fStatus,
      note: combinedNote,
    };

    if (editingSubject) {
      updateSubject(editingSubject.id, payload);
      showToast(`Đã cập nhật đối tượng ${name}.`);
      navigate('personnel');
    } else {
      const res = addSubject(payload);
      if (!res.ok) {
        setFormError(res.error || 'Mã số quân nhân đã tồn tại.');
        return;
      }
      showToast(`Đã thêm ${name} vào danh sách đối tượng chấm điểm.`);
      navigate('personnel');
    }
  };

  return (
    <Layout
      title={isEditing ? 'Danh sách quân nhân / Cập nhật đối tượng' : 'Danh sách quân nhân / Thêm đối tượng mới'}
      backAction={{
        label: 'Quay lại Danh sách quân nhân',
        onClick: () => goBack('personnel'),
      }}
      maxWidthClass="max-w-4xl"
    >
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="f-type"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Loại đối tượng <span className="text-error">*</span>
              </label>
              <select
                id="f-type"
                disabled={isEditing}
                value={fType}
                onChange={(e) => setFType(e.target.value as SubjectType)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none disabled:opacity-60 transition-all"
              >
                <option value="Cá nhân">Cá nhân</option>
                <option value="Tập thể">Tập thể</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="f-status"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Trạng thái
              </label>
              <select
                id="f-status"
                value={fStatus}
                onChange={(e) => setFStatus(e.target.value as SubjectStatus)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              >
                <option value="Đang hoạt động">Đang hoạt động</option>
                <option value="Mới tiếp nhận">Mới tiếp nhận</option>
                <option value="Đã chuyển công tác">Đã chuyển công tác</option>
                <option value="Ngừng quản lý">Ngừng quản lý</option>
              </select>
            </div>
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
                    value={fTransferDate}
                    onChange={(e) => setFTransferDate(e.target.value)}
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
                    value={fTransferDest}
                    onChange={(e) => setFTransferDest(e.target.value)}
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
                  value={fTransferReason}
                  onChange={(e) => setFTransferReason(e.target.value)}
                  placeholder="Nhập lý do chuyển công tác..."
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest font-body text-[14px] py-2.5 px-3.5 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fType === 'Cá nhân' ? (
              <div>
                <label
                  htmlFor="f-subject-code"
                  className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                >
                  Đối tượng <span className="text-error">*</span>
                </label>
                <select
                  id="f-subject-code"
                  value={fSubjectCode}
                  onChange={(e) => setFSubjectCode(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                >
                  {INDIVIDUAL_SUBJECT_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="f-subject-code-tt"
                  className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                >
                  Đối tượng
                </label>
                <input
                  type="text"
                  id="f-subject-code-tt"
                  disabled
                  value="TT – Tập thể / Đơn vị"
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5 opacity-70"
                />
              </div>
            )}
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
                value={fCode}
                onChange={(e) => setFCode(e.target.value)}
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
              {fType === 'Tập thể' ? 'Tên' : 'Họ và tên'} <span className="text-error">*</span>
            </label>
            <input
              type="text"
              id="f-name"
              value={fName}
              onChange={(e) => setFName(e.target.value)}
              placeholder={fType === 'Tập thể' ? 'Nhập tên tập thể...' : 'VD: Nguyễn Văn A'}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            />
          </div>

          {fType === 'Cá nhân' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="f-rank"
                  className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                >
                  Cấp bậc <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="f-rank"
                    value={fRank}
                    onFocus={() => setRankDropdownOpen(true)}
                    onBlur={() => window.setTimeout(() => setRankDropdownOpen(false), 120)}
                    onChange={(e) => {
                      setFRank(e.target.value);
                      setRankDropdownOpen(true);
                    }}
                    placeholder="Chọn hoặc nhập cấp bậc..."
                    autoComplete="off"
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 pl-3.5 pr-9 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setRankDropdownOpen((prev) => !prev);
                    }}
                    aria-label="Chọn cấp bậc"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  {rankDropdownOpen &&
                    (() => {
                      const rankQuery = fRank.trim().toLowerCase();
                      const isExact = MILITARY_RANKS.some((r) => r.toLowerCase() === rankQuery);
                      const options =
                        !rankQuery || isExact
                          ? MILITARY_RANKS
                          : MILITARY_RANKS.filter((r) => r.toLowerCase().includes(rankQuery));
                      if (options.length === 0) return null;
                      return (
                        <ul className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-outline-variant bg-surface-container-lowest shadow-lg py-1">
                          {options.map((rank) => {
                            const selected = rank.toLowerCase() === fRank.trim().toLowerCase();
                            return (
                              <li key={rank}>
                                <button
                                  type="button"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    setFRank(rank);
                                    setRankDropdownOpen(false);
                                  }}
                                  className={`w-full text-left px-3 py-1.5 font-body text-[14px] transition-colors ${
                                    selected
                                      ? 'bg-primary/10 text-primary font-medium'
                                      : 'text-on-surface hover:bg-surface-container-low'
                                  }`}
                                >
                                  {rank}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      );
                    })()}
                </div>
              </div>
              <div>
                <label
                  htmlFor="f-position"
                  className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                >
                  Chức vụ <span className="text-error">*</span>
                </label>
                <input
                  type="text"
                  id="f-position"
                  value={fPosition}
                  onChange={(e) => setFPosition(e.target.value)}
                  placeholder="VD: Nhân viên nghiệp vụ"
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>
            </div>
          ) : (
            <div>
              <div>
                <label
                  htmlFor="f-collective-lead"
                  className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                >
                  Người phụ trách tập thể
                </label>
                <input
                  type="text"
                  id="f-collective-lead"
                  value={fCollectiveLead}
                  onChange={(e) => setFCollectiveLead(e.target.value)}
                  placeholder="VD: Nguyễn Minh An"
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>
            </div>
          )}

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
            <div>
              <label
                htmlFor="f-joined"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Ngày tiếp nhận <span className="text-error">*</span>
              </label>
              <input
                type="date"
                id="f-joined"
                value={fJoined}
                onChange={(e) => setFJoined(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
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
              value={fNote}
              onChange={(e) => setFNote(e.target.value)}
              placeholder="Thông tin bổ sung về đối tượng thi đua..."
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[14px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            />
          </div>

          <div className="pt-4 border-t border-outline-variant flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => goBack('personnel')}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13.5px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 shadow-xs transition-all"
            >
              <Save className="w-4 h-4" />
              <span>{isEditing ? 'Cập nhật đối tượng' : 'Lưu đối tượng'}</span>
            </button>
          </div>
        </form>
      </section>
    </Layout>
  );
}
