import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock, Pencil, UserPlus, XCircle } from 'lucide-react';
import { Layout } from '../components/Layout';
import { Pagination } from '../components/Pagination';
import { useAppData } from '../context/AppDataContext';
import { MAIN_ADMIN_SCOPE, SYSTEM_ADMIN_SCOPE } from '../data/initialData';
import type { SystemUser } from '../types/emulation';
import { parseUserScopes, scopesOverlap, userHasScope } from '../utils/scopeUtils';

export function UsersPage() {
  const {
    isQuản lý hệ thống,
    isSuperQuản lý hệ thống,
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
    () => isQuản lý hệ thống
      ? users
      : users.filter((user) => scopesOverlap(user.scope, currentUser?.scope)),
    [users, isQuản lý hệ thống, currentUser?.scope],
  );
  const visibleOrgUnits = isQuản lý hệ thống
    ? orgUnits
    : parseUserScopes(currentUser?.scope).filter((scope) => orgUnits.includes(scope));
  const activeScopeFilter =
    scopeFilter === 'all' ||
    (isQuản lý hệ thống && scopeFilter === SYSTEM_ADMIN_SCOPE) ||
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
        const aIsMainQuản lý hệ thống = a.id === 'usr-admin' || a.username.toLowerCase() === 'admin';
        const bIsMainQuản lý hệ thống = b.id === 'usr-admin' || b.username.toLowerCase() === 'admin';
        if (aIsMainQuản lý hệ thống !== bIsMainQuản lý hệ thống) return aIsMainQuản lý hệ thống ? -1 : 1;
        return 0;
      });
  }, [visibleUsers, search, roleFilter, activeScopeFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageSlice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openAddModal = () => {
    if (!isQuản lý hệ thống) {
      showToast('Chỉ Quản lý hệ thống mới có quyền tạo tài khoản.', 'error');
      return;
    }
    navigate('user-form');
  };

  const openEditModal = (user: SystemUser) => {
    if (!isQuản lý hệ thống) {
      showToast('Chỉ Quản lý hệ thống mới có quyền chỉnh sửa tài khoản.', 'error');
      return;
    }
    const targetIsMainQuản lý hệ thống = Boolean(
      user.id === 'usr-admin' ||
        user.username.trim().toLowerCase() === 'admin' ||
        user.scope === MAIN_ADMIN_SCOPE,
    );
    const isEditingSelf = Boolean(
      (currentUser && user.id === currentUser.id) ||
        (currentUser &&
          user.username.trim().toLowerCase() === currentUser.username.trim().toLowerCase()),
    );
    if (targetIsMainQuản lý hệ thống && !isEditingSelf) {
      showToast('Tài khoản Toàn hệ thống chỉ cho phép chính chủ chỉnh sửa.', 'error');
      return;
    }
    const targetIsSuperQuản lý hệ thống = Boolean(user.isSuperQuản lý hệ thống || user.id === 'usr-super-admin');
    if (targetIsSuperQuản lý hệ thống && !isSuperQuản lý hệ thống) {
      showToast(
        'Chỉ Quản lý hệ thống mới có quyền chỉnh sửa tài khoản này.',
        'error',
      );
      return;
    }
    navigate('user-form', { subjectId: user.id });
  };

  return (
    <Layout title="Quản lý tài khoản" subtitle={isQuản lý hệ thống ? `${visibleUsers.length} tài khoản` : `${visibleUsers.length} tài khoản trong phạm vi phụ trách`}>
      {!isQuản lý hệ thống && (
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
            {isQuản lý hệ thống && <option value={SYSTEM_ADMIN_SCOPE}>{SYSTEM_ADMIN_SCOPE}</option>}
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

        {isQuản lý hệ thống && (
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
                  const targetIsMainQuản lý hệ thống = Boolean(
                    u.id === 'usr-admin' ||
                      u.username.trim().toLowerCase() === 'admin' ||
                      u.scope === MAIN_ADMIN_SCOPE,
                  );
                  const targetIsSuperQuản lý hệ thống = Boolean(u.isSuperQuản lý hệ thống || u.id === 'usr-super-admin');
                  const disableEditMainQuản lý hệ thống = targetIsMainQuản lý hệ thống && !isSelf;
                  const disableEditSuperQuản lý hệ thống =
                    disableEditMainQuản lý hệ thống || (targetIsSuperQuản lý hệ thống && !isSuperQuản lý hệ thống);
                  const disableDeactivate = targetIsSuperQuản lý hệ thống || Boolean(isSelf && u.active);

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
                        const scopes = parseUserScopes(u.scope);
                        if (scopes.length <= 1) return u.scope;
                        return (
                          <div className="flex flex-wrap gap-1.5">
                            {scopes.map((s) => (
                              <span
                                key={s}
                                className="inline-flex items-center px-2 py-0.5 rounded-md bg-surface-container-low border border-outline-variant/80 text-[12px] text-on-surface"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        );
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
                    {isQuản lý hệ thống ? (
                      <div className="inline-flex items-center justify-end gap-3">
                        <button
                          type="button"
                          disabled={disableEditSuperQuản lý hệ thống}
                          title={
                            disableEditMainQuản lý hệ thống
                              ? 'Tài khoản Toàn hệ thống chỉ cho phép chính chủ chỉnh sửa'
                              : disableEditSuperQuản lý hệ thống
                                ? 'Chỉ tài khoản Quản lý hệ thống mới có quyền sửa'
                                : undefined
                          }
                          onClick={() => openEditModal(u)}
                          className={`inline-flex items-center gap-1 font-label text-[12.5px] font-medium whitespace-nowrap ${
                            disableEditSuperQuản lý hệ thống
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
                            targetIsSuperQuản lý hệ thống
                              ? 'Không thể vô hiệu hóa tài khoản Quản lý hệ thống'
                              : disableDeactivate
                                ? 'Không thể tự vô hiệu hóa tài khoản đang đăng nhập'
                                : undefined
                          }
                          onClick={() => {
                            if (targetIsSuperQuản lý hệ thống) {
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
