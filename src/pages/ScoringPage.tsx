import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  MinusCircle,
  Plus,
  PlusCircle,
  Search,
  X,
} from 'lucide-react';
import { ClassificationReferenceSection } from '../components/ClassificationReferenceSection';
import { Article14ScoringSection } from '../components/scoring/Article14ScoringSection';
import { ScoringSummaryPanel } from '../components/scoring/ScoringSummaryPanel';
import { ScoringSubjectSelector } from '../components/scoring/ScoringSubjectSelector';
import { CriteriaScoringSection } from '../components/scoring/CriteriaScoringSection';
import { ScoringPresetEditor } from '../components/scoring/ScoringPresetEditor';
import { ScoringPresetAddForm } from '../components/scoring/ScoringPresetAddForm';
import { ScoringPresetRow } from '../components/scoring/ScoringPresetRow';
import { BonusPenaltyScoringSection } from '../components/scoring/BonusPenaltyScoringSection';
import { Layout } from '../components/Layout';
import { useAppData } from '../context/AppDataContext';
import { hasSystemWideScope } from '../utils/scopeUtils';
import { useScoringSubjectSelection } from '../hooks/useScoringSubjectSelection';
import { useScoringCriteria, type CriteriaSection } from '../hooks/useScoringCriteria';
import { matchesSimpleQuery } from '../utils/searchText';
import { createScoringSnapshot, hasScoringChanges } from '../utils/scoringSnapshot';
import type {
  CriteriaScoreBreakdown,
  ScoreEvent,
} from '../types/emulation';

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

  const {
    unitFilter,
    setUnitFilter,
    unitSubjects,
    subjectId,
    setSubjectId,
    subjectQuery,
    setSubjectQuery,
    subjectDropdownOpen,
    setSubjectDropdownOpen,
    currentSubject,
    scoreStatusMap,
    filteredSubjects,
  } = useScoringSubjectSelection({
    subjects,
    scores,
    selectedMonth,
    selectedSubjectId,
  });

  const {
    sections,
    allScorableItems,
    maxCriteriaTotal,
    defaultBreakdown,
  } = useScoringCriteria(criteria);

  const existingRecord = useMemo(
    () =>
      subjectId
        ? scores.find((s) => s.subjectId === subjectId && s.period === selectedMonth)
        : undefined,
    [scores, subjectId, selectedMonth],
  );

  const [criteriaValues, setCriteriaValues] =
    useState<CriteriaScoreBreakdown>(defaultBreakdown);
  const [criterionNotes, setCriterionNotes] = useState<Record<string, string>>({});
  const [events, setEvents] = useState<ScoreEvent[]>([]);
  const [reason, setReason] = useState<string>('');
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
  const baselineContextRef = React.useRef(scoringContextKey);
  if (baselineContextRef.current !== scoringContextKey) {
    baselineContextRef.current = scoringContextKey;
    setBaselineReadyFor('');
  }
  const currentSnapshot = useMemo(
    () => createScoringSnapshot(criteriaValues, events, article14Checked, article14Items, criteria),
    [criteriaValues, events, article14Checked, article14Items, criteria],
  );
  const hasChanges = hasScoringChanges({
    hasSubject: Boolean(currentSubject),
    hasExistingRecord: Boolean(existingRecord),
    currentSnapshot,
    savedSnapshot,
    criteriaValues,
    allScorableItems,
  });
  const requiresAdjustmentReason = Boolean(existingRecord && hasChanges && isAdmin);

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
    if (existingRecord) {
      const mergedCriteria: CriteriaScoreBreakdown = { ...defaultBreakdown };
      allScorableItems.forEach((item) => {
        if (existingRecord.criteria[item.code] !== undefined) {
          mergedCriteria[item.code] = Math.min(
            item.max,
            Math.max(0, existingRecord.criteria[item.code]),
          );
        }
      });
      setCriteriaValues(mergedCriteria);
      setCriterionNotes(existingRecord.criterionNotes ?? {});
      setEvents(existingRecord.events);
      // Lý do của lần lưu trước thuộc lịch sử; mỗi lần chỉnh sửa phải nhập lý do mới.
      setReason('');
      setRecordStatus(existingRecord.status);
    } else {
      setCriteriaValues(defaultBreakdown);
      setCriterionNotes({});
      setEvents([]);
      setReason('');
      setRecordStatus(subjectId ? 'Đang chấm điểm' : 'Chưa chọn quân nhân');
    }
    setBaselineReadyFor(scoringContextKey);
  }, [existingRecord, subjectId, selectedMonth, defaultBreakdown, allScorableItems, scoringContextKey]);


  const updateCriterionValue = (code: string, raw: string, max: number) => {
    let val = parseFloat(raw);
    if (Number.isNaN(val)) val = 0;
    if (val > max) val = max;
    if (val < 0) val = 0;
    setCriteriaValues((prev) => ({ ...prev, [code]: val }));
  };

  const allChecked =
    allScorableItems.length > 0 &&
    allScorableItems.every((item) => (criteriaValues[item.code] ?? 0) > 0);

  const fillMaxSection = (sec: CriteriaSection) => {
    const secAllChecked =
      sec.items.length > 0 &&
      sec.items.every((item) => (criteriaValues[item.code] ?? 0) > 0);
    setCriteriaValues((prev) => {
      const next = { ...prev };
      sec.items.forEach((item) => {
        next[item.code] = secAllChecked ? 0 : item.max;
      });
      return next;
    });
    showToast(
      secAllChecked
        ? `Đã bỏ chọn tất cả tiêu chí mục ${sec.section.code}.`
        : `Đã chọn tất cả tiêu chí mục ${sec.section.code}.`,
    );
  };

  const fillAllMax = () => {
    const next: CriteriaScoreBreakdown = {};
    allScorableItems.forEach((item) => {
      next[item.code] = allChecked ? 0 : item.max;
    });
    setCriteriaValues(next);
    showToast(allChecked ? 'Đã bỏ chọn tất cả tiêu chí.' : 'Đã chọn tất cả tiêu chí.');
  };

  const toggleSection = (code: string) => {
    setExpandedSections((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  const visibleSections = useMemo(() => {
    if (!globalSearch.trim()) return sections;
    return sections
      .map((sec) => {
        const mainMatches = matchesSimpleQuery(globalSearch, [
          sec.section.code,
          sec.section.name,
        ]);
        if (mainMatches) return sec;
        const matchingItems = sec.items.filter((it) =>
          matchesSimpleQuery(globalSearch, [it.code, it.name, it.desc]),
        );
        if (matchingItems.length === 0) return null;
        return { ...sec, items: matchingItems };
      })
      .filter((x): x is CriteriaSection => x !== null);
  }, [sections, globalSearch]);

  const criteriaSum = useMemo(
    () =>
      Math.round(
        allScorableItems.reduce((acc, item) => acc + (criteriaValues[item.code] ?? 0), 0) * 10,
      ) / 10,
    [allScorableItems, criteriaValues],
  );

  const rawBonusTotal = events
    .filter((e) => e.points >= 0)
    .reduce((acc, e) => acc + e.points, 0);
  const appliedBonus = Math.min(5, rawBonusTotal);

  const penaltyTotal = events
    .filter((e) => e.points < 0)
    .reduce((acc, e) => acc + Math.abs(e.points), 0);

  const finalScore = isArticle14Violated
    ? 0
    : computeFinalScore(criteriaSum, appliedBonus, penaltyTotal);

  const handleSave = () => {
    if (!currentSubject) {
      showToast('Vui lòng chọn quân nhân cần chấm điểm trước khi lưu.', 'error');
      document.getElementById('score-subject-search')?.focus();
      return;
    }
    if (existingRecord && !isAdmin) {
      showToast('Chỉ Quản lý toàn hệ thống hoặc Quản lý toàn đơn vị mới được chỉnh sửa kết quả đã lưu.', 'error');
      return;
    }
    if (existingRecord && !reason.trim()) {
      showToast('Vui lòng nhập lý do chỉnh sửa trước khi lưu.', 'error');
      document.getElementById('adjust-reason')?.focus();
      return;
    }
    const res = saveScoreRecord({
      subjectId: currentSubject.id,
      period: selectedMonth,
      criteria: criteriaValues,
      criterionNotes,
      article14Violation: isArticle14Violated,
      article14Items: article14Items.map(String),
      events,
      reason,
      finalScore,
    });
    if (!res.ok) {
      showToast(res.error || 'Vui lòng kiểm tra lại thông tin.', 'error');
      document.getElementById('adjust-reason')?.focus();
      return;
    }
    setRecordStatus('Đã lưu');
    setSavedSnapshot(currentSnapshot);
    setReason('');
    showToast('Đã lưu kết quả chấm điểm thành công.');
  };

  const statusTextCls =
    recordStatus === 'Đã lưu' ? 'text-success' : 'text-on-surface-variant';

  return (
    <Layout title="Chấm điểm thi đua">
      <ScoringSubjectSelector
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
        orgUnits={orgUnits}
        unitFilter={unitFilter}
        setUnitFilter={setUnitFilter}
        subjectId={subjectId}
        setSubjectId={setSubjectId}
        subjectQuery={subjectQuery}
        setSubjectQuery={setSubjectQuery}
        subjectDropdownOpen={subjectDropdownOpen}
        setSubjectDropdownOpen={setSubjectDropdownOpen}
        unitSubjects={unitSubjects}
        currentSubject={currentSubject}
        scoreStatusMap={scoreStatusMap}
        filteredSubjects={filteredSubjects}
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
              Vui lòng chọn đơn vị hoặc tìm kiếm tên, mã số quân nhân ở mục &ldquo;Quân nhân được chấm&rdquo; phía trên để hiển thị biểu mẫu chấm điểm.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubjectDropdownOpen(true);
              document.getElementById('score-subject-search')?.focus();
            }}
            className="mt-1 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all"
          >
            <Search className="w-4 h-4" />
            <span>Chọn quân nhân</span>
          </button>
        </section>
      ) : (
        <>
        {existingRecord && !isAdmin && (
          <div className="rounded-xl border border-outline-variant bg-surface-container-low p-4 text-[13px] leading-5 text-on-surface-variant">
            Kết quả này đã được lưu. Chỉ Quản lý toàn hệ thống hoặc Quản lý toàn đơn vị mới có quyền chỉnh sửa.
          </div>
        )}
        <fieldset disabled={Boolean(existingRecord) && !isAdmin} className="contents">
        <div className="flex flex-col gap-6">
          <CriteriaScoringSection
            expanded={criteriaSectionExpanded}
            onExpandedChange={setCriteriaSectionExpanded}
            globalSearch={globalSearch}
            sections={sections}
            visibleSections={visibleSections}
            expandedSections={expandedSections}
            criteriaValues={criteriaValues}
            allChecked={allChecked}
            onFillAllMax={fillAllMax}
            onToggleSection={toggleSection}
            onFillMaxSection={fillMaxSection}
            onUpdateCriterionValue={updateCriterionValue}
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
          criteriaSum={criteriaSum}
          maxCriteriaTotal={maxCriteriaTotal}
          appliedBonus={appliedBonus}
          penaltyTotal={penaltyTotal}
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
              setEvents(parsed.events ?? []);
              setArticle14Checked(Boolean(parsed.article14Checked));
              setArticle14Items(Array.isArray(parsed.article14Items) ? parsed.article14Items : []);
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
      {currentSubject && (
        <ClassificationReferenceSection
        />
      )}

      <Modal
        open={Boolean(deletingPreset)}
        onClose={() => setDeletingPreset(null)}
        title={
          deletingPreset?.mode === 'bonus'
            ? 'Xác nhận xóa mục điểm cộng'
            : 'Xác nhận xóa mục điểm trừ'
        }
        subtitle="Thao tác này sẽ xóa tiêu chí khỏi danh sách chấm điểm và Quản lý tiêu chí."
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeletingPreset(null)}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirmDeletePreset}
              className="px-4 py-2 rounded-lg bg-error text-on-error font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all"
            >
              Xóa mục
            </button>
          </>
        }
      >
        <p className="font-body text-[14px] text-on-surface leading-relaxed">
          Bạn có chắc chắn muốn xóa mục{' '}
          <span className="font-semibold">
            {deletingPreset?.preset.code}. {deletingPreset?.preset.title}
          </span>{' '}
          không?
        </p>
      </Modal>
    </Layout>
  );
}
