import React, { useMemo, useState } from 'react';
import { ArrowUpDown, CheckCircle2, Clock, Search } from 'lucide-react';
import { Layout } from '../components/Layout';
import { Pagination } from '../components/Pagination';
import { useAppData } from '../context/AppDataContext';

export function SubjectsPage() {
  const { subjects, scores, selectedMonth, selectedMonthLabel, navigate } = useAppData();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortDesc, setSortDesc] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const rows = useMemo(() => {
    const monthScores = scores.filter((s) => s.period === selectedMonth);
    const scoreMap = new Map(monthScores.map((s) => [s.subjectId, s]));

    const active = subjects.filter(
      (s) => s.status === 'Đang hoạt động' || s.status === 'Mới tiếp nhận',
    );

    const enriched = active.map((subj) => {
      const sc = scoreMap.get(subj.id);
      const scoreVal = sc ? sc.finalScore : 0;
      const statusLabel = sc && sc.status === 'Đã lưu' ? 'Đã chấm' : 'Bản nháp';
      const levelLabel = subj.type === 'Cá nhân' ? 'Cá nhân' : 'Tập thể';
      const groupLabel = subj.group;

      return {
        id: subj.id,
        name: subj.name,
        type: subj.type,
        level: levelLabel,
        group: groupLabel,
        score: scoreVal,
        status: statusLabel,
        updated: sc?.updated ?? subj.joined,
      };
    });

    const ranked = [...enriched]
      .sort((a, b) => b.score - a.score)
      .map((item, idx) => ({ ...item, rank: idx + 1 }));

    return ranked;
  }, [subjects, scores, selectedMonth]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return rows
      .filter((s) => {
        const matchQ =
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.group.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q);
        const matchS = statusFilter === 'all' || s.status === statusFilter;
        return matchQ && matchS;
      })
      .sort((a, b) => (sortDesc ? b.score - a.score : a.score - b.score));
  }, [rows, search, statusFilter, sortDesc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageSlice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <Layout title="Danh sách đối tượng thi đua" subtitle={selectedMonthLabel}>
      {/* Search & Filter Toolbar */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end gap-3 flex-1 w-full min-w-0">
          <div className="w-full lg:w-64">
            <label
              htmlFor="subject-search"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Tìm kiếm đối tượng
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                id="subject-search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Tên cá nhân, tổ, đơn vị..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13px] text-on-surface focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>
          </div>

          <div className="w-full lg:w-auto">
            <label
              htmlFor="subject-status-filter"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Trạng thái chấm
            </label>
            <select
              id="subject-status-filter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="Đã chấm">Đã chấm</option>
              <option value="Bản nháp">Bản nháp</option>
            </select>
          </div>
        </div>

        <p className="font-body text-[13px] text-on-surface-variant shrink-0">
          Hiển thị <span className="font-mono font-medium text-on-surface">{filtered.length}</span> đối tượng
        </p>
      </section>

      {/* Subjects Table */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead className="bg-surface-container-low/70 border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                  Đối tượng
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                  Loại đối tượng
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                  Đơn vị / Nhóm
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider text-right">
                  <button
                    type="button"
                    onClick={() => setSortDesc((prev) => !prev)}
                    className="inline-flex items-center gap-1 hover:text-on-surface"
                  >
                    <span>Điểm hiện tại</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                  Trạng thái
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider text-right">
                  Hạng
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                  Cập nhật
                </th>
                <th className="px-4 py-3 font-label text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider text-right">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/70">
              {pageSlice.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center font-body text-[14px] text-on-surface-variant"
                  >
                    Không tìm thấy đối tượng phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                pageSlice.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-surface-container-low/60 transition-colors duration-100"
                  >
                    <td className="px-4 py-3.5 font-body text-[14px] text-on-surface font-medium whitespace-nowrap">
                      {s.name}
                    </td>
                    <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                      {s.level}
                    </td>
                    <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                      {s.group}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[14px] font-semibold text-on-surface text-right tabular-nums whitespace-nowrap">
                      {s.score.toFixed(1)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 font-label text-[12px] font-medium ${
                          s.status === 'Đã chấm'
                            ? 'text-success'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        {s.status === 'Đã chấm' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{s.status}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[14px] text-on-surface text-right tabular-nums whitespace-nowrap">
                      #{s.rank}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[12px] text-on-surface-variant tabular-nums whitespace-nowrap">
                      {s.updated}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              s.type === 'Cá nhân' ? 'personnel-detail' : 'subject-detail',
                              { subjectId: s.id },
                            )
                          }
                          className="font-label text-[12px] font-medium text-primary hover:underline"
                        >
                          Chi tiết
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('scoring', { subjectId: s.id })}
                          className="font-label text-[12px] font-medium text-on-surface hover:text-primary"
                        >
                          Chấm điểm
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('history')}
                          className="font-label text-[12px] font-medium text-on-surface-variant hover:text-on-surface"
                        >
                          Lịch sử
                        </button>
                      </div>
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
          itemLabel="đối tượng"
        />
      </section>
    </Layout>
  );
}
