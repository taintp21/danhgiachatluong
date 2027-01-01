import { useMemo, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Layout } from '../components/Layout';
import { SystemLogFilters } from '../components/systemLog/SystemLogFilters';
import { SystemLogTable } from '../components/systemLog/SystemLogTable';
import { useAppData } from '../context/AppDataContext';
import type { SystemLogCategory } from '../types/emulation';
import {
  normalizeLogAction,
  normalizeLogCategory,
  normalizeLogDetail,
} from '../utils/systemLogUtils';

export function SystemLogPage() {
  const { isAdmin, systemLogs, navigate } = useAppData();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SystemLogCategory>('all');
  const [actorFilter, setActorFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const uniqueActors = useMemo(
    () => Array.from(new Set(systemLogs.map((entry) => entry.actor))),
    [systemLogs],
  );

  const filtered = useMemo(() => {
    const normalizedQuery = query.toLowerCase().trim();
    const newestFirst = [...systemLogs].sort((a, b) => {
      const timeA = Date.parse(a.time);
      const timeB = Date.parse(b.time);
      if (Number.isFinite(timeA) && Number.isFinite(timeB)) return timeB - timeA;
      if (Number.isFinite(timeA)) return -1;
      if (Number.isFinite(timeB)) return 1;
      return 0;
    });

    return newestFirst.filter((entry) => {
      const category = normalizeLogCategory(entry.category);

      if (categoryFilter !== 'all' && category !== categoryFilter) return false;
      if (actorFilter !== 'all' && entry.actor !== actorFilter) return false;
      if (!normalizedQuery) return true;

      return (
        normalizeLogAction(entry.action).toLowerCase().includes(normalizedQuery) ||
        entry.target.toLowerCase().includes(normalizedQuery) ||
        normalizeLogDetail(entry.detail).toLowerCase().includes(normalizedQuery) ||
        entry.actor.toLowerCase().includes(normalizedQuery) ||
        category.toLowerCase().includes(normalizedQuery)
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
      <SystemLogFilters
        query={query}
        setQuery={setQuery}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        actorFilter={actorFilter}
        setActorFilter={setActorFilter}
        uniqueActors={uniqueActors}
        onFilterChange={() => setPage(1)}
      />

      <SystemLogTable
        pageSlice={pageSlice}
        filteredCount={filtered.length}
        safePage={safePage}
        totalPages={totalPages}
        pageSize={pageSize}
        onPageChange={setPage}
      />
    </Layout>
  );
}
