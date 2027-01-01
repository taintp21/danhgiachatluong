import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { autoSaveUnscoredSubjectsForMonth, initDatabase } from './db';
import { createApiRouter } from './routes';

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.LOCAL_ONLY === '1' ? '127.0.0.1' : process.env.API_HOST || '0.0.0.0';

function getVietnamDateParts(): Record<string, string> {
  return Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value])
  );
}

function runMonthlyScoreFinalization(): void {
  const parts = getVietnamDateParts();
  // Luôn kiểm tra kỳ đã kết thúc gần nhất khi backend khởi động và định kỳ.
  // Marker trong DB bảo đảm chỉ chốt một lần; nếu máy chủ tắt lúc 00:00,
  // lần khởi động tiếp theo vẫn tự bù mà không phụ thuộc ngày trong tháng.
  const year = Number(parts.year);
  const month = Number(parts.month);
  const previous = new Date(Date.UTC(year, month - 2, 1));
  const period = `${previous.getUTCFullYear()}-${String(previous.getUTCMonth() + 1).padStart(2, '0')}`;
  try {
    const saved = autoSaveUnscoredSubjectsForMonth(period);
    if (saved > 0) console.log(`[API] Automatically saved ${saved} missing scores for ${period}.`);
  } catch (error) {
    console.error(`[API] Monthly score finalization failed for ${period}:`, error);
  }
}

async function startServer(): Promise<void> {
  await initDatabase();
  runMonthlyScoreFinalization();
  // Kiểm tra lại mỗi giờ; lần kiểm tra ngay khi khởi động vẫn được giữ để tự bù nếu cần.
  setInterval(runMonthlyScoreFinalization, 60 * 60 * 1000);

  const app = express();

  // Baseline security headers for production web and Tauri's local API.
  // CSP is configured in Tauri separately; Vite dev uses its own development server.
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    next();
  });

  // CORS cho app Tauri (webview có origin riêng, khác với máy chủ API).
  // Có thể bổ sung origin khác qua biến môi trường CORS_ORIGINS (phân tách bằng dấu phẩy).
  const ALLOWED_ORIGINS = new Set([
    'http://tauri.localhost',
    'https://tauri.localhost',
    'tauri://localhost',
    'http://localhost:3000',
    ...(process.env.CORS_ORIGINS || '')
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean),
  ]);

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && ALLOWED_ORIGINS.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Max-Age', '600');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.use(express.json({ limit: '12mb' }));

  app.use('/api', createApiRouter());

  const distDir = path.resolve(process.cwd(), 'dist');
  if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`[API] Express + SQLite server listening on http://${HOST}:${PORT}`);
  });
}

void startServer().catch((error: unknown) => {
  console.error('[API] Failed to initialize server:', error);
  process.exitCode = 1;
});
