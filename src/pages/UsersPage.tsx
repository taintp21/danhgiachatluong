import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock, Pencil, UserPlus, XCircle } from 'lucide-react';
import { Layout } from '../components/Layout';
import { Pagination } from '../components/Pagination';
import { useAppData } from '../context/AppDataContext';
import { MAIN_ADMIN_SCOPE, SYSTEM_ADMIN_SCOPE } from '../data/initialData';
import type { SystemUser } from '../types/emulation';
import { scopesOverlap, userHasScope } from '../utils/scopeUtils';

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

  const openEditModal = (user: SystemUser) => {
    if (!isAdmin) {
      showToast('Chỉ Quản lý hệ thống mới có quyền chỉnh sửa tài khoản.', 'error');
      return;
    }
    const targetIsMainAdmin = Boolean(
      user.id === 'usr-admin' ||
        user.username.trim().toLowerCase() === 'admin' ||
        user.scope === MAIN_ADMIN_SCOPE,
    );
    const isEditingSelf = Boolean(
      (currentUser && user.id === currentUser.id) ||
        (currentUser &&
          user.username.trim().toLowerCase() === currentUser.username.trim().toLowerCase()),
    );
    if (targetIsMainAdmin && !isEditingSelf) {
      showToast('Tài khoản Toàn hệ thống chỉ cho phép chính chủ chỉnh sửa.', 'error');
      return;
    }
    const targetIsSuperAdmin = Boolean(user.isSuperAdmin || user.id === 'usr-super-admin');
    if (targetIsSuperAdmin && !isSuperAdmin) {
      showToast(
        'Chỉ Quản lý hệ thống mới có quyền chỉnh sửa tài khoản này.',
        'error',
      );
      return;
    }
    navigate('user-form', { subjectId: user.id });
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

      {/* Users Table */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Tên đăng nhập
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Họ và tên
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Vai trò
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Đơn vị / Phạm vi phụ trách
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant">
                  Trạng thái
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-semibold text-on-surface-variant text-right">
                  Thao tác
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
                    Không tìm thấy tài khoản phù hợp.
                  </td>
                </tr>
              ) : (
                pageSlice.map((u) => {
                  const isSelf = Boolean(
                    (currentUser && u.id === currentUser.id) ||
                      (currentUser &&
                        u.username.trim().toLowerCase() ===
                          currentUser.username.trim().toLowerCase()),
                  );
                  const targetIsMainAdmin = Boolean(
                    u.id === 'usr-admin' ||
                      u.username.trim().toLowerCase() === 'admin' ||
                      u.scope === MAIN_ADMIN_SCOPE,
                  );
                  const targetIsSuperAdmin = Boolean(u.isSuperAdmin || u.id === 'usr-super-admin');
                  const disableEditMainAdmin = targetIsMainAdmin && !isSelf;
                  const disableEditSuperAdmin =
                    disableEditMainAdmin || (targetIsSuperAdmin && !isSuperAdmin);
                  const disableDeactivate = targetIsSuperAdmin || Boolean(isSelf && u.active);

                  return (
                <tr key={u.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="px-4 py-3.5 font-mono text-[13px] text-on-surface whitespace-nowrap">
                    {u.username}
                  </td>
                  <td className="px-4 py-3.5 font-body text-[13.5px] text-on-surface font-medium whitespace-nowrap">
                    {u.name}
                  </td>
                  <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant whitespace-nowrap">
                    <span>{u.role === 'Quản lý hệ thống' ? 'Quản lý hệ thống' : 'Người chấm'}</span>
                  </td>
                  <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant">
                    {u.scope === MAIN_ADMIN_SCOPE ? (
                      <span className="font-semibold text-primary">{MAIN_ADMIN_SCOPE}</span>
                    ) : (
                      (() => {
                        const scopes = orgUnits.filter((unit) => userHasScope(u.scope, unit));
                        if (scopes.length === 0) return u.scope;

                        const topLevelUnits = new Set(
                          orgUnits.map((unit) => unit.split(' / ').map((part) => part.trim()).filter(Boolean)[0]).filter(Boolean),
                        );
                        const hasSingleTopLevelUnit = topLevelUnits.size === 1;

                        type ScopeNode = { name: string; children: Map<string, ScopeNode> };
                        const roots = new Map<string, ScopeNode>();
                        scopes.forEach((scope) => {
                          let level = roots;
                          scope.split(' / ').map((part) => part.trim()).filter(Boolean).forEach((part) => {
                            if (!level.has(part)) level.set(part, { name: part, children: new Map() });
                            level = level.get(part)!.children;
                          });
                        });

                        const renderBranches = (nodes: Map<string, ScopeNode>): React.ReactNode =>
                          Array.from(nodes.values()).map((node) => (
                            <div
                              key={node.name}
                              className="inline-flex min-w-0 flex-col items-start gap-1 rounded-md border border-outline-variant/70 bg-surface-container-low/40 p-1.5"
                            >
                              <span
                                className="font-medium text-[11.5px] leading-4 text-on-surface"
                                title={node.name}
                              >
                                {node.name}
                              </span>
                              {node.children.size > 0 && (
                                <div className="flex flex-wrap items-start gap-1 border-l-2 border-outline-variant pl-1.5">
                                  {renderBranches(node.children)}
                                </div>
                              )}
                            </div>
                          ));

                        const renderRoots = Array.from(roots.values()).map((node) => (
                          <div key={node.name} className="space-y-1.5">
                            {!hasSingleTopLevelUnit && (
                              <div className="font-semibold text-on-surface whitespace-nowrap">{node.name}</div>
                            )}
                            {node.children.size > 0 && (
                              <div className={hasSingleTopLevelUnit ? "flex flex-wrap items-start gap-1.5" : "flex flex-wrap items-start gap-1.5 pl-2"}>
                                {renderBranches(node.children)}
                              </div>
                            )}
                          </div>
                        ));

                        if (hasSingleTopLevelUnit && scopes.length === 1 && !scopes[0].includes(' / ')) {
                          return <span className="font-medium text-on-surface">Toàn đơn vị</span>;
                        }
                        return <div className="space-y-2">{renderRoots}</div>;
                      })()
                    )}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium ${
                        u.active ? 'text-success' : 'text-on-surface-variant'
                      }`}
                    >
                      {u.active ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{u.active ? 'Hoạt động' : 'Đã khóa'}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    {isAdmin ? (
                      <div className="inline-flex items-center justify-end gap-3">
                        <button
                          type="button"
                          disabled={disableEditSuperAdmin}
                          title={
                            disableEditMainAdmin
                              ? 'Tài khoản Toàn hệ thống chỉ cho phép chính chủ chỉnh sửa'
                              : disableEditSuperAdmin
                                ? 'Chỉ tài khoản Quản lý hệ thống mới có quyền sửa'
                                : undefined
                          }
                          onClick={() => openEditModal(u)}
                          className={`inline-flex items-center gap-1 font-label text-[12.5px] font-medium whitespace-nowrap ${
                            disableEditSuperAdmin
                              ? 'text-on-surface-variant/50 cursor-not-allowed'
                              : 'text-primary hover:underline'
                          }`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          disabled={disableDeactivate}
                          title={
                            targetIsSuperAdmin
                              ? 'Không thể vô hiệu hóa tài khoản Quản lý hệ thống'
                              : disableDeactivate
                                ? 'Không thể tự vô hiệu hóa tài khoản đang đăng nhập'
                                : undefined
                          }
                          onClick={() => {
                            if (targetIsSuperAdmin) {
                              showToast(
                                'Không thể vô hiệu hóa tài khoản Quản lý hệ thống.',
                                'error',
                              );
                              return;
                            }
                            if (disableDeactivate) {
                              showToast('Không thể tự vô hiệu hóa tài khoản đang đăng nhập.', 'error');
                              return;
                            }
                            toggleUserActive(u.id);
                            showToast(
                              `Đã ${!u.active ? 'kích hoạt' : 'vô hiệu hóa'} tài khoản ${u.username}.`,
                            );
                          }}
                          className={`font-label text-[12.5px] font-medium ${
                            disableDeactivate
                              ? 'text-on-surface-variant/50 cursor-not-allowed'
                              : u.active
                                ? 'text-error hover:underline'
                                : 'text-primary hover:underline'
                          }`}
                        >
                          {u.active ? 'Vô hiệu hóa' : 'Kích hoạt'}
                        </button>
                      </div>
                    ) : (
                      <span className="font-label text-[12.5px] text-on-surface-variant">
                        Chỉ xem
                      </span>
                    )}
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
          itemLabel="tài khoản"
        />
      </section>
    </Layout>
  );
}
