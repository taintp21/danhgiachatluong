import React, { useEffect, useState } from 'react';
import { ImagePlus, RotateCcw, Upload } from 'lucide-react';

const LOGIN_KEY = 'td_login_background';
const APP_KEY = 'td_app_background';

function readBackground(key: string) {
  try { return localStorage.getItem(key) || ''; } catch { return ''; }
}

async function optimizeImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Vui lòng chọn tệp hình ảnh.');
  if (file.size > 12 * 1024 * 1024) throw new Error('Ảnh đầu vào không được vượt quá 12 MB.');
  const source = await new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Không thể đọc ảnh này.')); };
    image.src = url;
  });
  const scale = Math.min(1, 1920 / source.width, 1920 / source.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Trình duyệt không hỗ trợ xử lý ảnh.');
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

export function BackgroundSettings() {
  const [loginBackground, setLoginBackground] = useState(() => readBackground(LOGIN_KEY));
  const [appBackground, setAppBackground] = useState(() => readBackground(APP_KEY));
  const [busy, setBusy] = useState<'login' | 'app' | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    document.documentElement.style.setProperty('--td-login-background', loginBackground ? `url("${loginBackground}")` : 'none');
    document.documentElement.style.setProperty('--td-app-background', appBackground ? `url("${appBackground}")` : 'none');
  }, [loginBackground, appBackground]);

  const choose = async (kind: 'login' | 'app', file?: File) => {
    if (!file) return;
    setBusy(kind);
    setMessage('');
    try {
      const data = await optimizeImage(file);
      const key = kind === 'login' ? LOGIN_KEY : APP_KEY;
      localStorage.setItem(key, data);
      if (kind === 'login') setLoginBackground(data); else setAppBackground(data);
      setMessage('Đã cập nhật ảnh nền. Thay đổi được lưu trên thiết bị này.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể cập nhật ảnh nền.');
    } finally { setBusy(null); }
  };

  const reset = (kind: 'login' | 'app') => {
    const key = kind === 'login' ? LOGIN_KEY : APP_KEY;
    try {
      localStorage.removeItem(key);
      if (kind === 'login') setLoginBackground(''); else setAppBackground('');
      setMessage('Đã khôi phục ảnh nền mặc định.');
    } catch { setMessage('Không thể xóa ảnh nền đã lưu.'); }
  };

  const item = (kind: 'login' | 'app', title: string, description: string, preview: string) => (
    <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div><h3 className="font-label text-[14px] font-semibold text-on-surface">{title}</h3><p className="mt-1 text-[12.5px] text-on-surface-variant">{description}</p></div>
        <ImagePlus className="w-5 h-5 text-primary shrink-0" />
      </div>
      <div className="h-28 rounded-lg border border-outline-variant bg-surface-container-low bg-cover bg-center" style={{ backgroundImage: preview ? `url("${preview}")` : undefined }}>
        {!preview && <div className="h-full flex items-center justify-center text-xs text-on-surface-variant">Đang dùng nền mặc định</div>}
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary text-[12.5px] font-semibold cursor-pointer hover:opacity-90">
          <Upload className="w-4 h-4" /> {busy === kind ? 'Đang xử lý…' : 'Chọn ảnh'}
          <input type="file" accept="image/*" className="sr-only" disabled={busy !== null} onChange={(event) => { void choose(kind, event.target.files?.[0]); event.currentTarget.value = ''; }} />
        </label>
        <button type="button" onClick={() => reset(kind)} disabled={!preview || busy !== null} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant text-on-surface-variant text-[12.5px] font-medium disabled:opacity-40"><RotateCcw className="w-4 h-4" /> Khôi phục mặc định</button>
      </div>
    </div>
  );

  return <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5 sm:p-6 space-y-4">
    <div><h2 className="font-title text-[16px] font-semibold text-on-surface">Ảnh nền giao diện</h2><p className="mt-1 text-[13px] text-on-surface-variant">Tùy chỉnh riêng màn hình trước đăng nhập và không gian làm việc sau đăng nhập. Ảnh được tối ưu tối đa 1920 px và lưu trên trình duyệt hiện tại.</p></div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {item('login', 'Nền trước đăng nhập', 'Áp dụng cho trang đăng nhập.', loginBackground)}
      {item('app', 'Nền sau đăng nhập', 'Áp dụng cho không gian làm việc.', appBackground)}
    </div>
    {message && <p role="status" className="text-[12.5px] text-on-surface-variant">{message}</p>}
  </section>;
}
