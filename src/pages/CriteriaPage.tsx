import { useMemo, useState } from 'react';
import { Lock, Plus, RotateCcw, Search } from 'lucide-react';
import { ClassificationReferenceSection } from '../components/ClassificationReferenceSection';
import { CriteriaTable } from '../components/CriteriaTable';
import { Modal } from '../components/Modal';
import { Layout } from '../components/Layout';
import { useAppData } from '../context/AppDataContext';
import { INITIAL_CRITERIA } from '../data/initialData';
import { hasSystemWideScope } from '../utils/scopeUtils';
import type { CriterionCategory } from '../types/emulation';

const CATEGORIES: Array<'all' | CriterionCategory> = [
  'all',
  'Tiêu chí chính',
  'Tiêu chí phụ',
  'Điểm cộng',
  'Điểm trừ',
];

export function CriteriaPage() {
  const { currentUser, criteria, navigate, resetDefaultCriteria, showToast } = useAppData();

  const canManageCriteria = hasSystemWideScope(currentUser?.scope);

  const [activeCat, setActiveCat] = useState<'all' | CriterionCategory>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [isRestoreConfirmOpen, setIsRestoreConfirmOpen] = useState(false);
  const pageSize = 10;

  const isCriteriaModified = useMemo(() => {
    if (criteria.length !== INITIAL_CRITERIA.length) return true;
    return criteria.some((item, idx) => {
      const def = INITIAL_CRITERIA[idx];
      return (
        !def ||
        item.id !== def.id ||
        item.code !== def.code ||
        item.parentCode !== def.parentCode ||
        item.name !== def.name ||
        item.desc !== def.desc ||
        item.cat !== def.cat ||
        item.max !== def.max ||
        item.def !== def.def ||
        item.rangeLabel !== def.rangeLabel ||
        item.levels !== def.levels ||
        item.active !== def.active
      );
    });
  }, [criteria]);

  const summaryStats = useMemo(() => {
    const activeMainSum = criteria
      .filter((c) => c.cat === 'Tiêu chí chính' && c.active)
      .reduce((acc, c) => acc + c.max, 0);
    const mainCount = criteria.filter((c) => c.cat === 'Tiêu chí chính' && c.active).length;
    const bonusSum = criteria
      .filter((c) => c.cat === 'Điểm cộng' && c.active)
      .reduce((acc, c) => acc + c.max, 0);
    const penaltyCount = criteria.filter((c) => c.cat === 'Điểm trừ' && c.active).length;
    const activeCount = criteria.filter((c) => c.active).length;
    return {
      activeMainSum,
      mainCount,
      bonusSum: Math.min(5, bonusSum),
      penaltyCount,
      activeCount,
      totalCount: criteria.length,
    };
  }, [criteria]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return criteria.filter((c) => {
      const matchCat = activeCat === 'all' || c.cat === activeCat;
      const matchQ =
        !q ||
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.desc.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [criteria, activeCat, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageSlice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openAddModal = () => {
    if (!canManageCriteria) {
      showToast(
        'Chỉ tài khoản có phạm vi Toàn hệ thống hoặc Chỉ huy Trung đoàn mới có quyền thêm tiêu chí.',
        'error'
      );
      return;
    }
    navigate('criterion-form');
  };

  if (!canManageCriteria) {
    return (
      <Layout title="Quản lý tiêu chí">
        <section
          role="alert"
          className="max-w-2xl mx-auto bg-surface-container-lowest border border-outline-variant rounded-xl p-6 text-center"
        >
          <Lock className="w-7 h-7 mx-auto mb-3 text-primary" />
          <h2 className="font-title text-[16px] font-semibold text-on-surface">
            Không có quyền truy cập
          </h2>
          <p className="mt-2 font-body text-[13px] text-on-surface-variant">
            Chỉ tài khoản có phạm vi Toàn hệ thống hoặc Chỉ huy Trung đoàn mới được xem và chỉnh sửa
            bộ tiêu chí.
          </p>
        </section>
      </Layout>
    );
  }

  return (
    <Layout
      title="Quản lý tiêu chí"
      subtitle={`${summaryStats.activeCount}/${summaryStats.totalCount} tiêu chí đang hiện`}
    >
      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-on-surface-variant">
            01. Thang điểm chung
          </span>
          <p className="font-display text-[28px] leading-9 font-bold text-primary tabular-nums">
            {summaryStats.activeMainSum} điểm
          </p>
          <span className="font-body text-[12.5px] text-on-surface-variant">
            {summaryStats.mainCount} nhóm nội dung đánh giá (Mục 1–11)
          </span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-on-surface-variant">
            02. Điểm cộng tối đa
          </span>
          <p className="font-display text-[28px] leading-9 font-bold text-success tabular-nums">
            0{summaryStats.bonusSum} điểm
          </p>
          <span className="font-body text-[12.5px] text-on-surface-variant">
            Khen thưởng cấp BQP &amp; sáng kiến toàn quân
          </span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-on-surface-variant">
            03. Điểm trừ vi phạm
          </span>
          <p className="font-display text-[28px] leading-9 font-bold text-warning tabular-nums">
            {summaryStats.penaltyCount} mức
          </p>
          <span className="font-body text-[12.5px] text-on-surface-variant">
            1–2đ, 3–5đ, 5–10đ/lần &amp; vi phạm Điều 14
          </span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-2">
          <span className="font-label text-[12px] font-medium text-on-surface-variant">
            Tiêu chí đang hiện
          </span>
          <p className="font-display text-[28px] leading-9 font-bold text-on-surface tabular-nums">
            {summaryStats.activeCount}/{summaryStats.totalCount}
          </p>
          <span className="font-body text-[12.5px] text-on-surface-variant">
            Đồng bộ trực tiếp với biểu mẫu chấm điểm
          </span>
        </article>
      </section>

      {/* Category Tabs + Search */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
        <div
          className="self-start xl:self-auto inline-flex items-center flex-wrap max-w-full rounded-lg bg-surface-container p-1 gap-1"
          role="tablist"
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setActiveCat(cat);
                setPage(1);
              }}
              className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-md font-label text-[12px] sm:text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeCat === cat
                  ? 'bg-surface-container-lowest text-on-surface shadow-xs font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {cat === 'all' ? 'Tất cả' : cat}
            </button>
          ))}
        </div>

        <div className="relative w-full xl:w-72 shrink-0">
          <Search className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm mã hoặc nội dung tiêu chí..."
            className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>
      </section>

      {canManageCriteria && (
        <div className="flex flex-wrap items-center justify-between gap-3 -mb-2">
          <p className="font-body text-[13px] text-on-surface-variant">
            Hiển thị{' '}
            <span className="font-semibold text-on-surface tabular-nums">{filtered.length}</span>{' '}
            tiêu chí
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!isCriteriaModified}
              onClick={() => setIsRestoreConfirmOpen(true)}
              title={
                isCriteriaModified
                  ? 'Khôi phục bộ tiêu chí mặc định ban đầu'
                  : 'Bộ tiêu chí đang ở trạng thái mặc định'
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low disabled:opacity-45 disabled:hover:bg-surface-container-lowest transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 text-on-surface-variant" />
              <span>Khôi phục gốc</span>
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm tiêu chí mới</span>
            </button>
          </div>
        </div>
      )}

      <CriteriaTable
        pageSlice={pageSlice}
        filteredCount={filtered.length}
        safePage={safePage}
        totalPages={totalPages}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      {/* Evaluation & Classification Reference Table */}
      <ClassificationReferenceSection />

      <Modal
        open={isRestoreConfirmOpen}
        onClose={() => setIsRestoreConfirmOpen(false)}
        title="Xác nhận khôi phục bộ tiêu chí gốc"
        subtitle="Thao tác này sẽ thay thế toàn bộ tiêu chí hiện tại bằng bộ tiêu chí mặc định ban đầu."
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsRestoreConfirmOpen(false)}
              className="px-4 py-2 rounded-lg border border-outline-variant text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => {
                resetDefaultCriteria();
                setIsRestoreConfirmOpen(false);
                showToast('Đã khôi phục bộ tiêu chí gốc (95 điểm + 5 điểm cộng).');
              }}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-90 transition-opacity"
            >
              Xác nhận khôi phục
            </button>
          </>
        }
      >
        <p className="font-body text-[13.5px] leading-relaxed text-on-surface-variant">
          Các thay đổi về tiêu chí, điểm số và trạng thái hiển thị hiện tại sẽ bị ghi đè. Bạn có
          chắc chắn muốn tiếp tục không?
        </p>
      </Modal>
    </Layout>
  );
}
