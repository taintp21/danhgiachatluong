import { useMemo, useState } from 'react';
import { CheckCheck, History, Lock, Search } from 'lucide-react';
import { AVAILABLE_MONTHS } from '../../data/initialData';
import { getDisplayMilitaryCode, getMainSubjectCode } from '../../utils/subjectUtils';
import type { SubjectRecord } from '../../types/emulation';
import { OrgUnitSelect } from '../OrgUnitSelect';
import { formatOrgUnitDisplayName } from '../../utils/orgUnitDisplay';

interface ScoringSubjectSelectorProps {
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  orgUnits: string[];
  hiddenTopLevelUnit: string | null;
  unitFilter: string;
  setUnitFilter: (unit: string) => void;
  subjectId: string;
  setSubjectId: (id: string) => void;
  unitSubjects: SubjectRecord[];
  unscorableSubjectIds: Set<string>;
  currentSubject?: SubjectRecord;
  scoreStatusMap: Map<string, 'Đã lưu'>;
  recordStatus: string;
  statusTextCls: string;
  onOpenHistory: () => void;
}

export function ScoringSubjectSelector({
  selectedMonth,
  setSelectedMonth,
  orgUnits,
  hiddenTopLevelUnit,
  unitFilter,
  setUnitFilter,
  subjectId,
  setSubjectId,
  unitSubjects,
  unscorableSubjectIds,
  currentSubject,
  scoreStatusMap,
  recordStatus,
  statusTextCls,
  onOpenHistory,
}: ScoringSubjectSelectorProps) {
  const [subjectSearch, setSubjectSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'saved' | 'unsaved' | 'locked'>('all');
  const filteredSubjects = useMemo(() => {
    const query = subjectSearch.trim().toLocaleLowerCase('vi');
    return unitSubjects.filter((subject) => {
      const code = getDisplayMilitaryCode(subject);
      const matchesSearch =
        !query ||
        [subject.name, subject.rank, subject.position, subject.group, code].some((value) =>
          value.toLocaleLowerCase('vi').includes(query)
        );
      const isSaved = scoreStatusMap.get(subject.id) === 'Đã lưu';
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'saved' && isSaved) ||
        (statusFilter === 'unsaved' && !isSaved) ||
        (statusFilter === 'locked' && unscorableSubjectIds.has(subject.id));
      return matchesSearch && matchesStatus;
    });
  }, [unitSubjects, subjectSearch, statusFilter, scoreStatusMap, unscorableSubjectIds]);

  return (
    <section className="@container bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col gap-4 shadow-xs">
      <div className="grid gap-3 @xl:grid-cols-[180px_minmax(0,1fr)]">
        <label
          htmlFor="score-month"
          className="flex flex-col gap-1.5 font-label text-[12px] font-medium text-on-surface-variant"
        >
          Tháng thi đua
          <select
            id="score-month"
            value={selectedMonth}
            onChange={(event) => setSelectedMonth(event.target.value)}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 text-on-surface font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
          >
            {AVAILABLE_MONTHS.map((month) => (
              <option key={month.value} value={month.value}>
                {month.label}
              </option>
            ))}
          </select>
        </label>
        <label
          htmlFor="score-unit-filter"
          className="flex flex-col gap-1.5 font-label text-[12px] font-medium text-on-surface-variant"
        >
          Lọc theo đơn vị
          <OrgUnitSelect
            id="score-unit-filter"
            value={unitFilter}
            onChange={setUnitFilter}
            orgUnits={orgUnits}
            hiddenTopLevelUnit={hiddenTopLevelUnit}
            allOptionLabel="Tất cả đơn vị"
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 text-on-surface font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
          />
        </label>
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="shrink-0 font-label text-[12px] font-semibold text-on-surface-variant">
              Danh sách quân nhân được chấm
            </h2>
            {currentSubject && (
              <span className="min-w-0 truncate font-body text-[12px] font-medium text-primary">
                Đang chọn: {currentSubject.name}
              </span>
            )}
          </div>
          <span className="font-body text-[12px] text-on-surface-variant">
            {filteredSubjects.length}/{unitSubjects.length} quân nhân
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_180px] mb-2.5">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
            <input
              type="search"
              value={subjectSearch}
              onChange={(event) => setSubjectSearch(event.target.value)}
              placeholder="Tìm tên, cấp bậc, chức vụ, mã quân nhân..."
              aria-label="Tìm kiếm quân nhân trong danh sách chấm điểm"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 py-2 pl-9 pr-3 text-[13px] text-on-surface focus:border-primary focus:outline-none"
            />
          </label>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
            aria-label="Lọc trạng thái chấm điểm"
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 px-3 py-2 text-[13px] text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="unsaved">Chưa lưu điểm</option>
            <option value="saved">Đã lưu điểm</option>
            <option value="locked">Không có quyền chấm</option>
          </select>
        </div>
        {unitSubjects.length === 0 ? (
          <div className="rounded-lg border border-dashed border-outline-variant px-3 py-6 text-center font-body text-[13px] text-on-surface-variant">
            Đơn vị này chưa có quân nhân đang được quản lý.
          </div>
        ) : (
          <div
            id="score-subject-list"
            className="grid max-h-64 gap-1 overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-low/40 p-1 sm:grid-cols-2 xl:grid-cols-3"
          >
            {filteredSubjects.length === 0 ? (
              <p className="col-span-full px-3 py-6 text-center text-[13px] text-on-surface-variant">
                Không tìm thấy quân nhân phù hợp với điều kiện tìm kiếm/lọc.
              </p>
            ) : (
              filteredSubjects.map((subject) => {
                const selected = subject.id === subjectId;
                const saved = scoreStatusMap.get(subject.id) === 'Đã lưu';
                const blocked = unscorableSubjectIds.has(subject.id);
                const code = getDisplayMilitaryCode(subject);
                const groupCode = getMainSubjectCode(subject);
                return (
                  <button
                    key={subject.id}
                    id={`score-subject-${subject.id}`}
                    type="button"
                    aria-pressed={selected}
                    disabled={blocked}
                    title={
                      blocked
                        ? 'Quân nhân đã khóa chấm điểm; chỉ tài khoản cấp trên mới được chấm.'
                        : undefined
                    }
                    onClick={() => setSubjectId(selected ? '' : subject.id)}
                    className={`flex min-w-0 items-center justify-between gap-2 rounded-md px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${selected ? 'bg-primary/10 ring-1 ring-primary/30' : blocked ? 'bg-surface-container-low' : 'hover:bg-surface-container'}`}
                  >
                    <span className="min-w-0">
                      <span
                        className={`block truncate font-body text-[13px] font-medium ${selected ? 'text-primary' : 'text-on-surface'}`}
                      >
                        {subject.name}
                      </span>
                      <span className="mt-0.5 block truncate font-body text-[11px] text-on-surface-variant">
                        {[
                          subject.rank,
                          subject.position,
                          formatOrgUnitDisplayName(subject.group, hiddenTopLevelUnit),
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`rounded px-1.5 py-0.5 font-label text-[10px] font-bold ${groupCode === 'SQ' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300' : 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'}`}
                      >
                        {groupCode}
                      </span>
                      {code && (
                        <span className="font-mono text-[10px] text-on-surface-variant">
                          {code}
                        </span>
                      )}
                      {blocked && (
                        <span className="inline-flex items-center gap-1 rounded bg-surface-container px-1.5 py-0.5 text-[10px] font-medium text-on-surface-variant">
                          <Lock className="h-3 w-3" /> Đã khóa
                        </span>
                      )}
                      {saved && <CheckCheck className="h-3.5 w-3.5 text-success" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/60 pt-3">
        <div className="flex items-center gap-2">
          <span className="font-label text-[13px] text-on-surface-variant">Trạng thái hồ sơ:</span>
          <span className={`font-label text-[13px] font-semibold ${statusTextCls}`}>
            {recordStatus}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenHistory}
          className="inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-low/60 px-3.5 py-2 font-label text-[13px] font-medium text-on-surface hover:bg-surface-container transition-colors"
        >
          <History className="h-4 w-4 text-primary" />
          <span>Lịch sử chấm điểm</span>
        </button>
      </div>
    </section>
  );
}
