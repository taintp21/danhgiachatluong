import React, { useMemo, useState } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { Layout } from '../components/Layout';
import { Pagination } from '../components/Pagination';
import { getRouteLabel, useAppData } from '../context/AppDataContext';
import { CURRENT_MONTH_VALUE } from '../data/initialData';

export function HistoryPage() {
  const { auditLogs, previousRoute, goBack } = useAppData();

  const currentMonthShort = `${CURRENT_MONTH_VALUE.slice(5, 7)}/${CURRENT_MONTH_VALUE.slice(0, 4)}`;
  const [month, setMonth] = useState('all');
  const [subjectQuery, setSubjectQuery] = useState('');
  const [userFilter, setUserFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const monthOptions = useMemo(() => {
    const values = Array.from(new Set([currentMonthShort, ...auditLogs.map((log) => log.month)]));
    return values.sort((a, b) => {
      const [am, ay] = a.split('/').map(Number);
      const [bm, by] = b.split('/').map(Number);
      return by - ay || bm - am;
    });
  }, [auditLogs, currentMonthShort]);

  const uniqueUsers = useMemo(() => Array.from(new Set(auditLogs.map((l) => l.user))), [auditLogs]);

  const filtered = useMemo(() => {
    const q = subjectQuery.toLowerCase().trim();
    return auditLogs.filter(
      (l) =>
        (month === 'all' || l.month === month) &&
        (!q || l.subjectName.toLowerCase().includes(q)) &&
        (userFilter === 'all' || l.user === userFilter) &&
        (statusFilter === 'all' || l.status === statusFilter)
    );
  }, [auditLogs, month, subjectQuery, userFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageSlice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <Layout
      title="Chấm điểm thi đua / Lịch sử chấm điểm"
      subtitle={`${filtered.length} bản ghi`}
      backAction={
        previousRoute
          ? {
              label: `Quay lại ${getRouteLabel(previousRoute)}`,
              onClick: () => goBack('dashboard'),
            }
          : undefined
      }
    >
      {/* Filters */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div>
          <label
            htmlFor="hist-month"
            className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
          >
            Tháng thi đua
          </label>
          <select
            id="hist-month"
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          >
            <option value="all">Tất cả tháng</option>
            {monthOptions.map((value) => (
              <option key={value} value={value}>
                Tháng {value}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="hist-subject"
            className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
          >
            Quân nhân
          </label>
          <input
            type="search"
            id="hist-subject"
            value={subjectQuery}
            onChange={(e) => {
              setSubjectQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Lọc theo họ và tên..."
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="hist-user"
            className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
          >
            Người thực hiện
          </label>
          <select
            id="hist-user"
            value={userFilter}
            onChange={(e) => {
              setUserFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          >
            <option value="all">Tất cả người dùng</option>
            {uniqueUsers.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="hist-status"
            className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
          >
            Trạng thái
          </label>
          <select
            id="hist-status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="Đã lưu">Đã lưu</option>
            <option value="Đã cập nhật">Đã cập nhật</option>
          </select>
        </div>
      </section>

      {/* Audit Log Table */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left border-collapse">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Thời gian
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Quân nhân
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                  Điểm cũ
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                  Điểm mới
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                  Chênh lệch
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Lý do chỉnh sửa
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Người thực hiện
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Trạng thái
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center font-body text-[14px] text-on-surface-variant"
                  >
                    Không có bản ghi lịch sử nào phù hợp.
                  </td>
                </tr>
              ) : (
                pageSlice.map((l) => {
                  const diff = l.next - l.prev;
                  const diffStr = (diff >= 0 ? '+' : '') + diff.toFixed(1);
                  const diffCls =
                    diff > 0 ? 'text-success' : diff < 0 ? 'text-error' : 'text-outline';
                  const isSaved = l.status === 'Đã lưu';
                  return (
                    <tr key={l.id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="px-4 py-3 font-mono text-[12.5px] text-outline tabular-nums whitespace-nowrap">
                        {l.time}
                      </td>
                      <td className="px-4 py-3 font-body text-[13.5px] text-on-surface font-medium whitespace-nowrap">
                        {l.subjectName}
                      </td>
                      <td className="px-4 py-3 font-mono text-[13.5px] text-on-surface-variant text-right tabular-nums">
                        {l.prev.toFixed(1)}
                      </td>
                      <td className="px-4 py-3 font-mono text-[13.5px] font-semibold text-on-surface text-right tabular-nums">
                        {l.next.toFixed(1)}
                      </td>
                      <td
                        className={`px-4 py-3 font-mono text-[13.5px] font-semibold text-right tabular-nums ${diffCls}`}
                      >
                        {diffStr}
                      </td>
                      <td className="px-4 py-3 font-body text-[13px] text-on-surface max-w-xs min-w-[200px]">
                        {l.reason}
                      </td>
                      <td className="px-4 py-3 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                        {l.user}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium ${
                            isSaved ? 'text-success' : 'text-primary'
                          }`}
                        >
                          {isSaved ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{l.status}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })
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
          itemLabel="bản ghi"
        />
      </section>
    </Layout>
  );
}
