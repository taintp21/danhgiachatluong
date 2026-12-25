import { UserPlus } from 'lucide-react';
import { SYSTEM_ADMIN_SCOPE } from '../data/initialData';
import { formatOrgUnitFilterLabel } from '../utils/orgUnitDisplay';

interface UsersToolbarProps {
  search: string;
  roleFilter: string;
  activeScopeFilter: string;
  statusFilter: 'all' | 'active' | 'inactive';
  visibleOrgUnits: string[];
  hiddenTopLevelUnit: string | null;
  isAdmin: boolean;
  onSearchChange: (value: string) => void;
  onRoleFilterChange: (value: string) => void;
  onScopeFilterChange: (value: string) => void;
  onStatusFilterChange: (value: 'all' | 'active' | 'inactive') => void;
  onCreate: () => void;
}

export function UsersToolbar({
  search,
  roleFilter,
  activeScopeFilter,
  statusFilter,
  visibleOrgUnits,
  hiddenTopLevelUnit,
  isAdmin,
  onSearchChange,
  onRoleFilterChange,
  onScopeFilterChange,
  onStatusFilterChange,
  onCreate,
}: UsersToolbarProps) {
  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3.5">
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 flex-1 min-w-0">
        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Tìm tên đăng nhập hoặc họ tên..."
          className="w-full sm:w-64 rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
        <select
          aria-label="Lọc vai trò"
          value={roleFilter}
          onChange={(event) => onRoleFilterChange(event.target.value)}
          className="w-full sm:w-auto rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        >
          <option value="all">Tất cả vai trò</option>
          <option value="Người chấm">Người chấm</option>
          <option value="Quản lý hệ thống">Quản lý hệ thống</option>
        </select>
        <select
          aria-label="Lọc đơn vị phụ trách"
          value={activeScopeFilter}
          onChange={(event) => onScopeFilterChange(event.target.value)}
          className="w-full sm:w-auto rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        >
          <option value="all">Tất cả đơn vị</option>
          {isAdmin && hiddenTopLevelUnit !== SYSTEM_ADMIN_SCOPE && !visibleOrgUnits.includes(SYSTEM_ADMIN_SCOPE) && <option value={SYSTEM_ADMIN_SCOPE}>{SYSTEM_ADMIN_SCOPE}</option>}
          {visibleOrgUnits.map((unit) => (
            <option key={unit} value={unit}>{formatOrgUnitFilterLabel(unit, hiddenTopLevelUnit)}</option>
          ))}
        </select>
        <select
          aria-label="Lọc trạng thái"
          value={statusFilter}
          onChange={(event) => onStatusFilterChange(event.target.value as 'all' | 'active' | 'inactive')}
          className="w-full sm:w-auto rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="active">Hoạt động</option>
          <option value="inactive">Đã khóa</option>
        </select>
      </div>

      {isAdmin && (
        <button
          type="button"
          onClick={onCreate}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Tạo tài khoản mới</span>
        </button>
      )}
    </section>
  );
}
