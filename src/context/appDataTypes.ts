import type { NavigateOptions } from './navigation/appDataNavigation';
import type {
  AuditLogEntry,
  ClassificationResult,
  CriteriaScoreBreakdown,
  CriterionItem,
  NotificationItem,
  RoleType,
  RouteId,
  ScoreEntry,
  ScoreEvent,
  SubjectRecord,
  SystemLogEntry,
  SystemUser,
  ThresholdAuditEntry,
  ThresholdConfig,
  ThresholdRule,
} from '../types/emulation';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastState {
  message: string;
  tone: 'info' | 'success' | 'error';
  id: number;
  action?: ToastAction;
}

export interface AppDataContextValue {
  isAuthenticated: boolean;
  role: RoleType;
  isAdmin: boolean;
  isAccountAdmin: boolean;
  isSuperAdmin: boolean;
  currentUser: SystemUser | undefined;
  currentUserName: string;
  currentUserRoleLabel: string;
  currentUserInitials: string;
  currentRoute: RouteId;
  previousRoute: RouteId | null;
  activeNavSection: 'default' | 'settings' | 'thresholds';
  selectedSubjectId: string;
  selectedMonth: string;
  selectedMonthLabel: string;
  selectedMonthShort: string;
  globalSearch: string;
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
  toast: ToastState | null;
  isAppBooting: boolean;
  isCrudLoading: boolean;
  crudLoadingLabel: string;
  theme: 'light' | 'dark';

  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setRole: (role: RoleType) => void;
  setSelectedMonth: (month: string) => void;
  setGlobalSearch: (q: string) => void;
  navigate: (route: RouteId, options?: NavigateOptions) => void;
  goBack: (fallbackRoute?: RouteId) => void;
  login: (
    username: string,
    password: string,
    unit?: string,
    rememberMe?: boolean,
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  showToast: (message: string, tone?: 'info' | 'success' | 'error', action?: ToastAction) => void;
  pauseToast: () => void;
  resumeToast: () => void;
  dismissToast: () => void;
  markAllNotificationsRead: () => void;

  saveScoreRecord: (payload: {
    subjectId: string;
    period: string;
    criteria: CriteriaScoreBreakdown;
    selfCriteria?: CriteriaScoreBreakdown;
    criterionNotes?: Record<string, string>;
    article14Violation?: boolean;
    article14Items?: string[];
    events: ScoreEvent[];
    reason: string;
    finalScore: number;
    finalized?: boolean;
    manualScore?: boolean;
    manualNote?: string;
  }) => { ok: boolean; error?: string };

  addSubject: (record: Omit<SubjectRecord, 'id' | 'changes'>, options?: { suppressLoading?: boolean }) => Promise<{ ok: boolean; error?: string }>;
  updateSubject: (id: string, record: Partial<SubjectRecord>) => void;
  transferSubject: (id: string, dateVN: string, dest: string, reason: string) => void;
  archiveSubject: (id: string) => void;
  deleteSubject: (id: string) => Promise<{ ok: boolean; error?: string }>;
  deleteSubjects: (ids: string[]) => Promise<{ ok: boolean; error?: string }>;

  addCriterion: (item: Omit<CriterionItem, 'id'>) => void;
  updateCriterion: (id: string, updates: Partial<Omit<CriterionItem, 'id'>>) => void;
  deleteCriterion: (id: string) => void;
  toggleCriterion: (id: string) => void;
  resetDefaultCriteria: () => void;

  addUser: (user: Omit<SystemUser, 'id' | 'roleKey'>) => { ok: boolean; error?: string };
  updateUser: (
    id: string,
    updates: Partial<Omit<SystemUser, 'id' | 'roleKey'>>,
  ) => { ok: boolean; error?: string };
  toggleUserActive: (id: string) => void;
  updateCurrentProfile: (updates: {
    username: string;
    name: string;
    scope: string;
    avatarUrl?: string;
  }) => { ok: boolean; error?: string };

  addOrgUnit: (name: string, parentName?: string | null) => { ok: boolean; error?: string };
  updateOrgUnit: (prevName: string, nextName: string, parentName?: string | null) => { ok: boolean; error?: string };
  deleteOrgUnit: (name: string, descendants?: string[]) => { ok: boolean; error?: string };

  updateThresholdRule: (rule: ThresholdRule) => void;
  classifyScore: (
    score: number,
    article14Violation?: boolean,
  ) => ClassificationResult;
  computeFinalScore: (
    criteriaSum: number,
    bonus: number,
    penalty: number,
  ) => number;
}

