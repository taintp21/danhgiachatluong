import { useRef } from 'react';
import type { ChangeEvent } from 'react';
import { Camera, CheckCircle2, ShieldCheck, Trash2, XCircle } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

interface ProfileAvatarCardProps {
  name: string;
  currentUserName: string;
  currentUsername: string;
  currentUserRoleLabel: string;
  resolvedCurrentScope: string;
  isActive: boolean;
  avatarUrl: string;
  onAvatarChange: (value: string) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return (name.trim().slice(0, 2) || 'ND').toUpperCase();
}

export function ProfileAvatarCard({
  name,
  currentUserName,
  currentUsername,
  currentUserRoleLabel,
  resolvedCurrentScope,
  isActive,
  avatarUrl,
  onAvatarChange,
}: ProfileAvatarCardProps) {
  const { showToast } = useAppData();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewInitials = getInitials(name || currentUserName);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP...).', 'error');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      showToast('Dung lượng ảnh tối đa là 2MB. Vui lòng chọn ảnh nhỏ hơn.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onAvatarChange(reader.result);
    };
    reader.onerror = () => showToast('Không thể đọc tệp hình ảnh đã chọn.', 'error');
    reader.readAsDataURL(file);
  };

  return (
    <section className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col items-center text-center gap-4">
      <div className="relative">
        <div className="w-28 h-28 rounded-2xl bg-primary/10 text-primary border border-outline-variant flex items-center justify-center font-title text-[32px] font-bold overflow-hidden">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={name || currentUserName}
              className="w-full h-full object-cover"
            />
          ) : (
            <span>{previewInitials}</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Thay đổi ảnh đại diện"
          aria-label="Thay đổi ảnh đại diện"
          className="absolute -bottom-1.5 -right-1.5 w-9 h-9 rounded-lg bg-primary text-on-primary border-2 border-surface-container-lowest flex items-center justify-center hover:opacity-90 transition-opacity shadow-sm"
        >
          <Camera className="w-4 h-4" />
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="space-y-1 w-full min-w-0">
        <h2 className="font-title text-[18px] font-semibold text-on-surface break-words">
          {name.trim() || currentUserName}
        </h2>
        <p className="font-mono text-[13px] text-on-surface-variant break-all">
          @{currentUsername || 'taikhoan'}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 w-full pt-1">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-low/60 hover:bg-surface-container text-on-surface font-label text-[13px] font-medium transition-colors"
        >
          <Camera className="w-4 h-4" />
          <span>{avatarUrl ? 'Đổi ảnh đại diện' : 'Chọn ảnh đại diện'}</span>
        </button>
        {avatarUrl && (
          <button
            type="button"
            onClick={() => onAvatarChange('')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-error-container/30 text-error font-label text-[13px] font-medium transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>Xóa ảnh</span>
          </button>
        )}
      </div>

      <p className="font-body text-[12px] text-on-surface-variant">
        Hỗ trợ định dạng JPG, PNG, WebP với dung lượng tối đa 2MB.
      </p>

      <div className="w-full pt-4 border-t border-outline-variant flex flex-col gap-3 text-left">
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-[12.5px] text-on-surface-variant">Vai trò</span>
          <span className="inline-flex items-center gap-1.5 font-label text-[12.5px] font-semibold text-primary">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>{currentUserRoleLabel}</span>
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-[12.5px] text-on-surface-variant">Đơn vị</span>
          <span className="font-body text-[13px] font-medium text-on-surface text-right">
            {resolvedCurrentScope || 'Chưa phân công'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-[12.5px] text-on-surface-variant">Trạng thái</span>
          <span
            className={`inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium ${isActive ? 'text-success' : 'text-on-surface-variant'}`}
          >
            {isActive ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <XCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{isActive ? 'Đang hoạt động' : 'Tạm khóa'}</span>
          </span>
        </div>
      </div>
    </section>
  );
}
