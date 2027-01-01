import crypto from 'node:crypto';
import { db } from './database';
import { hashPassword, unusablePasswordHash } from './auth';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_CRITERIA,
  INITIAL_NOTIFICATIONS,
  INITIAL_SCORES,
  INITIAL_SUBJECTS,
  INITIAL_SYSTEM_LOGS,
  INITIAL_THRESHOLD_AUDITS,
  INITIAL_THRESHOLDS,
  INITIAL_USERS,
  ORG_UNITS,
} from '../src/data/initialData';
import type {
  AuditLogEntry,
  CriterionItem,
  NotificationItem,
  ScoreEntry,
  SubjectRecord,
  SystemLogEntry,
  SystemUser,
  ThresholdAuditEntry,
  ThresholdConfig,
} from '../src/types/emulation';

export { db } from './database';
export { verifyPassword, signToken, verifyToken } from './auth';
export type { TokenClaims } from './auth';

export interface BackendStatePayload {
  subjects: SubjectRecord[];
  scores: ScoreEntry[];
  auditLogs: AuditLogEntry[];
  criteria: CriterionItem[];
  users: SystemUser[];
  orgUnits: string[];
  thresholds: ThresholdConfig;
  thresholdAudits: ThresholdAuditEntry[];
  notifications: NotificationItem[];
  systemLogs: SystemLogEntry[];
}

export interface LoginAttemptStatus {
  blocked: boolean;
  retryAfterSeconds: number;
}

export function getLoginAttemptStatus(username: string, address: string): LoginAttemptStatus {
  const now = Date.now();
  const key = crypto
    .createHash('sha256')
    .update(`${username.toLowerCase()}|${address}`)
    .digest('hex');
  const row = db
    .prepare('SELECT window_started_at, attempts FROM login_attempts WHERE attempt_key = ?')
    .get(key) as { window_started_at: number; attempts: number } | undefined;
  if (!row || now - row.window_started_at >= 15 * 60 * 1000) {
    if (row) db.prepare('DELETE FROM login_attempts WHERE attempt_key = ?').run(key);
    return { blocked: false, retryAfterSeconds: 0 };
  }
  return row.attempts >= 10
    ? {
        blocked: true,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((15 * 60 * 1000 - (now - row.window_started_at)) / 1000)
        ),
      }
    : { blocked: false, retryAfterSeconds: 0 };
}

export function recordFailedLogin(username: string, address: string): LoginAttemptStatus {
  const now = Date.now();
  const key = crypto
    .createHash('sha256')
    .update(`${username.toLowerCase()}|${address}`)
    .digest('hex');
  db.prepare('DELETE FROM login_attempts WHERE window_started_at <= ?').run(now - 15 * 60 * 1000);
  db.prepare(
    `INSERT INTO login_attempts (attempt_key, window_started_at, attempts)
    VALUES (?, ?, 1)
    ON CONFLICT(attempt_key) DO UPDATE SET
      attempts = CASE WHEN ? - window_started_at >= 900000 THEN 1 ELSE attempts + 1 END,
      window_started_at = CASE WHEN ? - window_started_at >= 900000 THEN ? ELSE window_started_at END`
  ).run(key, now, now, now, now);
  return getLoginAttemptStatus(username, address);
}

export function clearFailedLogins(username: string, address: string): void {
  const key = crypto
    .createHash('sha256')
    .update(`${username.toLowerCase()}|${address}`)
    .digest('hex');
  db.prepare('DELETE FROM login_attempts WHERE attempt_key = ?').run(key);
}

export async function initDatabase(): Promise<void> {
  db.exec(`
    CREATE TABLE IF NOT EXISTS org_units (
      name TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 0,
      version INTEGER NOT NULL DEFAULT 1,
      parent_name TEXT
    );

    CREATE TABLE IF NOT EXISTS user_sessions (
      user_id TEXT PRIMARY KEY, session_id TEXT NOT NULL, created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS login_attempts (
      attempt_key TEXT PRIMARY KEY,
      window_started_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_login_attempts_window ON login_attempts(window_started_at);

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      role_key TEXT NOT NULL,
      scope TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      is_super_admin INTEGER NOT NULL DEFAULT 0,
      avatar_url TEXT,
      password_hash TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id TEXT PRIMARY KEY,
      subject_code TEXT,
      military_code TEXT,
      type TEXT NOT NULL,
      name TEXT NOT NULL,
      rank TEXT NOT NULL,
      org_level TEXT NOT NULL,
      position TEXT NOT NULL,
      group_name TEXT NOT NULL,
      joined TEXT NOT NULL,
      status TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      scoring_locked INTEGER NOT NULL DEFAULT 0,
      manual_scorer_ids_json TEXT NOT NULL DEFAULT '[]',
      changes_json TEXT NOT NULL DEFAULT '[]',
      version INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS criteria (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      parent_code TEXT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      cat TEXT NOT NULL,
      max_score REAL NOT NULL,
      def_score REAL NOT NULL,
      range_label TEXT,
      levels TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      version INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS scores (
      subject_id TEXT NOT NULL,
      period TEXT NOT NULL,
      criteria_json TEXT NOT NULL,
      self_criteria_json TEXT,
      criterion_notes_json TEXT,
      article14_violation INTEGER NOT NULL DEFAULT 0,
      article14_items_json TEXT,
      events_json TEXT NOT NULL DEFAULT '[]',
      manual_adjust REAL NOT NULL DEFAULT 0,
      reason TEXT NOT NULL DEFAULT '',
      final_score REAL NOT NULL DEFAULT 0,
      manual_score INTEGER NOT NULL DEFAULT 0,
      manual_note TEXT NOT NULL DEFAULT '',
      finalized INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL,
      updated TEXT NOT NULL,
      updated_by TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (subject_id, period)
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      time TEXT NOT NULL,
      month TEXT NOT NULL,
      subject_id TEXT NOT NULL,
      subject_name TEXT NOT NULL,
      prev REAL NOT NULL,
      next REAL NOT NULL,
      reason TEXT NOT NULL,
      user_name TEXT NOT NULL,
      status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS threshold_audits (
      id TEXT PRIMARY KEY,
      time TEXT NOT NULL,
      target TEXT NOT NULL,
      thresholds TEXT NOT NULL,
      change_details_json TEXT,
      user_name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      message TEXT NOT NULL,
      time TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS system_logs (
      id TEXT PRIMARY KEY,
      time TEXT NOT NULL,
      category TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL,
      detail TEXT NOT NULL,
      actor TEXT NOT NULL,
      actor_role TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS idempotency_requests (
      request_id TEXT PRIMARY KEY,
      response_version INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS demo_score_batches (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      created_by TEXT NOT NULL,
      period_start TEXT NOT NULL,
      period_end TEXT NOT NULL,
      subject_count INTEGER NOT NULL DEFAULT 0,
      score_count INTEGER NOT NULL DEFAULT 0
    );
  `);

  // Additive migrations: optimistic versions for mutable resources and single active session per account.
  const ensureColumn = (table: string, column: string) => {
    const columns = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
    if (!columns.some((item) => item.name === column))
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} INTEGER NOT NULL DEFAULT 1`);
  };
  ensureColumn('subjects', 'version');
  const subjectColumns = db.prepare('PRAGMA table_info(subjects)').all() as Array<{ name: string }>;
  if (!subjectColumns.some((column) => column.name === 'scoring_locked'))
    db.exec('ALTER TABLE subjects ADD COLUMN scoring_locked INTEGER NOT NULL DEFAULT 0');
  if (!subjectColumns.some((column) => column.name === 'manual_scorer_ids_json'))
    db.exec("ALTER TABLE subjects ADD COLUMN manual_scorer_ids_json TEXT NOT NULL DEFAULT '[]'");
  const scoreManualColumns = db.prepare('PRAGMA table_info(scores)').all() as Array<{
    name: string;
  }>;
  if (!scoreManualColumns.some((column) => column.name === 'manual_score'))
    db.exec('ALTER TABLE scores ADD COLUMN manual_score INTEGER NOT NULL DEFAULT 0');
  if (!scoreManualColumns.some((column) => column.name === 'manual_note'))
    db.exec("ALTER TABLE scores ADD COLUMN manual_note TEXT NOT NULL DEFAULT ''");
  ensureColumn('scores', 'finalized');
  ensureColumn('criteria', 'version');
  ensureColumn('users', 'version');
  ensureColumn('org_units', 'version');
  const orgUnitColumns = db.prepare('PRAGMA table_info(org_units)').all() as Array<{
    name: string;
  }>;
  if (!orgUnitColumns.some((column) => column.name === 'parent_name'))
    db.exec('ALTER TABLE org_units ADD COLUMN parent_name TEXT');
  ensureColumn('app_settings', 'version');
  const ensureNullableTextColumn = (table: string, column: string) => {
    const columns = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
    if (!columns.some((item) => item.name === column))
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} TEXT`);
  };
  ensureNullableTextColumn('scores', 'demo_batch_id');
  ensureNullableTextColumn('audit_logs', 'demo_batch_id');

  // Give every unit a stable, branch-qualified key so equal leaf names can exist under different parents.
  const legacyOrgRows = db.prepare('SELECT name, parent_name FROM org_units').all() as Array<{
    name: string;
    parent_name: string | null;
  }>;
  const legacyOrgByName = new Map<string, (typeof legacyOrgRows)[number]>(
    legacyOrgRows.map((row) => [row.name, row] as const)
  );
  const resolvedOrgPaths = new Map<string, string>();
  const resolvingOrgNames = new Set<string>();
  const resolveOrgPath = (name: string): string => {
    const cached = resolvedOrgPaths.get(name);
    if (cached) return cached;
    const row = legacyOrgByName.get(name);
    if (!row || !row.parent_name || resolvingOrgNames.has(name)) return name;
    resolvingOrgNames.add(name);
    const parentPath = resolveOrgPath(row.parent_name);
    resolvingOrgNames.delete(name);
    const path = name.startsWith(`${parentPath} / `) ? name : `${parentPath} / ${name}`;
    resolvedOrgPaths.set(name, path);
    return path;
  };
  for (const row of legacyOrgRows) resolveOrgPath(row.name);
  const orgPathChanges = new Map<string, string>(
    legacyOrgRows
      .map((row) => [row.name, resolvedOrgPaths.get(row.name) ?? row.name] as const)
      .filter(([oldName, newName]) => oldName !== newName)
  );
  if (orgPathChanges.size > 0) {
    db.exec('BEGIN');
    try {
      const tempNames = new Map<string, string>(
        [...orgPathChanges.keys()].map(
          (oldName, index) => [oldName, `__org_migrate_${index}_${Date.now()}__`] as const
        )
      );
      const usersToMigrate = db.prepare('SELECT id, scope FROM users').all() as Array<{
        id: string;
        scope: string;
      }>;
      const updateSubjectGroup = db.prepare(
        'UPDATE subjects SET group_name = ? WHERE group_name = ?'
      );
      for (const [oldName, tempName] of tempNames) {
        db.prepare('UPDATE org_units SET name = ? WHERE name = ?').run(tempName, oldName);
        updateSubjectGroup.run(tempName, oldName);
      }
      const updateUserScope = db.prepare(
        'UPDATE users SET scope = ?, version = version + 1 WHERE id = ?'
      );
      for (const user of usersToMigrate) {
        const parts = user.scope.split(',').map((part) => part.trim());
        const updated = parts.map((part) => tempNames.get(part) ?? part);
        if (updated.some((part, index) => part !== parts[index]))
          updateUserScope.run(updated.join(', '), user.id);
      }
      for (const [oldName, tempName] of tempNames) {
        const row = legacyOrgByName.get(oldName)!;
        const newName = orgPathChanges.get(oldName)!;
        const newParent = row.parent_name
          ? (resolvedOrgPaths.get(row.parent_name) ?? row.parent_name)
          : null;
        db.prepare(
          'UPDATE org_units SET name = ?, parent_name = ?, version = version + 1 WHERE name = ?'
        ).run(newName, newParent, tempName);
        updateSubjectGroup.run(newName, tempName);
      }
      for (const user of usersToMigrate) {
        const parts = user.scope.split(',').map((part) => part.trim());
        const updated = parts.map((part) => {
          const oldName = [...tempNames.entries()].find(([, tempName]) => tempName === part)?.[0];
          return oldName ? orgPathChanges.get(oldName)! : part;
        });
        if (updated.some((part, index) => part !== parts[index]))
          updateUserScope.run(updated.join(', '), user.id);
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  // Remove legacy collective records and their associated score history.
  // This is intentionally idempotent so existing LAN databases are cleaned once safely.
  db.exec(`
    DELETE FROM scores
    WHERE subject_id IN (SELECT id FROM subjects WHERE type = 'Tập thể' OR UPPER(TRIM(subject_code)) = 'TT' OR id LIKE 'TT-%');
    DELETE FROM audit_logs
    WHERE subject_id IN (SELECT id FROM subjects WHERE type = 'Tập thể' OR UPPER(TRIM(subject_code)) = 'TT' OR id LIKE 'TT-%');
    DELETE FROM subjects
    WHERE type = 'Tập thể' OR UPPER(TRIM(subject_code)) = 'TT' OR id LIKE 'TT-%';
    DELETE FROM scores
    WHERE subject_id IN (SELECT id FROM subjects WHERE UPPER(TRIM(subject_code)) = 'HSQ-BS' OR id LIKE 'HSQ-BS%');
    DELETE FROM audit_logs
    WHERE subject_id IN (SELECT id FROM subjects WHERE UPPER(TRIM(subject_code)) = 'HSQ-BS' OR id LIKE 'HSQ-BS%');
    DELETE FROM subjects
    WHERE UPPER(TRIM(subject_code)) = 'HSQ-BS' OR id LIKE 'HSQ-BS%';
  `);
  db.prepare("UPDATE subjects SET type = 'Quân nhân' WHERE type = 'Cá nhân'").run();
  const savedThresholds = db
    .prepare("SELECT value_json FROM app_settings WHERE key = 'thresholds'")
    .get() as { value_json: string } | undefined;
  if (savedThresholds) {
    try {
      const legacyThresholds = JSON.parse(savedThresholds.value_json) as {
        individual?: ThresholdConfig['individual'];
        collective?: ThresholdConfig['individual'];
      };
      const sharedRule = legacyThresholds.individual ?? legacyThresholds.collective;
      if (sharedRule) {
        db.prepare(
          "UPDATE app_settings SET value_json = ?, version = version + 1 WHERE key = 'thresholds'"
        ).run(JSON.stringify({ individual: sharedRule }));
      }
    } catch {
      // Keep the existing row intact; normal state validation will fall back to defaults.
    }
  }
  // Clear legacy military codes and remove stored join dates; both fields are no longer used.
  db.prepare(
    "UPDATE subjects SET military_code = NULL WHERE military_code IS NOT NULL AND military_code <> ''"
  ).run();
  db.prepare("UPDATE subjects SET joined = '' WHERE joined IS NOT NULL AND joined <> ''").run();
  // The scoring formula is fixed in code; discard obsolete per-database formula selections.
  db.prepare("DELETE FROM app_settings WHERE key IN ('formula', 'login_title')").run();

  // Additive migration for existing databases created before score versioning.
  const scoreColumns = db.prepare('PRAGMA table_info(scores)').all() as Array<{ name: string }>;
  if (!scoreColumns.some((column) => column.name === 'version')) {
    db.exec('ALTER TABLE scores ADD COLUMN version INTEGER NOT NULL DEFAULT 1');
  }

  const userCount = (db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number }).cnt;
  if (userCount === 0) {
    await seedInitialData();
  }

  await ensureInitialAdminAccount();

  // Không phụ thuộc việc đã có tài khoản admin hay chưa:
  // DB triển khai mới/DB nâng cấp bị thiếu tiêu chí đều được bổ sung bộ tiêu chí chuẩn.
  seedMissingDefaultCriteria();
}

/** Bổ sung tiêu chí chuẩn còn thiếu mà không ghi đè các tiêu chí đã được quản trị viên tùy chỉnh. */
function seedMissingDefaultCriteria(): void {
  const findByCode = db.prepare('SELECT 1 FROM criteria WHERE code = ? LIMIT 1');
  const insert = db.prepare(`
    INSERT INTO criteria (id, code, parent_code, name, description, cat, max_score, def_score, range_label, levels, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const c of INITIAL_CRITERIA) {
      if (findByCode.get(c.code)) continue;
      insert.run(
        c.id,
        c.code,
        c.parentCode ?? null,
        c.name,
        c.desc,
        c.cat,
        c.max,
        c.def,
        c.rangeLabel ?? null,
        c.levels,
        c.active ? 1 : 0
      );
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

/** Ensure the initial admin exists and its stored password uses Argon2id. */
async function ensureInitialAdminAccount(): Promise<void> {
  const row = db
    .prepare("SELECT id, password_hash FROM users WHERE lower(username) = 'admin'")
    .get() as { id: string; password_hash: string } | undefined;

  if (!row) {
    const initialAdmin = INITIAL_USERS.find((user) => user.username === 'admin');
    if (initialAdmin) {
      await upsertUserDb({ ...initialAdmin, password: initialAdmin.password ?? 'admin' });
    }
    return;
  }

  // Existing seed snapshots may contain pre-Argon2 hashes. Do not keep the
  // legacy verifier: reset only this bootstrap account to the documented
  // initial password and invalidate any session attached to it.
  if (!row.password_hash.startsWith('$argon2id$')) {
    const initialAdmin = INITIAL_USERS.find((user) => user.username === 'admin');
    const passwordHash = await hashPassword(initialAdmin?.password ?? 'admin');
    db.prepare('UPDATE users SET password_hash = ?, version = version + 1 WHERE id = ?').run(
      passwordHash,
      row.id
    );
    db.prepare('DELETE FROM user_sessions WHERE user_id = ?').run(row.id);
  }
}

export async function seedInitialData(): Promise<void> {
  await saveFullState({
    orgUnits: [...ORG_UNITS],
    users: INITIAL_USERS,
    subjects: INITIAL_SUBJECTS,
    criteria: INITIAL_CRITERIA,
    scores: INITIAL_SCORES,
    auditLogs: INITIAL_AUDIT_LOGS,
    thresholdAudits: INITIAL_THRESHOLD_AUDITS,
    thresholds: INITIAL_THRESHOLDS,
    notifications: INITIAL_NOTIFICATIONS,
    systemLogs: INITIAL_SYSTEM_LOGS,
  });
}

export function sanitizeUser(user: SystemUser): SystemUser {
  const { password: _removed, ...rest } = user;
  return rest;
}

export function readOrgUnitHierarchy(): Array<{ name: string; parentName: string | null }> {
  return db
    .prepare(
      'SELECT name, parent_name AS parentName FROM org_units ORDER BY sort_order ASC, name ASC'
    )
    .all() as Array<{ name: string; parentName: string | null }>;
}

export function readOrgUnits(): string[] {
  const rows = db
    .prepare('SELECT name FROM org_units ORDER BY sort_order ASC, name ASC')
    .all() as Array<{ name: string }>;
  return rows.map((r) => r.name);
}

export function reorderOrgUnitsDb(names: string[], systemLog?: SystemLogEntry): void {
  const current = readOrgUnits();
  if (
    names.length !== current.length ||
    new Set(names).size !== names.length ||
    current.some((name) => !names.includes(name))
  ) {
    throw new Error('Thứ tự đơn vị gửi lên không hợp lệ.');
  }
  runInTx(() => {
    const update = db.prepare(
      'UPDATE org_units SET sort_order = ?, version = version + 1 WHERE name = ?'
    );
    names.forEach((name, index) => update.run(index, name));
    appendSystemLogDb(systemLog);
  });
}

export function readUsers(
  includePasswordHash = false
): Array<SystemUser & { passwordHash?: string }> {
  const rows = db
    .prepare(
      "SELECT * FROM users ORDER BY CASE WHEN id = 'usr-admin' OR LOWER(username) = 'admin' THEN 0 ELSE 1 END"
    )
    .all() as Array<{
    id: string;
    username: string;
    name: string;
    role: 'Người chấm' | 'Quản lý hệ thống';
    role_key: 'reviewer' | 'officer';
    scope: string;
    active: number;
    is_super_admin: number;
    avatar_url: string | null;
    password_hash: string;
    version: number;
  }>;

  return rows.map((r) => ({
    id: r.id,
    username: r.username,
    name: r.name,
    role: r.role,
    roleKey: r.role_key,
    scope: r.scope,
    active: r.active === 1,
    isSuperAdmin: r.is_super_admin === 1,
    ...(r.avatar_url ? { avatarUrl: r.avatar_url } : {}),
    version: r.version,
    ...(includePasswordHash ? { passwordHash: r.password_hash } : {}),
  }));
}

export function readFullState(): BackendStatePayload {
  const orgUnits = readOrgUnits();
  const users = readUsers(false);

  const subjectRows = db.prepare('SELECT * FROM subjects').all() as Array<{
    id: string;
    subject_code: string | null;
    military_code: string | null;
    name: string;
    rank: string;
    org_level: string;
    position: string;
    group_name: string;
    joined: string;
    status: SubjectRecord['status'];
    note: string;
    changes_json: string;
    scoring_locked: number;
    manual_scorer_ids_json: string;
    version: number;
  }>;

  const subjects: SubjectRecord[] = subjectRows.map((r) => ({
    id: r.id,
    ...(r.subject_code ? { subjectCode: r.subject_code } : {}),
    ...(r.military_code ? { militaryCode: r.military_code } : {}),
    name: r.name,
    rank: r.rank,
    orgLevel: r.org_level,
    position: r.position,
    group: r.group_name,
    joined: r.joined,
    status: ['Đang hoạt động', 'Mới tiếp nhận', 'Đã chuyển công tác', 'Ngừng quản lý'].includes(
      r.status
    )
      ? r.status
      : 'Đang hoạt động',
    note: r.note,
    scoringLocked: r.scoring_locked === 1,
    manualScorerIds: JSON.parse(r.manual_scorer_ids_json || '[]') as string[],
    changes: JSON.parse(r.changes_json) as string[],
    version: r.version,
  }));

  const criteriaRows = db.prepare('SELECT * FROM criteria').all() as Array<{
    id: string;
    code: string;
    parent_code: string | null;
    name: string;
    description: string;
    cat: CriterionItem['cat'];
    max_score: number;
    def_score: number;
    range_label: string | null;
    levels: string;
    active: number;
    version: number;
  }>;

  const criteria: CriterionItem[] = criteriaRows.map((r) => ({
    id: r.id,
    code: r.code,
    ...(r.parent_code ? { parentCode: r.parent_code } : {}),
    name: r.name,
    desc: r.description,
    cat: r.cat,
    max: r.max_score,
    def: r.def_score,
    ...(r.range_label ? { rangeLabel: r.range_label } : {}),
    levels: r.levels,
    active: r.active === 1,
    version: r.version,
  }));

  const scoreRows = db.prepare('SELECT * FROM scores').all() as Array<{
    subject_id: string;
    period: string;
    criteria_json: string;
    self_criteria_json: string | null;
    criterion_notes_json: string | null;
    article14_violation: number;
    article14_items_json: string | null;
    events_json: string;
    reason: string;
    final_score: number;
    manual_score: number;
    manual_note: string;
    finalized: number;
    status: ScoreEntry['status'];
    updated: string;
    updated_by: string;
    version: number;
    demo_batch_id: string | null;
  }>;

  const scores: ScoreEntry[] = scoreRows.map((r) => ({
    subjectId: r.subject_id,
    period: r.period,
    criteria: JSON.parse(r.criteria_json) as ScoreEntry['criteria'],
    ...(r.self_criteria_json
      ? { selfCriteria: JSON.parse(r.self_criteria_json) as ScoreEntry['selfCriteria'] }
      : {}),
    ...(r.criterion_notes_json
      ? { criterionNotes: JSON.parse(r.criterion_notes_json) as ScoreEntry['criterionNotes'] }
      : {}),
    article14Violation: r.article14_violation === 1,
    ...(r.article14_items_json
      ? { article14Items: JSON.parse(r.article14_items_json) as string[] }
      : {}),
    events: JSON.parse(r.events_json) as ScoreEntry['events'],
    reason: r.reason,
    finalScore: r.final_score,
    ...(r.manual_score === 1 ? { manualScore: true, manualNote: r.manual_note ?? '' } : {}),
    finalized: r.finalized === 1,
    status: r.status,
    updated: r.updated,
    updatedBy: r.updated_by,
    version: r.version,
    ...(r.demo_batch_id ? { demoBatchId: r.demo_batch_id } : {}),
  }));

  const auditRows = db.prepare('SELECT * FROM audit_logs').all() as Array<{
    id: string;
    time: string;
    month: string;
    subject_id: string;
    subject_name: string;
    prev: number;
    next: number;
    reason: string;
    user_name: string;
    status: AuditLogEntry['status'];
    demo_batch_id: string | null;
  }>;

  const auditLogs: AuditLogEntry[] = auditRows.map((r) => ({
    id: r.id,
    time: r.time,
    month: r.month,
    subjectId: r.subject_id,
    subjectName: r.subject_name,
    prev: r.prev,
    next: r.next,
    reason: r.reason,
    user: r.user_name,
    status: r.status,
    ...(r.demo_batch_id ? { demoBatchId: r.demo_batch_id } : {}),
  }));

  const thresholdAuditRows = db.prepare('SELECT * FROM threshold_audits').all() as Array<{
    id: string;
    time: string;
    target: string;
    thresholds: string;
    change_details_json: string | null;
    user_name: string;
  }>;

  const thresholdAudits: ThresholdAuditEntry[] = thresholdAuditRows.map((r) => ({
    id: r.id,
    time: r.time,
    target: r.target,
    thresholds: r.thresholds,
    ...(r.change_details_json
      ? { changeDetails: JSON.parse(r.change_details_json) as string[] }
      : {}),
    user: r.user_name,
  }));

  const notifRows = db.prepare('SELECT * FROM notifications').all() as Array<{
    id: string;
    message: string;
    time: string;
    read: number;
  }>;

  const notifications: NotificationItem[] = notifRows.map((r) => ({
    id: r.id,
    message: r.message,
    time: r.time,
    read: r.read === 1,
  }));

  const sysLogRows = db.prepare('SELECT * FROM system_logs').all() as Array<{
    id: string;
    time: string;
    category: SystemLogEntry['category'];
    action: string;
    target: string;
    detail: string;
    actor: string;
    actor_role: string;
  }>;

  const systemLogs: SystemLogEntry[] = sysLogRows.map((r) => ({
    id: r.id,
    time: r.time,
    category: r.category,
    action: r.action,
    target: r.target,
    detail: r.detail,
    actor: r.actor,
    actorRole: r.actor_role,
  }));

  const thresholdsRow = db
    .prepare('SELECT value_json FROM app_settings WHERE key = ?')
    .get('thresholds') as { value_json: string } | undefined;
  return {
    orgUnits,
    users,
    subjects,
    criteria,
    scores,
    auditLogs,
    thresholdAudits,
    thresholds: thresholdsRow
      ? (JSON.parse(thresholdsRow.value_json) as ThresholdConfig)
      : INITIAL_THRESHOLDS,
    notifications,
    systemLogs,
  };
}

export async function saveFullState(state: BackendStatePayload): Promise<void> {
  const existingUsers = new Map(readUsers(true).map((u) => [u.id, u.passwordHash || '']));
  const passwordHashes = new Map<string, string>();
  for (const user of state.users) {
    const existingHash = existingUsers.get(user.id);
    const passwordHash = user.password?.trim()
      ? await hashPassword(user.password)
      : existingHash || (await unusablePasswordHash());
    passwordHashes.set(user.id, passwordHash);
  }

  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM org_units').run();
    const insertOrg = db.prepare('INSERT INTO org_units (name, sort_order) VALUES (?, ?)');
    state.orgUnits.forEach((name, idx) => insertOrg.run(name, idx));

    db.prepare('DELETE FROM users').run();
    const insertUser = db.prepare(`
      INSERT INTO users (id, username, name, role, role_key, scope, active, is_super_admin, avatar_url, password_hash)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const u of state.users) {
      const pwHash = passwordHashes.get(u.id)!;
      insertUser.run(
        u.id,
        u.username,
        u.name,
        u.role,
        u.roleKey,
        u.scope,
        u.active ? 1 : 0,
        u.isSuperAdmin ? 1 : 0,
        u.avatarUrl ?? null,
        pwHash
      );
    }

    db.prepare('DELETE FROM subjects').run();
    const insertSubject = db.prepare(`
      INSERT INTO subjects (id, subject_code, military_code, type, name, rank, org_level, position, group_name, joined, status, note, changes_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const s of state.subjects) {
      insertSubject.run(
        s.id,
        s.subjectCode ?? null,
        s.militaryCode ?? null,
        'Quân nhân',
        s.name,
        s.rank,
        s.orgLevel,
        s.position,
        s.group,
        s.joined,
        s.status,
        s.note ?? '',
        JSON.stringify(s.changes ?? [])
      );
    }

    db.prepare('DELETE FROM criteria').run();
    const insertCriterion = db.prepare(`
      INSERT INTO criteria (id, code, parent_code, name, description, cat, max_score, def_score, range_label, levels, active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const c of state.criteria) {
      insertCriterion.run(
        c.id,
        c.code,
        c.parentCode ?? null,
        c.name,
        c.desc,
        c.cat,
        c.max,
        c.def,
        c.rangeLabel ?? null,
        c.levels,
        c.active ? 1 : 0
      );
    }

    db.prepare('DELETE FROM scores').run();
    const insertScore = db.prepare(`
      INSERT INTO scores (subject_id, period, criteria_json, self_criteria_json, criterion_notes_json, article14_violation, article14_items_json, events_json, manual_adjust, reason, final_score, manual_score, manual_note, status, updated, updated_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const sc of state.scores) {
      insertScore.run(
        sc.subjectId,
        sc.period,
        JSON.stringify(sc.criteria ?? {}),
        sc.selfCriteria ? JSON.stringify(sc.selfCriteria) : null,
        sc.criterionNotes ? JSON.stringify(sc.criterionNotes) : null,
        sc.article14Violation ? 1 : 0,
        sc.article14Items ? JSON.stringify(sc.article14Items) : null,
        JSON.stringify(sc.events ?? []),
        0,
        sc.reason ?? '',
        sc.finalScore ?? 0,
        sc.manualScore ? 1 : 0,
        sc.manualNote ?? '',
        sc.status,
        sc.updated,
        sc.updatedBy
      );
    }

    db.prepare('DELETE FROM audit_logs').run();
    const insertAudit = db.prepare(`
      INSERT INTO audit_logs (id, time, month, subject_id, subject_name, prev, next, reason, user_name, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const a of state.auditLogs) {
      insertAudit.run(
        a.id,
        a.time,
        a.month,
        a.subjectId,
        a.subjectName,
        a.prev,
        a.next,
        a.reason,
        a.user,
        a.status
      );
    }

    db.prepare('DELETE FROM threshold_audits').run();
    const insertThresholdAudit = db.prepare(`
      INSERT INTO threshold_audits (id, time, target, thresholds, change_details_json, user_name)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const t of state.thresholdAudits) {
      insertThresholdAudit.run(
        t.id,
        t.time,
        t.target,
        t.thresholds,
        t.changeDetails ? JSON.stringify(t.changeDetails) : null,
        t.user
      );
    }

    db.prepare('DELETE FROM notifications').run();
    const insertNotif = db.prepare(`
      INSERT INTO notifications (id, message, time, read)
      VALUES (?, ?, ?, ?)
    `);
    for (const n of state.notifications) {
      insertNotif.run(n.id, n.message, n.time, n.read ? 1 : 0);
    }

    db.prepare('DELETE FROM system_logs').run();
    const insertSysLog = db.prepare(`
      INSERT INTO system_logs (id, time, category, action, target, detail, actor, actor_role)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const l of state.systemLogs) {
      insertSysLog.run(
        l.id,
        l.time,
        l.category,
        l.action,
        l.target,
        l.detail,
        l.actor,
        l.actorRole
      );
    }

    db.prepare('INSERT OR REPLACE INTO app_settings (key, value_json) VALUES (?, ?)').run(
      'thresholds',
      JSON.stringify(state.thresholds)
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function runInTx<T>(fn: () => T): T {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function appendSystemLogDb(log?: SystemLogEntry): void {
  if (!log) return;
  db.prepare(
    `INSERT OR REPLACE INTO system_logs (id, time, category, action, target, detail, actor, actor_role)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    log.id,
    log.time,
    log.category,
    log.action,
    log.target,
    log.detail,
    log.actor,
    log.actorRole
  );
}

export function getResourceVersion(
  resource: 'subjects' | 'criteria' | 'users',
  id: string
): number {
  const row = db.prepare(`SELECT version FROM ${resource} WHERE id = ?`).get(id) as
    { version: number } | undefined;
  return row?.version ?? 0;
}

export function getScoreVersion(subjectId: string, period: string): number {
  const row = db
    .prepare('SELECT version FROM scores WHERE subject_id = ? AND period = ?')
    .get(subjectId, period) as { version: number } | undefined;
  return row?.version ?? 0;
}

export function getProcessedScoreRequest(requestId: string): number | null {
  const row = db
    .prepare('SELECT response_version FROM idempotency_requests WHERE request_id = ?')
    .get(requestId) as { response_version: number } | undefined;
  return row?.response_version ?? null;
}

export function upsertScoreDb(
  sc: ScoreEntry,
  auditLog?: AuditLogEntry,
  systemLog?: SystemLogEntry,
  requestId?: string
): number {
  return runInTx(() => {
    if (requestId) {
      const processed = db
        .prepare('SELECT response_version FROM idempotency_requests WHERE request_id = ?')
        .get(requestId) as { response_version: number } | undefined;
      if (processed) return processed.response_version;
    }

    const nextVersion = getScoreVersion(sc.subjectId, sc.period) + 1;
    db.prepare(
      `INSERT OR REPLACE INTO scores (
        subject_id, period, criteria_json, self_criteria_json, criterion_notes_json,
        article14_violation, article14_items_json, events_json, manual_adjust,
        reason, final_score, manual_score, manual_note, finalized, status, updated, updated_by, version, demo_batch_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      sc.subjectId,
      sc.period,
      JSON.stringify(sc.criteria ?? {}),
      sc.selfCriteria ? JSON.stringify(sc.selfCriteria) : null,
      sc.criterionNotes ? JSON.stringify(sc.criterionNotes) : null,
      sc.article14Violation ? 1 : 0,
      sc.article14Items ? JSON.stringify(sc.article14Items) : null,
      JSON.stringify(sc.events ?? []),
      0,
      sc.reason ?? '',
      sc.finalScore ?? 0,
      sc.manualScore ? 1 : 0,
      sc.manualNote ?? '',
      sc.finalized === false ? 0 : 1,
      sc.status,
      sc.updated,
      sc.updatedBy,
      nextVersion,
      sc.demoBatchId ?? null
    );

    if (auditLog) {
      db.prepare(
        `INSERT OR REPLACE INTO audit_logs (id, time, month, subject_id, subject_name, prev, next, reason, user_name, status, demo_batch_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        auditLog.id,
        auditLog.time,
        auditLog.month,
        auditLog.subjectId,
        auditLog.subjectName,
        auditLog.prev,
        auditLog.next,
        auditLog.reason,
        auditLog.user,
        auditLog.status,
        auditLog.demoBatchId ?? null
      );
    }

    appendSystemLogDb(systemLog);
    if (requestId) {
      db.prepare(
        'INSERT INTO idempotency_requests (request_id, response_version, created_at) VALUES (?, ?, ?)'
      ).run(requestId, nextVersion, new Date().toISOString());
      // Keep the idempotency ledger bounded; retries older than 30 days are
      // outside the supported retry window.
      db.exec("DELETE FROM idempotency_requests WHERE created_at < datetime('now', '-30 days')");
    }
    return nextVersion;
  });
}

export interface DemoScoreBatchSummary {
  id: string;
  createdAt: string;
  createdBy: string;
  periodStart: string;
  periodEnd: string;
  subjectCount: number;
  scoreCount: number;
}

function demoHash(input: string): number {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
}

function listMonthsInclusive(start: string, end: string): string[] {
  const [startYear, startMonth] = start.split('-').map(Number);
  const [endYear, endMonth] = end.split('-').map(Number);
  const months: string[] = [];
  let year = startYear;
  let month = startMonth;
  while (year < endYear || (year === endYear && month <= endMonth)) {
    months.push(`${year}-${String(month).padStart(2, '0')}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

export function readDemoScoreBatches(): DemoScoreBatchSummary[] {
  return (
    db
      .prepare(
        `
    SELECT b.id, b.created_at, b.created_by, b.period_start, b.period_end,
      b.subject_count, COUNT(s.subject_id) AS score_count
    FROM demo_score_batches b
    LEFT JOIN scores s ON s.demo_batch_id = b.id
    GROUP BY b.id
    ORDER BY b.created_at DESC
  `
      )
      .all() as Array<{
      id: string;
      created_at: string;
      created_by: string;
      period_start: string;
      period_end: string;
      subject_count: number;
      score_count: number;
    }>
  ).map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    createdBy: row.created_by,
    periodStart: row.period_start,
    periodEnd: row.period_end,
    subjectCount: row.subject_count,
    scoreCount: row.score_count,
  }));
}

export function createDemoScoreBatch(createdBy: string): DemoScoreBatchSummary {
  const periodStart = '2025-11';
  const periodEnd = '2026-11';
  const periods = listMonthsInclusive(periodStart, periodEnd);
  const batchId = `demo-${crypto.randomUUID()}`;
  const createdAt = new Date().toISOString();
  return runInTx(() => {
    const subjects = db
      .prepare(
        `
      SELECT id, name FROM subjects
      ORDER BY group_name, name
    `
      )
      .all() as Array<{ id: string; name: string }>;
    if (subjects.length === 0)
      throw new Error('Chưa có quân nhân trong cơ sở dữ liệu để tạo dữ liệu mẫu.');

    const allCriteria = db
      .prepare(
        `
      SELECT id, code, parent_code, cat, max_score, active
      FROM criteria
      WHERE active = 1
      ORDER BY code
    `
      )
      .all() as Array<{
      id: string;
      code: string;
      parent_code: string | null;
      cat: string;
      max_score: number;
      active: number;
    }>;
    const subCriteria = allCriteria.filter(
      (item) => item.cat === 'Tiêu chí phụ' && item.parent_code
    );
    const parentsWithChildren = new Set(subCriteria.map((item) => item.parent_code));
    const scorable = [
      ...subCriteria,
      ...allCriteria.filter(
        (item) => item.cat === 'Tiêu chí chính' && !parentsWithChildren.has(item.code)
      ),
    ];
    if (scorable.length === 0) throw new Error('Chưa có tiêu chí chấm điểm đang hoạt động.');

    const insertScore = db.prepare(`
      INSERT OR IGNORE INTO scores (
        subject_id, period, criteria_json, self_criteria_json, criterion_notes_json,
        article14_violation, article14_items_json, events_json, manual_adjust,
        reason, final_score, status, updated, updated_by, version, demo_batch_id
      ) VALUES (?, ?, ?, NULL, NULL, 0, NULL, ?, 0, ?, ?, 'Đã lưu', ?, ?, 1, ?)
    `);
    const insertAudit = db.prepare(`
      INSERT INTO audit_logs (
        id, time, month, subject_id, subject_name, prev, next, reason, user_name, status, demo_batch_id
      ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, 'Đã lưu', ?)
    `);
    let scoreCount = 0;
    const insertedSubjects = new Set<string>();
    for (const subject of subjects) {
      for (const period of periods) {
        const criteriaBreakdown: Record<string, number> = {};
        let criteriaSum = 0;
        for (const criterion of scorable) {
          const ratio = 0.72 + demoHash(`${subject.id}|${period}|${criterion.code}`) * 0.24;
          const value = Math.round(criterion.max_score * ratio * 10) / 10;
          criteriaBreakdown[criterion.code] = value;
          criteriaSum += value;
        }
        const eventSeed = demoHash(`${subject.id}|${period}|events`);
        const events: Array<{
          id: string;
          title: string;
          points: number;
          type: 'bonus' | 'penalty';
          date: string;
        }> = [];
        const [year, month] = period.split('-').map(Number);
        const eventDate = `${period}-${String(5 + Math.floor(eventSeed * 20)).padStart(2, '0')}`;
        let bonus = 0;
        let penalty = 0;
        if (eventSeed > 0.28) {
          bonus = Math.round((0.5 + eventSeed * 1.5) * 10) / 10;
          events.push({
            id: `demo-event-${batchId}-${subject.id}-${period}-b`,
            title: 'Hoàn thành tốt nhiệm vụ đột xuất',
            points: bonus,
            type: 'bonus',
            date: eventDate,
          });
        }
        if (eventSeed < 0.34 || Math.floor(eventSeed * 100) % 7 === 0) {
          penalty = Math.round((0.5 + demoHash(`${subject.id}|${period}|penalty`) * 1.5) * 10) / 10;
          events.push({
            id: `demo-event-${batchId}-${subject.id}-${period}-p`,
            title: 'Nhắc nhở, rút kinh nghiệm trong thực hiện nhiệm vụ',
            points: -penalty,
            type: 'penalty',
            date: eventDate,
          });
        }
        const finalScore =
          Math.round(Math.max(0, criteriaSum + Math.min(5, bonus) - penalty) * 10) / 10;
        const updated = `${year}-${String(month).padStart(2, '0')}-28`;
        const reason =
          'DỮ LIỆU MẪU — phục vụ kiểm thử và trình diễn, không phải kết quả đánh giá chính thức.';
        const result = insertScore.run(
          subject.id,
          period,
          JSON.stringify(criteriaBreakdown),
          JSON.stringify(events),
          reason,
          finalScore,
          updated,
          'Dữ liệu mẫu',
          batchId
        );
        if (Number(result.changes) === 0) continue;
        scoreCount += 1;
        insertedSubjects.add(subject.id);
        const monthLabel = `${String(month).padStart(2, '0')}/${year}`;
        insertAudit.run(
          `demo-audit-${batchId}-${subject.id}-${period}`,
          `${updated}T12:00:00.000Z`,
          monthLabel,
          subject.id,
          subject.name,
          finalScore,
          reason,
          createdBy,
          batchId
        );
      }
    }
    if (scoreCount === 0)
      throw new Error('Không có kết quả mới để tạo. Các quân nhân trong kỳ này có thể đã có điểm.');
    db.prepare(
      `
      INSERT INTO demo_score_batches (id, created_at, created_by, period_start, period_end, subject_count, score_count)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `
    ).run(batchId, createdAt, createdBy, periodStart, periodEnd, insertedSubjects.size, scoreCount);
    appendSystemLogDb({
      id: `syslog-${batchId}`,
      time: createdAt,
      category: 'Hệ thống',
      action: 'Tạo dữ liệu chấm điểm mẫu',
      target: batchId,
      detail: `Tạo ${scoreCount} kết quả cho ${insertedSubjects.size} quân nhân, kỳ ${periodStart} đến ${periodEnd}.`,
      actor: createdBy,
      actorRole: 'Quản lý hệ thống',
    });
    return {
      id: batchId,
      createdAt,
      createdBy,
      periodStart,
      periodEnd,
      subjectCount: insertedSubjects.size,
      scoreCount,
    };
  });
}

export function deleteAllDemoScoreBatches(deletedBy: string): number {
  return runInTx(() => {
    const batchCount = db.prepare('SELECT COUNT(*) AS count FROM demo_score_batches').get() as {
      count: number;
    };
    if (batchCount.count === 0) return 0;
    db.prepare(
      'DELETE FROM audit_logs WHERE demo_batch_id IN (SELECT id FROM demo_score_batches)'
    ).run();
    db.prepare(
      'DELETE FROM scores WHERE demo_batch_id IN (SELECT id FROM demo_score_batches)'
    ).run();
    db.prepare('DELETE FROM demo_score_batches').run();
    appendSystemLogDb({
      id: `syslog-demo-delete-all-${crypto.randomUUID()}`,
      time: new Date().toISOString(),
      category: 'Hệ thống',
      action: 'Xóa toàn bộ dữ liệu chấm điểm mẫu',
      target: 'Tất cả các đợt dữ liệu mẫu',
      detail: `Đã xóa ${batchCount.count} đợt dữ liệu mẫu cùng kết quả và lịch sử liên quan; hồ sơ quân nhân và dữ liệu thật được giữ nguyên.`,
      actor: deletedBy,
      actorRole: 'Quản lý hệ thống',
    });
    return batchCount.count;
  });
}

export function deleteDemoScoreBatch(batchId: string, deletedBy: string): void {
  runInTx(() => {
    const batch = db.prepare('SELECT id FROM demo_score_batches WHERE id = ?').get(batchId) as
      { id: string } | undefined;
    if (!batch) throw new Error('Không tìm thấy đợt dữ liệu mẫu.');
    db.prepare('DELETE FROM audit_logs WHERE demo_batch_id = ?').run(batchId);
    db.prepare('DELETE FROM scores WHERE demo_batch_id = ?').run(batchId);
    db.prepare('DELETE FROM demo_score_batches WHERE id = ?').run(batchId);
    appendSystemLogDb({
      id: `syslog-demo-delete-${crypto.randomUUID()}`,
      time: new Date().toISOString(),
      category: 'Hệ thống',
      action: 'Xóa đợt dữ liệu chấm điểm mẫu',
      target: batchId,
      detail:
        'Đã xóa kết quả chấm điểm và lịch sử thuộc đợt dữ liệu mẫu; hồ sơ quân nhân và dữ liệu thật được giữ nguyên.',
      actor: deletedBy,
      actorRole: 'Quản lý hệ thống',
    });
  });
}

export function deleteSubjectDb(id: string, systemLog?: SystemLogEntry): void {
  runInTx(() => {
    db.prepare('DELETE FROM scores WHERE subject_id = ?').run(id);
    db.prepare('DELETE FROM audit_logs WHERE subject_id = ?').run(id);
    db.prepare('DELETE FROM subjects WHERE id = ?').run(id);
    appendSystemLogDb(systemLog);
  });
}

export function deleteSubjectsDb(ids: string[], systemLogs: SystemLogEntry[] = []): void {
  runInTx(() => {
    const deleteScores = db.prepare('DELETE FROM scores WHERE subject_id = ?');
    const deleteAuditLogs = db.prepare('DELETE FROM audit_logs WHERE subject_id = ?');
    const deleteSubject = db.prepare('DELETE FROM subjects WHERE id = ?');
    for (const id of ids) {
      deleteScores.run(id);
      deleteAuditLogs.run(id);
      deleteSubject.run(id);
    }
    for (const systemLog of systemLogs) appendSystemLogDb(systemLog);
  });
}

export function createSubjectDb(
  subject: Omit<SubjectRecord, 'id'>,
  systemLog?: SystemLogEntry
): SubjectRecord {
  const createdSubject: SubjectRecord = { ...subject, id: crypto.randomUUID() };
  const version = upsertSubjectDb(createdSubject, systemLog);
  return { ...createdSubject, version };
}

export function upsertSubjectDb(s: SubjectRecord, systemLog?: SystemLogEntry): number {
  if (!['SQ', 'QNCN'].includes((s.subjectCode ?? '').trim().toUpperCase())) {
    throw new Error('Nhóm quân nhân không hợp lệ. Chỉ hỗ trợ SQ và QNCN.');
  }
  return runInTx(() => {
    const version = getResourceVersion('subjects', s.id) + 1;
    db.prepare(
      `INSERT OR REPLACE INTO subjects (
        id, subject_code, military_code, type, name, rank, org_level, position,
        group_name, joined, status, note, scoring_locked, manual_scorer_ids_json, changes_json, version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      s.id,
      s.subjectCode ?? null,
      s.militaryCode ?? null,
      'Quân nhân',
      s.name,
      s.rank,
      s.orgLevel,
      s.position,
      s.group,
      s.joined,
      s.status,
      s.note ?? '',
      s.scoringLocked ? 1 : 0,
      JSON.stringify(s.manualScorerIds ?? []),
      JSON.stringify(s.changes ?? []),
      version
    );
    appendSystemLogDb(systemLog);
    return version;
  });
}

export function upsertCriterionDb(c: CriterionItem, systemLog?: SystemLogEntry): number {
  return runInTx(() => {
    const version = getResourceVersion('criteria', c.id) + 1;
    db.prepare(
      `INSERT OR REPLACE INTO criteria (
        id, code, parent_code, name, description, cat, max_score, def_score, range_label, levels, active, version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      c.id,
      c.code,
      c.parentCode ?? null,
      c.name,
      c.desc,
      c.cat,
      c.max,
      c.def,
      c.rangeLabel ?? null,
      c.levels,
      c.active ? 1 : 0,
      version
    );
    appendSystemLogDb(systemLog);
    return version;
  });
}

export function deleteCriterionDb(id: string, systemLog?: SystemLogEntry): void {
  runInTx(() => {
    db.prepare('DELETE FROM criteria WHERE id = ?').run(id);
    appendSystemLogDb(systemLog);
  });
}

export function replaceAllCriteriaDb(
  criteriaList: CriterionItem[],
  systemLog?: SystemLogEntry
): void {
  runInTx(() => {
    db.prepare('DELETE FROM criteria').run();
    const insert = db.prepare(
      `INSERT INTO criteria (
        id, code, parent_code, name, description, cat, max_score, def_score, range_label, levels, active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const c of criteriaList) {
      insert.run(
        c.id,
        c.code,
        c.parentCode ?? null,
        c.name,
        c.desc,
        c.cat,
        c.max,
        c.def,
        c.rangeLabel ?? null,
        c.levels,
        c.active ? 1 : 0
      );
    }
    appendSystemLogDb(systemLog);
  });
}

export async function upsertUserDb(u: SystemUser, systemLog?: SystemLogEntry): Promise<number> {
  const existing = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(u.id) as
    { password_hash: string } | undefined;
  const pwHash = u.password?.trim()
    ? await hashPassword(u.password)
    : existing?.password_hash || (await unusablePasswordHash());

  return runInTx(() => {
    const version = getResourceVersion('users', u.id) + 1;

    db.prepare(
      `INSERT OR REPLACE INTO users (
        id, username, name, role, role_key, scope, active, is_super_admin, avatar_url, password_hash, version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      u.id,
      String(u.username ?? '')
        .trim()
        .toLowerCase(),
      u.name,
      u.role,
      u.roleKey,
      u.scope,
      u.active ? 1 : 0,
      u.isSuperAdmin ? 1 : 0,
      u.avatarUrl ?? null,
      pwHash,
      version
    );
    appendSystemLogDb(systemLog);
    return version;
  });
}

export function addOrgUnitDb(
  name: string,
  systemLog?: SystemLogEntry,
  parentName: string | null = null
): void {
  runInTx(() => {
    const cleanName = name.trim();
    const key = parentName ? `${parentName} / ${cleanName}` : cleanName;
    const exists = db.prepare('SELECT 1 FROM org_units WHERE name = ?').get(key);
    if (exists) throw new Error('Đơn vị đã tồn tại trong nhánh này.');
    const maxOrder = (
      db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM org_units').get() as { m: number }
    ).m;
    db.prepare('INSERT INTO org_units (name, sort_order, parent_name) VALUES (?, ?, ?)').run(
      key,
      maxOrder + 1,
      parentName || null
    );
    appendSystemLogDb(systemLog);
  });
}

export function renameOrgUnitDb(
  prevName: string,
  nextName: string,
  systemLog?: SystemLogEntry,
  parentName: string | null = null
): void {
  runInTx(() => {
    const rows = db.prepare('SELECT name, parent_name FROM org_units').all() as Array<{
      name: string;
      parent_name: string | null;
    }>;
    const descendants = getOrgUnitDescendants(prevName);
    const newRoot = parentName ? `${parentName} / ${nextName.trim()}` : nextName.trim();
    const mapping = new Map(
      descendants.map((oldName) => [
        oldName,
        oldName === prevName ? newRoot : newRoot + oldName.slice(prevName.length),
      ])
    );
    const temporary = new Map(
      descendants.map((oldName, index) => [oldName, `__org_move_${Date.now()}_${index}__`])
    );
    const users = db.prepare('SELECT id, scope FROM users').all() as Array<{
      id: string;
      scope: string;
    }>;
    const updateUser = db.prepare('UPDATE users SET scope = ?, version = version + 1 WHERE id = ?');
    const updateSubject = db.prepare(
      'UPDATE subjects SET group_name = ?, version = version + 1 WHERE group_name = ?'
    );

    for (const [oldName, tempName] of temporary) {
      db.prepare('UPDATE org_units SET name = ? WHERE name = ?').run(tempName, oldName);
      updateSubject.run(tempName, oldName);
    }
    for (const user of users) {
      const parts = user.scope.split(',').map((part) => part.trim());
      const updated = parts.map((part) => temporary.get(part) ?? part);
      if (updated.some((part, index) => part !== parts[index]))
        updateUser.run(updated.join(', '), user.id);
    }

    for (const [oldName, tempName] of temporary) {
      const finalName = mapping.get(oldName)!;
      const oldParent = rows.find((row) => row.name === oldName)?.parent_name ?? null;
      const finalParent =
        oldName === prevName
          ? parentName
          : oldParent
            ? (mapping.get(oldParent) ?? oldParent)
            : null;
      db.prepare(
        'UPDATE org_units SET name = ?, parent_name = ?, version = version + 1 WHERE name = ?'
      ).run(finalName, finalParent, tempName);
      updateSubject.run(finalName, tempName);
    }
    for (const user of users) {
      const parts = user.scope.split(',').map((part) => part.trim());
      const updated = parts.map((part) => {
        const oldName = [...temporary.entries()].find(([, tempName]) => tempName === part)?.[0];
        return oldName ? mapping.get(oldName)! : part;
      });
      if (updated.some((part, index) => part !== parts[index]))
        updateUser.run(updated.join(', '), user.id);
    }
    appendSystemLogDb(systemLog);
  });
}

export function getOrgUnitDescendants(name: string): string[] {
  const rows = db.prepare('SELECT name, parent_name FROM org_units').all() as Array<{
    name: string;
    parent_name: string | null;
  }>;
  const children = new Map<string, string[]>();
  for (const row of rows)
    if (row.parent_name)
      children.set(row.parent_name, [...(children.get(row.parent_name) ?? []), row.name]);
  const result: string[] = [];
  const visit = (current: string) => {
    result.push(current);
    for (const child of children.get(current) ?? []) visit(child);
  };
  visit(name);
  return result;
}

export function deleteOrgUnitDb(name: string, systemLog?: SystemLogEntry): void {
  runInTx(() => {
    const descendants = getOrgUnitDescendants(name);
    if (descendants.length) {
      const placeholders = descendants.map(() => '?').join(', ');
      db.prepare('DELETE FROM org_units WHERE name IN (' + placeholders + ')').run(...descendants);
      const affectedSubjects = db
        .prepare('SELECT id FROM subjects WHERE group_name IN (' + placeholders + ')')
        .all(...descendants) as Array<{ id: string }>;
      const removeScores = db.prepare('DELETE FROM scores WHERE subject_id = ?');
      const removeAudits = db.prepare('DELETE FROM audit_logs WHERE subject_id = ?');
      const removeSubject = db.prepare('DELETE FROM subjects WHERE id = ?');
      for (const subject of affectedSubjects) {
        removeScores.run(subject.id);
        removeAudits.run(subject.id);
        removeSubject.run(subject.id);
      }
      const allUsers = db.prepare('SELECT id, scope FROM users').all() as Array<{
        id: string;
        scope: string;
      }>;
      const update = db.prepare('UPDATE users SET scope = ?, version = version + 1 WHERE id = ?');
      for (const user of allUsers) {
        const parts = user.scope
          .split(',')
          .map((part) => part.trim())
          .filter(Boolean);
        const kept = parts.filter((part) => !descendants.includes(part));
        if (kept.length !== parts.length) update.run(kept.join(', '), user.id);
      }
    }
    appendSystemLogDb(systemLog);
  });
}

export function saveThresholdsDb(
  thresholds: ThresholdConfig,
  audit?: ThresholdAuditEntry,
  systemLog?: SystemLogEntry
): void {
  runInTx(() => {
    db.prepare(
      `INSERT INTO app_settings (key, value_json, version) VALUES ('thresholds', ?, 1) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, version = app_settings.version + 1`
    ).run(JSON.stringify(thresholds));
    if (audit) {
      db.prepare(
        `INSERT OR REPLACE INTO threshold_audits (id, time, target, thresholds, change_details_json, user_name)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        audit.id,
        audit.time,
        audit.target,
        audit.thresholds,
        audit.changeDetails ? JSON.stringify(audit.changeDetails) : null,
        audit.user
      );
    }
    appendSystemLogDb(systemLog);
  });
}

const DEFAULT_LOGIN_BACKGROUND = '/assets/login-background-single.png';

function readAppSettingValue<T>(key: string): T | null {
  const row = db.prepare('SELECT value_json FROM app_settings WHERE key = ?').get(key) as
    { value_json: string } | undefined;
  if (!row) return null;
  try {
    return JSON.parse(row.value_json) as T;
  } catch {
    return null;
  }
}

function writeAppSettingValue(key: string, value: unknown): void {
  db.prepare(
    `INSERT INTO app_settings (key, value_json, version)
    VALUES (?, ?, 1)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, version = app_settings.version + 1`
  ).run(key, JSON.stringify(value));
}

export function readLoginSettingsDb(): { background: string } {
  const background = readAppSettingValue<unknown>('login_background');
  return {
    background:
      typeof background === 'string' && background.trim() ? background : DEFAULT_LOGIN_BACKGROUND,
  };
}

export function saveLoginSettingsDb(background: string): void {
  if (
    !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(background) &&
    background !== DEFAULT_LOGIN_BACKGROUND
  ) {
    throw new Error('Ảnh nền không hợp lệ. Vui lòng chọn ảnh PNG, JPEG hoặc WebP.');
  }
  if (background.length > 8 * 1024 * 1024)
    throw new Error('Ảnh nền sau xử lý vượt quá dung lượng cho phép.');
  runInTx(() => {
    writeAppSettingValue('login_background', background);
  });
}

/**
 * Chốt điểm cuối tháng cho các quân nhân đang hoạt động chưa có kết quả.
 * Những bản ghi đã được người dùng lưu trong tháng luôn được giữ nguyên.
 */
export function autoSaveUnscoredSubjectsForMonth(period: string): number {
  if (!/^\d{4}-\d{2}$/.test(period)) throw new Error('Kỳ chấm điểm không hợp lệ.');
  const markerKey = `monthly_auto_save:${period}`;
  if (readAppSettingValue<boolean>(markerKey)) return 0;

  return runInTx(() => {
    if (readAppSettingValue<boolean>(markerKey)) return 0;

    const mainCriteria = db
      .prepare("SELECT code, max_score FROM criteria WHERE cat = 'Tiêu chí chính' AND active = 1")
      .all() as Array<{ code: string; max_score: number }>;
    const allSubCriteria = db
      .prepare(
        "SELECT code, parent_code, max_score, active FROM criteria WHERE cat = 'Tiêu chí phụ'"
      )
      .all() as Array<{
      code: string;
      parent_code: string | null;
      max_score: number;
      active: number;
    }>;
    const knownMainCodes = new Set(
      (
        db.prepare("SELECT code FROM criteria WHERE cat = 'Tiêu chí chính'").all() as Array<{
          code: string;
        }>
      ).map((item) => item.code)
    );
    const selectedCriteria = [
      ...mainCriteria.flatMap((main) => {
        const definedChildren = allSubCriteria.filter((item) => item.parent_code === main.code);
        return definedChildren.length
          ? definedChildren.filter((item) => item.active === 1)
          : [{ code: main.code, max_score: main.max_score }];
      }),
      ...allSubCriteria.filter(
        (item) => item.active === 1 && (!item.parent_code || !knownMainCodes.has(item.parent_code))
      ),
    ];
    const criteriaBreakdown = Object.fromEntries(
      selectedCriteria.map((item) => [item.code, item.max_score])
    );
    const subjects = db
      .prepare(
        "SELECT id, name FROM subjects WHERE status IN ('Đang hoạt động', 'Mới tiếp nhận') AND (scoring_locked = 0 OR group_name IN (SELECT name FROM org_units WHERE parent_name IS NULL))"
      )
      .all() as Array<{ id: string; name: string }>;
    const existingScore = db.prepare(
      'SELECT finalized, criteria_json, events_json, article14_violation, final_score FROM scores WHERE subject_id = ? AND period = ?'
    );
    const insertScore = db.prepare(`
      INSERT INTO scores (
        subject_id, period, criteria_json, self_criteria_json, criterion_notes_json,
        article14_violation, article14_items_json, events_json, manual_adjust,
        reason, final_score, finalized, status, updated, updated_by, version
      ) VALUES (?, ?, ?, ?, NULL, 0, NULL, '[]', 0, ?, ?, 1, 'Đã lưu', ?, 'Hệ thống tự động', 1)
    `);
    const finalizeDraft = db.prepare(`
      UPDATE scores
      SET criteria_json = ?, final_score = ?, finalized = 1, reason = ?,
          updated = ?, updated_by = 'Hệ thống tự động', version = version + 1
      WHERE subject_id = ? AND period = ? AND finalized = 0
    `);
    const insertAudit = db.prepare(`
      INSERT INTO audit_logs (id, time, month, subject_id, subject_name, prev, next, reason, user_name, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Hệ thống tự động', 'Đã lưu')
    `);
    const insertNotification = db.prepare(
      'INSERT INTO notifications (id, message, time, read) VALUES (?, ?, ?, 0)'
    );
    const now = new Date();
    const dateParts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now);
    const part = (type: string) => dateParts.find((item) => item.type === type)?.value ?? '';
    const dateText = `${part('day')}/${part('month')}/${part('year')}`;
    const timeText = `${dateText} ${part('hour')}:${part('minute')}`;
    const monthText = `${period.slice(5, 7)}/${period.slice(0, 4)}`;
    let saved = 0;

    const calculateBreakdownFinalScore = (
      breakdown: Record<string, number>,
      eventsJson: string,
      article14Violation: boolean
    ): number => {
      if (article14Violation) return 0;
      const criteriaTotal = Object.values(breakdown).reduce(
        (sum, value) => sum + (Number.isFinite(value) ? value : 0),
        0
      );
      const events = JSON.parse(eventsJson) as Array<{ points: number }>;
      const bonus = Math.min(
        5,
        events.filter((event) => event.points >= 0).reduce((sum, event) => sum + event.points, 0)
      );
      const penalty = events
        .filter((event) => event.points < 0)
        .reduce((sum, event) => sum + Math.abs(event.points), 0);
      return Math.round(Math.max(0, criteriaTotal + bonus - penalty) * 10) / 10;
    };

    for (const subject of subjects) {
      const existing = existingScore.get(subject.id, period) as
        | {
            finalized: number;
            criteria_json: string | null;
            events_json: string;
            article14_violation: number;
            final_score: number;
          }
        | undefined;
      if (existing && existing.finalized !== 0) continue;

      const reason = 'Tự động chốt điểm cuối tháng';
      let finalBreakdown = criteriaBreakdown;
      let eventsJson = '[]';
      let article14Violation = false;
      let previousScore = 0;

      if (existing) {
        try {
          const parsedCriteria = existing.criteria_json
            ? (JSON.parse(existing.criteria_json) as Record<string, number>)
            : null;
          if (
            parsedCriteria &&
            typeof parsedCriteria === 'object' &&
            !Array.isArray(parsedCriteria)
          )
            finalBreakdown = parsedCriteria;
        } catch {
          finalBreakdown = criteriaBreakdown;
        }
        eventsJson = existing.events_json || '[]';
        article14Violation = existing.article14_violation === 1;
        previousScore = existing.final_score;
      }

      const finalScore = calculateBreakdownFinalScore(
        finalBreakdown,
        eventsJson,
        article14Violation
      );
      if (existing) {
        finalizeDraft.run(
          JSON.stringify(finalBreakdown),
          finalScore,
          reason,
          dateText,
          subject.id,
          period
        );
      } else {
        insertScore.run(
          subject.id,
          period,
          JSON.stringify(finalBreakdown),
          JSON.stringify(finalBreakdown),
          reason,
          finalScore,
          dateText
        );
      }
      insertAudit.run(
        crypto.randomUUID(),
        timeText,
        monthText,
        subject.id,
        subject.name,
        previousScore,
        finalScore,
        reason
      );
      insertNotification.run(
        crypto.randomUUID(),
        `Hệ thống đã tự động chốt điểm thi đua ${subject.name} (${finalScore.toFixed(1)}) cho tháng ${monthText}.`,
        'Vừa xong'
      );
      saved += 1;
    }

    writeAppSettingValue(markerKey, { completedAt: now.toISOString(), saved });
    return saved;
  });
}

export function markAllNotificationsReadDb(): void {
  db.prepare('UPDATE notifications SET read = 1').run();
}
