import React, { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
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
  const [newUnitName, setNewUnitName] = useState('');
  const [newUnitParent, setNewUnitParent] = useState('');
  const [isAddUnitModalOpen, setIsAddUnitModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [confirmDeleteUnit, setConfirmDeleteUnit] = useState<string | null>(null);
  const [deletePreview, setDeletePreview] = useState<string[]>([]);
  const [unitHierarchy, setUnitHierarchy] = useState<Array<{ name: string; parentName: string | null }>>([]);
  const [loadingDeletePreview, setLoadingDeletePreview] = useState(false);
  useEffect(() => { let active = true; apiGetOrgUnitHierarchy().then((items) => { if (active) setUnitHierarchy(items); }).catch(() => {}); return () => { active = false; }; }, [orgUnits.length]);

  const orderedOrgUnits: Array<{ unit: string; depth: number }> = [];
  const appendChildren = (parentName: string | null, depth: number, visited: Set<string>) => { unitHierarchy.filter((item) => item.parentName === parentName).forEach((item) => { if (visited.has(item.name)) return; visited.add(item.name); orderedOrgUnits.push({ unit: item.name, depth }); appendChildren(item.name, depth + 1, visited); }); };
  appendChildren(null, 0, new Set());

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

  const handleAddUnit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addOrgUnit(newUnitName, newUnitParent || null);
    if (!res.ok) {
      showToast(res.error || 'Không thể thêm đơn vị mới.', 'error');
      return;
    }
    showToast(`Đã thêm "${newUnitName.trim()}" vào danh mục đơn vị.`);
    setNewUnitName('');
    setNewUnitParent('');
    setIsAddUnitModalOpen(false);
    setIsUnitsExpanded(true);
  };

  const startEdit = (unit: string) => {
    setEditingUnit(unit);
    setEditingDraft(unit);
    setConfirmDeleteUnit(null);
  };

  const handleSaveEdit = (prevUnit: string) => {
    const res = updateOrgUnit(prevUnit, editingDraft);
    if (!res.ok) {
      showToast(res.error || 'Không thể cập nhật tên đơn vị.', 'error');
      return;
    }
    showToast(`Đã cập nhật "${prevUnit}" thành "${editingDraft.trim()}".`);
    setEditingUnit(null);
    setEditingDraft('');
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
              className={`w-4 h-4 transition-transform duration-200 ${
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
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="p-4 sm:px-6 border-b border-outline-variant flex items-center justify-between gap-3">
                <p className="font-body text-[12.5px] text-on-surface-variant">
                  Danh sách đơn vị đang được sử dụng trong hệ thống.
                </p>
                <button
                  type="button"
                  onClick={() => { setNewUnitName(''); setNewUnitParent(''); setIsAddUnitModalOpen(true); }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm đơn vị</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left border-collapse">
                  <thead className="bg-surface-container-low/40 border-b border-outline-variant">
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
                    {(orderedOrgUnits.length ? orderedOrgUnits : orgUnits.map((unit) => ({ unit, depth: 0 }))).map(({ unit, depth }, idx) => {
                      const subjectCount = subjects.filter((s) => s.group === unit).length;
                      const userCount = users.filter((u) => userHasScope(u.scope, unit)).length;
                      const isEditing = editingUnit === unit;

                      return (
                        <tr key={unit} className="hover:bg-surface-container-low/40 transition-colors">
                          <td className="px-5 py-3.5 font-mono text-[13px] text-on-surface-variant tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3.5">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editingDraft}
                                onChange={(e) => setEditingDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleSaveEdit(unit);
                                  } else if (e.key === 'Escape') {
                                    setEditingUnit(null);
                                  }
                                }}
                                autoFocus
                                aria-label="Tên đơn vị mới"
                                className="w-full max-w-sm rounded-lg border border-primary bg-surface-container-lowest font-body text-[13.5px] text-on-surface py-1.5 px-3 focus:outline-none focus:ring-2 focus:ring-primary/20"
                              />
                            ) : (
                              <span className="font-body text-[13.5px] font-medium text-on-surface" style={{ paddingLeft: depth * 18 }}>
                                {depth > 0 ? '└ ' : ''}{unit}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[12.5px] text-on-surface-variant tabular-nums whitespace-nowrap">
                            {subjectCount} đối tượng · {userCount} tài khoản
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            {isEditing ? (
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleSaveEdit(unit)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-primary text-on-primary font-label text-[12px] font-semibold hover:opacity-90 transition-opacity"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Lưu</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingUnit(null)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-outline-variant bg-surface-container-lowest text-on-surface-variant font-label text-[12px] font-medium hover:text-on-surface"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Hủy</span>
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center justify-end gap-3">
                                <button
                                  type="button"
                                  onClick={() => startEdit(unit)}
                                  className="inline-flex items-center gap-1 font-label text-[12.5px] font-medium text-primary hover:underline whitespace-nowrap"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span>Sửa</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => { setEditingUnit(null); void openDeletePreview(unit); }}
                                  className="inline-flex items-center gap-1 font-label text-[12.5px] font-medium text-on-surface-variant hover:text-error transition-colors whitespace-nowrap"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Xóa</span>
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <AnimatePresence>
        {isAddUnitModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.button
              type="button"
              aria-label="Đóng hộp thoại"
              className="absolute inset-0 bg-black/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddUnitModalOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-unit-modal-title"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 w-full max-w-md rounded-xl border border-outline-variant bg-surface-container-lowest shadow-xl"
            >
              <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-outline-variant">
                <div>
                  <h3 id="add-unit-modal-title" className="font-title text-[17px] font-semibold text-on-surface">
                    Thêm đơn vị / phạm vi phụ trách
                  </h3>
                  <p className="mt-1 font-body text-[12.5px] text-on-surface-variant">
                    Đơn vị mới sẽ được dùng trong danh sách đối tượng và phạm vi tài khoản.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddUnitModalOpen(false)}
                  aria-label="Đóng"
                  className="p-1.5 rounded-md text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleAddUnit} className="p-5 space-y-4">
                <div>
                  <label htmlFor="settings-new-unit" className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5">
                    Tên đơn vị / phạm vi phụ trách mới
                  </label>
                  <input
                    id="settings-new-unit"
                    type="text"
                    value={newUnitName}
                    onChange={(e) => setNewUnitName(e.target.value)}
                    placeholder="VD: Đại đội 11, Ban Tác chiến, Trung đội Thông tin..."
                    autoFocus
                    required
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="settings-new-unit-parent" className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5">Đơn vị cấp trên</label>
                  <select id="settings-new-unit-parent" value={newUnitParent} onChange={(e) => setNewUnitParent(e.target.value)} className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2.5 px-3.5">
                    <option value="">Không có (đơn vị cấp cao nhất)</option>
                    {orgUnits.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddUnitModalOpen(false)}
                    className="px-3.5 py-2 rounded-lg border border-outline-variant text-on-surface-variant font-label text-[13px] font-medium hover:bg-surface-container-low"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-90"
                  >
                    <Plus className="w-4 h-4" />
                    Thêm đơn vị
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
              return <li key={item} style={{ paddingLeft: depth * 18 }} className="text-[13px] text-on-surface">{depth ? '└ ' : '• '}{item}</li>;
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
