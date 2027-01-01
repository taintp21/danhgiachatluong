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
  MAIN_ADMIN_SCOPE,
  ORG_UNITS,
  SUPER_ADMIN_USER,
  SYSTEM_ADMIN_SCOPE,
} from '../../data/initialData';
import { IS_TAURI } from '../../utils/apiClient';
import { formatUserScopes, parseUserScopes } from '../../utils/scopeUtils';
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
} from '../../types/emulation';
import type { PersistedState } from './appDataPersistence';

export interface InitialAppDataState {
  subjects: SubjectRecord[];
  scores: ScoreEntry[];
  auditLogs: AuditLogEntry[];
  criteria: CriterionItem[];
  orgUnits: string[];
  users: SystemUser[];
  thresholds: ThresholdConfig;
  thresholdAudits: ThresholdAuditEntry[];
  notifications: NotificationItem[];
  systemLogs: SystemLogEntry[];
}

/** Build the initial in-memory data while preserving the existing migration rules. */
export function createInitialAppDataState(persisted: PersistedState): InitialAppDataState {
  const subjects = persisted.subjects ?? (IS_TAURI ? [] : INITIAL_SUBJECTS);

  const scores = (() => {
    if (!persisted.scores) return IS_TAURI ? [] : INITIAL_SCORES;
    const normalizedScores = persisted.scores.map((sc) => ({ ...sc, status: 'Đã lưu' as const }));
    if (persisted.defaultEventsCleared) return normalizedScores;
    const seedEventIds = new Set([
      'ev-101',
      'ev-102',
      'ev-103',
      'ev-104',
      'ev-105',
      'ev-106',
      'ev-107',
      'ev-201',
    ]);
    return normalizedScores.map((sc) => {
      const hadSeed = sc.events.some((ev) => seedEventIds.has(ev.id));
      if (!hadSeed) return sc;
      const nextEvents = sc.events.filter((ev) => !seedEventIds.has(ev.id));
      const criteriaSum = Object.values(sc.criteria).reduce((acc, v) => acc + (v ?? 0), 0);
      const bonus = Math.min(
        5,
        nextEvents.filter((e) => e.points >= 0).reduce((acc, e) => acc + e.points, 0),
      );
      const penalty = nextEvents
        .filter((e) => e.points < 0)
        .reduce((acc, e) => acc + Math.abs(e.points), 0);
      const nextFinal = Math.max(
        0,
        Math.round((criteriaSum + bonus - penalty) * 10) / 10,
      );
      return {
        ...sc,
        events: nextEvents,
        finalScore: nextFinal,
      };
    });
  })();

  const auditLogs = persisted.auditLogs ?? (IS_TAURI ? [] : INITIAL_AUDIT_LOGS);
  const criteria = persisted.criteria ?? (IS_TAURI ? [] : INITIAL_CRITERIA);
  const orgUnits =
    Array.isArray(persisted.orgUnits) && persisted.orgUnits.length > 0
      ? persisted.orgUnits
      : [...ORG_UNITS];

  const users = (() => {
    const activeOrgUnits =
      Array.isArray(persisted.orgUnits) && persisted.orgUnits.length > 0
        ? persisted.orgUnits
        : [...ORG_UNITS];
    const normalizeScope = (rawScope?: string): string => {
      const parts = parseUserScopes(rawScope);
      const matched: string[] = [];
      for (const part of parts) {
        const exact = activeOrgUnits.find((unit) => unit === part);
        if (exact) {
          matched.push(exact);
          continue;
        }
        const ci = activeOrgUnits.find((unit) => unit.toLowerCase() === part.toLowerCase());
        if (ci) {
          matched.push(ci);
          continue;
        }
        const matchedPrefix = activeOrgUnits.find((unit) =>
          part.toLowerCase().includes(unit.toLowerCase()),
        );
        if (matchedPrefix) matched.push(matchedPrefix);
      }
      return matched.length > 0 ? formatUserScopes(matched) : MAIN_ADMIN_SCOPE;
    };

    const baseUsers = (() => {
      if (!persisted.users) return IS_TAURI ? [] : INITIAL_USERS;
      const base = persisted.usersSampleSeeded
        ? persisted.users
        : (() => {
            const existingIds = new Set(persisted.users.map((u) => u.id));
            const existingUsernames = new Set(persisted.users.map((u) => u.username.toLowerCase()));
            const missingSamples = INITIAL_USERS.filter(
              (u) => !existingIds.has(u.id) && !existingUsernames.has(u.username.toLowerCase()),
            );
            return [...persisted.users, ...missingSamples];
          })();

      const hasSuperAdmin = base.some(
        (u) =>
          u.id === SUPER_ADMIN_USER.id ||
          u.isSuperAdmin ||
          u.username.toLowerCase() === SUPER_ADMIN_USER.username.toLowerCase(),
      );
      return hasSuperAdmin ? base : [SUPER_ADMIN_USER, ...base];
    })();

    return baseUsers.map((u) => {
      const isMainAdmin =
        u.id === 'usr-admin' || u.username.trim().toLowerCase() === 'admin';
      const isSuper =
        isMainAdmin ||
        u.id === SUPER_ADMIN_USER.id ||
        Boolean(u.isSuperAdmin) ||
        u.username.toLowerCase() === SUPER_ADMIN_USER.username.toLowerCase();
      if (isSuper) {
        return {
          ...u,
          role: 'Quản lý hệ thống' as const,
          roleKey: 'reviewer' as const,
          scope: isMainAdmin ? MAIN_ADMIN_SCOPE : SYSTEM_ADMIN_SCOPE,
          active: true,
          isSuperAdmin: true,
        };
      }
      const isAdminAccount = u.role === 'Quản lý hệ thống' || u.roleKey === 'reviewer';
      return {
        ...u,
        scope: isAdminAccount ? SYSTEM_ADMIN_SCOPE : normalizeScope(u.scope),
      };
    });
  })();

  const thresholds = (() => {
    if (!persisted.thresholds || !persisted.fiveTierThresholdApplied) {
      return INITIAL_THRESHOLDS;
    }
    if (persisted.khtGrayApplied) {
      return { individual: persisted.thresholds.individual };
    }
    const migrateRule = (rule: ThresholdConfig['individual']): ThresholdConfig['individual'] => ({
      ...rule,
      tiers: rule.tiers?.map((tier) =>
        (tier.id === 'tier-kht' || tier.key === 'kht') && tier.tone === 'error'
          ? { ...tier, tone: 'neutral' }
          : tier,
      ),
    });
    return { individual: migrateRule(persisted.thresholds.individual) };
  })();

  const thresholdAudits = (() => {
    const base = persisted.thresholdAudits ?? INITIAL_THRESHOLD_AUDITS;
    if (persisted.thresholdSamplesCleared) return base;
    return base.filter((item) => item.id !== 'th-1');
  })();

  const notifications = persisted.notifications ?? (IS_TAURI ? [] : INITIAL_NOTIFICATIONS);
  const systemLogs = persisted.systemLogs ?? (IS_TAURI ? [] : INITIAL_SYSTEM_LOGS);

  return {
    subjects,
    scores,
    auditLogs,
    criteria,
    orgUnits,
    users,
    thresholds,
    thresholdAudits,
    notifications,
    systemLogs,
  };
}
