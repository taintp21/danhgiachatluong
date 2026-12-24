import React, { useMemo, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Layout } from '../components/Layout';
import { Pagination } from '../components/Pagination';
import { useAppData } from '../context/AppDataContext';
import type { SystemLogCategory } from '../types/emulation';

const CATEGORIES: SystemLogCategory[] = [
  'Chấm điểm',
  'Quân nhân',
  'Tiêu chí',
  'Tài khoản',
  'Ngưỡng & Công thức',
  'Hệ thống',
];

function normalizeLogCategory(category: string): SystemLogCategory {
  if (category === 'Đối tượng') return 'Quân nhân';
  if (category === 'Hồ sơ cá nhân') return 'Tài khoản';
  return category as SystemLogCategory;
}

function normalizeLogAction(action: string): string {
  return action.replace(/đối tượng/gi, 'quân nhân');
}

function normalizeLogDetail(detail: string): string {
  return detail
    .replace(/^\s*Cá nhân(?:\s*[:·–-]\s*|\s+)?/i, '')
    .trim();
}

function getCategoryTextClass(cat: SystemLogCategory): string {
  switch (cat) {
    case 'Chấm điểm':
      return 'text-primary';
    case 'Quân nhân':
      return 'text-info';
    case 'Tiêu chí':
      return 'text-tertiary';
    case 'Tài khoản':
      return 'text-warning';
    case 'Ngưỡng & Công thức':
      return 'text-success';
    case 'Hồ sơ cá nhân':
      return 'text-on-surface';
    case 'Hệ thống':
    default:
      return 'text-on-surface-variant';
  }
}

export function SystemLogPage() {
  const { isAdmin, systemLogs, navigate } = useAppData();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SystemLogCategory>('all');
  const [actorFilter, setActorFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const uniqueActors = useMemo(
    () => Array.from(new Set(systemLogs.map((l) => l.actor))),
    [systemLogs],
  );

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return systemLogs.filter((entry) => {
      if (categoryFilter !== 'all' && normalizeLogCategory(entry.category) !== categoryFilter) {
        return false;
      }
      if (actorFilter !== 'all' && entry.actor !== actorFilter) {
        return false;
      }
      if (!q) return true;
      return (
        normalizeLogAction(entry.action).toLowerCase().includes(q) ||
        entry.target.toLowerCase().includes(q) ||
        normalizeLogDetail(entry.detail).toLowerCase().includes(q) ||
        entry.actor.toLowerCase().includes(q) ||
        normalizeLogCategory(entry.category).toLowerCase().includes(q)
      );
    });
  }, [systemLogs, query, categoryFilter, actorFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageSlice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  if (!isAdmin) {
    return (
      <Layout
        title="Nhật ký hệ thống"
        subtitle="Theo dõi toàn bộ thay đổi hệ thống"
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
              Trang Nhật ký hệ thống chỉ dành riêng cho tài khoản Quản lý hệ thống (Admin).
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 transition-opacity"
          >
            Về trang Tổng quan
          </button>
        </section>
      </Layout>
    );
  }

  return (
    <Layout
      title="Nhật ký hệ thống"
      subtitle="Theo dõi toàn bộ thay đổi trong hệ thống"
    >
      {/* Filters */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
        <div className="lg:col-span-2">
          <label
            htmlFor="syslog-search"
            className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
          >
            Tìm kiếm thay đổi
          </label>
          <input
            type="search"
            id="syslog-search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm thao tác, quân nhân, chi tiết hoặc người thực hiện..."
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="syslog-category"
            className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
          >
            Danh mục
          </label>
          <select
            id="syslog-category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as 'all' | SystemLogCategory);
              setPage(1);
            }}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          >
            <option value="all">Tất cả danh mục</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="syslog-actor"
            className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
          >
            Người thực hiện
          </label>
          <select
            id="syslog-actor"
            value={actorFilter}
            onChange={(e) => {
              setActorFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          >
            <option value="all">Tất cả người thực hiện</option>
            {uniqueActors.map((actor) => (
              <option key={actor} value={actor}>
                {actor}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* System Log Table */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left border-collapse">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Thời gian
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Danh mục
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Thao tác
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Quân nhân tác động
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Chi tiết thay đổi
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Người thực hiện
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {pageSlice.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center font-body text-[14px] text-on-surface-variant"
                  >
                    Không có bản ghi nhật ký hệ thống nào phù hợp.
                  </td>
                </tr>
              ) : (
                pageSlice.map((entry) => (
                  <tr key={entry.id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="px-4 py-3.5 font-mono text-[12.5px] text-outline tabular-nums whitespace-nowrap">
                      {entry.time}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`font-label text-[12.5px] font-semibold ${getCategoryTextClass(normalizeLogCategory(entry.category))}`}
                      >
                        {normalizeLogCategory(entry.category)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-body text-[13.5px] font-medium text-on-surface whitespace-nowrap">
                      {normalizeLogAction(entry.action)}
                    </td>
                    <td className="px-4 py-3.5 font-body text-[13px] text-on-surface">
                      {entry.target}
                    </td>
                    <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant max-w-md min-w-[220px]">
                      {normalizeLogDetail(entry.detail)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-body text-[13px] text-on-surface font-medium">
                        {entry.actor}
                      </p>
                      <p className="font-body text-[11.5px] text-on-surface-variant">
                        {entry.actorRole}
                      </p>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
          itemLabel="nhật ký"
        />
      </section>
    </Layout>
  );
}
