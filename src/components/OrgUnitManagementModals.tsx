import { AnimatePresence, motion } from 'motion/react';
import { Check, CornerDownRight, Plus, X } from 'lucide-react';
import { Modal } from './Modal';
import type { Dispatch, FormEvent, RefObject, SetStateAction } from 'react';

interface OrgUnitManagementModalsProps {
  unitModalMode: 'add' | 'edit' | null;
  setUnitModalMode: (mode: 'add' | 'edit' | null) => void;
  editingUnitOriginal: string | null;
  unitDraftNameRef: RefObject<HTMLInputElement | null>;
  handleSaveUnit: (event: FormEvent<HTMLFormElement>) => void;
  unitParentName: string;
  setUnitParentName: (value: string) => void;
  orderedOrgUnits: Array<{ unit: string; depth: number }>;
  getBlockedParentNames: (unit: string | null) => Set<string>;
  confirmDeleteUnit: string | null;
  setConfirmDeleteUnit: Dispatch<SetStateAction<string | null>>;
  loadingDeletePreview: boolean;
  deletePreview: string[];
  setDeletePreview: Dispatch<SetStateAction<string[]>>;
  handleDelete: (unit: string) => void;
  unitHierarchy: Array<{ name: string; parentName: string | null }>;
}

export function OrgUnitManagementModals({
  unitModalMode,
  setUnitModalMode,
  editingUnitOriginal,
  unitDraftNameRef,
  handleSaveUnit,
  unitParentName,
  setUnitParentName,
  orderedOrgUnits,
  getBlockedParentNames,
  confirmDeleteUnit,
  setConfirmDeleteUnit,
  loadingDeletePreview,
  deletePreview,
  setDeletePreview,
  handleDelete,
  unitHierarchy,
}: OrgUnitManagementModalsProps) {
  return (
    <>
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
    </>
  );
}
