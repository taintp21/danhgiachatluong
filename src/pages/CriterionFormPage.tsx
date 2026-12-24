import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Save } from 'lucide-react';
import { Layout } from '../components/Layout';
import { UnsavedChangesPrompt, useUnsavedChangesPrompt } from '../components/UnsavedChangesPrompt';
import { useAppData } from '../context/AppDataContext';
import type { CriterionCategory } from '../types/emulation';
import { hasSystemWideScope } from '../utils/scopeUtils';

export function CriterionFormPage() {
  const {
    currentUser,
    criteria,
    selectedSubjectId,
    navigate,
    goBack,
    addCriterion,
    updateCriterion,
    showToast,
  } = useAppData();

  const canManageCriteria = hasSystemWideScope(currentUser?.scope);

  const editingCriterion = selectedSubjectId
    ? criteria.find((c) => c.id === selectedSubjectId)
    : undefined;
  const isEditing = Boolean(editingCriterion);

  const critCodeRef = useRef<HTMLInputElement>(null);
  const [critParent, setCritParent] = useState('');
  const critNameRef = useRef<HTMLInputElement>(null);
  const critDescRef = useRef<HTMLTextAreaElement>(null);
  const [critCat, setCritCat] = useState<CriterionCategory>('Tiêu chí phụ');
  const critMaxRef = useRef<HTMLInputElement>(null);
  const critRangeMinRef = useRef<HTMLInputElement>(null);
  const [critMax, setCritMax] = useState(String(editingCriterion?.max ?? 2));
  const [critRangeMin, setCritRangeMin] = useState(() => {
    const match = editingCriterion?.rangeLabel?.match(/từ\\s*(\\d+(?:[.,]\\d+)?)/i);
    return match ? match[1].replace(',', '.') : '';
  });
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const unsavedPrompt = useUnsavedChangesPrompt(hasUnsavedChanges);

  useEffect(() => {
    if (editingCriterion) {
      setCritParent(editingCriterion.parentCode ?? '');
      setCritCat(editingCriterion.cat);
    } else {
      setCritParent('');
      setCritCat('Tiêu chí phụ');
    }
    if (critCodeRef.current) critCodeRef.current.value = editingCriterion?.code ?? '';
    if (critNameRef.current) critNameRef.current.value = editingCriterion?.name ?? '';
    if (critDescRef.current) critDescRef.current.value = editingCriterion?.desc ?? '';
    const nextMax = String(editingCriterion?.max ?? 2);
    const minMatch = editingCriterion?.rangeLabel?.match(/từ\s*(\d+(?:[.,]\d+)?)/i);
    const nextRangeMin = minMatch ? minMatch[1].replace(',', '.') : '';
    setCritMax(nextMax);
    setCritRangeMin(nextRangeMin);
    if (critMaxRef.current) critMaxRef.current.value = nextMax;
    if (critRangeMinRef.current) critRangeMinRef.current.value = nextRangeMin;
  }, [editingCriterion]);

  const handleCancelChanges = () => {
    setCritParent(editingCriterion?.parentCode ?? '');
    setCritCat(editingCriterion?.cat ?? 'Tiêu chí phụ');
    if (critCodeRef.current) critCodeRef.current.value = editingCriterion?.code ?? '';
    if (critNameRef.current) critNameRef.current.value = editingCriterion?.name ?? '';
    if (critDescRef.current) critDescRef.current.value = editingCriterion?.desc ?? '';
    const nextMax = String(editingCriterion?.max ?? 2);
    const minMatch = editingCriterion?.rangeLabel?.match(/từ\s*(\d+(?:[.,]\d+)?)/i);
    const nextRangeMin = minMatch ? minMatch[1].replace(',', '.') : '';
    setCritMax(nextMax);
    setCritRangeMin(nextRangeMin);
    if (critMaxRef.current) critMaxRef.current.value = nextMax;
    if (critRangeMinRef.current) critRangeMinRef.current.value = nextRangeMin;
    unsavedPrompt.markClean();
    setHasUnsavedChanges(false);
  };

  const mainGroups = useMemo(
    () => criteria.filter((c) => c.cat === 'Tiêu chí chính' && c.id !== editingCriterion?.id),
    [criteria, editingCriterion?.id],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageCriteria) {
      showToast('Chỉ tài khoản có phạm vi Toàn hệ thống hoặc Toàn đơn vị mới có quyền chỉnh sửa tiêu chí.', 'error');
      return;
    }
    const critName = critNameRef.current?.value ?? '';
    const critCode = critCodeRef.current?.value ?? '';
    const critDesc = critDescRef.current?.value ?? '';
    const critMax = critMaxRef.current?.value ?? '2';
    const critRangeMin = critRangeMinRef.current?.value ?? '';
    const cleanName = critName.trim();
    const cleanCode = critCode.trim() || `M${criteria.length + 1}`;
    if (!cleanName) {
      showToast('Vui lòng nhập tên tiêu chí.', 'error');
      return;
    }

    const parsedMax = parseFloat(critMax);
    const maxVal = Number.isFinite(parsedMax) && parsedMax >= 0 ? parsedMax : 2;
    const parsedRangeMin = critRangeMin.trim() ? Number(critRangeMin) : undefined;
    if (critCat === 'Điểm trừ' && parsedRangeMin !== undefined) {
      if (!Number.isFinite(parsedRangeMin) || parsedRangeMin < 0) {
        showToast('Mức trừ tối thiểu phải là số không âm.', 'error');
        return;
      }
      if (parsedRangeMin > maxVal) {
        showToast('Mức trừ tối thiểu không được lớn hơn điểm tối đa.', 'error');
        return;
      }
    }
    const cleanRangeLabel =
      critCat === 'Điểm trừ' && parsedRangeMin !== undefined
        ? `Từ ${parsedRangeMin} đến ${maxVal} điểm/lần`
        : undefined;

    if (editingCriterion) {
      const nextDef =
        critCat === 'Điểm trừ' ? Math.min(editingCriterion.def, maxVal) : maxVal;

      updateCriterion(editingCriterion.id, {
        code: cleanCode,
        parentCode: critCat === 'Tiêu chí phụ' ? critParent || undefined : undefined,
        name: cleanName,
        desc: critDesc.trim() || cleanName,
        cat: critCat,
        max: maxVal,
        def: nextDef,
        rangeLabel: cleanRangeLabel,
      });
      showToast('Đã cập nhật tiêu chí thành công.');
      unsavedPrompt.markClean();
      setHasUnsavedChanges(false);
      navigate('criteria');
      return;
    }

    addCriterion({
      code: cleanCode,
      parentCode: critCat === 'Tiêu chí phụ' ? critParent || undefined : undefined,
      name: cleanName,
      desc: critDesc.trim() || cleanName,
      cat: critCat,
      max: maxVal,
      def: maxVal,
      rangeLabel: cleanRangeLabel,
      levels: 'Tất cả cấp',
      active: true,
    });
    showToast('Đã thêm tiêu chí mới thành công.');
    unsavedPrompt.markClean();
    setHasUnsavedChanges(false);
    navigate('criteria');
  };

  if (!canManageCriteria) {
    return (
      <Layout title="Quản lý tiêu chí">
        <section role="alert" className="max-w-2xl mx-auto bg-surface-container-lowest border border-outline-variant rounded-xl p-6 text-center">
          <h2 className="font-title text-[16px] font-semibold text-on-surface">Không có quyền truy cập</h2>
          <p className="mt-2 font-body text-[13px] text-on-surface-variant">
            Chỉ tài khoản có phạm vi Toàn hệ thống hoặc Toàn đơn vị mới được thêm hoặc chỉnh sửa tiêu chí.
          </p>
        </section>
      </Layout>
    );
  }

  return (
    <Layout
      title={isEditing ? 'Quản lý tiêu chí / Chỉnh sửa tiêu chí' : 'Quản lý tiêu chí / Thêm tiêu chí mới'}
      backAction={{
        label: 'Quay lại Quản lý tiêu chí',
        onClick: () => goBack('criteria'),
      }}
      maxWidthClass="max-w-4xl"
    >
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6">
        <form onSubmit={handleSubmit} onChangeCapture={() => setHasUnsavedChanges(true)} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="crit-code"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Mã TT
              </label>
              <input
                type="text"
                id="crit-code"
                ref={critCodeRef} defaultValue={editingCriterion?.code ?? ''}
                
                placeholder="VD: 1.3"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-mono text-[13px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="crit-cat"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Nhóm tiêu chí
              </label>
              <select
                id="crit-cat"
                value={critCat}
                onChange={(e) => setCritCat(e.target.value as CriterionCategory)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              >
                <option value="Tiêu chí chính">Tiêu chí chính</option>
                <option value="Tiêu chí phụ">Tiêu chí phụ</option>
                <option value="Điểm cộng">Điểm cộng</option>
                <option value="Điểm trừ">Điểm trừ</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="crit-max"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Điểm tối đa
              </label>
              <input
                type="number"
                id="crit-max"
                step={1}
                ref={critMaxRef} value={critMax} onChange={(e) => setCritMax(e.target.value)}
                
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-mono text-[13.5px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none tabular-nums"
              />
            </div>
          </div>

          {critCat === 'Tiêu chí phụ' && (
            <div>
              <label
                htmlFor="crit-parent"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Thuộc nhóm tiêu chí chính
              </label>
              <select
                id="crit-parent"
                value={critParent}
                onChange={(e) => setCritParent(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              >
                <option value="">-- Không gắn nhóm cha --</option>
                {mainGroups.map((g) => (
                  <option key={g.id} value={g.code}>
                    {g.code}. {g.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {critCat === 'Điểm trừ' && (
            <div>
              <label
                htmlFor="crit-range-label"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Mức trừ tối thiểu (điểm/lần, tùy chọn)
              </label>
              <input
                type="number"
                id="crit-range-label"
                min={0}
                max={critMax === '' ? undefined : Number(critMax)}
                step="0.1"
                ref={critRangeMinRef} value={critRangeMin} onChange={(e) => setCritRangeMin(e.target.value)}
                
                placeholder="VD: 5"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
              <p className="mt-1.5 text-[11.5px] text-on-surface-variant">
                {critRangeMin.trim() && Number.isFinite(Number(critRangeMin))
                  ? `Sẽ hiển thị: Từ ${Number(critRangeMin)} đến ${Number(critMax) || 0} điểm/lần`
                  : 'Chỉ cần nhập mức tối thiểu; mức tối đa lấy từ ô Điểm tối đa.'}
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="crit-name"
              className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
            >
              Tên tiêu chí <span className="text-error">*</span>
            </label>
            <input
              type="text"
              id="crit-name"
              ref={critNameRef} defaultValue={editingCriterion?.name ?? ''}
              
              placeholder="Ví dụ: Thực hiện nhiệm vụ đột xuất"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="crit-desc"
              className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
            >
              Nội dung đánh giá chi tiết
            </label>
            <textarea
              id="crit-desc"
              rows={3}
              ref={critDescRef} defaultValue={editingCriterion?.desc ?? ''}
              
              placeholder="Mô tả chi tiết nội dung đánh giá..."
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] p-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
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
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 transition-opacity"
            >
              <Save className="w-4 h-4" />
              <span>{isEditing ? 'Cập nhật tiêu chí' : 'Lưu tiêu chí'}</span>
            </button>
          </div>
        </form>
      </section>
      <UnsavedChangesPrompt open={unsavedPrompt.isBlocked} onStay={unsavedPrompt.stay} onLeave={unsavedPrompt.leave} />
    </Layout>
  );
}
