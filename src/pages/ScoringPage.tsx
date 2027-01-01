import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { ClassificationReferenceSection } from '../components/ClassificationReferenceSection';
import { Article14ScoringSection } from '../components/scoring/Article14ScoringSection';
import { ScoringSummaryPanel } from '../components/scoring/ScoringSummaryPanel';
import { ScoringSubjectSelector } from '../components/scoring/ScoringSubjectSelector';
import { CriteriaScoringSection } from '../components/scoring/CriteriaScoringSection';
import { BonusPenaltyScoringSection } from '../components/scoring/BonusPenaltyScoringSection';
import { Layout } from '../components/Layout';
import { useAppData } from '../context/AppDataContext';
import {
  hasSystemWideScope,
  parseUserScopes,
  userHasScope,
  userHasStrictlyHigherScope,
} from '../utils/scopeUtils';
import { apiGetOrgUnitHierarchy } from '../utils/apiClient';
import { getHiddenSingleTopLevelUnit, isRootOrgUnit } from '../utils/orgUnitDisplay';
import { useScoringSubjectSelection } from '../hooks/useScoringSubjectSelection';
import { useScoringCriteria, type CriteriaSection } from '../hooks/useScoringCriteria';
import { matchesSimpleQuery } from '../utils/searchText';
import { createScoringSnapshot, hasScoringChanges } from '../utils/scoringSnapshot';
import {
  ARTICLE_14_PENALTY_POINTS,
  calculatePenaltyTotal,
} from '../context/scoring/appDataScoring';
import type { CriteriaScoreBreakdown, ScoreEvent } from '../types/emulation';

export function ScoringPage() {
  const {
    isAdmin,
    currentUser,
    subjects,
    scores,
    criteria,
    orgUnits,
    selectedMonth,
    setSelectedMonth,
    selectedMonthShort,
    selectedSubjectId,
    globalSearch,
    computeFinalScore,
    saveScoreRecord,
    navigate,
    showToast,
  } = useAppData();

  const canManageCriteria = hasSystemWideScope(currentUser?.scope);
  const [unitHierarchy, setUnitHierarchy] = useState<
    Array<{ name: string; parentName: string | null }>
  >([]);

  useEffect(() => {
    let active = true;
    apiGetOrgUnitHierarchy()
      .then((items) => {
        if (active) setUnitHierarchy(items);
      })
      .catch(() => {
        if (active) setUnitHierarchy(orgUnits.map((name) => ({ name, parentName: null })));
      });
    return () => {
      active = false;
    };
  }, [orgUnits]);

  const scoringOrgUnits = useMemo(() => {
    if (
      isAdmin ||
      parseUserScopes(currentUser?.scope).some(
        (scope) => scope.trim().toLocaleLowerCase('vi') === 'toàn hệ thống'
      )
    ) {
      return orgUnits;
    }
    const normalizeUnit = (value: string) =>
      value
        .split(' / ')
        .map((part) => part.trim())
        .filter(Boolean)
        .join(' / ')
        .toLocaleLowerCase('vi');
    const linkedUnits = new Set(parseUserScopes(currentUser?.scope).map(normalizeUnit));
    subjects.forEach((subject) => {
      if (subject.scoringLocked && currentUser?.id) {
        const isTopLevel = isRootOrgUnit(subject.group, orgUnits, unitHierarchy);
        const canView = isTopLevel
          ? Boolean(subject.manualScorerIds?.includes(currentUser.id)) ||
            userHasScope(currentUser.scope, subject.group)
          : userHasScope(currentUser.scope, subject.group) ||
            userHasStrictlyHigherScope(currentUser.scope, subject.group);
        if (canView) linkedUnits.add(normalizeUnit(subject.group));
      }
    });
    return orgUnits.filter((unit) => linkedUnits.has(normalizeUnit(unit)));
  }, [isAdmin, currentUser, orgUnits, subjects, unitHierarchy]);

  const hiddenTopLevelUnit = useMemo(
    () => getHiddenSingleTopLevelUnit(scoringOrgUnits, unitHierarchy),
    [unitHierarchy, scoringOrgUnits]
  );

  const visibleScoringSubjects = useMemo(
    () =>
      subjects.filter((subject) => {
        if (!currentUser) return false;
        const isTopLevel = isRootOrgUnit(subject.group, orgUnits, unitHierarchy);
        if (!subject.scoringLocked || isTopLevel) {
          return (
            isAdmin ||
            userHasScope(currentUser.scope, subject.group) ||
            userHasStrictlyHigherScope(currentUser.scope, subject.group)
          );
        }
        return (
          userHasScope(currentUser.scope, subject.group) ||
          userHasStrictlyHigherScope(currentUser.scope, subject.group)
        );
      }),
    [subjects, currentUser, isAdmin, unitHierarchy, orgUnits]
  );

  const unscorableLockedSubjectIds = useMemo(
    () =>
      new Set(
        visibleScoringSubjects
          .filter(
            (subject) =>
              subject.scoringLocked &&
              !isRootOrgUnit(subject.group, orgUnits, unitHierarchy) &&
              !(currentUser && userHasStrictlyHigherScope(currentUser.scope, subject.group))
          )
          .map((subject) => subject.id)
      ),
    [visibleScoringSubjects, currentUser, unitHierarchy, orgUnits]
  );

  const {
    unitFilter,
    setUnitFilter,
    unitSubjects,
    subjectId,
    setSubjectId,
    currentSubject,
    scoreStatusMap,
  } = useScoringSubjectSelection({
    subjects: visibleScoringSubjects,
    scores,
    selectedMonth,
    selectedSubjectId,
  });

  useEffect(() => {
    if (unitFilter !== 'all' && !scoringOrgUnits.includes(unitFilter)) {
      setUnitFilter('all');
    }
  }, [unitFilter, scoringOrgUnits, setUnitFilter]);

  const currentSubjectIsTopLevel = Boolean(
    currentSubject && isRootOrgUnit(currentSubject.group, orgUnits, unitHierarchy)
  );
  const canManageManualScore = Boolean(
    currentSubject?.scoringLocked &&
    currentUser &&
    (currentSubjectIsTopLevel
      ? currentSubject.manualScorerIds?.includes(currentUser.id)
      : userHasStrictlyHigherScope(currentUser.scope, currentSubject.group))
  );

  const { sections, allScorableItems, maxCriteriaTotal, defaultBreakdown, zeroBreakdown } =
    useScoringCriteria(criteria);

  const existingRecord = useMemo(
    () =>
      subjectId
        ? scores.find((s) => s.subjectId === subjectId && s.period === selectedMonth)
        : undefined,
    [scores, subjectId, selectedMonth]
  );

  const [criteriaValues, setCriteriaValues] = useState<CriteriaScoreBreakdown>(zeroBreakdown);
  const [selfCriteriaValues, setSelfCriteriaValues] =
    useState<CriteriaScoreBreakdown>(defaultBreakdown);
  const [commanderScoreTouched, setCommanderScoreTouched] = useState(false);
  const [criterionNotes, setCriterionNotes] = useState<Record<string, string>>({});
  const [events, setEvents] = useState<ScoreEvent[]>([]);
  const [reason, setReason] = useState<string>('');
  const [manualScoreInput, setManualScoreInput] = useState('');
  const [manualNote, setManualNote] = useState('');
  const [recordStatus, setRecordStatus] = useState<
    'Chưa chọn quân nhân' | 'Đang chấm điểm' | 'Đã lưu'
  >('Chưa chọn quân nhân');
  const [criteriaSectionExpanded, setCriteriaSectionExpanded] = useState(false);
  const [article14Checked, setArticle14Checked] = useState(false);
  const [article14Items, setArticle14Items] = useState<number[]>([]);
  const [article14Expanded, setArticle14Expanded] = useState(false);
  const isArticle14Violated = article14Checked || article14Items.length > 0;
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [baselineReadyFor, setBaselineReadyFor] = useState('');
  const scoringContextKey = currentSubject ? `${currentSubject.id}::${selectedMonth}` : '';
  const baselineContextRef = useRef(scoringContextKey);
  if (baselineContextRef.current !== scoringContextKey) {
    baselineContextRef.current = scoringContextKey;
    setBaselineReadyFor('');
  }
  const currentSnapshot = useMemo(
    () =>
      createScoringSnapshot(
        criteriaValues,
        events,
        article14Checked,
        article14Items,
        criteria,
        criterionNotes,
        selfCriteriaValues,
        commanderScoreTouched
      ),
    [
      criteriaValues,
      selfCriteriaValues,
      commanderScoreTouched,
      criterionNotes,
      events,
      article14Checked,
      article14Items,
      criteria,
    ]
  );
  const hasChanges = hasScoringChanges({
    hasSubject: Boolean(currentSubject),
    hasExistingRecord: Boolean(existingRecord),
    currentSnapshot,
    savedSnapshot,
    criteriaValues,
    allScorableItems,
  });
  const requiresAdjustmentReason = Boolean(
    existingRecord && existingRecord.finalized !== false && hasChanges && isAdmin
  );

  // Chỉ chụp snapshot gốc sau khi effect nạp dữ liệu của quân nhân hoàn tất.
  // Tránh lấy state của quân nhân trước đó làm baseline khi vừa đổi quân nhân.
  useEffect(() => {
    if (scoringContextKey && baselineReadyFor === scoringContextKey) {
      setSavedSnapshot(currentSnapshot);
      setBaselineReadyFor('');
    }
  }, [baselineReadyFor, scoringContextKey, currentSnapshot]);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setManualScoreInput(existingRecord ? String(existingRecord.finalScore) : '');
    setManualNote(existingRecord?.manualNote ?? '');
    if (existingRecord) {
      const mergedCriteria: CriteriaScoreBreakdown = { ...zeroBreakdown };
      allScorableItems.forEach((item) => {
        if (existingRecord.criteria[item.code] !== undefined) {
          mergedCriteria[item.code] = Math.min(
            item.max,
            Math.max(0, existingRecord.criteria[item.code])
          );
        }
      });
      setCriteriaValues(mergedCriteria);
      setSelfCriteriaValues(existingRecord.selfCriteria ?? mergedCriteria);
      setCommanderScoreTouched(existingRecord.finalized ?? true);
      setCriterionNotes(existingRecord.criterionNotes ?? {});
      setEvents(existingRecord.events);
      // Khôi phục đầy đủ trạng thái Điều 14 từ bản ghi đã lưu để có thể chỉnh sửa.
      setArticle14Checked(Boolean(existingRecord.article14Violation));
      setArticle14Items(
        (existingRecord.article14Items ?? [])
          .map((item) => Number(item))
          .filter((item) => Number.isInteger(item) && item >= 1 && item <= 12)
      );
      // Lý do của lần lưu trước thuộc lịch sử; mỗi lần chỉnh sửa phải nhập lý do mới.
      setReason('');
      setRecordStatus(existingRecord.status);
    } else {
      setCriteriaValues(defaultBreakdown);
      setSelfCriteriaValues(defaultBreakdown);
      setCommanderScoreTouched(false);
      setCriterionNotes({});
      setEvents([]);
      setArticle14Checked(false);
      setArticle14Items([]);
      setReason('');
      setRecordStatus(subjectId ? 'Đang chấm điểm' : 'Chưa chọn quân nhân');
    }
    setBaselineReadyFor(scoringContextKey);
  }, [
    existingRecord,
    subjectId,
    selectedMonth,
    defaultBreakdown,
    zeroBreakdown,
    allScorableItems,
    scoringContextKey,
  ]);

  const updateCriterionValue = (code: string, raw: string, max: number) => {
    let val = parseFloat(raw);
    if (Number.isNaN(val)) val = 0;
    if (val > max) val = max;
    if (val < 0) val = 0;
    setCriteriaValues((prev) => ({ ...prev, [code]: val }));
    setCommanderScoreTouched(true);
  };

  const updateSelfCriterionValue = (code: string, raw: string, max: number) => {
    let val = parseFloat(raw);
    if (Number.isNaN(val)) val = 0;
    if (val > max) val = max;
    if (val < 0) val = 0;
    setSelfCriteriaValues((prev) => ({ ...prev, [code]: val }));
  };

  const toggleSection = (code: string) => {
    setExpandedSections((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  const visibleSections = useMemo(() => {
    if (!globalSearch.trim()) return sections;
    return sections
      .map((sec) => {
        const mainMatches = matchesSimpleQuery(globalSearch, [sec.section.code, sec.section.name]);
        if (mainMatches) return sec;
        const matchingItems = sec.items.filter((it) =>
          matchesSimpleQuery(globalSearch, [it.code, it.name, it.desc])
        );
        if (matchingItems.length === 0) return null;
        return { ...sec, items: matchingItems };
      })
      .filter((x): x is CriteriaSection => x !== null);
  }, [sections, globalSearch]);

  const criteriaSum = useMemo(
    () =>
      Math.round(
        allScorableItems.reduce((acc, item) => acc + (criteriaValues[item.code] ?? 0), 0) * 10
      ) / 10,
    [allScorableItems, criteriaValues]
  );
  const scoreCriteriaSum = criteriaSum;

  const rawBonusTotal = events.filter((e) => e.points >= 0).reduce((acc, e) => acc + e.points, 0);
  const appliedBonus = Math.min(5, rawBonusTotal);

  const penaltyTotal = calculatePenaltyTotal(events);
  const article14Penalty = isArticle14Violated ? ARTICLE_14_PENALTY_POINTS : 0;

  const finalScore = computeFinalScore(
    scoreCriteriaSum,
    appliedBonus,
    penaltyTotal + article14Penalty
  );

  const handleSave = () => {
    if (!currentSubject) {
      showToast('Vui lòng chọn quân nhân cần chấm điểm trước khi lưu.', 'error');
      document
        .getElementById('score-subject-list')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (existingRecord && existingRecord.finalized !== false && !isAdmin) {
      showToast(
        'Chỉ Quản lý toàn hệ thống hoặc Quản lý Chỉ huy Trung đoàn mới được chỉnh sửa kết quả đã lưu.',
        'error'
      );
      return;
    }
    if (existingRecord && existingRecord.finalized !== false && !reason.trim()) {
      showToast('Vui lòng nhập lý do chỉnh sửa trước khi lưu.', 'error');
      document.getElementById('adjust-reason')?.focus();
      return;
    }
    const res = saveScoreRecord({
      subjectId: currentSubject.id,
      period: selectedMonth,
      criteria: criteriaValues,
      selfCriteria: selfCriteriaValues,
      criterionNotes,
      article14Violation: isArticle14Violated,
      article14Items: article14Items.map(String),
      events,
      reason,
      finalScore,
      finalized: commanderScoreTouched || Boolean(existingRecord?.finalized),
    });
    if (!res.ok) {
      showToast(res.error || 'Vui lòng kiểm tra lại thông tin.', 'error');
      document.getElementById('adjust-reason')?.focus();
      return;
    }
    setRecordStatus('Đã lưu');
    setCommanderScoreTouched(commanderScoreTouched || Boolean(existingRecord?.finalized));
    setSavedSnapshot(currentSnapshot);
    setReason('');
    showToast('Đã lưu kết quả chấm điểm thành công.');
  };

  const handleManualSave = () => {
    if (!currentSubject || !canManageManualScore) {
      showToast('Bạn không có quyền nhập điểm thủ công cho hồ sơ này.', 'error');
      return;
    }
    const scoreValue = Number(manualScoreInput);
    if (
      !manualScoreInput.trim() ||
      !Number.isFinite(scoreValue) ||
      scoreValue < 0 ||
      scoreValue > 100
    ) {
      showToast('Điểm tổng kết phải nằm trong khoảng từ 0 đến 100.', 'error');
      return;
    }
    if (existingRecord && !reason.trim()) {
      showToast('Vui lòng nhập lý do chỉnh sửa trước khi lưu.', 'error');
      return;
    }
    const res = saveScoreRecord({
      subjectId: currentSubject.id,
      period: selectedMonth,
      criteria: {},
      events: [],
      reason,
      finalScore: Math.round(scoreValue * 10) / 10,
      manualScore: true,
      manualNote,
    });
    if (!res.ok) {
      showToast(res.error || 'Không thể lưu điểm thủ công.', 'error');
      return;
    }
    setRecordStatus('Đã lưu');
    setReason('');
    showToast('Đã lưu điểm tổng kết thủ công.');
  };

  const isManualScoring = Boolean(currentSubject?.scoringLocked && !currentSubjectIsTopLevel);
  const statusTextCls = recordStatus === 'Đã lưu' ? 'text-success' : 'text-on-surface-variant';

  return (
    <Layout title="Chấm điểm thi đua">
      <ScoringSubjectSelector
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
        orgUnits={scoringOrgUnits}
        hiddenTopLevelUnit={hiddenTopLevelUnit}
        unitFilter={unitFilter}
        setUnitFilter={setUnitFilter}
        subjectId={subjectId}
        setSubjectId={setSubjectId}
        unitSubjects={unitSubjects}
        unscorableSubjectIds={unscorableLockedSubjectIds}
        currentSubject={currentSubject}
        scoreStatusMap={scoreStatusMap}
        recordStatus={recordStatus}
        statusTextCls={statusTextCls}
        onOpenHistory={() => navigate('history')}
      />

      {/* Two-Column Workspace: Left Form + Right Summary */}
      {!currentSubject ? (
        <section className="bg-surface-container-lowest border border-dashed border-outline-variant rounded-xl p-8 sm:p-12 text-center flex flex-col items-center justify-center gap-3 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-surface-container-low text-on-surface-variant flex items-center justify-center">
            <Search className="w-5 h-5" />
          </div>
          <div className="max-w-md">
            <h2 className="font-title text-[16px] leading-6 font-semibold text-on-surface">
              Chưa chọn quân nhân chấm điểm
            </h2>
            <p className="font-body text-[13px] leading-5 text-on-surface-variant mt-1">
              Vui lòng chọn đơn vị, sau đó chọn quân nhân trong danh sách phía trên để hiển thị biểu
              mẫu chấm điểm.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              document
                .getElementById('score-subject-list')
                ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
            className="mt-1 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all"
          >
            <Search className="w-4 h-4" />
            <span>Chọn quân nhân</span>
          </button>
        </section>
      ) : isManualScoring ? (
        <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5 flex flex-col gap-4">
          <div>
            <h2 className="font-title text-[16px] font-semibold text-on-surface">
              Nhập điểm tổng kết thủ công
            </h2>
            <p className="mt-1 font-body text-[13px] leading-5 text-on-surface-variant">
              Hồ sơ này không chấm theo từng tiêu chí. Điểm được nhập trực tiếp và dùng để xếp loại
              trong kỳ {selectedMonthShort}.
            </p>
          </div>
          {!canManageManualScore ? (
            <p className="rounded-lg bg-surface-container-low p-3 text-[13px] text-on-surface-variant">
              Bạn chỉ có thể nhập điểm tổng kết thủ công khi được chỉ định chấm điểm cho quân nhân
              này.
            </p>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 font-label text-[12px] font-medium text-on-surface-variant">
                  Điểm tổng kết (0–100)
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={manualScoreInput}
                    onChange={(event) => setManualScoreInput(event.target.value)}
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5 font-label text-[12px] font-medium text-on-surface-variant">
                  Ghi chú
                  <textarea
                    rows={2}
                    value={manualNote}
                    onChange={(event) => setManualNote(event.target.value)}
                    placeholder="Nhập ghi chú hoặc căn cứ chấm điểm..."
                    className="w-full resize-y rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none"
                  />
                </label>
              </div>
              {existingRecord && (
                <label className="flex flex-col gap-1.5 font-label text-[12px] font-medium text-on-surface-variant">
                  Lý do chỉnh sửa
                  <textarea
                    id="adjust-reason"
                    rows={2}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder="Nêu lý do thay đổi điểm đã lưu..."
                    className="w-full resize-y rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none"
                  />
                </label>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleManualSave}
                  className="rounded-lg bg-primary px-5 py-2.5 text-[13px] font-semibold text-on-primary hover:opacity-90"
                >
                  Lưu điểm thủ công
                </button>
              </div>
            </>
          )}
        </section>
      ) : (
        <>
          {existingRecord && existingRecord.finalized !== false && !isAdmin && (
            <div className="rounded-xl border border-outline-variant bg-surface-container-low p-4 text-[13px] leading-5 text-on-surface-variant">
              Kết quả này đã được lưu. Chỉ Quản lý toàn hệ thống hoặc Quản lý Chỉ huy Trung đoàn mới
              có quyền chỉnh sửa.
            </div>
          )}
          <fieldset
            disabled={Boolean(existingRecord && existingRecord.finalized !== false) && !isAdmin}
            className="contents"
          >
            <div className="flex flex-col gap-6">
              <CriteriaScoringSection
                expanded={criteriaSectionExpanded}
                onExpandedChange={setCriteriaSectionExpanded}
                globalSearch={globalSearch}
                sections={sections}
                visibleSections={visibleSections}
                expandedSections={expandedSections}
                criteriaValues={criteriaValues}
                selfCriteriaValues={selfCriteriaValues}
                criterionNotes={criterionNotes}
                onToggleSection={toggleSection}
                onUpdateCriterionValue={updateCriterionValue}
                onUpdateSelfCriterionValue={updateSelfCriterionValue}
                onUpdateCriterionNote={(code, note) =>
                  setCriterionNotes((previous) => ({ ...previous, [code]: note }))
                }
                isTopLevelSubject={currentSubjectIsTopLevel}
              />

              <BonusPenaltyScoringSection
                criteria={criteria}
                events={events}
                setEvents={setEvents}
                selectedMonthShort={selectedMonthShort}
                canManageCriteria={canManageCriteria}
                appliedBonus={appliedBonus}
                penaltyTotal={penaltyTotal}
                rawBonusTotal={rawBonusTotal}
              />

              <Article14ScoringSection
                expanded={article14Expanded}
                onExpandedChange={setArticle14Expanded}
                selectedItems={article14Items}
                onSelectedItemsChange={setArticle14Items}
                onCheckedChange={setArticle14Checked}
              />
            </div>

            <ScoringSummaryPanel
              selectedMonthShort={selectedMonthShort}
              isArticle14Violated={isArticle14Violated}
              criteriaSum={scoreCriteriaSum}
              maxCriteriaTotal={maxCriteriaTotal}
              appliedBonus={appliedBonus}
              penaltyTotal={penaltyTotal}
              article14Penalty={article14Penalty}
              finalScore={finalScore}
              requiresAdjustmentReason={requiresAdjustmentReason}
              reason={reason}
              onReasonChange={setReason}
              hasChanges={hasChanges}
              onCancelChanges={() => {
                if (!savedSnapshot) return;
                try {
                  const parsed = JSON.parse(savedSnapshot);
                  setCriteriaValues(parsed.criteriaValues ?? {});
                  setSelfCriteriaValues(parsed.selfCriteriaValues ?? parsed.criteriaValues ?? {});
                  setCommanderScoreTouched(Boolean(parsed.commanderScoreTouched));
                  setCriterionNotes(parsed.criterionNotes ?? {});
                  setEvents(parsed.events ?? []);
                  setArticle14Checked(Boolean(parsed.article14Checked));
                  setArticle14Items(
                    Array.isArray(parsed.article14Items) ? parsed.article14Items : []
                  );
                  showToast('Đã hủy các thay đổi chưa lưu.');
                } catch {
                  // ignore
                }
              }}
              onSave={handleSave}
            />
          </fieldset>
        </>
      )}

      {/* Evaluation & Classification Reference Table */}
      {currentSubject && <ClassificationReferenceSection />}
    </Layout>
  );
}
