import crypto from 'node:crypto';
import { argon2id, argon2Verify } from 'hash-wasm';
import { db } from './database';
import type { SystemUser } from '../src/types/emulation';

/**
 * Băm của một chuỗi ngẫu nhiên không ai biết: dùng khi tài khoản chưa có mật khẩu.
 * Tài khoản đó không đăng nhập được cho đến khi quản trị viên đặt mật khẩu mới.
 */
export async function unusablePasswordHash(): Promise<string> {
  return hashPassword(crypto.randomBytes(32).toString('hex'));
}

/** Hash passwords with Argon2id (v=19), a unique random salt and explicit cost parameters. */
export async function hashPassword(plain: string): Promise<string> {
  return argon2id({
    password: plain,
    salt: crypto.randomBytes(16),
    parallelism: 1,
    iterations: 3,
    memorySize: 65536,
    hashLength: 32,
    outputType: 'encoded',
  });
}

export async function verifyPassword(plain: string, storedHash: string): Promise<boolean> {
  if (!storedHash.startsWith('$argon2id$')) return false;
  try {
    return await argon2Verify({ password: plain, hash: storedHash });
  } catch {
    return false;
  }
}

function getAuthSecret(): string {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.trim()) {
    return process.env.AUTH_SECRET.trim();
  }
  const row = db.prepare('SELECT value_json FROM app_settings WHERE key = ?').get('auth_secret') as
    { value_json: string } | undefined;
  if (row) {
    return JSON.parse(row.value_json) as string;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT OR REPLACE INTO app_settings (key, value_json) VALUES (?, ?)').run(
    'auth_secret',
    JSON.stringify(generated)
  );
  return generated;
}

export interface TokenClaims {
  userId: string;
  username: string;
  roleKey: string;
  sid: string;
  exp: number;
}

export function signToken(user: Pick<SystemUser, 'id' | 'username' | 'roleKey'>): string {
  const claims: TokenClaims = {
    userId: user.id,
    username: user.username,
    roleKey: user.roleKey,
    sid: crypto.randomUUID(),
    exp: Date.now() + 24 * 60 * 60 * 1000,
  };
  db.prepare('DELETE FROM user_sessions WHERE user_id = ?').run(user.id);
  db.prepare('INSERT INTO user_sessions (user_id, session_id, created_at) VALUES (?, ?, ?)').run(
    user.id,
    claims.sid,
    new Date().toISOString()
  );
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(token: string): TokenClaims | null {
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as TokenClaims;
    if (!claims.exp || claims.exp < Date.now() || !claims.sid) return null;
    const active = db
      .prepare('SELECT created_at FROM user_sessions WHERE user_id = ? AND session_id = ?')
      .get(claims.userId, claims.sid) as { created_at: string } | undefined;
    if (!active) return null;
    const sessionCreatedAt = Date.parse(active.created_at);
    if (!Number.isFinite(sessionCreatedAt) || Date.now() - sessionCreatedAt >= 24 * 60 * 60 * 1000)
      return null;
    return claims;
  } catch {
    return null;
  }
}
