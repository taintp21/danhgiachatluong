import React, { useEffect, useState } from 'react';
import { ChevronDown, ImagePlus, RotateCcw, Save, Upload } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { apiSaveLoginSettings, fetchPublicLoginSettings } from '../utils/apiClient';

const DEFAULT_BACKGROUND = '/assets/login-background-single.png';
const DEFAULT_LOGIN_TITLE = 'PHẦN MỀM ĐÁNH GIÁ CHẤT LƯỢNG CÁN BỘ, ĐẢNG VIÊN';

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
  const [background, setBackground] = useState(DEFAULT_BACKGROUND);
  const [savedBackground, setSavedBackground] = useState(DEFAULT_BACKGROUND);
  const [title, setTitle] = useState(DEFAULT_LOGIN_TITLE);
  const [savedTitle, setSavedTitle] = useState(DEFAULT_LOGIN_TITLE);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState('');
  const hasChanges = title.trim() !== savedTitle || background !== savedBackground;

  useEffect(() => {
    let active = true;
    fetchPublicLoginSettings().then((settings) => {
      if (!active) return;
      setTitle(settings.title);
      setSavedTitle(settings.title);
      setBackground(settings.background);
      setSavedBackground(settings.background);
      setLoaded(true);
    }).catch(() => {
      if (active) {
        setLoaded(true);
        setMessage('Không thể tải giao diện đăng nhập đã lưu từ cơ sở dữ liệu.');
      }
    });
    return () => { active = false; };
  }, []);

  const choose = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setMessage('');
    try {
      const data = await optimizeImage(file);
      setBackground(data);
      setMessage('Ảnh đã được đưa vào xem trước. Nhấn Lưu để áp dụng.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể đọc ảnh.');
    } finally { setBusy(false); }
  };

  const reset = () => {
    setBackground(DEFAULT_BACKGROUND);
    setMessage('Đã chọn ảnh mặc định. Nhấn Lưu để xác nhận thay đổi.');
  };

  const save = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setMessage('Vui lòng nhập tiêu đề đăng nhập.');
      return;
    }
    if (Array.from(cleanTitle).length > 120) {
      setMessage('Tiêu đề không được vượt quá 120 ký tự.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const saved = await apiSaveLoginSettings({ title: cleanTitle, background });
      setTitle(saved.title);
      setSavedTitle(saved.title);
      setBackground(saved.background);
      setSavedBackground(saved.background);
      document.documentElement.style.setProperty('--td-login-background', `url("${saved.background}")`);
      setMessage('Đã lưu ảnh nền và tiêu đề vào cơ sở dữ liệu. Giao diện đăng nhập đã được cập nhật trên toàn hệ thống.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể lưu giao diện đăng nhập.');
    } finally { setBusy(false); }
  };

  return (
    <section className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
      <button type="button" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded} className={`w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-container-low/60 transition-colors ${expanded ? 'border-b border-outline-variant bg-surface-container-low/40' : ''}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0"><ImagePlus className="w-[18px] h-[18px]" /></div>
          <div className="min-w-0"><h2 className="font-title text-[16px] font-semibold text-on-surface">Giao diện đăng nhập</h2><p className="mt-1 text-[12.5px] text-on-surface-variant">Tùy chỉnh ảnh nền và tiêu đề trang đăng nhập.</p></div>
        </div>
        <span className="inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium text-on-surface-variant shrink-0"><span className="hidden sm:inline">{expanded ? 'Thu gọn' : 'Mở rộng'}</span><ChevronDown className={`w-4 h-4 transition-transform duration-200 ${expanded ? 'rotate-180 text-primary' : ''}`} /></span>
      </button>
      <AnimatePresence initial={false}>
        {expanded && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
          <div className="p-4 sm:p-6 space-y-4">
            <div className="max-w-3xl rounded-xl border border-outline-variant bg-surface-container-lowest p-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div><h3 className="font-label text-[14px] font-semibold text-on-surface">Ảnh nền trang đăng nhập</h3><p className="mt-1 text-[12.5px] text-on-surface-variant">Ảnh và tiêu đề chỉ được áp dụng sau khi nhấn Lưu.</p></div>
                <ImagePlus className="w-5 h-5 text-primary shrink-0" />
              </div>
              <div className="w-full rounded-lg border border-outline-variant bg-surface-container-low p-2">
                <div className="relative w-full overflow-hidden rounded-md">
                  <img src={background} alt="Xem trước toàn bộ ảnh nền đăng nhập" className="block w-full h-auto object-contain" />
                  <div className="absolute left-1/2 -translate-x-1/2 w-[72%] text-center font-banner font-bold uppercase tracking-wide text-white leading-tight drop-shadow-[0_1px_3px_rgba(60,10,5,0.95)]" style={{ top: '3.2%', fontSize: 'clamp(7px, 1.35vw, 18px)' }}>
                    {title || ' '}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary text-[12.5px] font-semibold cursor-pointer hover:opacity-90">
                  <Upload className="w-4 h-4" /> {busy ? 'Đang xử lý…' : 'Chọn ảnh'}
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy || !loaded} onChange={(event) => { void choose(event.target.files?.[0]); event.currentTarget.value = ''; }} />
                </label>
                <button type="button" onClick={reset} disabled={background === DEFAULT_BACKGROUND || busy || !loaded} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant text-on-surface-variant text-[12.5px] font-medium disabled:opacity-40"><RotateCcw className="w-4 h-4" /> Ảnh mặc định</button>
              </div>
              <div className="border-t border-outline-variant pt-4 space-y-3">
                <label htmlFor="login-title-setting" className="block font-label text-[13px] font-semibold text-on-surface">Tiêu đề trang đăng nhập</label>
                <input id="login-title-setting" type="text" maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} disabled={busy || !loaded} placeholder="Nhập tiêu đề đăng nhập" className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-[13.5px] text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60" />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11.5px] text-on-surface-variant tabular-nums">{title.length}/120 ký tự</span>
                  <button type="button" onClick={() => void save()} disabled={!hasChanges || busy || !loaded} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-[12.5px] font-semibold text-on-primary hover:opacity-90 disabled:opacity-40">
                    {busy ? <><span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" /> Đang lưu…</> : <><Save className="w-4 h-4" /> Lưu</>}
                  </button>
                </div>
              </div>
            </div>
            {message && <p role="status" className="text-[12.5px] text-on-surface-variant">{message}</p>}
          </div>
        </motion.div>}
      </AnimatePresence>
    </section>
  );
}
