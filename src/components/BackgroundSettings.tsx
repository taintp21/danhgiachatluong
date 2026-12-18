import React, { useEffect, useState } from 'react';
import { ChevronDown, ImagePlus, RotateCcw, Upload } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

const LOGIN_KEY = 'td_login_background';
const DEFAULT_BACKGROUND = '/assets/login-background-single.png';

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
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState<'login' | 'app' | null>(null);
  const [message, setMessage] = useState('');
  const preview = loginBackground || DEFAULT_BACKGROUND;

  useEffect(() => {
    document.documentElement.style.setProperty('--td-login-background', loginBackground ? `url("${loginBackground}")` : `url("${DEFAULT_BACKGROUND}")`);
    document.documentElement.style.setProperty('--td-app-background', 'none');
  }, [loginBackground]);

  const choose = async (file?: File) => {
    if (!file) return;
    setBusy('login');
    setMessage('');
    try {
      const data = await optimizeImage(file);
      localStorage.setItem(LOGIN_KEY, data);
      setLoginBackground(data);
      setMessage('Đã cập nhật ảnh nền. Thay đổi được lưu trên thiết bị này.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể cập nhật ảnh nền.');
    } finally { setBusy(null); }
  };

  const reset = () => {
    try {
      localStorage.removeItem(LOGIN_KEY);
      setLoginBackground('');
      setMessage('Đã khôi phục ảnh nền đăng nhập mặc định.');
    } catch { setMessage('Không thể cập nhật thiết lập nền.'); }
  };

  const item = () => (
    <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div><h3 className="font-label text-[14px] font-semibold text-on-surface">Ảnh nền trang đăng nhập</h3><p className="mt-1 text-[12.5px] text-on-surface-variant">Áp dụng cho màn hình đăng nhập.</p></div>
        <ImagePlus className="w-5 h-5 text-primary shrink-0" />
      </div>
      <div className="h-28 rounded-lg border border-outline-variant bg-surface-container-low bg-cover bg-center" style={{ backgroundImage: `url("${preview}")` }}>
        {!loginBackground && <div className="h-full flex items-end justify-center pb-2 text-[11px] text-white drop-shadow-md">Ảnh nền mặc định</div>}
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary text-[12.5px] font-semibold cursor-pointer hover:opacity-90">
          <Upload className="w-4 h-4" /> {busy === 'login' ? 'Đang xử lý…' : 'Chọn ảnh'}
          <input type="file" accept="image/*" className="sr-only" disabled={busy !== null} onChange={(event) => { void choose(event.target.files?.[0]); event.currentTarget.value = ''; }} />
        </label>
        <button type="button" onClick={reset} disabled={!loginBackground || busy !== null} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant text-on-surface-variant text-[12.5px] font-medium disabled:opacity-40"><RotateCcw className="w-4 h-4" /> Khôi phục mặc định</button>
      </div>
    </div>
  );

  return (
    <section className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
      <button type="button" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded} className={`w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-container-low/60 transition-colors ${expanded ? 'border-b border-outline-variant bg-surface-container-low/40' : ''}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0"><ImagePlus className="w-[18px] h-[18px]" /></div>
          <div className="min-w-0"><h2 className="font-title text-[16px] font-semibold text-on-surface">Ảnh nền giao diện</h2><p className="mt-1 text-[12.5px] text-on-surface-variant">Chỉ tùy chỉnh ảnh nền trang đăng nhập.</p></div>
        </div>
        <span className="inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium text-on-surface-variant shrink-0"><span className="hidden sm:inline">{expanded ? 'Thu gọn' : 'Mở rộng'}</span><ChevronDown className={`w-4 h-4 transition-transform duration-200 ${expanded ? 'rotate-180 text-primary' : ''}`} /></span>
      </button>
      <AnimatePresence initial={false}>
        {expanded && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
          <div className="p-4 sm:p-6 space-y-4">
            <p className="text-[13px] text-on-surface-variant">Ảnh được tối ưu tối đa 1920 px và lưu trên trình duyệt hiện tại.</p>
            <div className="max-w-xl">{item()}</div>
            {message && <p role="status" className="text-[12.5px] text-on-surface-variant">{message}</p>}
          </div>
        </motion.div>}
      </AnimatePresence>
    </section>
  );
}
