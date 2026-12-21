import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { initDatabase } from './db';
import { createApiRouter } from './routes';

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.API_HOST || (process.env.LOCAL_ONLY === '1' ? '127.0.0.1' : '0.0.0.0');

async function startServer(): Promise<void> {
  await initDatabase();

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
