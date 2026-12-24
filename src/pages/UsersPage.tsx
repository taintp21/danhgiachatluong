import React, { useMemo, useState } from 'react';
import { Lock, UserPlus } from 'lucide-react';
import { Layout } from '../components/Layout';
import { UsersTable } from '../components/UsersTable';
import { useAppData } from '../context/AppDataContext';
import { MAIN_ADMIN_SCOPE, SYSTEM_ADMIN_SCOPE } from '../data/initialData';
import { parseUserScopes, scopesOverlap, userHasScope } from '../utils/scopeUtils';

export function UsersPage() {
  const {
    isAdmin,
    isSuperAdmin,
    currentUser,
    users,
    orgUnits,
    navigate,
    toggleUserActive,
    showToast,
  } = useAppData();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [scopeFilter, setScopeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const visibleUsers = useMemo(
    () => isAdmin
      ? users
      : users.filter((user) => scopesOverlap(user.scope, currentUser?.scope)),
    [users, isAdmin, currentUser?.scope],
  );
  const visibleOrgUnits = isAdmin
    ? orgUnits
    : orgUnits.filter((unit) => userHasScope(currentUser?.scope, unit));
  const activeScopeFilter =
    scopeFilter === 'all' ||
    (isAdmin && scopeFilter === SYSTEM_ADMIN_SCOPE) ||
    visibleOrgUnits.includes(scopeFilter)
      ? scopeFilter
      : 'all';

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return visibleUsers
      .filter(
        (u) =>
          (!q || u.username.toLowerCase().includes(q) || u.name.toLowerCase().includes(q)) &&
          (roleFilter === 'all' || u.role === roleFilter) &&
          (activeScopeFilter === 'all' ||
            u.scope === activeScopeFilter ||
            userHasScope(u.scope, activeScopeFilter)) &&
          (statusFilter === 'all' || (statusFilter === 'active' ? u.active : !u.active)),
      )
      .sort((a, b) => {
        const aIsMainAdmin = a.id === 'usr-admin' || a.username.toLowerCase() === 'admin';
        const bIsMainAdmin = b.id === 'usr-admin' || b.username.toLowerCase() === 'admin';
        if (aIsMainAdmin !== bIsMainAdmin) return aIsMainAdmin ? -1 : 1;
        return 0;
      });
  }, [visibleUsers, search, roleFilter, activeScopeFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageSlice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openAddModal = () => {
    if (!isAdmin) {
      showToast('Chỉ Quản lý hệ thống mới có quyền tạo tài khoản.', 'error');
      return;
    }
    navigate('user-form');
  };



  return (
    <Layout title="Quản lý tài khoản" subtitle={isAdmin ? `${visibleUsers.length} tài khoản` : `${visibleUsers.length} tài khoản trong phạm vi phụ trách`}>
      {!isAdmin && (
        <section
          role="status"
          className="bg-surface-container-low/70 border border-outline-variant rounded-xl px-4 py-3 flex items-center gap-2.5 text-on-surface-variant"
        >
          <Lock className="w-4 h-4 shrink-0 text-primary" />
          <p className="font-body text-[13px]">
            Chế độ chỉ xem: Chỉ tài khoản <span className="font-semibold text-on-surface">Quản lý hệ thống</span> mới có quyền thêm, sửa hoặc khóa tài khoản.
          </p>
        </section>
      )}

      {/* Toolbar */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3.5">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 flex-1 min-w-0">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm tên đăng nhập hoặc họ tên..."
            className="w-full sm:w-64 rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
          <select
            aria-label="Lọc vai trò"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-auto rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          >
            <option value="all">Tất cả vai trò</option>
            <option value="Người chấm">Người chấm</option>
            <option value="Quản lý hệ thống">Quản lý hệ thống</option>
          </select>
          <select
            aria-label="Lọc đơn vị phụ trách"
            value={activeScopeFilter}
            onChange={(e) => {
              setScopeFilter(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-auto rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          >
            <option value="all">Tất cả đơn vị</option>
            {isAdmin && <option value={SYSTEM_ADMIN_SCOPE}>{SYSTEM_ADMIN_SCOPE}</option>}
            {visibleOrgUnits.map((unit) => (
              <option key={unit} value={unit}>
                {unit}
              </option>
            ))}
          </select>
          <select
            aria-label="Lọc trạng thái"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | 'active' | 'inactive');
              setPage(1);
            }}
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
            onClick={openAddModal}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Tạo tài khoản mới</span>
          </button>
        )}
      </section>

      <UsersTable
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
