import { Router } from 'express';
import {
  clearFailedLogins,
  getLoginAttemptStatus,
  readLoginSettingsDb,
  readUsers,
  recordFailedLogin,
  sanitizeUser,
  saveLoginSettingsDb,
} from '../db';
import { signToken, verifyPassword } from '../auth';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';

export function createAuthRouter(): Router {
  const router = Router();

  router.get('/public/login-settings', (_req, res) => {
    res.json({ ok: true, ...readLoginSettingsDb() });
  });

  router.put('/login-settings', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = readUsers(false).find((item) => item.id === req.auth?.userId);
    const isAdmin = Boolean(
      user?.isSuperAdmin || user?.roleKey === 'reviewer' || user?.role === 'Quản lý hệ thống'
    );
    if (!isAdmin) {
      res
        .status(403)
        .json({
          ok: false,
          error: 'Chỉ Quản lý hệ thống mới có quyền thay đổi giao diện đăng nhập.',
        });
      return;
    }
    const payload = (req.body ?? {}) as { background?: unknown };
    const background = String(payload.background ?? '');
    try {
      saveLoginSettingsDb(background);
      res.json({ ok: true, ...readLoginSettingsDb() });
    } catch (error) {
      res
        .status(400)
        .json({
          ok: false,
          error: error instanceof Error ? error.message : 'Không thể lưu giao diện đăng nhập.',
        });
    }
  });

  router.post('/auth/login', async (req, res) => {
    const { username, password, unit } = (req.body ?? {}) as {
      username?: string;
      password?: string;
      unit?: string;
    };

    const cleanUsername = String(username ?? '')
      .trim()
      .toLowerCase();
    const rawPassword = String(password ?? '');

    if (!cleanUsername || !rawPassword) {
      res.status(400).json({ ok: false, error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' });
      return;
    }

    const clientAddress = req.ip || req.socket.remoteAddress || 'unknown';
    const attemptStatus = getLoginAttemptStatus(cleanUsername, clientAddress);
    if (attemptStatus.blocked) {
      res.setHeader('Retry-After', String(attemptStatus.retryAfterSeconds));
      res
        .status(429)
        .json({
          ok: false,
          error: 'Bạn đã đăng nhập sai quá 10 lần. Vui lòng thử lại sau 15 phút.',
          code: 'LOGIN_RATE_LIMITED',
          retryAfterSeconds: attemptStatus.retryAfterSeconds,
        });
      return;
    }

    const users = readUsers(true);
    const matched = users.find((u) => u.username.trim().toLowerCase() === cleanUsername);

    if (!matched) {
      const status = recordFailedLogin(cleanUsername, clientAddress);
      if (status.blocked) {
        res.setHeader('Retry-After', String(status.retryAfterSeconds));
        res
          .status(429)
          .json({
            ok: false,
            error: 'Bạn đã đăng nhập sai quá 10 lần. Vui lòng thử lại sau 15 phút.',
            code: 'LOGIN_RATE_LIMITED',
            retryAfterSeconds: status.retryAfterSeconds,
          });
        return;
      }
      res.status(401).json({ ok: false, error: 'Tên đăng nhập hoặc mật khẩu không chính xác.' });
      return;
    }

    if (!matched.active) {
      res.status(403).json({
        ok: false,
        error: 'Tài khoản này đang bị tạm khóa. Vui lòng liên hệ quản trị viên.',
      });
      return;
    }

    const cleanUnits = String(unit ?? '')
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    const cleanUnit = cleanUnits.join(', ');
    const isAdminAccount = Boolean(
      matched.isSuperAdmin || matched.roleKey === 'reviewer' || matched.role === 'Quản lý hệ thống'
    );

    if (!matched.passwordHash || !(await verifyPassword(rawPassword, matched.passwordHash))) {
      const status = recordFailedLogin(cleanUsername, clientAddress);
      if (status.blocked) {
        res.setHeader('Retry-After', String(status.retryAfterSeconds));
        res
          .status(429)
          .json({
            ok: false,
            error: 'Bạn đã đăng nhập sai quá 10 lần. Vui lòng thử lại sau 15 phút.',
            code: 'LOGIN_RATE_LIMITED',
            retryAfterSeconds: status.retryAfterSeconds,
          });
        return;
      }
      res.status(401).json({ ok: false, error: 'Tên đăng nhập hoặc mật khẩu không chính xác.' });
      return;
    }

    // Chỉ kiểm tra phạm vi đơn vị sau khi xác thực mật khẩu.
    // Tài khoản quản lý hệ thống được bỏ qua hoàn toàn bước chọn/đối chiếu đơn vị.
    if (!isAdminAccount) {
      if (cleanUnits.length === 0) {
        res.status(400).json({ ok: false, error: 'Vui lòng chọn đơn vị.' });
        return;
      }
      const matchedScopes = matched.scope
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      const unauthorizedUnits = cleanUnits.filter(
        (selected) => !matchedScopes.includes(selected.toLowerCase())
      );
      if (unauthorizedUnits.length > 0) {
        res
          .status(401)
          .json({
            ok: false,
            error: `Tài khoản không được phân quyền tại: ${unauthorizedUnits.join(', ')}.`,
          });
        return;
      }
    }

    clearFailedLogins(cleanUsername, clientAddress);
    const token = signToken(matched);
    const { passwordHash: _pw, ...safeUser } = matched;

    res.json({
      ok: true,
      token,
      user: sanitizeUser(safeUser),
    });
  });

  router.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const users = readUsers(false);
    const current = users.find((u) => u.id === req.auth?.userId);
    if (!current || !current.active) {
      res.status(401).json({ ok: false, error: 'Tài khoản không còn hiệu lực.' });
      return;
    }
    res.json({ ok: true, user: sanitizeUser(current) });
  });

  return router;
}
