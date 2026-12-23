import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  FolderMinus,
  FolderPlus,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import { ThresholdConfigSection } from '../components/ThresholdConfigSection';
import { BackgroundSettings } from '../components/BackgroundSettings';
import { useAppData } from '../context/AppDataContext';
import { userHasScope } from '../utils/scopeUtils';
import { apiGetOrgUnitDescendants, apiGetOrgUnitHierarchy } from '../utils/apiClient';

export function SettingsPage() {
  const {
    isAdmin,
    activeNavSection,
    orgUnits,
    users,
    subjects,
    addOrgUnit,
    updateOrgUnit,
    deleteOrgUnit,
    navigate,
    showToast,
  } = useAppData();

  const [isUnitsExpanded, setIsUnitsExpanded] = useState(false);
  const [unitModalMode, setUnitModalMode] = useState<'add' | 'edit' | null>(null);
  const unitDraftNameRef = useRef<HTMLInputElement>(null);
  const [unitParentName, setUnitParentName] = useState('');
  const [editingUnitOriginal, setEditingUnitOriginal] = useState<string | null>(null);
  const [confirmDeleteUnit, setConfirmDeleteUnit] = useState<string | null>(null);
  const [deletePreview, setDeletePreview] = useState<string[]>([]);
  const [unitHierarchy, setUnitHierarchy] = useState<Array<{ name: string; parentName: string | null }>>([]);
  const [collapsedOrgUnits, setCollapsedOrgUnits] = useState<Set<string> | null>(null);
  const [loadingDeletePreview, setLoadingDeletePreview] = useState(false);
  useEffect(() => { let active = true; apiGetOrgUnitHierarchy().then((items) => { if (active) setUnitHierarchy(items); }).catch(() => {}); return () => { active = false; }; }, [orgUnits]);

  const orderedOrgUnits: Array<{ unit: string; depth: number }> = [];
  const appendChildren = (parentName: string | null, depth: number, visited: Set<string>) => { unitHierarchy.filter((item) => item.parentName === parentName).forEach((item) => { if (visited.has(item.name)) return; visited.add(item.name); orderedOrgUnits.push({ unit: item.name, depth }); appendChildren(item.name, depth + 1, visited); }); };
  appendChildren(null, 0, new Set());
  const effectiveCollapsedOrgUnits = collapsedOrgUnits ?? new Set(unitHierarchy.filter(({ name }) => unitHierarchy.some((item) => item.parentName === name)).map(({ name }) => name));
  const visibleOrgUnits = orderedOrgUnits.filter(({ unit }) => {
    let parentName = unitHierarchy.find((item) => item.name === unit)?.parentName ?? null;
    const seen = new Set<string>();
    while (parentName && !seen.has(parentName)) {
      if (effectiveCollapsedOrgUnits.has(parentName)) return false;
      seen.add(parentName);
      parentName = unitHierarchy.find((item) => item.name === parentName)?.parentName ?? null;
    }
    return true;
  });
  const orgUnitChildren = new Map<string, number>();
  unitHierarchy.forEach(({ parentName }) => {
    if (parentName) orgUnitChildren.set(parentName, (orgUnitChildren.get(parentName) ?? 0) + 1);
  });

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
              className={`w-4 h-4 transition-transform duration-150 ${
                isUnitsExpanded ? 'rotate-180 text-primary' : ''
              }`}
            />
          </span>
        </button>

        <AnimatePresence initial={false}>
          {isUnitsExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="p-4 sm:px-6 border-b border-outline-variant flex items-center justify-between gap-3">
                <p className="font-body text-[12.5px] text-on-surface-variant">
                  Danh sách đơn vị đang được sử dụng trong hệ thống.
                </p>
                <button
                  type="button"
                  onClick={openAddUnitModal}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm đơn vị</span>
                </button>
              </div>

              <div className="max-h-[420px] overflow-auto">
                <table className="w-full min-w-[540px] text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-surface-container-low/40 border-b border-outline-variant">
                    <tr>
                      <th className="px-5 py-3 w-14 font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant whitespace-nowrap">
                        TT
                      </th>
                      <th className="px-4 py-3 font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                        Đơn vị / Phạm vi phụ trách
                      </th>
                      <th className="px-4 py-3 font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant whitespace-nowrap">
                        Đang áp dụng
                      </th>
                      <th className="px-5 py-3 font-label text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant text-right whitespace-nowrap">
                        Thao tác
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    <AnimatePresence initial={false}>
                    {(orderedOrgUnits.length ? visibleOrgUnits : orgUnits.map((unit) => ({ unit, depth: 0 }))).map(({ unit, depth }, idx) => {
                      const hasChildren = (orgUnitChildren.get(unit) ?? 0) > 0;
                      const isCollapsed = effectiveCollapsedOrgUnits.has(unit);
                      const subjectCount = subjects.filter((s) => s.group === unit).length;
                      const userCount = users.filter((u) => userHasScope(u.scope, unit)).length;
                      return (
                        <motion.tr
                          key={unit}
                          layout="position"
                          initial={{ opacity: 0, y: -7 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -5 }}
                          transition={{ opacity: { duration: 0.07 }, y: { duration: 0.09, ease: [0.22, 1, 0.36, 1] }, layout: { duration: 0.1, ease: [0.22, 1, 0.36, 1] } }}
                          tabIndex={hasChildren ? 0 : undefined}
                          aria-expanded={hasChildren ? !isCollapsed : undefined}
                          onClick={hasChildren ? () => setCollapsedOrgUnits((prev) => { const next = new Set(prev ?? effectiveCollapsedOrgUnits); if (next.has(unit)) next.delete(unit); else next.add(unit); return next; }) : undefined}
                          onKeyDown={hasChildren ? (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setCollapsedOrgUnits((prev) => { const next = new Set(prev ?? effectiveCollapsedOrgUnits); if (next.has(unit)) next.delete(unit); else next.add(unit); return next; }); } } : undefined}
                          className={`hover:bg-surface-container-low/40 transition-colors ${hasChildren ? 'cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-[-2px]' : ''}`}
                        >
                          <td className="px-5 py-3.5 font-mono text-[13px] text-on-surface-variant tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="inline-flex items-center font-body text-[13.5px] font-medium text-on-surface" style={{ paddingLeft: depth * 18 }}>
                              {hasChildren ? (
                                <button type="button" aria-hidden="true" tabIndex={-1} aria-label={isCollapsed ? `Mở rộng ${unit}` : `Thu gọn ${unit}`} title={isCollapsed ? 'Mở rộng đơn vị con' : 'Thu gọn đơn vị con'} className="inline-flex items-center justify-center w-8 h-8 mr-1 rounded-md hover:bg-surface-container-high text-on-surface-variant transition-colors">
                                  {isCollapsed ? <FolderPlus className="w-5 h-5" /> : <FolderMinus className="w-5 h-5" />}
                                </button>
                              ) : <span className="inline-block w-6 mr-1" />}
                              {depth > 0 ? <CornerDownRight className="inline-block w-3.5 h-3.5 mr-1 text-on-surface-variant/60 align-[-2px]" aria-hidden="true" /> : null}{unit.split(' / ').pop() ?? unit}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[12.5px] text-on-surface-variant tabular-nums whitespace-nowrap">
                            {subjectCount} quân nhân · {userCount} tài khoản
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-3">
                              <button
                                type="button"
                                onClick={(event) => { event.stopPropagation(); openEditUnitModal(unit); }}
                                className="inline-flex items-center gap-1 font-label text-[12.5px] font-medium text-primary hover:underline whitespace-nowrap"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Sửa</span>
                              </button>
                              <button
                                type="button"
                                onClick={(event) => { event.stopPropagation(); void openDeletePreview(unit); }}
                                className="inline-flex items-center gap-1 font-label text-[12.5px] font-medium text-on-surface-variant hover:text-error transition-colors whitespace-nowrap"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Xóa</span>
                              </button>
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <AnimatePresence>
        {unitModalMode && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.button
              type="button"
              aria-label="Đóng hộp thoại"
              className="absolute inset-0 bg-black/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setUnitModalMode(null)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="unit-modal-title"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 w-full max-w-lg rounded-xl border border-outline-variant bg-surface-container-lowest shadow-xl"
            >
              <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-outline-variant">
                <div>
                  <h3 id="unit-modal-title" className="font-title text-[17px] font-semibold text-on-surface">
                    {unitModalMode === 'add' ? 'Thêm đơn vị / phạm vi phụ trách' : 'Sửa đơn vị / phạm vi phụ trách'}
                  </h3>
                  <p className="mt-1 font-body text-[12.5px] text-on-surface-variant">
                    {unitModalMode === 'add' ? 'Chọn vị trí của đơn vị mới trong cây đơn vị.' : 'Cập nhật tên và vị trí của đơn vị trong cây đơn vị.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setUnitModalMode(null)}
                  aria-label="Đóng"
                  className="p-1.5 rounded-md text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSaveUnit} className="p-5 space-y-4">
                <div>
                  <label htmlFor="settings-unit-name" className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5">
                    Tên đơn vị / phạm vi phụ trách
                  </label>
                  <input
                    id="settings-unit-name"
                    type="text"
                    ref={unitDraftNameRef}
                    defaultValue={unitModalMode === 'edit' ? (editingUnitOriginal ?? '').split(' / ').pop() ?? '' : ''}
                    placeholder="VD: Đại đội 11, Ban Tác chiến, Trung đội Thông tin..."
                    autoFocus
                    required
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-label text-[12.5px] font-medium text-on-surface-variant">Chọn đơn vị cấp trên</span>
                    <span className="text-[11px] text-on-surface-variant">Chọn trực tiếp trên cây</span>
                  </div>
                  <div className="rounded-lg border border-outline-variant bg-surface-container-low/30 p-2 max-h-64 overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => setUnitParentName('')}
                      className={`w-full flex items-center gap-2 rounded-md px-3 py-2 text-left text-[12.5px] transition-colors ${!unitParentName ? 'bg-primary/10 text-primary font-semibold' : 'text-on-surface hover:bg-surface-container-low'}`}
                    >
                      <span className="w-4 text-center">{!unitParentName ? '●' : '○'}</span>
                      Không có đơn vị cấp trên
                    </button>
                    {orderedOrgUnits.map(({ unit, depth }) => {
                      const blocked = getBlockedParentNames(editingUnitOriginal);
                      const disabled = blocked.has(unit);
                      const selected = unitParentName === unit;
                      return (
                        <button
                          key={unit}
                          type="button"
                          disabled={disabled}
                          onClick={() => setUnitParentName(unit)}
                          style={{ paddingLeft: 12 + depth * 18 }}
                          className={`w-full flex items-center gap-2 rounded-md px-3 py-2 text-left text-[12.5px] transition-colors ${selected ? 'bg-primary/10 text-primary font-semibold' : 'text-on-surface hover:bg-surface-container-low'} disabled:opacity-35 disabled:cursor-not-allowed`}
                        >
                          <span className="w-4 text-center">{selected ? '●' : '○'}</span>
                          <span className="inline-flex items-center">{depth > 0 ? <CornerDownRight className="inline-block w-3.5 h-3.5 mr-1 text-on-surface-variant/60 align-[-2px]" aria-hidden="true" /> : null}{unit.split(' / ').pop() ?? unit}</span>
                          {disabled && <span className="ml-auto text-[10px] text-on-surface-variant">Không thể chọn</span>}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[11px] text-on-surface-variant">Cây đơn vị giúp chọn đúng cấp cha/con; không thể đặt đơn vị làm cấp trên của chính nó hoặc đơn vị cấp dưới.</p>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setUnitModalMode(null)}
                    className="px-3.5 py-2 rounded-lg border border-outline-variant text-on-surface-variant font-label text-[13px] font-medium hover:bg-surface-container-low"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-90"
                  >
                    {unitModalMode === 'add' ? <Plus className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                    {unitModalMode === 'add' ? 'Thêm đơn vị' : 'Lưu thay đổi'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Modal
        open={confirmDeleteUnit !== null}
        onClose={() => { setConfirmDeleteUnit(null); setDeletePreview([]); }}
        title="Xác nhận xóa đơn vị"
        subtitle="Thao tác này sẽ xóa đơn vị được chọn cùng toàn bộ đơn vị cấp dưới."
        maxWidthClass="max-w-xl"
        dismissible={!loadingDeletePreview}
        footer={<>
          <button type="button" onClick={() => { setConfirmDeleteUnit(null); setDeletePreview([]); }} className="px-4 py-2 rounded-lg border border-outline-variant text-on-surface font-label text-[13px]">Hủy</button>
          <button type="button" disabled={loadingDeletePreview || deletePreview.length === 0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') e.preventDefault(); }} onClick={(e) => { if (e.detail === 0 || !confirmDeleteUnit) return; handleDelete(confirmDeleteUnit); }} className="px-4 py-2 rounded-lg bg-error text-on-error font-label text-[13px] font-semibold disabled:opacity-50">Xác nhận xóa</button>
        </>}
      >
        {loadingDeletePreview ? <p className="text-sm text-on-surface-variant">Đang tải cây đơn vị...</p> : <>
          <p className="text-sm text-on-surface mb-3">Danh sách đơn vị sẽ bị xóa:</p>
          <ul className="space-y-1 max-h-64 overflow-y-auto">
            {deletePreview.map((item) => {
              const depth = (() => { let count = 0; let current = unitHierarchy.find((entry) => entry.name === item); const seen = new Set<string>(); while (current?.parentName && !seen.has(current.name)) { seen.add(current.name); count += 1; current = unitHierarchy.find((entry) => entry.name === current?.parentName); } return count; })();
              return <li key={item} style={{ paddingLeft: depth * 18 }} className="text-[13px] text-on-surface">{depth ? <CornerDownRight className="inline-block w-3.5 h-3.5 mr-1 text-on-surface-variant/60 align-[-2px]" aria-hidden="true" /> : '• '}{item.split(' / ').pop() ?? item}</li>;
            })}
          </ul>
          <p className="mt-4 rounded-lg bg-error/5 border border-error/20 p-3 text-xs text-on-surface-variant">Hồ sơ thuộc các đơn vị trong nhánh và phạm vi phụ trách của tài khoản cũng sẽ được gỡ. Không thể hoàn tác thao tác này.</p>
        </>}
      </Modal>

      <ThresholdConfigSection defaultExpanded={activeNavSection === 'thresholds'} />
      <BackgroundSettings />
    </Layout>
  );
}
