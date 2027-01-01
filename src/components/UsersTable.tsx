import { CheckCircle2, Pencil, XCircle } from 'lucide-react';
import { Pagination } from './Pagination';
import { useAppData } from '../context/AppDataContext';
import { MAIN_ADMIN_SCOPE } from '../data/initialData';
import type { SystemUser } from '../types/emulation';
import { parseUserScopes } from '../utils/scopeUtils';
import { formatOrgUnitDisplayName, getHiddenSingleTopLevelUnit } from '../utils/orgUnitDisplay';

interface UsersTableProps {
  pageSlice: SystemUser[];
  filteredCount: number;
  safePage: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function UsersTable({
  pageSlice,
  filteredCount,
  safePage,
  totalPages,
  pageSize,
  onPageChange,
}: UsersTableProps) {
  const { isAdmin, isSuperAdmin, currentUser, navigate, toggleUserActive, showToast, orgUnits } =
    useAppData();
  const hiddenTopLevelUnit = getHiddenSingleTopLevelUnit(orgUnits, []);

  const openEditModal = (user: SystemUser) => {
    if (!isAdmin) {
      showToast('Chỉ Quản lý hệ thống mới có quyền chỉnh sửa tài khoản.', 'error');
      return;
    }
    const targetIsMainAdmin = Boolean(
      user.id === 'usr-admin' ||
      user.username.trim().toLowerCase() === 'admin' ||
      user.scope === MAIN_ADMIN_SCOPE
    );
    const isEditingSelf = Boolean(
      (currentUser && user.id === currentUser.id) ||
      (currentUser &&
        user.username.trim().toLowerCase() === currentUser.username.trim().toLowerCase())
    );
    if (targetIsMainAdmin && !isEditingSelf) {
      showToast('Tài khoản Hệ thống chỉ cho phép chính chủ chỉnh sửa.', 'error');
      return;
    }
    const targetIsSuperAdmin = Boolean(user.isSuperAdmin || user.id === 'usr-super-admin');
    if (targetIsSuperAdmin && !isSuperAdmin) {
      showToast('Chỉ Quản lý hệ thống mới có quyền chỉnh sửa tài khoản này.', 'error');
      return;
    }
    navigate('user-form', { subjectId: user.id });
  };

  return (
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
                    u.username.trim().toLowerCase() === currentUser.username.trim().toLowerCase())
                );
                const targetIsMainAdmin = Boolean(
                  u.id === 'usr-admin' ||
                  u.username.trim().toLowerCase() === 'admin' ||
                  u.scope === MAIN_ADMIN_SCOPE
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
                      <span>
                        {u.role === 'Quản lý hệ thống' ? 'Quản lý hệ thống' : 'Người chấm'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-body text-[13px] text-on-surface-variant">
                      {targetIsMainAdmin ? (
                        <span className="font-semibold text-primary">Hệ thống</span>
                      ) : (
                        (() => {
                          const scopes = parseUserScopes(u.scope);
                          if (scopes.length === 0) return u.scope;
                          const displayedScopes = scopes.filter(
                            (scope) =>
                              !scopes.some(
                                (parent) => parent !== scope && scope.startsWith(`${parent} / `)
                              )
                          );

                          return (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {displayedScopes.map((scope) => {
                                const displayPath = formatOrgUnitDisplayName(
                                  scope,
                                  hiddenTopLevelUnit
                                );
                                const path = displayPath
                                  .split(' / ')
                                  .map((part) => part.trim())
                                  .filter(Boolean);
                                const label = path[path.length - 1] ?? scope;
                                return (
                                  <span key={scope} className="group relative inline-flex">
                                    <span
                                      tabIndex={0}
                                      className="inline-flex cursor-help items-center rounded-md bg-surface-container-low px-2 py-1 text-[11.5px] font-medium text-on-surface-variant outline-none transition-colors group-hover:bg-primary/10 group-focus-visible:ring-2 group-focus-visible:ring-primary"
                                    >
                                      {label}
                                    </span>
                                    <span className="pointer-events-none invisible absolute bottom-full left-0 z-50 mb-1 min-w-max rounded-lg border border-outline-variant bg-surface-container-high px-3 py-2 text-xs text-on-surface opacity-0 shadow-xl transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                                      {path.join(' / ')}
                                    </span>
                                  </span>
                                );
                              })}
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
                                  'error'
                                );
                                return;
                              }
                              if (disableDeactivate) {
                                showToast(
                                  'Không thể tự vô hiệu hóa tài khoản đang đăng nhập.',
                                  'error'
                                );
                                return;
                              }
                              toggleUserActive(u.id);
                              showToast(
                                `Đã ${!u.active ? 'kích hoạt' : 'vô hiệu hóa'} tài khoản ${u.username}.`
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
        totalItems={filteredCount}
        pageSize={pageSize}
        onPageChange={onPageChange}
        itemLabel="tài khoản"
      />
    </section>
  );
}
