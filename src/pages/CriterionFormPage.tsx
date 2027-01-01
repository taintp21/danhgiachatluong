import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Save } from 'lucide-react';
import { Layout } from '../components/Layout';
import { CriterionFormFields } from '../components/CriterionFormFields';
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
    const match = editingCriterion?.rangeLabel?.match(/từ\s*(\d+(?:[.,]\d+)?)/i);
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
    [criteria, editingCriterion?.id]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageCriteria) {
      showToast(
        'Chỉ tài khoản có phạm vi Toàn hệ thống hoặc Chỉ huy Trung đoàn mới có quyền chỉnh sửa tiêu chí.',
        'error'
      );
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
      const nextDef = critCat === 'Điểm trừ' ? Math.min(editingCriterion.def, maxVal) : maxVal;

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
        <section
          role="alert"
          className="max-w-2xl mx-auto bg-surface-container-lowest border border-outline-variant rounded-xl p-6 text-center"
        >
          <h2 className="font-title text-[16px] font-semibold text-on-surface">
            Không có quyền truy cập
          </h2>
          <p className="mt-2 font-body text-[13px] text-on-surface-variant">
            Chỉ tài khoản có phạm vi Toàn hệ thống hoặc Chỉ huy Trung đoàn mới được thêm hoặc chỉnh
            sửa tiêu chí.
          </p>
        </section>
      </Layout>
    );
  }

  return (
    <Layout
      title={
        isEditing ? 'Quản lý tiêu chí / Chỉnh sửa tiêu chí' : 'Quản lý tiêu chí / Thêm tiêu chí mới'
      }
      backAction={{
        label: 'Quay lại Quản lý tiêu chí',
        onClick: () => goBack('criteria'),
      }}
      maxWidthClass="max-w-4xl"
    >
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6">
        <form
          onSubmit={handleSubmit}
          onChangeCapture={() => setHasUnsavedChanges(true)}
          className="flex flex-col gap-5"
        >
          <CriterionFormFields
            editingCriterion={editingCriterion}
            mainGroups={mainGroups}
            critCodeRef={critCodeRef}
            critParent={critParent}
            setCritParent={setCritParent}
            critNameRef={critNameRef}
            critDescRef={critDescRef}
            critCat={critCat}
            setCritCat={setCritCat}
            critMaxRef={critMaxRef}
            critMax={critMax}
            setCritMax={setCritMax}
            critRangeMinRef={critRangeMinRef}
            critRangeMin={critRangeMin}
            setCritRangeMin={setCritRangeMin}
          />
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
      <UnsavedChangesPrompt
        open={unsavedPrompt.isBlocked}
        onStay={unsavedPrompt.stay}
        onLeave={unsavedPrompt.leave}
      />
    </Layout>
  );
}
