export type RoleType = 'reviewer' | 'officer';

export type RouteId =
  | 'login'
  | 'dashboard'
  | 'scoring'
  | 'subjects'
  | 'subject-detail'
  | 'personnel'
  | 'personnel-detail'
  | 'personnel-form'
  | 'classification'
  | 'thresholds'
  | 'report'
  | 'history'
  | 'criteria'
  | 'criterion-form'
  | 'users'
  | 'user-form'
  | 'profile'
  | 'settings'
  | 'system-log';

export type SubjectStatus =
  | 'Đang hoạt động'
  | 'Mới tiếp nhận'
  | 'Đã chuyển công tác'
  | 'Ngừng quản lý';

export interface SubjectRecord {
  id: string;
  subjectCode?: string;
  militaryCode?: string;
  name: string;
  rank: string;
  orgLevel: string;
  position: string;
  group: string;
  joined: string;
  status: SubjectStatus;
  note: string;
  /** Hồ sơ được cấp trên chấm điểm tổng kết thủ công thay vì theo tiêu chí. */
  scoringLocked?: boolean;
  /** Tài khoản được chỉ định chấm riêng quân nhân thuộc Chỉ huy Trung đoàn. */
  manualScorerIds?: string[];
  changes: string[];
  version?: number;
}

export interface ScoreEvent {
  id: string;
  title: string;
  points: number;
  /** Số lần phát sinh nội dung vi phạm; mặc định 1 cho dữ liệu cũ. */
  count?: number;
  type: 'bonus' | 'penalty';
  date: string;
}

export type CriteriaScoreBreakdown = Record<string, number>;

export interface ScoreEntry {
  subjectId: string;
  period: string; // e.g., '2026-11'
  criteria: CriteriaScoreBreakdown;
  selfCriteria?: CriteriaScoreBreakdown;
  criterionNotes?: Record<string, string>;
  article14Violation?: boolean;
  article14Items?: string[];
  events: ScoreEvent[];
  reason: string;
  finalScore: number;
  /** Điểm được nhập trực tiếp cho hồ sơ khóa chấm tiêu chí. */
  manualScore?: boolean;
  manualNote?: string;
  status: 'Đã lưu';
  updated: string;
  updatedBy: string;
  /** Whether a final score has been saved or automatically finalized for this period. */
  finalized?: boolean;
  /** Server-side optimistic concurrency version; 0 means not saved yet. */
  version?: number;
  /** Identifies a generated demo-data batch; absent for real scores. */
  demoBatchId?: string;
}

export interface AuditLogEntry {
  id: string;
  time: string;
  month: string; // MM/YYYY
  subjectId: string;
  subjectName: string;
  prev: number;
  next: number;
  reason: string;
  user: string;
  status: 'Đã lưu' | 'Đã cập nhật';
  demoBatchId?: string;
}

export type CriterionCategory = 'Tiêu chí chính' | 'Tiêu chí phụ' | 'Điểm cộng' | 'Điểm trừ';

export interface CriterionItem {
  id: string;
  code: string;
  parentCode?: string;
  name: string;
  desc: string;
  cat: CriterionCategory;
  max: number;
  def: number;
  rangeLabel?: string;
  levels: string;
  active: boolean;
  version?: number;
}

export interface SystemUser {
  id: string;
  username: string;
  name: string;
  role: 'Người chấm' | 'Quản lý hệ thống';
  roleKey: RoleType;
  scope: string;
  active: boolean;
  isSuperAdmin?: boolean;
  avatarUrl?: string;
  password?: string;
  version?: number;
}

export type ThresholdTone = 'success' | 'primary' | 'info' | 'warning' | 'error' | 'neutral';

export interface ThresholdTier {
  id: string;
  key?: 'xs' | 'tot' | 'kha' | 'ht' | 'kht';
  label: string;
  minScore: number;
  requirement: string;
  tone: ThresholdTone;
  colorHex?: string;
}

export interface ThresholdRule {
  t1: number;
  t2: number;
  t3: number;
  tiers?: ThresholdTier[];
}

export interface ThresholdConfig {
  individual: ThresholdRule;
}

export interface ThresholdAuditEntry {
  id: string;
  time: string;
  target: string;
  thresholds: string;
  changeDetails?: string[];
  user: string;
}

export interface NotificationItem {
  id: string;
  message: string;
  time: string;
  read: boolean;
}

export interface ClassificationResult {
  key: 'xs' | 'tot' | 'kha' | 'ht' | 'kht';
  label: string;
  tone: ThresholdTone;
  colorHex?: string;
}

export type SystemLogCategory =
  | 'Chấm điểm'
  | 'Quân nhân'
  | 'Tiêu chí'
  | 'Tài khoản'
  | 'Ngưỡng điểm'
  | 'Ngưỡng & Công thức'
  | 'Hệ thống';

export interface SystemLogEntry {
  id: string;
  time: string;
  category: SystemLogCategory;
  action: string;
  target: string;
  detail: string;
  actor: string;
  actorRole: string;
}

export interface DemoScoreBatch {
  id: string;
  createdAt: string;
  createdBy: string;
  periodStart: string;
  periodEnd: string;
  subjectCount: number;
  scoreCount: number;
}
