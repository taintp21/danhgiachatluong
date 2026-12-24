import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import { argon2id, argon2Verify } from 'hash-wasm';
import fs from 'node:fs';
import path from 'node:path';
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

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = process.env.SQLITE_DB_PATH
  ? path.resolve(process.env.SQLITE_DB_PATH)
  : path.join(DATA_DIR, 'app.db');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

// The app database contains no user data during this setup phase.
// If the runtime file is missing or corrupt, recreate it from the clean seed when available.
const SEED_DB_PATH = process.env.SQLITE_SEED_DB_PATH
  ? path.resolve(process.env.SQLITE_SEED_DB_PATH)
  : path.join(DATA_DIR, 'seed-app.db');

function isHealthySqliteDatabase(filePath: string): boolean {
  if (!fs.existsSync(filePath)) return false;
  let probe: DatabaseSync | undefined;
  try {
    probe = new DatabaseSync(filePath, { readOnly: true });
    const result = probe.prepare('PRAGMA quick_check(1)').get() as Record<string, unknown> | undefined;
    return result ? Object.values(result)[0] === 'ok' : false;
  } catch {
    return false;
  } finally {
    probe?.close();
  }
}

function quarantineCorruptDatabase(filePath: string): string | null {
  if (!fs.existsSync(filePath)) return null;

  const suffix = `.corrupt-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  const backupPath = `${filePath}${suffix}`;
  for (const fileSuffix of ['', '-wal', '-shm']) {
    const source = `${filePath}${fileSuffix}`;
    if (!fs.existsSync(source)) continue;
    fs.renameSync(source, `${backupPath}${fileSuffix}`);
  }
  return backupPath;
}

if (!isHealthySqliteDatabase(DB_PATH)) {
  const quarantinedPath = quarantineCorruptDatabase(DB_PATH);
  if (quarantinedPath) {
    console.error(`[SQLite] Database failed integrity check and was preserved for diagnosis: ${quarantinedPath}`);
  }

  if (isHealthySqliteDatabase(SEED_DB_PATH)) {
    fs.copyFileSync(SEED_DB_PATH, DB_PATH);
    console.warn(`[SQLite] Created a fresh database from the bundled seed: ${DB_PATH}`);
  } else {
    console.warn(`[SQLite] No valid seed database found at ${SEED_DB_PATH}; initializing an empty database.`);
  }
}
export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA busy_timeout = 10000;');
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
