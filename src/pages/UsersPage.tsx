import React, { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { Layout } from '../components/Layout';
import { UsersTable } from '../components/UsersTable';
import { UsersToolbar } from '../components/UsersToolbar';
import { useAppData } from '../context/AppDataContext';
import { SYSTEM_ADMIN_SCOPE } from '../data/initialData';
import { scopesOverlap, userHasScope } from '../utils/scopeUtils';
import { getHiddenSingleTopLevelUnit, getOrgUnitFilterOptions } from '../utils/orgUnitDisplay';

export function UsersPage() {
  const { isAdmin, currentUser, users, orgUnits, navigate, showToast } = useAppData();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [scopeFilter, setScopeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const visibleUsers = useMemo(
    () => (isAdmin ? users : users.filter((user) => scopesOverlap(user.scope, currentUser?.scope))),
    [users, isAdmin, currentUser?.scope]
  );
  const hiddenTopLevelUnit = getHiddenSingleTopLevelUnit(orgUnits, []);
  const scopedOrgUnits = isAdmin
    ? orgUnits
    : orgUnits.filter((unit) => userHasScope(currentUser?.scope, unit));
  const visibleOrgUnits = getOrgUnitFilterOptions(scopedOrgUnits, hiddenTopLevelUnit);
  const activeScopeFilter =
    scopeFilter === 'all' ||
    (isAdmin && scopeFilter === SYSTEM_ADMIN_SCOPE && hiddenTopLevelUnit !== SYSTEM_ADMIN_SCOPE) ||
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
          (statusFilter === 'all' || (statusFilter === 'active' ? u.active : !u.active))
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
    <Layout
      title="Quản lý tài khoản"
      subtitle={
        isAdmin
          ? `${visibleUsers.length} tài khoản`
          : `${visibleUsers.length} tài khoản trong phạm vi phụ trách`
      }
    >
      {!isAdmin && (
        <section
          role="status"
          className="bg-surface-container-low/70 border border-outline-variant rounded-xl px-4 py-3 flex items-center gap-2.5 text-on-surface-variant"
        >
          <Lock className="w-4 h-4 shrink-0 text-primary" />
          <p className="font-body text-[13px]">
            Chế độ chỉ xem: Chỉ tài khoản{' '}
            <span className="font-semibold text-on-surface">Quản lý hệ thống</span> mới có quyền
            thêm, sửa hoặc khóa tài khoản.
          </p>
        </section>
      )}

      <UsersToolbar
        search={search}
        roleFilter={roleFilter}
        activeScopeFilter={activeScopeFilter}
        statusFilter={statusFilter}
        visibleOrgUnits={visibleOrgUnits}
        hiddenTopLevelUnit={hiddenTopLevelUnit}
        isAdmin={isAdmin}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        onRoleFilterChange={(value) => {
          setRoleFilter(value);
          setPage(1);
        }}
        onScopeFilterChange={(value) => {
          setScopeFilter(value);
          setPage(1);
        }}
        onStatusFilterChange={(value) => {
          setStatusFilter(value);
          setPage(1);
        }}
        onCreate={openAddModal}
      />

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
