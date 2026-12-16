import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileEdit, Search } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import type { SubjectRecord } from '../types/emulation';

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

function getSubjectTypeCode(subject: SubjectRecord): string {
  if (subject.subjectCode) return subject.subjectCode;
  if (subject.type === 'Tập thể' || subject.id.startsWith('TT-')) return 'TT';
  if (subject.id.startsWith('HSQ-BS')) return 'HSQ-BS';
  if (subject.id.startsWith('QNCN')) return 'QNCN';
  return 'SQ';
}

interface SubjectSearchBoxProps {
  id?: string;
  placeholder?: string;
  dropdownAlign?: 'left' | 'right';
}

export function SubjectSearchBox({
  id = 'subject-global-search',
  placeholder = 'Tìm đối tượng, mã số, đơn vị...',
  dropdownAlign = 'left',
}: SubjectSearchBoxProps) {
  const {
    selectedMonth,
    selectedMonthShort,
    globalSearch,
    setGlobalSearch,
    subjects,
    scores,
    classifyScore,
    navigate,
  } = useAppData();

  const [open, setOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState<'all' | 'Cá nhân' | 'Tập thể'>('all');
  const containerRef = useRef<HTMLDivElement>(null);

  const monthScoreMap = useMemo(() => {
    const map = new Map<string, (typeof scores)[number]>();
    scores.forEach((sc) => {
      if (sc.period === selectedMonth) {
        map.set(sc.subjectId, sc);
      }
    });
    return map;
  }, [scores, selectedMonth]);

  const matchedSubjects = useMemo(() => {
    const queryTokens = normalizeSearchText(globalSearch)
      .split(/\s+/)
      .filter(Boolean);

    const list = subjects.filter((s) => {
      if (typeFilter !== 'all' && s.type !== typeFilter) return false;
      if (queryTokens.length === 0) return true;

      const entry = monthScoreMap.get(s.id);
      const cls = entry
        ? classifyScore(entry.finalScore, s.type, entry.article14Violation)
        : null;
      const haystack = normalizeSearchText(
        [
          s.name,
          getSubjectTypeCode(s),
          s.militaryCode !== undefined ? s.militaryCode : s.id,
          s.type,
          s.rank,
          s.position,
          s.collectiveLead,
          s.group,
          s.status,
          s.note,
          entry ? entry.status : 'Chưa chấm',
          cls ? cls.label : '',
        ]
          .filter(Boolean)
          .join(' '),
      );

      return queryTokens.every((token) => haystack.includes(token));
    });

    return [...list].sort((a, b) => {
      const aActive = a.status === 'Đang hoạt động' || a.status === 'Mới tiếp nhận' ? 0 : 1;
      const bActive = b.status === 'Đang hoạt động' || b.status === 'Mới tiếp nhận' ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      return a.name.localeCompare(b.name, 'vi');
    });
  }, [subjects, globalSearch, typeFilter, monthScoreMap, classifyScore]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative w-full">
      <Search className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="search"
        id={id}
        value={globalSearch}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setGlobalSearch(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        placeholder={placeholder}
        aria-expanded={open}
        aria-haspopup="listbox"
        autoComplete="off"
        className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-low/60 text-on-surface font-body text-[13.5px] placeholder:text-outline focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
      />

      {open && (
        <div
          className={`absolute ${
            dropdownAlign === 'right' ? 'right-0' : 'left-0'
          } mt-1.5 w-full sm:w-[460px] max-w-[calc(100vw-2rem)] bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl z-40 overflow-hidden`}
        >
          <div className="px-4 py-2.5 bg-surface-container-low/60 border-b border-outline-variant flex flex-wrap items-center justify-between gap-2">
            <span className="font-title text-[12.5px] font-semibold text-on-surface tabular-nums">
              Đối tượng thi đua · {matchedSubjects.length}
            </span>
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-surface-container">
              {(['all', 'Cá nhân', 'Tập thể'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-2.5 py-1 rounded-md font-label text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                    typeFilter === t
                      ? 'bg-surface-container-lowest text-on-surface shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {t === 'all' ? 'Tất cả' : t}
                </button>
              ))}
            </div>
          </div>

          {matchedSubjects.length === 0 ? (
            <div className="px-4 py-8 text-center font-body text-[13px] text-on-surface-variant">
              Không tìm thấy đối tượng nào phù hợp
              {globalSearch.trim() ? ` với "${globalSearch.trim()}"` : ''}.
            </div>
          ) : (
            <ul
              role="listbox"
              aria-label="Danh sách đối tượng thi đua"
              className="max-h-96 overflow-y-auto divide-y divide-outline-variant"
            >
              {matchedSubjects.slice(0, 25).map((s) => {
                const code = getSubjectTypeCode(s);
                const displayId = s.militaryCode !== undefined ? s.militaryCode : s.id;
                const entry = monthScoreMap.get(s.id);
                const cls = entry
                  ? classifyScore(entry.finalScore, s.type, entry.article14Violation)
                  : null;
                const isScoreable =
                  s.status === 'Đang hoạt động' || s.status === 'Mới tiếp nhận';

                const subjectStatusTextCls =
                  s.status === 'Đang hoạt động'
                    ? 'text-success'
                    : s.status === 'Mới tiếp nhận'
                      ? 'text-primary'
                      : s.status === 'Đã chuyển công tác'
                        ? 'text-warning'
                        : 'text-on-surface-variant';

                const clsTextCls = cls
                  ? cls.tone === 'success'
                    ? 'text-success'
                    : cls.tone === 'primary'
                      ? 'text-primary'
                      : cls.tone === 'info'
                        ? 'text-info'
                        : cls.tone === 'warning'
                          ? 'text-warning'
                          : cls.tone === 'neutral'
                            ? 'text-on-surface-variant'
                            : 'text-error'
                  : 'text-on-surface-variant';

                return (
                  <li
                    key={s.id}
                    role="option"
                    aria-selected={false}
                    onClick={() => {
                      setOpen(false);
                      navigate(s.type === 'Tập thể' ? 'subject-detail' : 'personnel-detail', {
                        subjectId: s.id,
                      });
                    }}
                    className="px-4 py-3 hover:bg-surface-container-low/60 cursor-pointer transition-colors flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-title text-[13.5px] font-semibold text-on-surface truncate">
                          {s.name}
                        </span>
                        <span className="font-mono text-[11px] font-medium text-on-surface-variant shrink-0">
                          {code}
                        </span>
                      </div>
                      {displayId && (
                        <span className="font-mono text-[11.5px] text-on-surface-variant tabular-nums shrink-0">
                          {displayId}
                        </span>
                      )}
                    </div>

                    <p className="font-body text-[12px] text-on-surface-variant truncate">
                      {s.type === 'Cá nhân'
                        ? [s.rank, s.position, s.group].filter(Boolean).join(' · ')
                        : [
                                              s.group,
                            s.collectiveLead ? `Phụ trách: ${s.collectiveLead}` : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0 text-[11.5px]">
                        <span className={`font-label font-medium ${subjectStatusTextCls}`}>
                          {s.status}
                        </span>
                        <span className="text-outline-variant" aria-hidden="true">·</span>
                        {entry && cls ? (
                          <>
                            <span className="font-mono font-semibold text-on-surface tabular-nums">
                              {entry.article14Violation
                                ? 'Điều 14'
                                : `${entry.finalScore.toFixed(1)}đ`}
                            </span>
                            <span className="text-outline-variant" aria-hidden="true">·</span>
                            <span className={`font-label font-medium ${clsTextCls}`}>
                              {entry.status === 'Bản nháp' ? `Nháp · ${cls.label}` : cls.label}
                            </span>
                          </>
                        ) : (
                          <span className="font-label text-outline">
                            Chưa chấm T{selectedMonthShort}
                          </span>
                        )}
                      </div>

                      {isScoreable && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpen(false);
                            navigate('scoring', { subjectId: s.id });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-primary hover:text-on-primary hover:border-primary text-primary font-label text-[11.5px] font-medium transition-colors shrink-0 whitespace-nowrap"
                        >
                          <FileEdit className="w-3 h-3" />
                          <span>Chấm điểm</span>
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {matchedSubjects.length > 25 && (
            <div className="px-4 py-2 bg-surface-container-low/60 border-t border-outline-variant font-label text-[11.5px] text-on-surface-variant text-center">
              Đang hiển thị 25 / {matchedSubjects.length} đối tượng — nhập thêm từ khóa để lọc chi tiết
            </div>
          )}
        </div>
      )}
    </div>
  );
}
