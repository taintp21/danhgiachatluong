import type { SystemLogCategory } from '../../types/emulation';

const CATEGORIES: SystemLogCategory[] = [
  'Chấm điểm',
  'Quân nhân',
  'Tiêu chí',
  'Tài khoản',
  'Ngưỡng điểm',
  'Hệ thống',
];

interface SystemLogFiltersProps {
  query: string;
  setQuery: (value: string) => void;
  categoryFilter: 'all' | SystemLogCategory;
  setCategoryFilter: (value: 'all' | SystemLogCategory) => void;
  actorFilter: string;
  setActorFilter: (value: string) => void;
  uniqueActors: string[];
  onFilterChange: () => void;
}

export function SystemLogFilters({
  query,
  setQuery,
  categoryFilter,
  setCategoryFilter,
  actorFilter,
  setActorFilter,
  uniqueActors,
  onFilterChange,
}: SystemLogFiltersProps) {
  return (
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
          onChange={(event) => {
            setQuery(event.target.value);
            onFilterChange();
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
          onChange={(event) => {
            setCategoryFilter(event.target.value as 'all' | SystemLogCategory);
            onFilterChange();
          }}
          className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        >
          <option value="all">Tất cả danh mục</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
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
          onChange={(event) => {
            setActorFilter(event.target.value);
            onFilterChange();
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
  );
}
