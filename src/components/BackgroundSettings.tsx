import React, { useEffect, useState } from 'react';
import { ChevronDown, ImagePlus, Palette, RotateCcw, Upload } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

const LOGIN_KEY = 'td_login_background';
const APP_KEY = 'td_app_background';
const APP_COLOR_KEY = 'td_app_background_color';
const APP_MODE_KEY = 'td_app_background_mode';

function readBackground(key: string) {
  try { return localStorage.getItem(key) || ''; } catch { return ''; }
}

function readAppMode(): 'image' | 'color' {
  try { return localStorage.getItem(APP_MODE_KEY) === 'color' ? 'color' : 'image'; } catch { return 'image'; }
}

function getContrastText(hex: string) {
  const normalized = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return '#0F172A';
  const channels = [0, 2, 4].map((offset) => parseInt(normalized.slice(offset, offset + 2), 16) / 255);
  const luminance = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
  return luminance > 0.179 ? '#0F172A' : '#F8FAFC';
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
  const [appColor, setAppColor] = useState(() => readBackground(APP_COLOR_KEY) || '#F8FAFC');
  const [appMode, setAppMode] = useState<'image' | 'color'>(readAppMode);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState<'login' | 'app' | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    document.documentElement.style.setProperty('--td-login-background', loginBackground ? `url("${loginBackground}")` : 'none');
    document.documentElement.style.setProperty('--td-app-background', appMode === 'image' && appBackground ? `url("${appBackground}")` : 'none');
    document.documentElement.style.setProperty('--td-app-background-color', appMode === 'color' ? appColor : 'var(--color-surface)');
    document.documentElement.style.setProperty('--td-app-background-text', appMode === 'color' ? getContrastText(appColor) : 'var(--color-on-surface)');
  }, [loginBackground, appBackground, appColor, appMode]);

  const choose = async (kind: 'login' | 'app', file?: File) => {
    if (!file) return;
    setBusy(kind);
    setMessage('');
    try {
      const data = await optimizeImage(file);
      const key = kind === 'login' ? LOGIN_KEY : APP_KEY;
      localStorage.setItem(key, data);
      if (kind === 'login') setLoginBackground(data);
      else {
        setAppBackground(data);
        setAppMode('image');
        localStorage.setItem(APP_MODE_KEY, 'image');
      }
      setMessage('Đã cập nhật ảnh nền. Thay đổi được lưu trên thiết bị này.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể cập nhật ảnh nền.');
    } finally { setBusy(null); }
  };

  const reset = (kind: 'login' | 'app') => {
    const key = kind === 'login' ? LOGIN_KEY : APP_KEY;
    try {
      localStorage.removeItem(key);
      if (kind === 'login') setLoginBackground('');
      else {
        setAppBackground('');
        setAppMode('color');
        localStorage.setItem(APP_MODE_KEY, 'color');
      }
      setMessage(kind === 'login' ? 'Đã khôi phục ảnh nền đăng nhập mặc định.' : 'Đã bỏ ảnh nền giao diện.');
    } catch { setMessage('Không thể cập nhật thiết lập nền.'); }
  };

  const updateAppColor = (color: string) => {
    setAppColor(color);
    setAppMode('color');
    try {
      localStorage.setItem(APP_COLOR_KEY, color);
      localStorage.setItem(APP_MODE_KEY, 'color');
      setMessage('Đã cập nhật màu nền giao diện.');
    } catch { setMessage('Không thể lưu màu nền trên thiết bị này.'); }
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

  return (
    <section className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
      <button type="button" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded} className={`w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-container-low/60 transition-colors ${expanded ? 'border-b border-outline-variant bg-surface-container-low/40' : ''}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0"><Palette className="w-[18px] h-[18px]" /></div>
          <div className="min-w-0"><h2 className="font-title text-[16px] font-semibold text-on-surface">Ảnh nền giao diện</h2><p className="mt-1 text-[12.5px] text-on-surface-variant">Tùy chỉnh nền đăng nhập và không gian làm việc sau đăng nhập.</p></div>
        </div>
        <span className="inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium text-on-surface-variant shrink-0"><span className="hidden sm:inline">{expanded ? 'Thu gọn' : 'Mở rộng'}</span><ChevronDown className={`w-4 h-4 transition-transform duration-200 ${expanded ? 'rotate-180 text-primary' : ''}`} /></span>
      </button>
      <AnimatePresence initial={false}>
        {expanded && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
          <div className="p-4 sm:p-6 space-y-4">
            <p className="text-[13px] text-on-surface-variant">Ảnh được tối ưu tối đa 1920 px và lưu trên trình duyệt hiện tại.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {item('login', 'Nền trước đăng nhập', 'Áp dụng cho trang đăng nhập.', loginBackground)}
              <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 space-y-3">
                <div className="flex items-start justify-between gap-3"><div><h3 className="font-label text-[14px] font-semibold text-on-surface">Nền sau đăng nhập</h3><p className="mt-1 text-[12.5px] text-on-surface-variant">Chọn ảnh nền hoặc dùng một màu đơn sắc.</p></div><Palette className="w-5 h-5 text-primary shrink-0" /></div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => { setAppMode('image'); localStorage.setItem(APP_MODE_KEY, 'image'); }} className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold border ${appMode === 'image' ? 'border-primary bg-primary/10 text-primary' : 'border-outline-variant text-on-surface-variant'}`}>Ảnh nền</button>
                  <button type="button" onClick={() => { setAppMode('color'); localStorage.setItem(APP_MODE_KEY, 'color'); }} className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold border ${appMode === 'color' ? 'border-primary bg-primary/10 text-primary' : 'border-outline-variant text-on-surface-variant'}`}>Màu nền</button>
                </div>
                {appMode === 'image' ? <>
                  <div className="h-28 rounded-lg border border-outline-variant bg-surface-container-low bg-cover bg-center" style={{ backgroundImage: appBackground ? `url("${appBackground}")` : undefined }}>{!appBackground && <div className="h-full flex items-center justify-center text-xs text-on-surface-variant">Đang dùng nền mặc định</div>}</div>
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary text-[12.5px] font-semibold cursor-pointer hover:opacity-90"><Upload className="w-4 h-4" /> {busy === 'app' ? 'Đang xử lý…' : 'Chọn ảnh'}<input type="file" accept="image/*" className="sr-only" disabled={busy !== null} onChange={(event) => { void choose('app', event.target.files?.[0]); event.currentTarget.value = ''; }} /></label>
                    <button type="button" onClick={() => reset('app')} disabled={!appBackground || busy !== null} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant text-on-surface-variant text-[12.5px] font-medium disabled:opacity-40"><RotateCcw className="w-4 h-4" /> Bỏ ảnh nền</button>
                  </div>
                </> : <>
                  <div className="h-28 rounded-lg border border-outline-variant flex items-center justify-center" style={{ backgroundColor: appColor, color: getContrastText(appColor) }}><span className="text-sm font-semibold">Xem trước màu nền</span></div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <label className="text-[12.5px] font-medium text-on-surface-variant" htmlFor="app-background-color">Chọn màu nền</label>
                    <input id="app-background-color" type="color" value={appColor} onChange={(event) => updateAppColor(event.target.value)} className="w-12 h-9 rounded-md border border-outline-variant bg-transparent cursor-pointer" />
                    <span className="font-mono text-[12px] text-on-surface-variant">{appColor.toUpperCase()}</span>
                  </div>
                  <p className="text-[12px] text-on-surface-variant">Màu chữ được tự động chọn theo độ sáng của màu nền để đảm bảo tương phản.</p>
                </>}
              </div>
            </div>
            {message && <p role="status" className="text-[12.5px] text-on-surface-variant">{message}</p>}
          </div>
        </motion.div>}
      </AnimatePresence>
    </section>
  );
}
