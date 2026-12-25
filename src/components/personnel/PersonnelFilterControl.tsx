import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Filter, X } from 'lucide-react';
import { PERSONNEL_GROUP_CODES } from '../../data/initialData';

interface PersonnelFilterControlProps {
  codeFilter: string;
  setCodeFilter: (value: string) => void;
  groupFilter: string;
  setGroupFilter: (value: string) => void;
  statusFilter: string;
  setStatusFilter: (value: string) => void;
  orgUnits: string[];
  displayUnitPrefix?: string;
}

export function PersonnelFilterControl({
  codeFilter,
  setCodeFilter,
  groupFilter,
  setGroupFilter,
  statusFilter,
  setStatusFilter,
  orgUnits,
  displayUnitPrefix,
}: PersonnelFilterControlProps) {
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [draftCodeFilter, setDraftCodeFilter] = useState(codeFilter);
  const [draftGroupFilter, setDraftGroupFilter] = useState(groupFilter);
  const [draftStatusFilter, setDraftStatusFilter] = useState(statusFilter);

  useEffect(() => {
    if (!filterDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFilterDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filterDrawerOpen]);

  const activeFilterCount = [codeFilter, groupFilter, statusFilter].filter(
    (value) => value !== 'all',
  ).length;

  const openFilterDrawer = () => {
    setDraftCodeFilter(codeFilter);
    setDraftGroupFilter(groupFilter);
    setDraftStatusFilter(statusFilter);
    setFilterDrawerOpen(true);
  };

  const handleApplyFilters = () => {
    setCodeFilter(draftCodeFilter);
    setGroupFilter(draftGroupFilter);
    setStatusFilter(draftStatusFilter);
    setFilterDrawerOpen(false);
  };

  const handleResetDraftFilters = () => {
    setDraftCodeFilter('all');
    setDraftGroupFilter('all');
    setDraftStatusFilter('all');
  };

  return (
    <>
      <button
        type="button"
        onClick={openFilterDrawer}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#475569] bg-[#475569] text-white font-label text-[13px] font-semibold hover:bg-[#334155] hover:border-[#334155] shadow-xs transition-colors whitespace-nowrap"
      >
        <Filter className="w-4 h-4 shrink-0" />
        <span>Lọc</span>
        {activeFilterCount > 0 && (
          <span className="font-mono text-[12px] font-semibold tabular-nums">
            ({activeFilterCount})
          </span>
        )}
      </button>

      <AnimatePresence>
        {filterDrawerOpen && (
          <motion.div
            key="personnel-filter-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed inset-0 z-50 flex justify-end"
            onClick={(event) => {
              if (event.target === event.currentTarget) setFilterDrawerOpen(false);
            }}
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="filter-drawer-title"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-sm h-full bg-surface-container-lowest border-l border-outline-variant shadow-2xl flex flex-col"
            >
              <header className="px-5 py-4 border-b border-outline-variant flex items-start justify-between gap-3 shrink-0">
                <div>
                  <h2 id="filter-drawer-title" className="font-title text-[16px] font-semibold text-on-surface">
                    Bộ lọc quân nhân
                  </h2>
                  <p className="font-body text-[12.5px] text-on-surface-variant mt-0.5">
                    Chọn điều kiện lọc rồi nhấn Lưu để áp dụng
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFilterDrawerOpen(false)}
                  aria-label="Đóng bộ lọc"
                  className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </header>

              <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="person-code-filter"
                    className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                  >
                    Nhóm
                  </label>
                  <select
                    id="person-code-filter"
                    value={draftCodeFilter}
                    onChange={(event) => setDraftCodeFilter(event.target.value)}
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  >
                    <option value="all">Tất cả nhóm</option>
                    {PERSONNEL_GROUP_CODES.map((group) => (
                      <option key={group.code} value={group.code}>
                        {group.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="person-group-filter"
                    className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                  >
                    Đơn vị
                  </label>
                  <select
                    id="person-group-filter"
                    value={draftGroupFilter}
                    onChange={(event) => setDraftGroupFilter(event.target.value)}
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  >
                    <option value="all">Tất cả đơn vị</option>
                    {orgUnits.map((unit) => (
                      <option key={unit} value={unit}>
                        {displayUnitPrefix && unit.startsWith(`${displayUnitPrefix} / `)
                          ? unit.slice(displayUnitPrefix.length + 3)
                          : unit}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="person-status-filter"
                    className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
                  >
                    Trạng thái
                  </label>
                  <select
                    id="person-status-filter"
                    value={draftStatusFilter}
                    onChange={(event) => setDraftStatusFilter(event.target.value)}
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  >
                    <option value="all">Tất cả (bao gồm lưu trữ)</option>
                    <option value="Đang hoạt động">Đang hoạt động</option>
                    <option value="Mới tiếp nhận">Mới tiếp nhận</option>
                    <option value="Đã chuyển công tác">Đã chuyển công tác</option>
                    <option value="Ngừng quản lý">Ngừng quản lý</option>
                  </select>
                </div>
              </div>

              <footer className="px-5 py-4 border-t border-outline-variant bg-surface-container-low/40 flex items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleResetDraftFilters}
                  disabled={
                    draftCodeFilter === 'all' &&
                    draftGroupFilter === 'all' &&
                    draftStatusFilter === 'all'
                  }
                  className="px-3 py-2 rounded-lg font-label text-[13px] font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  Đặt lại mặc định
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setFilterDrawerOpen(false)}
                    className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyFilters}
                    className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all"
                  >
                    Lưu
                  </button>
                </div>
              </footer>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
