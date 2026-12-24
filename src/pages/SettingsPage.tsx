
import { ShieldAlert } from 'lucide-react';
import { Layout } from '../components/Layout';
import { ThresholdConfigSection } from '../components/ThresholdConfigSection';
import { BackgroundSettings } from '../components/BackgroundSettings';
import { OrgUnitManagementSection } from '../components/OrgUnitManagementSection';
import { useAppData } from '../context/AppDataContext';

export function SettingsPage() {
  const {
    isAdmin,
    activeNavSection,
    orgUnits,
    navigate,
  } = useAppData();


  if (!isAdmin) {
    return (
      <Layout
        title="Cài đặt"
        subtitle="Thiết lập hệ thống"
        backAction={{
          label: 'Quay lại Tổng quan',
          onClick: () => navigate('dashboard'),
        }}
      >
        <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 max-w-xl mx-auto text-center flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-error-container text-on-error-container flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-title text-[18px] font-semibold text-on-surface">
              Không có quyền truy cập
            </h2>
            <p className="font-body text-[14px] text-on-surface-variant">
              Trang Cài đặt chỉ dành riêng cho tài khoản Quản lý hệ thống (Admin).
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-medium hover:opacity-90 transition-opacity"
          >
            Quay lại Tổng quan
          </button>
        </section>
      </Layout>
    );
  }

  const openAddUnitModal = () => {
    setEditingUnitOriginal(null);
    setUnitParentName('');
    setUnitModalMode('add');
  };

  const openEditUnitModal = (unit: string) => {
    setEditingUnitOriginal(unit);
    setUnitParentName(unitHierarchy.find((item) => item.name === unit)?.parentName ?? '');
    setConfirmDeleteUnit(null);
    setUnitModalMode('edit');
  };

  const getBlockedParentNames = (unit: string | null): Set<string> => {
    const blocked = new Set<string>();
    if (!unit) return blocked;
    const visit = (name: string) => {
      if (blocked.has(name)) return;
      blocked.add(name);
      unitHierarchy.filter((item) => item.parentName === name).forEach((item) => visit(item.name));
    };
    visit(unit);
    return blocked;
  };

  const handleSaveUnit = (e: React.FormEvent) => {
    e.preventDefault();
    const unitDraftName = unitDraftNameRef.current?.value ?? '';
    if (unitModalMode === 'add') {
      const res = addOrgUnit(unitDraftName, unitParentName || null);
      if (!res.ok) {
        showToast(res.error || 'Không thể thêm đơn vị mới.', 'error');
        return;
      }
      showToast(`Đã thêm "${unitDraftName.trim()}" vào danh mục đơn vị.`);
    } else if (unitModalMode === 'edit' && editingUnitOriginal) {
      const res = updateOrgUnit(editingUnitOriginal, unitDraftName, unitParentName || null);
      if (!res.ok) {
        showToast(res.error || 'Không thể cập nhật đơn vị.', 'error');
        return;
      }
      showToast(`Đã cập nhật đơn vị "${editingUnitOriginal}".`);
    }
    setUnitModalMode(null);
    setEditingUnitOriginal(null);
    setUnitParentName('');
    setIsUnitsExpanded(true);
  };

  const openDeletePreview = async (unit: string) => {
    setConfirmDeleteUnit(unit);
    setLoadingDeletePreview(true);
    try { setDeletePreview(await apiGetOrgUnitDescendants(unit)); }
    catch { setDeletePreview([unit]); showToast('Không tải được đầy đủ cây đơn vị; vui lòng thử lại.', 'error'); }
    finally { setLoadingDeletePreview(false); }
  };

  const handleDelete = (unit: string) => {
    const res = deleteOrgUnit(unit, deletePreview.length ? deletePreview : [unit]);
    if (!res.ok) {
      showToast(res.error || 'Không thể xóa đơn vị này.', 'error');
      setConfirmDeleteUnit(null);
      return;
    }
    showToast(`Đã xóa đơn vị "${unit}".`);
    setConfirmDeleteUnit(null);
    setDeletePreview([]);
  };

  return (
    <Layout
      title="Cài đặt"
      subtitle={`${orgUnits.length} đơn vị · Thiết lập ngưỡng xếp loại`}
      maxWidthClass="max-w-5xl"
    >
      {/* Thêm đơn vị / phạm vi phụ trách (Collapsible) */}
      <section
        id="cai-dat"
        className="scroll-mt-24 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setIsUnitsExpanded((prev) => !prev)}
          aria-expanded={isUnitsExpanded}
          className={`w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left transition-colors hover:bg-surface-container-low/60 ${
            isUnitsExpanded ? 'bg-surface-container-low/50 border-b border-outline-variant' : ''
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
              <Building2 className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-title text-[16px] leading-6 font-semibold text-on-surface">
                  Thêm đơn vị / phạm vi phụ trách
                </h2>
                <span className="inline-flex items-baseline gap-1.5 px-2.5 py-0.5 rounded-md bg-primary/10 border border-primary/25 text-primary">
                  <span className="font-mono text-[14px] font-bold tabular-nums">
                    {orgUnits.length}
                  </span>
                  <span className="font-label text-[12px] font-semibold">
                    đơn vị đang áp dụng
                  </span>
                </span>
              </div>
              <p className="font-body text-[13px] text-on-surface-variant mt-1">
                {isUnitsExpanded
                  ? 'Danh sách này đồng bộ trực tiếp với mục Đơn vị / Phạm vi phụ trách khi tạo tài khoản mới và các bộ lọc.'
                  : 'Nhấn để mở rộng quản lý danh sách đơn vị'}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium text-on-surface-variant shrink-0">
            <span className="hidden sm:inline">{isUnitsExpanded ? 'Thu gọn' : 'Mở rộng'}</span>
            <ChevronDown
      <OrgUnitManagementSection />
