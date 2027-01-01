import { Router, type Response } from 'express';
import {
  addOrgUnitDb,
  appendSystemLogDb,
  deleteCriterionDb,
  deleteOrgUnitDb,
  getOrgUnitDescendants,
  deleteSubjectDb,
  deleteSubjectsDb,
  getProcessedScoreRequest,
  getResourceVersion,
  getScoreVersion,
  markAllNotificationsReadDb,
  readFullState,
  readOrgUnits,
  readOrgUnitHierarchy,
  reorderOrgUnitsDb,
  readUsers,
  renameOrgUnitDb,
  replaceAllCriteriaDb,
  sanitizeUser,
  saveThresholdsDb,
  upsertCriterionDb,
  upsertScoreDb,
  upsertSubjectDb,
  createSubjectDb,
  upsertUserDb,
  readDemoScoreBatches,
  createDemoScoreBatch,
  deleteDemoScoreBatch,
  deleteAllDemoScoreBatches,
} from './db';
import { requireAuth, requireCriteriaScope, type AuthenticatedRequest } from './middleware/auth';
import { createAuthRouter } from './routes/authRoutes';
import { writeQueue, WriteQueueFullError } from './writeQueue';
import {
  scopesOverlap,
  userHasScope,
  userHasStrictlyHigherScope,
  userHasSuperiorScope,
} from '../src/utils/scopeUtils';
import type {
  AuditLogEntry,
  CriterionItem,
  ScoreEntry,
  SubjectRecord,
  SystemLogEntry,
  SystemUser,
  ThresholdAuditEntry,
  ThresholdConfig,
} from '../src/types/emulation';

/** Tên đăng nhập luôn được lưu ở dạng chữ thường, không có khoảng trắng đầu/cuối. */
const normalizeUsername = (value: unknown): string =>
  String(value ?? '')
    .trim()
    .toLowerCase();

function isTopLevelOrgUnit(targetUnit: string): boolean {
  return readOrgUnitHierarchy().some((unit) => unit.name === targetUnit && !unit.parentName);
}

function canScoreLockedSubject(
  user: Pick<SystemUser, 'id' | 'scope'>,
  subject: SubjectRecord
): boolean {
  return isTopLevelOrgUnit(subject.group)
    ? Boolean(subject.manualScorerIds?.includes(user.id))
    : userHasStrictlyHigherScope(user.scope, subject.group);
}

function isEligibleLockedScorer(userScope: string | undefined | null, targetUnit: string): boolean {
  return isTopLevelOrgUnit(targetUnit)
    ? userHasSuperiorScope(userScope, targetUnit)
    : userHasStrictlyHigherScope(userScope, targetUnit);
}

function rejectVersionConflict(
  res: Response,
  resource: 'subjects' | 'criteria' | 'users',
  id: string,
  expected: unknown
): boolean {
  if (!Number.isInteger(expected) || (expected as number) < 0) return false;
  const currentVersion = getResourceVersion(resource, id);
  if (currentVersion === expected) return false;
  res
    .status(409)
    .json({
      ok: false,
      code: 'RESOURCE_VERSION_CONFLICT',
      error: 'Dữ liệu đã được người khác cập nhật. Vui lòng tải lại trước khi lưu.',
      currentVersion,
    });
  return true;
}

function validateAccountFields(username: unknown, name: unknown): string | null {
  const cleanUsername = String(username ?? '');
  if (cleanUsername.length < 6 && cleanUsername.toLowerCase() !== 'admin')
    return 'Tên đăng nhập phải có ít nhất 6 ký tự.';
  if (!/^[\x21-\x7E]+$/.test(cleanUsername)) {
    return 'Tên đăng nhập không được chứa dấu hoặc khoảng trắng.';
  }
  const cleanName = String(name ?? '').trim();
  if (!cleanName) return 'Họ và tên không được để trống.';
  if (Array.from(cleanName).length > 30) return 'Họ và tên không được vượt quá 30 ký tự.';
  return null;
}

export function createApiRouter(): Router {
  const router = Router();

  // Serialize every mutating API request in this Express process. Keep login
  // outside the queue because it is a read/authentication operation (token
  // secret initialization is synchronous and occurs on the same event loop).
  router.use((req, res, next) => {
    const isWrite = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
    if (!isWrite || req.path === '/auth/login') {
      next();
      return;
    }

    void writeQueue
      .enqueue(
        () =>
          new Promise<void>((resolve, reject) => {
            // A client may disconnect while this request is waiting in the queue.
            // Skip it so a closed response cannot hold the queue forever.
            if (res.destroyed) {
              resolve();
              return;
            }
            let settled = false;
            const finish = () => {
              if (settled) return;
              settled = true;
              resolve();
            };
            res.once('finish', finish);
            res.once('close', finish);
            try {
              next();
            } catch (error) {
              reject(error);
            }
          })
      )
      .catch((error: unknown) => {
        if (res.headersSent || res.destroyed) return;
        if (error instanceof WriteQueueFullError) {
          res.setHeader('Retry-After', '2');
          res.status(503).json({ ok: false, error: error.message, code: 'WRITE_QUEUE_FULL' });
          return;
        }
        console.error('[WRITE_QUEUE] Request failed:', error);
        res.status(500).json({ ok: false, error: 'Không thể xử lý yêu cầu ghi dữ liệu.' });
      });
  });

  // Public liveness probe: expose no database, queue, path or configuration details.
  router.get('/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, service: 'emulation-backend' });
  });

  router.get('/public/org-units', (_req, res) => {
    res.json({ ok: true, orgUnits: readOrgUnits(), hierarchy: readOrgUnitHierarchy() });
  });

  router.use(createAuthRouter());

  router.get('/bootstrap', requireAuth, (req: AuthenticatedRequest, res) => {
    const state = readFullState();
    const authUser = readUsers(false).find((u) => u.id === req.auth?.userId);
    const admin = Boolean(
      authUser?.isSuperAdmin ||
      authUser?.roleKey === 'reviewer' ||
      authUser?.role === 'Quản lý hệ thống'
    );
    if (!admin && authUser) {
      state.users = state.users.filter((candidate) =>
        scopesOverlap(candidate.scope, authUser.scope)
      );
    }
    res.json({
      ok: true,
      data: {
        ...state,
        users: state.users.map(sanitizeUser),
      },
    });
  });

  // Full-state replacement can overwrite changes made by another client with
  // an older snapshot. All current UI writes use resource-specific endpoints.
  router.put('/state', requireAuth, (_req, res) => {
    res.status(410).json({
      ok: false,
      error:
        'API đồng bộ toàn bộ trạng thái đã ngừng hỗ trợ để tránh ghi đè dữ liệu giữa các máy. Hãy dùng API theo từng nghiệp vụ.',
      code: 'FULL_STATE_SYNC_DISABLED',
    });
  });

  router.get('/subjects', requireAuth, (req: AuthenticatedRequest, res) => {
    const { subjects } = readFullState();
    res.json({ ok: true, subjects });
  });

  router.post('/subjects', requireAuth, (req: AuthenticatedRequest, res) => {
    const { subject, systemLog } = (req.body ?? {}) as {
      subject?: Omit<SubjectRecord, 'id'>;
      systemLog?: SystemLogEntry;
    };
    if (!subject?.name) {
      res.status(400).json({ ok: false, error: 'Thiếu thông tin quân nhân.' });
      return;
    }
    const actor = readUsers(false).find((item) => item.id === req.auth?.userId);
    const isAdmin = Boolean(
      actor?.isSuperAdmin || actor?.roleKey === 'reviewer' || actor?.role === 'Quản lý hệ thống'
    );
    if (
      (subject.scoringLocked ||
        subject.group === 'Chỉ huy Trung đoàn' ||
        (subject.manualScorerIds?.length ?? 0) > 0) &&
      !isAdmin
    ) {
      res
        .status(403)
        .json({
          ok: false,
          error: 'Chỉ Quản lý hệ thống mới được cấu hình hồ sơ chấm điểm đặc biệt.',
        });
      return;
    }
    if (subject.scoringLocked && isTopLevelOrgUnit(subject.group)) {
      const activeUsers = readUsers(false).filter((item) => item.active);
      const scorerIds = Array.isArray(subject.manualScorerIds)
        ? [...new Set(subject.manualScorerIds)]
        : [];
      const eligibleIds = new Set(
        activeUsers
          .filter((item) => isEligibleLockedScorer(item.scope, subject.group))
          .map((item) => item.id)
      );
      if (!scorerIds.length || scorerIds.some((id) => !eligibleIds.has(id))) {
        res
          .status(400)
          .json({
            ok: false,
            error:
              'Vui lòng chỉ định ít nhất một tài khoản đang hoạt động cho quân nhân thuộc đơn vị cấp cao nhất.',
          });
        return;
      }
    } else if (subject.scoringLocked) {
      subject.manualScorerIds = [];
    }
    const createdSubject = createSubjectDb(subject, systemLog);
    res.json({ ok: true, subject: createdSubject, version: createdSubject.version });
  });

  router.put('/subjects/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const { subject, systemLog, expectedVersion } = (req.body ?? {}) as {
      subject?: SubjectRecord;
      systemLog?: SystemLogEntry;
      expectedVersion?: number;
    };
    if (!subject?.id || subject.id !== req.params.id) {
      res.status(400).json({ ok: false, error: 'ID hồ sơ quân nhân không khớp.' });
      return;
    }
    if (rejectVersionConflict(res, 'subjects', subject.id, expectedVersion)) return;
    const existingSubject = readFullState().subjects.find((item) => item.id === subject.id);
    const actor = readUsers(false).find((item) => item.id === req.auth?.userId);
    const isAdmin = Boolean(
      actor?.isSuperAdmin || actor?.roleKey === 'reviewer' || actor?.role === 'Quản lý hệ thống'
    );
    const scorerAssignmentsChanged =
      JSON.stringify(existingSubject?.manualScorerIds ?? []) !==
      JSON.stringify(subject.manualScorerIds ?? []);
    const changesSpecialScoringConfig = Boolean(
      subject.scoringLocked ||
      subject.group === 'Chỉ huy Trung đoàn' ||
      (subject.manualScorerIds?.length ?? 0) > 0
    );
    if (changesSpecialScoringConfig && !isAdmin) {
      res
        .status(403)
        .json({
          ok: false,
          error: 'Chỉ Quản lý hệ thống mới được thay đổi khóa chấm hoặc tài khoản được chỉ định.',
        });
      return;
    }
    if (subject.scoringLocked && isTopLevelOrgUnit(subject.group)) {
      const activeUsers = readUsers(false).filter((item) => item.active);
      const scorerIds = Array.isArray(subject.manualScorerIds)
        ? [...new Set(subject.manualScorerIds)]
        : [];
      const eligibleIds = new Set(
        activeUsers
          .filter((item) => isEligibleLockedScorer(item.scope, subject.group))
          .map((item) => item.id)
      );
      if (!scorerIds.length || scorerIds.some((id) => !eligibleIds.has(id))) {
        res
          .status(400)
          .json({
            ok: false,
            error:
              'Vui lòng chỉ định ít nhất một tài khoản đang hoạt động cho quân nhân thuộc đơn vị cấp cao nhất.',
          });
        return;
      }
    } else if (subject.scoringLocked) {
      subject.manualScorerIds = [];
    }
    const version = upsertSubjectDb(subject, systemLog);
    res.json({ ok: true, subject: { ...subject, version }, version });
  });
  router.delete('/subjects/bulk-delete', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = readUsers(false).find((item) => item.id === req.auth?.userId);
    const isAdmin = Boolean(
      user?.isSuperAdmin || user?.roleKey === 'reviewer' || user?.role === 'Quản lý hệ thống'
    );
    if (!isAdmin) {
      res
        .status(403)
        .json({ ok: false, error: 'Chỉ Quản lý hệ thống mới có quyền xóa hồ sơ quân nhân.' });
      return;
    }
    const body = (req.body ?? {}) as { ids?: unknown; systemLogs?: SystemLogEntry[] };
    if (
      !Array.isArray(body.ids) ||
      body.ids.length === 0 ||
      body.ids.length > 1000 ||
      !body.ids.every((id): id is string => typeof id === 'string' && id.trim().length > 0)
    ) {
      res.status(400).json({ ok: false, error: 'Danh sách hồ sơ cần xóa không hợp lệ.' });
      return;
    }
    const ids = [...new Set(body.ids.map((id) => id.trim()))];
    const existingIds = new Set(readFullState().subjects.map((subject) => subject.id));
    const missingIds = ids.filter((id) => !existingIds.has(id));
    if (missingIds.length > 0) {
      res
        .status(404)
        .json({
          ok: false,
          error: `Không tìm thấy ${missingIds.length} hồ sơ trong danh sách cần xóa. Dữ liệu chưa bị thay đổi.`,
        });
      return;
    }
    deleteSubjectsDb(ids, Array.isArray(body.systemLogs) ? body.systemLogs : []);
    res.json({ ok: true, deletedCount: ids.length });
  });

  router.delete('/subjects/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = readUsers(false).find((item) => item.id === req.auth?.userId);
    const isAdmin = Boolean(
      user?.isSuperAdmin || user?.roleKey === 'reviewer' || user?.role === 'Quản lý hệ thống'
    );
    if (!isAdmin) {
      res
        .status(403)
        .json({ ok: false, error: 'Chỉ Quản lý hệ thống mới có quyền xóa hồ sơ quân nhân.' });
      return;
    }
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const subject = readFullState().subjects.find((item) => item.id === id);
    if (!subject) {
      res.status(404).json({ ok: false, error: 'Không tìm thấy hồ sơ cần xóa.' });
      return;
    }
    const { systemLog } = (req.body ?? {}) as { systemLog?: SystemLogEntry };
    deleteSubjectDb(id, systemLog);
    res.json({ ok: true });
  });

  const requireSystemAdminActor = (req: AuthenticatedRequest, res: Response) => {
    const actor = readUsers(false).find((user) => user.id === req.auth?.userId);
    const allowed = Boolean(
      actor?.isSuperAdmin || actor?.roleKey === 'reviewer' || actor?.role === 'Quản lý hệ thống'
    );
    if (!allowed || !actor) {
      res
        .status(403)
        .json({ ok: false, error: 'Chỉ Quản lý hệ thống mới được quản lý dữ liệu mẫu.' });
      return null;
    }
    return actor;
  };

  router.get('/demo-score-batches', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!requireSystemAdminActor(req, res)) return;
    res.json({ ok: true, batches: readDemoScoreBatches() });
  });

  router.post('/demo-score-batches', requireAuth, (req: AuthenticatedRequest, res) => {
    const actor = requireSystemAdminActor(req, res);
    if (!actor) return;
    try {
      const batch = createDemoScoreBatch(actor.name);
      res.status(201).json({ ok: true, batch });
    } catch (error) {
      res.status(400).json({
        ok: false,
        error: error instanceof Error ? error.message : 'Không thể tạo dữ liệu mẫu.',
      });
    }
  });

  router.delete('/demo-score-batches', requireAuth, (req: AuthenticatedRequest, res) => {
    const actor = requireSystemAdminActor(req, res);
    if (!actor) return;
    try {
      const deletedBatches = deleteAllDemoScoreBatches(actor.name);
      res.json({ ok: true, deletedBatches });
    } catch (error) {
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : 'Không thể xóa dữ liệu mẫu.',
      });
    }
  });

  router.delete('/demo-score-batches/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const actor = requireSystemAdminActor(req, res);
    if (!actor) return;
    const id = String(req.params.id ?? '');
    if (!/^demo-[0-9a-f-]{36}$/i.test(id)) {
      res.status(400).json({ ok: false, error: 'Mã đợt dữ liệu mẫu không hợp lệ.' });
      return;
    }
    try {
      deleteDemoScoreBatch(id, actor.name);
      res.json({ ok: true });
    } catch (error) {
      res.status(404).json({
        ok: false,
        error: error instanceof Error ? error.message : 'Không thể xóa đợt dữ liệu mẫu.',
      });
    }
  });

  router.get('/scores', requireAuth, (req: AuthenticatedRequest, res) => {
    const period = typeof req.query.period === 'string' ? req.query.period : '';
    const state = readFullState();
    const scores = state.scores;
    res.json({
      ok: true,
      scores: period ? scores.filter((s) => s.period === period) : scores,
    });
  });

  router.put('/scores', requireAuth, (req: AuthenticatedRequest, res) => {
    const { score, auditLog, systemLog, expectedVersion, requestId } = (req.body ?? {}) as {
      score?: ScoreEntry;
      auditLog?: AuditLogEntry;
      systemLog?: SystemLogEntry;
      expectedVersion?: number;
      requestId?: string;
    };
    if (!score?.subjectId || !score.period) {
      res.status(400).json({ ok: false, error: 'Thiếu thông tin bảng điểm.' });
      return;
    }
    const actor = readUsers(false).find((user) => user.id === req.auth?.userId);
    const actorIsAdmin = Boolean(
      actor?.isSuperAdmin || actor?.roleKey === 'reviewer' || actor?.role === 'Quản lý hệ thống'
    );
    const scoreState = readFullState();
    const subject = scoreState.subjects.find((item) => item.id === score.subjectId);
    const existingScore = scoreState.scores.find(
      (item) => item.subjectId === score.subjectId && item.period === score.period
    );
    if (!subject) {
      res.status(404).json({ ok: false, error: 'Không tìm thấy hồ sơ quân nhân cần chấm điểm.' });
      return;
    }
    const requiresManualScoring = Boolean(
      subject.scoringLocked && !isTopLevelOrgUnit(subject.group)
    );
    const canEnterManualScore =
      requiresManualScoring && Boolean(actor && canScoreLockedSubject(actor, subject));
    if (!requiresManualScoring && !actorIsAdmin && !userHasScope(actor?.scope, subject.group)) {
      res
        .status(403)
        .json({
          ok: false,
          error: 'Tài khoản chỉ được chấm điểm quân nhân thuộc đúng đơn vị được phân quyền.',
        });
      return;
    }
    if (requiresManualScoring) {
      if (!score.manualScore) {
        res
          .status(403)
          .json({
            ok: false,
            error: 'Quân nhân đã khóa chấm điểm phải được chấm bằng một điểm tổng kết thủ công.',
          });
        return;
      }
      if (!canEnterManualScore) {
        res
          .status(403)
          .json({
            ok: false,
            error:
              'Chỉ tài khoản được chỉ định mới được nhập điểm tổng kết thủ công cho quân nhân đã khóa.',
          });
        return;
      }
      if (!Number.isFinite(score.finalScore) || score.finalScore < 0 || score.finalScore > 100) {
        res
          .status(400)
          .json({ ok: false, error: 'Điểm tổng kết phải nằm trong khoảng từ 0 đến 100.' });
        return;
      }
    } else if (score.manualScore) {
      res
        .status(400)
        .json({
          ok: false,
          error:
            'Chỉ quân nhân thuộc đơn vị cấp cao nhất và đã bật Khóa chấm điểm quân nhân mới được dùng hình thức nhập điểm thủ công.',
        });
      return;
    }
    if (typeof requestId !== 'string' || requestId.trim().length < 8 || requestId.length > 128) {
      res
        .status(400)
        .json({
          ok: false,
          error: 'Thiếu mã requestId hợp lệ để chống ghi trùng.',
          code: 'REQUEST_ID_REQUIRED',
        });
      return;
    }
    const processedVersion = getProcessedScoreRequest(requestId.trim());
    if (processedVersion !== null) {
      res.json({
        ok: true,
        score: { ...score, version: processedVersion },
        version: processedVersion,
        replayed: true,
      });
      return;
    }
    if (!Number.isInteger(expectedVersion) || (expectedVersion as number) < 0) {
      res
        .status(400)
        .json({
          ok: false,
          error: 'Thiếu phiên bản dữ liệu để kiểm tra xung đột.',
          code: 'EXPECTED_VERSION_REQUIRED',
        });
      return;
    }
    const currentVersion = getScoreVersion(score.subjectId, score.period);
    if (currentVersion > 0) {
      const canReviseSavedScore = requiresManualScoring
        ? Boolean(score.manualScore && canEnterManualScore)
        : actorIsAdmin;
      if (!canReviseSavedScore) {
        res.status(403).json({
          ok: false,
          error:
            'Chỉ Quản lý toàn hệ thống hoặc Quản lý Chỉ huy Trung đoàn mới được chỉnh sửa kết quả đã lưu.',
          code: 'SCORE_REVISION_FORBIDDEN',
        });
        return;
      }
      if (typeof score.reason !== 'string' || !score.reason.trim()) {
        res.status(400).json({
          ok: false,
          error: 'Vui lòng nhập lý do chỉnh sửa kết quả đã lưu.',
          code: 'SCORE_REVISION_REASON_REQUIRED',
        });
        return;
      }
    }
    if (currentVersion !== expectedVersion) {
      res.status(409).json({
        ok: false,
        code: 'SCORE_VERSION_CONFLICT',
        error: 'Bảng điểm đã được người khác cập nhật. Vui lòng tải lại dữ liệu trước khi lưu.',
        currentVersion,
      });
      return;
    }
    const version = upsertScoreDb(score, auditLog, systemLog, requestId.trim());
    res.json({ ok: true, score: { ...score, version }, version });
  });

  router.get('/criteria', requireAuth, requireCriteriaScope, (_req, res) => {
    const { criteria } = readFullState();
    res.json({ ok: true, criteria });
  });

  router.post('/criteria', requireAuth, requireCriteriaScope, (req, res) => {
    const { criterion, systemLog, expectedVersion } = (req.body ?? {}) as {
      criterion?: CriterionItem;
      systemLog?: SystemLogEntry;
      expectedVersion?: number;
    };
    if (!criterion?.id || !criterion.name) {
      res.status(400).json({ ok: false, error: 'Thiếu thông tin tiêu chí.' });
      return;
    }
    if (rejectVersionConflict(res, 'criteria', criterion.id, expectedVersion)) return;
    const version = upsertCriterionDb(criterion, systemLog);
    res.json({ ok: true, criterion: { ...criterion, version }, version });
  });

  router.put('/criteria/:id', requireAuth, requireCriteriaScope, (req, res) => {
    const { criterion, systemLog, expectedVersion } = (req.body ?? {}) as {
      criterion?: CriterionItem;
      systemLog?: SystemLogEntry;
      expectedVersion?: number;
    };
    if (!criterion?.id || criterion.id !== req.params.id) {
      res.status(400).json({ ok: false, error: 'ID tiêu chí không khớp.' });
      return;
    }
    if (rejectVersionConflict(res, 'criteria', criterion.id, expectedVersion)) return;
    const version = upsertCriterionDb(criterion, systemLog);
    res.json({ ok: true, criterion: { ...criterion, version }, version });
  });

  router.delete('/criteria/:id', requireAuth, requireCriteriaScope, (req, res) => {
    const { systemLog } = (req.body ?? {}) as { systemLog?: SystemLogEntry };
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    deleteCriterionDb(id, systemLog);
    res.json({ ok: true });
  });

  router.post('/criteria/reset', requireAuth, requireCriteriaScope, (req, res) => {
    const { criteria, systemLog } = (req.body ?? {}) as {
      criteria?: CriterionItem[];
      systemLog?: SystemLogEntry;
    };
    if (!Array.isArray(criteria)) {
      res.status(400).json({ ok: false, error: 'Danh sách tiêu chí không hợp lệ.' });
      return;
    }
    replaceAllCriteriaDb(criteria, systemLog);
    res.json({ ok: true });
  });

  router.get('/users', requireAuth, (req: AuthenticatedRequest, res) => {
    const actor = readUsers(false).find((item) => item.id === req.auth?.userId);
    const isAdmin = Boolean(
      actor?.isSuperAdmin || actor?.roleKey === 'reviewer' || actor?.role === 'Quản lý hệ thống'
    );
    let users = readUsers(false);
    if (!isAdmin && actor) {
      users = users.filter((candidate) => scopesOverlap(candidate.scope, actor.scope));
    }
    res.json({ ok: true, users: users.map(sanitizeUser) });
  });

  router.post('/users', requireAuth, async (req, res) => {
    const { user, systemLog, expectedVersion } = (req.body ?? {}) as {
      user?: SystemUser;
      systemLog?: SystemLogEntry;
      expectedVersion?: number;
    };
    if (!user?.id || !user.username) {
      res.status(400).json({ ok: false, error: 'Thiếu thông tin tài khoản.' });
      return;
    }
    const validationError = validateAccountFields(user.username, user.name);
    if (validationError) {
      res.status(400).json({ ok: false, error: validationError });
      return;
    }
    const normalizedUser: SystemUser = { ...user, username: normalizeUsername(user.username) };
    if (rejectVersionConflict(res, 'users', normalizedUser.id, expectedVersion)) return;
    const version = await upsertUserDb(normalizedUser, systemLog);
    res.json({ ok: true, user: sanitizeUser({ ...normalizedUser, version }), version });
  });

  router.put('/users/:id', requireAuth, async (req, res) => {
    const { user, systemLog, expectedVersion } = (req.body ?? {}) as {
      user?: SystemUser;
      systemLog?: SystemLogEntry;
      expectedVersion?: number;
    };
    if (!user?.id || user.id !== req.params.id) {
      res.status(400).json({ ok: false, error: 'ID tài khoản không khớp.' });
      return;
    }
    const validationError = validateAccountFields(user.username, user.name);
    if (validationError) {
      res.status(400).json({ ok: false, error: validationError });
      return;
    }
    const normalizedUser: SystemUser = {
      ...user,
      username: user.username ? normalizeUsername(user.username) : user.username,
    };
    if (rejectVersionConflict(res, 'users', normalizedUser.id, expectedVersion)) return;
    const version = await upsertUserDb(normalizedUser, systemLog);
    res.json({ ok: true, user: sanitizeUser({ ...normalizedUser, version }), version });
  });

  router.post('/org-units', requireAuth, (req: AuthenticatedRequest, res) => {
    const actor = readUsers(false).find((user) => user.id === req.auth?.userId);
    if (
      !actor ||
      !(actor.isSuperAdmin || actor.roleKey === 'reviewer' || actor.role === 'Quản lý hệ thống')
    ) {
      res.status(403).json({ ok: false, error: 'Không có quyền quản lý đơn vị.' });
      return;
    }
    const { name, parentName, systemLog } = (req.body ?? {}) as {
      name?: string;
      parentName?: string | null;
      systemLog?: SystemLogEntry;
    };
    if (!name?.trim()) {
      res.status(400).json({ ok: false, error: 'Thiếu tên đơn vị.' });
      return;
    }
    if (parentName?.trim() && !readOrgUnits().includes(parentName.trim())) {
      res.status(400).json({ ok: false, error: 'Đơn vị cấp trên không tồn tại.' });
      return;
    }
    const cleanParent = parentName?.trim() || null;
    const unitKey = cleanParent ? `${cleanParent} / ${name.trim()}` : name.trim();
    if (
      readOrgUnits().some(
        (unit) => unit.toLocaleLowerCase('vi') === unitKey.toLocaleLowerCase('vi')
      )
    ) {
      res.status(409).json({ ok: false, error: 'Đơn vị đã tồn tại trong nhánh này.' });
      return;
    }
    addOrgUnitDb(name.trim(), systemLog, cleanParent);
    res.json({ ok: true });
  });

  router.put('/org-units', requireAuth, (req: AuthenticatedRequest, res) => {
    const actor = readUsers(false).find((user) => user.id === req.auth?.userId);
    if (
      !actor ||
      !(actor.isSuperAdmin || actor.roleKey === 'reviewer' || actor.role === 'Quản lý hệ thống')
    ) {
      res.status(403).json({ ok: false, error: 'Không có quyền quản lý đơn vị.' });
      return;
    }
    const { prevName, nextName, parentName, systemLog } = (req.body ?? {}) as {
      prevName?: string;
      nextName?: string;
      parentName?: string | null;
      systemLog?: SystemLogEntry;
    };
    if (!prevName?.trim() || !nextName?.trim()) {
      res.status(400).json({ ok: false, error: 'Thiếu tên đơn vị.' });
      return;
    }
    const cleanPrev = prevName.trim();
    const cleanNext = nextName.trim();
    const cleanParent = parentName?.trim() || null;
    if (cleanParent && !readOrgUnits().includes(cleanParent)) {
      res.status(400).json({ ok: false, error: 'Đơn vị cấp trên không tồn tại.' });
      return;
    }
    if (
      cleanParent &&
      (cleanParent === cleanPrev || getOrgUnitDescendants(cleanPrev).includes(cleanParent))
    ) {
      res
        .status(400)
        .json({
          ok: false,
          error: 'Không thể chọn chính đơn vị này hoặc đơn vị cấp dưới làm đơn vị cấp trên.',
        });
      return;
    }
    const nextKey = cleanParent ? `${cleanParent} / ${cleanNext}` : cleanNext;
    const descendants = new Set(getOrgUnitDescendants(cleanPrev));
    if (
      readOrgUnits().some(
        (unit) =>
          !descendants.has(unit) && unit.toLocaleLowerCase('vi') === nextKey.toLocaleLowerCase('vi')
      )
    ) {
      res.status(409).json({ ok: false, error: 'Đơn vị đích đã tồn tại trong nhánh này.' });
      return;
    }
    renameOrgUnitDb(cleanPrev, cleanNext, systemLog, cleanParent);
    res.json({ ok: true });
  });

  router.put('/org-units/order', requireAuth, (req: AuthenticatedRequest, res) => {
    const actor = readUsers(false).find((user) => user.id === req.auth?.userId);
    if (
      !actor ||
      !(actor.isSuperAdmin || actor.roleKey === 'reviewer' || actor.role === 'Quản lý hệ thống')
    ) {
      res.status(403).json({ ok: false, error: 'Không có quyền sắp xếp đơn vị.' });
      return;
    }
    const { names, systemLog } = (req.body ?? {}) as {
      names?: unknown;
      systemLog?: SystemLogEntry;
    };
    if (!Array.isArray(names) || !names.every((name): name is string => typeof name === 'string')) {
      res.status(400).json({ ok: false, error: 'Danh sách thứ tự đơn vị không hợp lệ.' });
      return;
    }
    try {
      reorderOrgUnitsDb(names, systemLog);
      res.json({ ok: true, orgUnits: readOrgUnits(), hierarchy: readOrgUnitHierarchy() });
    } catch (error) {
      res
        .status(400)
        .json({
          ok: false,
          error: error instanceof Error ? error.message : 'Không thể lưu thứ tự đơn vị.',
        });
    }
  });

  router.get('/org-units/:name/descendants', requireAuth, (req, res) => {
    const rawName = Array.isArray(req.params.name) ? req.params.name[0] : req.params.name;
    res.json({ ok: true, units: getOrgUnitDescendants(decodeURIComponent(rawName)) });
  });

  router.delete('/org-units/:name', requireAuth, (req: AuthenticatedRequest, res) => {
    const actor = readUsers(false).find((user) => user.id === req.auth?.userId);
    if (
      !actor ||
      !(actor.isSuperAdmin || actor.roleKey === 'reviewer' || actor.role === 'Quản lý hệ thống')
    ) {
      res.status(403).json({ ok: false, error: 'Không có quyền quản lý đơn vị.' });
      return;
    }
    const { systemLog } = (req.body ?? {}) as { systemLog?: SystemLogEntry };
    const rawName = Array.isArray(req.params.name) ? req.params.name[0] : req.params.name;
    deleteOrgUnitDb(decodeURIComponent(rawName), systemLog);
    res.json({ ok: true });
  });

  router.put('/thresholds', requireAuth, (req, res) => {
    const { thresholds, audit, systemLog } = (req.body ?? {}) as {
      thresholds?: ThresholdConfig;
      audit?: ThresholdAuditEntry;
      systemLog?: SystemLogEntry;
    };
    if (!thresholds) {
      res.status(400).json({ ok: false, error: 'Thiếu cấu hình ngưỡng.' });
      return;
    }
    saveThresholdsDb(thresholds, audit, systemLog);
    res.json({ ok: true });
  });

  router.post('/notifications/read-all', requireAuth, (_req, res) => {
    markAllNotificationsReadDb();
    res.json({ ok: true });
  });

  router.get('/system-logs', requireAuth, (_req, res) => {
    const { systemLogs } = readFullState();
    res.json({ ok: true, systemLogs });
  });

  router.post('/system-logs', requireAuth, (req, res) => {
    const { systemLog } = (req.body ?? {}) as { systemLog?: SystemLogEntry };
    if (!systemLog?.id) {
      res.status(400).json({ ok: false, error: 'Thiếu nhật ký hệ thống.' });
      return;
    }
    appendSystemLogDb(systemLog);
    res.json({ ok: true });
  });

  return router;
}
