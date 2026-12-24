import type { NextFunction, Request, Response } from 'express';
import { readUsers } from '../db';
import { verifyToken, type TokenClaims } from '../auth';

export interface AuthenticatedRequest extends Request {
  auth?: TokenClaims;
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ ok: false, error: 'Chưa đăng nhập hoặc thiếu token.' });
    return;
  }
  const claims = verifyToken(token);
  if (!claims) {
    res.status(401).json({ ok: false, error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' });
    return;
  }
  req.auth = claims;
  next();
}

function hasCriteriaManagementScope(scope: string | undefined): boolean {
  const allowedScopes = new Set(['toàn hệ thống', 'chỉ huy trung đoàn']);
  return String(scope ?? '')
    .split(',')
    .some((part) => allowedScopes.has(part.trim().toLocaleLowerCase('vi')));
}

export function requireCriteriaScope(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const user = readUsers(false).find((item) => item.id === req.auth?.userId);
  if (!user || !hasCriteriaManagementScope(user.scope)) {
    res.status(403).json({
      ok: false,
      error: 'Chỉ tài khoản có phạm vi Toàn hệ thống hoặc Chỉ huy Trung đoàn mới được xem và chỉnh sửa bộ tiêu chí.',
      code: 'CRITERIA_SCOPE_FORBIDDEN',
    });
    return;
  }
  next();
}
