import type { FormEvent } from 'react';
import { Save } from 'lucide-react';

interface ProfileEditFormProps {
  name: string;
  setName: (value: string) => void;
  currentUsername: string;
  resolvedCurrentScope: string;
  currentUserRoleLabel: string;
  hasChanges: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

export function ProfileEditForm({
  name,
  setName,
  currentUsername,
  resolvedCurrentScope,
  currentUserRoleLabel,
  hasChanges,
  onSubmit,
  onCancel,
}: ProfileEditFormProps) {
  return (
    <section className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6">
      <div className="pb-4 mb-5 border-b border-outline-variant">
        <h2 className="font-title text-[16px] font-semibold text-on-surface">
          Thông tin tài khoản
        </h2>
        <p className="font-body text-[13px] text-on-surface-variant mt-0.5">
          Cập nhật họ tên và ảnh đại diện của tài khoản hiện tại.
        </p>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="profile-page-name"
              className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
            >
              Họ và tên <span className="text-error">*</span>
            </label>
            <input
              id="profile-page-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nhập họ và tên..."
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] text-on-surface py-2 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="profile-page-username"
              className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
            >
              Tên đăng nhập
            </label>
            <input
              id="profile-page-username"
              type="text"
              value={currentUsername}
              readOnly
              disabled
              className="w-full rounded-lg border border-outline-variant bg-surface-container text-on-surface-variant font-mono text-[13px] py-2 px-3.5"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="profile-page-scope"
              className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
            >
              Đơn vị / Phạm vi phụ trách
            </label>
            <input
              id="profile-page-scope"
              type="text"
              value={resolvedCurrentScope}
              readOnly
              disabled
              className="w-full rounded-lg border border-outline-variant bg-surface-container text-on-surface-variant font-body text-[13.5px] py-2 px-3.5"
            />
          </div>
          <div>
            <label
              htmlFor="profile-page-role"
              className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
            >
              Vai trò hệ thống
            </label>
            <input
              id="profile-page-role"
              type="text"
              value={currentUserRoleLabel}
              readOnly
              disabled
              className="w-full rounded-lg border border-outline-variant bg-surface-container text-on-surface-variant font-body text-[13.5px] py-2 px-3.5"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-outline-variant flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13.5px] font-medium hover:bg-surface-container-low transition-colors"
          >
            Quay lại
          </button>
          <button
            type="submit"
            disabled={!hasChanges}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:opacity-90 disabled:opacity-50 disabled:hover:opacity-50 transition-opacity"
          >
            <Save className="w-4 h-4" />
            <span>Lưu hồ sơ</span>
          </button>
        </div>
      </form>
    </section>
  );
}
