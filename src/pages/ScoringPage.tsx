import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  History,
  MinusCircle,
  Pencil,
  Plus,
  PlusCircle,
  Save,
  Search,
  Trash2,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import { ClassificationReferenceSection } from '../components/ClassificationReferenceSection';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import { useAppData } from '../context/AppDataContext';
import { AVAILABLE_MONTHS, CURRENT_MONTH_STATUS } from '../data/initialData';
import { capitalizeSentence } from '../utils/textFormat';
import { getToneTextClasses } from '../utils/thresholdUtils';
import type {
  CriteriaScoreBreakdown,
  CriterionItem,
  ScoreEvent,
  SubjectRecord,
} from '../types/emulation';

const ARTICLE_14_ITEMS: string[] = [
  'Vi phạm Hiến pháp, pháp luật của Nhà nước, kỷ luật của Đảng và Quân đội.',
  'Làm lộ lọt bí mật Nhà nước, bí mật quân sự.',
  'Suy thoái tư tưởng chính trị, đạo đức, lối sống.',
  'Tham nhũng, lãng phí, tiêu cực, lợi ích nhóm.',
  'Lạm quyền, cửa quyền.',
  'Bạo lực, xúc phạm danh dự, nhân phẩm.',
  'Sử dụng rượu bia, chất kích thích trái quy định.',
  'Tàng trữ, mua bán, vận chuyển, sử dụng trái phép chất ma túy và các chất cấm khác.',
  'Cho vay nặng lãi, đánh bạc dưới mọi hình thức.',
  'Mê tín dị đoan.',
  'Viết đơn thư nặc danh, vượt cấp sai quy định.',
  'Vi phạm đạo đức gia đình, thuần phong mỹ tục và chuẩn mực văn hóa.',
];

function getMainSubjectCode(s: SubjectRecord): string {
  if (s.subjectCode) return s.subjectCode;
  if (s.type === 'Tập thể' || s.id.startsWith('TT-')) return 'TT';
  if (s.id.startsWith('HSQ-BS')) return 'HSQ-BS';
  if (s.id.startsWith('QNCN')) return 'QNCN';
  return 'SQ';
}

function getDisplayMilitaryCode(s: SubjectRecord): string {
  return s.militaryCode !== undefined ? s.militaryCode : s.id;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

function matchesSimpleQuery(query: string, fields: Array<string | undefined>): boolean {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return true;
  const haystack = normalizeText(fields.filter(Boolean).join(' '));
  return normalizedQuery.split(/\s+/).every((token) => haystack.includes(token));
}

function formatSubjectDisplay(s: SubjectRecord): string {
  const code = getDisplayMilitaryCode(s);
  if (s.type === 'Cá nhân') {
    return [s.name, code || s.rank, s.group].filter(Boolean).join(' · ');
  }
  return [s.name, code].filter(Boolean).join(' · ');
}

interface CriteriaSection {
  section: CriterionItem;
  items: CriterionItem[];
  maxTotal: number;
}

interface EventPresetOption {
  id: string;
  code: string;
  title: string;
  desc?: string;
  points: number;
  min: number;
  max: number;
  rangeLabel: string;
  isZeroMax: boolean;
}

function parseMinFromRangeLabel(rangeLabel: string | undefined, max: number): number {
  if (max <= 0) return 0;
  if (rangeLabel) {
    const match = rangeLabel.match(/từ\s*(\d+)/i);
    if (match) {
      const parsed = parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= max) {
        return parsed;
      }
    }
  }
  return 1;
}

export function ScoringPage() {
  const {
    isAdmin,
    subjects,
    scores,
    criteria,
    orgUnits,
    selectedMonth,
    setSelectedMonth,
    selectedMonthShort,
    selectedSubjectId,
    globalSearch,
    addCriterion,
    updateCriterion,
    deleteCriterion,
    computeFinalScore,
    classifyScore,
    saveScoreRecord,
    navigate,
    showToast,
  } = useAppData();

  const activeSubjects = useMemo(
    () =>
      subjects.filter(
        (s) => s.status === 'Đang hoạt động' || s.status === 'Mới tiếp nhận',
      ),
    [subjects],
  );

  const initialSubject = useMemo(
    () =>
      selectedSubjectId
        ? activeSubjects.find((s) => s.id === selectedSubjectId)
        : undefined,
    [activeSubjects, selectedSubjectId],
  );

  const [unitFilter, setUnitFilter] = useState<string>('all');

  const unitSubjects = useMemo(() => {
    if (unitFilter === 'all') {
      return activeSubjects;
    }
    return activeSubjects.filter((s) => s.group === unitFilter);
  }, [activeSubjects, unitFilter]);

  const [subjectId, setSubjectId] = useState<string>(() => initialSubject?.id ?? '');
  const [subjectQuery, setSubjectQuery] = useState('');
  const [subjectDropdownOpen, setSubjectDropdownOpen] = useState(false);

  useEffect(() => {
    if (selectedSubjectId && initialSubject) {
      setUnitFilter('all');
      setSubjectId(initialSubject.id);
    } else if (!selectedSubjectId) {
      setSubjectId('');
      setSubjectQuery('');
    }
  }, [initialSubject, selectedSubjectId]);

  useEffect(() => {
    if (subjectId && !unitSubjects.some((s) => s.id === subjectId)) {
      setSubjectId('');
    }
  }, [unitSubjects, subjectId]);

  const currentSubject = useMemo(
    () => (subjectId ? activeSubjects.find((s) => s.id === subjectId) : undefined),
    [activeSubjects, subjectId],
  );

  const scoreStatusMap = useMemo(() => {
    const map = new Map<string, 'Đã lưu' | 'Bản nháp'>();
    scores.forEach((sc) => {
      if (sc.period === selectedMonth) {
        map.set(sc.subjectId, sc.status);
      }
    });
    return map;
  }, [scores, selectedMonth]);

  const filteredSubjects = useMemo(() => {
    if (!subjectQuery.trim()) return unitSubjects;
    return unitSubjects.filter((s) =>
      matchesSimpleQuery(subjectQuery, [
        s.name,
        getMainSubjectCode(s),
        getDisplayMilitaryCode(s),
        s.rank,
        s.position,
        s.group,
        scoreStatusMap.get(s.id) ?? 'Chưa chấm',
      ]),
    );
  }, [unitSubjects, subjectQuery, scoreStatusMap]);

  // Build dynamic sections from active criteria
  const sections = useMemo<CriteriaSection[]>(() => {
    const mainList = criteria.filter((c) => c.cat === 'Tiêu chí chính' && c.active);
    const allSubList = criteria.filter((c) => c.cat === 'Tiêu chí phụ');
    const subList = allSubList.filter((c) => c.active);

    const grouped: CriteriaSection[] = mainList
      .map((main) => {
        // Nếu tiêu chí chính có tiêu chí phụ được khai báo, chỉ chấm các tiêu chí phụ
        // đang bật. Không thay thế bằng điểm của tiêu chí chính khi tất cả mục con bị ẩn.
        const hasDefinedChildren = allSubList.some((s) => s.parentCode === main.code);
        const children = subList.filter((s) => s.parentCode === main.code);
        const items = hasDefinedChildren ? children : [main];
        const maxTotal = items.reduce((acc, item) => acc + item.max, 0);
        return { section: main, items, maxTotal };
      })
      .filter((section) => section.items.length > 0);

    // Chỉ coi là tiêu chí mồ côi khi không có mã cha hoặc mã cha không tồn tại.
    // Không đưa tiêu chí con ra ngoài khi tiêu chí chính của nó đang bị ẩn.
    const knownMainCodes = new Set(
      criteria.filter((c) => c.cat === 'Tiêu chí chính').map((c) => c.code),
    );
    const orphans = subList.filter(
      (s) => !s.parentCode || !knownMainCodes.has(s.parentCode),
    );
    if (orphans.length > 0) {
      grouped.push({
        section: {
          id: 'crit-extra',
          code: 'BS',
          name: 'Tiêu chí bổ sung',
          desc: 'Các tiêu chí phụ được bổ sung thêm',
          cat: 'Tiêu chí chính',
          max: orphans.reduce((acc, c) => acc + c.max, 0),
          def: 0,
          levels: 'Tất cả cấp',
          active: true,
        },
        items: orphans,
        maxTotal: orphans.reduce((acc, c) => acc + c.max, 0),
      });
    }

    return grouped;
  }, [criteria]);

  const allScorableItems = useMemo(
    () => sections.flatMap((sec) => sec.items),
    [sections],
  );

  const maxCriteriaTotal = useMemo(
    () => allScorableItems.reduce((acc, item) => acc + item.max, 0),
    [allScorableItems],
  );

  const defaultBreakdown = useMemo(() => {
    const map: CriteriaScoreBreakdown = {};
    allScorableItems.forEach((item) => {
      map[item.code] = 0;
    });
    return map;
  }, [allScorableItems]);

  const defaultSelfBreakdown = useMemo(() => {
    const map: CriteriaScoreBreakdown = {};
    allScorableItems.forEach((item) => {
      map[item.code] = 0;
    });
    return map;
  }, [allScorableItems]);

  const existingRecord = useMemo(
    () =>
      subjectId
        ? scores.find((s) => s.subjectId === subjectId && s.period === selectedMonth)
        : undefined,
    [scores, subjectId, selectedMonth],
  );

  const [criteriaValues, setCriteriaValues] =
    useState<CriteriaScoreBreakdown>(defaultBreakdown);
  const [selfValues, setSelfValues] = useState<CriteriaScoreBreakdown>(defaultSelfBreakdown);
  const [criterionNotes, setCriterionNotes] = useState<Record<string, string>>({});
  const [events, setEvents] = useState<ScoreEvent[]>([]);
  const [manualAdjust, setManualAdjust] = useState<number>(0);
  const [reason, setReason] = useState<string>('');
  const [recordStatus, setRecordStatus] = useState<
    'Chưa chọn đối tượng' | 'Đang chấm điểm' | 'Đã lưu' | 'Bản nháp'
  >('Chưa chọn đối tượng');
  const [criteriaSectionExpanded, setCriteriaSectionExpanded] = useState(false);
  const [bonusPenaltyExpanded, setBonusPenaltyExpanded] = useState(false);
  const [article14Checked, setArticle14Checked] = useState(false);
  const [article14Items, setArticle14Items] = useState<number[]>([]);
  const [article14Expanded, setArticle14Expanded] = useState(false);
  const isArticle14Violated = article14Checked || article14Items.length > 0;
  const [savedSnapshot, setSavedSnapshot] = useState('');

  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        criteriaValues,
        events,
        article14Checked,
        article14Items,
        manualAdjust,
        // Theo dõi cả cấu hình thang điểm và các mục điểm cộng/điểm trừ.
        // Khi cấu hình thay đổi, nút Lưu kết quả phải được mở khóa.
        criteriaConfig: criteria.map((item) => ({
          id: item.id,
          code: item.code,
          parentCode: item.parentCode,
          cat: item.cat,
          name: item.name,
          max: item.max,
          def: item.def,
          rangeLabel: item.rangeLabel,
          active: item.active,
        })),
      }),
    [
      criteriaValues,
      events,
      article14Checked,
      article14Items,
      manualAdjust,
      criteria,
    ],
  );
  const hasChanges = Boolean(currentSubject) && savedSnapshot !== '' && currentSnapshot !== savedSnapshot;

  const pendingBaselineRef = React.useRef(true);
  useEffect(() => {
    pendingBaselineRef.current = true;
  }, [currentSubject?.id, selectedMonth]);

  useEffect(() => {
    if (pendingBaselineRef.current) {
      pendingBaselineRef.current = false;
      setSavedSnapshot(currentSnapshot);
    }
  }, [currentSnapshot]);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (existingRecord) {
      const mergedCriteria: CriteriaScoreBreakdown = { ...defaultBreakdown };
      const mergedSelf: CriteriaScoreBreakdown = { ...defaultSelfBreakdown };
      allScorableItems.forEach((item) => {
        if (existingRecord.criteria[item.code] !== undefined) {
          mergedCriteria[item.code] = Math.min(
            item.max,
            Math.max(0, existingRecord.criteria[item.code]),
          );
        }
        if (existingRecord.selfCriteria?.[item.code] !== undefined) {
          mergedSelf[item.code] = Math.min(
            item.max,
            Math.max(0, existingRecord.selfCriteria[item.code]),
          );
        }
      });
      setCriteriaValues(mergedCriteria);
      setSelfValues(mergedSelf);
      setCriterionNotes(existingRecord.criterionNotes ?? {});
      setEvents(existingRecord.events);
      setManualAdjust(existingRecord.manualAdjust);
      setReason(existingRecord.reason);
      setRecordStatus(existingRecord.status);
    } else {
      setCriteriaValues(defaultBreakdown);
      setSelfValues(defaultSelfBreakdown);
      setCriterionNotes({});
      setEvents([]);
      setManualAdjust(0);
      setReason('');
      setRecordStatus(subjectId ? 'Đang chấm điểm' : 'Chưa chọn đối tượng');
    }
  }, [existingRecord, subjectId, selectedMonth, defaultBreakdown, defaultSelfBreakdown, allScorableItems]);

  const eventPresetsByMode = useMemo(() => {
    const mapItem = (c: CriterionItem): EventPresetOption => {
      const maxPts = Math.max(0, Math.floor(c.max));
      const minPts = parseMinFromRangeLabel(c.rangeLabel, maxPts);
      const defaultPts =
        maxPts === 0
          ? 0
          : Math.max(minPts, Math.min(maxPts, Math.round(c.def || maxPts)));
      const rangeLabel =
        c.rangeLabel?.trim() ||
        (maxPts === 0 ? 'Xếp loại Không đạt' : `Tối đa ${maxPts} điểm`);

      return {
        id: c.id,
        code: c.code,
        title: c.name,
        desc: c.desc && c.desc !== c.name ? c.desc : undefined,
        points: defaultPts,
        min: minPts,
        max: maxPts,
        rangeLabel,
        isZeroMax: maxPts === 0,
      };
    };

    return {
      bonus: criteria
        .filter((c) => c.cat === 'Điểm cộng' && c.active)
        .map(mapItem),
      penalty: criteria
        .filter((c) => c.cat === 'Điểm trừ' && c.active)
        .map(mapItem),
    };
  }, [criteria]);

  const bonusPresets = eventPresetsByMode.bonus;
  const penaltyPresets = useMemo(
    () => eventPresetsByMode.penalty.filter((preset) => !preset.isZeroMax),
    [eventPresetsByMode.penalty],
  );

  const findEventForPreset = (mode: 'bonus' | 'penalty', title: string) =>
    events.find(
      (ev) => ev.type === mode && normalizeText(ev.title) === normalizeText(title),
    );

  const legacyEvents = useMemo(
    () =>
      events.filter((ev) => {
        const list = ev.type === 'bonus' ? bonusPresets : penaltyPresets;
        return !list.some((p) => normalizeText(p.title) === normalizeText(ev.title));
      }),
    [events, bonusPresets, penaltyPresets],
  );

  const togglePresetEvent = (mode: 'bonus' | 'penalty', preset: EventPresetOption) => {
    setEvents((prev) => {
      const exists = prev.some(
        (ev) => ev.type === mode && normalizeText(ev.title) === normalizeText(preset.title),
      );
      if (exists) {
        return prev.filter(
          (ev) => !(ev.type === mode && normalizeText(ev.title) === normalizeText(preset.title)),
        );
      }
      const signedPoints = mode === 'bonus' ? preset.points : -preset.points;
      return [
        ...prev,
        {
          id: `ev-${preset.id}-${Date.now()}`,
          title: preset.title,
          points: signedPoints,
          type: mode,
          date: `30/${selectedMonthShort}`,
        },
      ];
    });
  };

  const updatePresetEventPoints = (
    mode: 'bonus' | 'penalty',
    preset: EventPresetOption,
    raw: string,
  ) => {
    const cleaned = raw.replace(/[^0-9]/g, '');
    const parsed = parseInt(cleaned, 10);
    const clamped = Number.isNaN(parsed)
      ? preset.min
      : Math.max(preset.min, Math.min(preset.max, parsed));
    const signedPoints = mode === 'bonus' ? clamped : -clamped;
    setEvents((prev) =>
      prev.map((ev) =>
        ev.type === mode && normalizeText(ev.title) === normalizeText(preset.title)
          ? { ...ev, points: signedPoints }
          : ev,
      ),
    );
  };

  const [addingCategory, setAddingCategory] = useState<'bonus' | 'penalty' | null>(null);
  const [newCritCode, setNewCritCode] = useState('');
  const [newCritName, setNewCritName] = useState('');
  const [newCritMax, setNewCritMax] = useState('2');

  const [editingPreset, setEditingPreset] = useState<{
    mode: 'bonus' | 'penalty';
    preset: EventPresetOption;
  } | null>(null);
  const [editCritCode, setEditCritCode] = useState('');
  const [editCritName, setEditCritName] = useState('');
  const [editCritMax, setEditCritMax] = useState('2');

  const [deletingPreset, setDeletingPreset] = useState<{
    mode: 'bonus' | 'penalty';
    preset: EventPresetOption;
  } | null>(null);

  const openInlineAdd = (mode: 'bonus' | 'penalty') => {
    if (!isAdmin) return;
    setEditingPreset(null);
    if (addingCategory === mode) {
      setAddingCategory(null);
      return;
    }
    setAddingCategory(mode);
    setNewCritCode(
      mode === 'bonus' ? `C${bonusPresets.length + 1}` : `T${penaltyPresets.length + 1}`,
    );
    setNewCritName('');
    setNewCritMax('2');
  };

  const handleSaveNewEventCriterion = (mode: 'bonus' | 'penalty') => {
    if (!isAdmin) {
      showToast('Chỉ Quản lý hệ thống (Admin) mới có quyền thêm mục mới.', 'error');
      return;
    }
    const cleanName = newCritName.trim();
    if (!cleanName) {
      showToast('Vui lòng nhập tên nội dung.', 'error');
      return;
    }
    const parsedMax = parseInt(newCritMax, 10);
    const maxVal = Number.isFinite(parsedMax) && parsedMax >= 1 ? parsedMax : 2;
    const cleanCode =
      newCritCode.trim() ||
      (mode === 'bonus' ? `C${bonusPresets.length + 1}` : `T${penaltyPresets.length + 1}`);

    addCriterion({
      code: cleanCode,
      name: cleanName,
      desc: cleanName,
      cat: mode === 'bonus' ? 'Điểm cộng' : 'Điểm trừ',
      max: maxVal,
      def: maxVal,
      rangeLabel: mode === 'penalty' ? `Từ 1 - ${maxVal} điểm/lần` : undefined,
      levels: 'Tất cả cấp',
      active: true,
    });

    setAddingCategory(null);
    setNewCritCode('');
    setNewCritName('');
    setNewCritMax('2');
    showToast(
      mode === 'bonus'
        ? 'Đã thêm mục điểm cộng mới và đồng bộ sang Quản lý tiêu chí.'
        : 'Đã thêm mục điểm trừ mới và đồng bộ sang Quản lý tiêu chí.',
    );
  };

  const openInlineEdit = (mode: 'bonus' | 'penalty', preset: EventPresetOption) => {
    if (!isAdmin) return;
    setAddingCategory(null);
    setEditingPreset({ mode, preset });
    setEditCritCode(preset.code);
    setEditCritName(preset.title);
    setEditCritMax(String(Math.max(1, preset.max)));
  };

  const handleSaveEditEventCriterion = () => {
    if (!isAdmin || !editingPreset) return;
    const { mode, preset } = editingPreset;
    const cleanName = editCritName.trim();
    if (!cleanName) {
      showToast('Vui lòng nhập tên nội dung.', 'error');
      return;
    }
    const parsedMax = parseInt(editCritMax, 10);
    const maxVal = Number.isFinite(parsedMax) && parsedMax >= 1 ? parsedMax : 2;
    const cleanCode = editCritCode.trim() || preset.code;
    const nextRangeLabel = mode === 'penalty' ? `Từ 1 - ${maxVal} điểm/lần` : undefined;
    const formattedName = capitalizeSentence(cleanName);

    updateCriterion(preset.id, {
      code: cleanCode,
      name: cleanName,
      desc: cleanName,
      max: maxVal,
      def: Math.min(maxVal, Math.max(1, preset.points)),
      rangeLabel: nextRangeLabel,
    });

    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.type === mode && normalizeText(ev.title) === normalizeText(preset.title)) {
          const absPts = Math.abs(ev.points);
          const nextMin =
            mode === 'penalty' ? parseMinFromRangeLabel(nextRangeLabel, maxVal) : 1;
          const clampedPts = Math.max(nextMin, Math.min(maxVal, absPts));
          return {
            ...ev,
            title: formattedName,
            points: mode === 'bonus' ? clampedPts : -clampedPts,
          };
        }
        return ev;
      }),
    );

    setEditingPreset(null);
    showToast(
      mode === 'bonus'
        ? 'Đã cập nhật mục điểm cộng và đồng bộ sang Quản lý tiêu chí.'
        : 'Đã cập nhật mục điểm trừ và đồng bộ sang Quản lý tiêu chí.',
    );
  };

  const handleConfirmDeletePreset = () => {
    if (!isAdmin || !deletingPreset) return;
    const { mode, preset } = deletingPreset;
    deleteCriterion(preset.id);
    setEvents((prev) =>
      prev.filter(
        (ev) => !(ev.type === mode && normalizeText(ev.title) === normalizeText(preset.title)),
      ),
    );
    if (editingPreset?.preset.id === preset.id) {
      setEditingPreset(null);
    }
    setDeletingPreset(null);
    showToast(
      mode === 'bonus'
        ? `Đã xóa mục điểm cộng "${preset.title}".`
        : `Đã xóa mục điểm trừ "${preset.title}".`,
    );
  };

  const updateCriterionValue = (
    target: 'command' | 'self',
    code: string,
    raw: string,
    max: number,
  ) => {
    let val = parseFloat(raw);
    if (Number.isNaN(val)) val = 0;
    if (val > max) val = max;
    if (val < 0) val = 0;
    if (target === 'command') {
      setCriteriaValues((prev) => ({ ...prev, [code]: val }));
    } else {
      setSelfValues((prev) => ({ ...prev, [code]: val }));
    }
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

  const copyFromSelf = () => {
    setCriteriaValues({ ...selfValues });
    showToast('Đã sao chép toàn bộ điểm từ cột Tự chấm.');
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

  const selfSum = useMemo(
    () =>
      Math.round(
        allScorableItems.reduce((acc, item) => acc + (selfValues[item.code] ?? 0), 0) * 10,
      ) / 10,
    [allScorableItems, selfValues],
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
    : computeFinalScore(criteriaSum, appliedBonus, penaltyTotal, manualAdjust);

  const classification = classifyScore(
    finalScore,
    currentSubject?.type === 'Tập thể' ? 'Tập thể' : 'Cá nhân',
    isArticle14Violated,
  );

  const handleSave = (status: 'Đã lưu' | 'Bản nháp') => {
    if (!currentSubject) {
      showToast('Vui lòng chọn đối tượng cần chấm điểm trước khi lưu.', 'error');
      document.getElementById('score-subject-search')?.focus();
      return;
    }
    const res = saveScoreRecord({
      subjectId: currentSubject.id,
      period: selectedMonth,
      criteria: criteriaValues,
      selfCriteria: selfValues,
      criterionNotes,
      article14Violation: isArticle14Violated,
      article14Items: article14Items.map(String),
      events,
      manualAdjust,
      reason,
      finalScore,
      status,
    });
    if (!res.ok) {
      showToast(res.error || 'Vui lòng kiểm tra lại thông tin.', 'error');
      document.getElementById('adjust-reason')?.focus();
      return;
    }
    setRecordStatus(status);
    setSavedSnapshot(currentSnapshot);
    showToast(
      status === 'Đã lưu'
        ? 'Đã lưu kết quả chấm điểm thành công.'
        : 'Đã lưu bản nháp hồ sơ chấm điểm.',
    );
  };

  const statusTextCls =
    recordStatus === 'Đã lưu'
      ? 'text-success'
      : recordStatus === 'Bản nháp'
        ? 'text-warning'
        : 'text-on-surface-variant';

  return (
    <Layout title="Chấm điểm thi đua">
      {/* Context Selection Bar */}
      <section className="@container bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col @5xl:flex-row @5xl:items-end justify-between gap-4 shadow-xs">
        <div className="flex-1 flex flex-col @xl:flex-row @xl:items-end gap-3 min-w-0">
          <div className="w-full @xl:w-44 shrink-0">
            <label
              htmlFor="score-month"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Tháng thi đua
            </label>
            <select
              id="score-month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 text-on-surface font-body text-[14px] py-2 px-3 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            >
              {AVAILABLE_MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label} · {CURRENT_MONTH_STATUS}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 min-w-0">
            <label
              htmlFor="score-subject-search"
              className="block font-label text-[12px] font-medium text-on-surface-variant mb-1.5"
            >
              Đối tượng được chấm
            </label>
            <div className="relative @container">
              <div className="flex flex-col @sm:flex-row items-stretch rounded-lg border border-outline-variant bg-surface-container-low/60 focus-within:bg-surface-container-lowest focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                <select
                  id="score-unit-filter"
                  aria-label="Lọc theo đơn vị"
                  value={unitFilter}
                  onChange={(e) => {
                    setUnitFilter(e.target.value);
                    setSubjectQuery('');
                    setSubjectDropdownOpen(true);
                  }}
                  className="w-full @sm:w-40 @md:w-48 shrink-0 border-b @sm:border-b-0 @sm:border-r border-outline-variant bg-transparent text-on-surface font-body text-[14px] py-2 px-3 focus:outline-none"
                >
                <option value="all">Tất cả đơn vị</option>
                {orgUnits.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>

              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  id="score-subject-search"
                  disabled={unitSubjects.length === 0}
                  value={
                    subjectDropdownOpen
                      ? subjectQuery
                      : currentSubject
                        ? formatSubjectDisplay(currentSubject)
                        : ''
                  }
                  onFocus={() => {
                    setSubjectQuery('');
                    setSubjectDropdownOpen(true);
                  }}
                  onBlur={() => {
                    window.setTimeout(() => {
                      setSubjectDropdownOpen(false);
                      setSubjectQuery('');
                    }, 140);
                  }}
                  onChange={(e) => {
                    setSubjectQuery(e.target.value);
                    setSubjectDropdownOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setSubjectDropdownOpen(false);
                      setSubjectQuery('');
                    } else if (e.key === 'Enter' && filteredSubjects.length > 0) {
                      e.preventDefault();
                      setSubjectId(filteredSubjects[0].id);
                      setSubjectDropdownOpen(false);
                      setSubjectQuery('');
                    }
                  }}
                  placeholder={
                    unitSubjects.length === 0
                      ? `Không có đối tượng thuộc ${unitFilter}`
                      : currentSubject && subjectDropdownOpen
                        ? `${currentSubject.name} — gõ tên hoặc mã để tìm...`
                        : 'Tìm tên, mã số, cấp bậc...'
                  }
                  autoComplete="off"
                  className="w-full bg-transparent text-on-surface font-body text-[14px] py-2 pl-9 pr-8 focus:outline-none disabled:opacity-60"
                />
                {subjectQuery || currentSubject ? (
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      if (subjectQuery) {
                        setSubjectQuery('');
                      } else {
                        setSubjectId('');
                      }
                    }}
                    aria-label={subjectQuery ? 'Xóa từ khóa tìm kiếm' : 'Bỏ chọn đối tượng'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    tabIndex={-1}
                    disabled={unitSubjects.length === 0}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setSubjectQuery('');
                      setSubjectDropdownOpen((prev) => !prev);
                    }}
                    aria-label="Mở danh sách đối tượng"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface disabled:opacity-40"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {subjectDropdownOpen && unitSubjects.length > 0 && (
              <ul className="absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-outline-variant bg-surface-container-lowest shadow-lg py-1">
                {filteredSubjects.length === 0 ? (
                  <li className="px-3 py-2.5 font-body text-[13px] text-on-surface-variant">
                    Không tìm thấy đối tượng phù hợp.
                  </li>
                ) : (
                  filteredSubjects.map((s) => {
                    const mainCode = getMainSubjectCode(s);
                    const displayCode = getDisplayMilitaryCode(s);
                    const isSelected = s.id === subjectId;
                    const profileStatus = scoreStatusMap.get(s.id) ?? 'Chưa chấm';
                    const profileStatusCls =
                      profileStatus === 'Đã lưu'
                        ? 'text-success'
                        : profileStatus === 'Bản nháp'
                          ? 'text-warning'
                          : 'text-on-surface-variant';
                    return (
                      <li key={s.id}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setSubjectId(s.id);
                            setSubjectQuery('');
                            setSubjectDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 flex flex-col gap-1 transition-colors ${
                            isSelected
                              ? 'bg-primary/10 text-primary'
                              : 'text-on-surface hover:bg-surface-container-low'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-body text-[13px] font-medium truncate">
                              {s.name}
                            </span>
                            <div className="inline-flex items-center gap-1.5 shrink-0">
                              <span className="font-mono text-[11px] font-semibold text-primary">
                                {mainCode}
                              </span>
                              {displayCode && (
                                <>
                                  <span className="text-outline-variant">·</span>
                                  <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                                    {displayCode}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-body text-[11px] text-on-surface-variant truncate">
                              {s.type === 'Cá nhân'
                                ? `${s.rank} · ${s.group}`
                                : `${s.group}`}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 font-label text-[11px] font-medium shrink-0 ${profileStatusCls}`}
                            >
                              {profileStatus === 'Đã lưu' ? (
                                <CheckCircle2 className="w-3 h-3 shrink-0" />
                              ) : (
                                <Clock className="w-3 h-3 shrink-0" />
                              )}
                              <span>{profileStatus}</span>
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            )}
            </div>
          </div>
        </div>

        <div className="w-full @5xl:w-auto @5xl:shrink-0 flex flex-wrap items-center justify-between @5xl:justify-end gap-3 pt-3 border-t border-outline-variant/60 @5xl:pt-0 @5xl:border-t-0">
          <div className="flex items-center gap-2 whitespace-nowrap py-1">
            <span className="font-label text-[13px] text-on-surface-variant">
              Trạng thái hồ sơ:
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-label text-[13px] font-semibold whitespace-nowrap ${statusTextCls}`}
            >
              {recordStatus === 'Đã lưu' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <Clock className="w-4 h-4 shrink-0" />
              )}
              <span>{recordStatus}</span>
            </span>
          </div>

          <div className="h-5 w-px bg-outline-variant hidden @5xl:block" />

          <button
            type="button"
            onClick={() => navigate('history')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-low/60 hover:bg-surface-container text-on-surface font-label text-[13px] font-medium transition-colors whitespace-nowrap"
          >
            <History className="w-4 h-4 text-primary" />
            <span>Lịch sử chấm điểm</span>
          </button>
        </div>
      </section>

      {/* Two-Column Workspace: Left Form + Right Summary */}
      {!currentSubject ? (
        <section className="bg-surface-container-lowest border border-dashed border-outline-variant rounded-xl p-8 sm:p-12 text-center flex flex-col items-center justify-center gap-3 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-surface-container-low text-on-surface-variant flex items-center justify-center">
            <Search className="w-5 h-5" />
          </div>
          <div className="max-w-md">
            <h2 className="font-title text-[16px] leading-6 font-semibold text-on-surface">
              Chưa chọn đối tượng chấm điểm
            </h2>
            <p className="font-body text-[13px] leading-5 text-on-surface-variant mt-1">
              Vui lòng chọn đơn vị hoặc tìm kiếm tên, mã số quân nhân ở mục &ldquo;Đối tượng được chấm&rdquo; phía trên để hiển thị biểu mẫu chấm điểm.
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
            <span>Chọn đối tượng</span>
          </button>
        </section>
      ) : (
        <>
        <div className="flex flex-col gap-6">
          {/* 1. Criteria Scoring */}
          {(() => {
            const isCriteriaExpanded = criteriaSectionExpanded || Boolean(globalSearch.trim());
            return (
          <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-xs">
            <header
              className={`px-4 sm:px-5 py-3 bg-surface-container-low/60 flex items-center justify-between gap-3 ${
                isCriteriaExpanded ? 'border-b border-outline-variant' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => setCriteriaSectionExpanded((prev) => !prev)}
                aria-expanded={isCriteriaExpanded}
                className="flex items-center gap-3 text-left min-w-0 flex-1"
              >
                {isCriteriaExpanded ? (
                  <ChevronDown className="w-5 h-5 text-on-surface-variant shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-on-surface-variant shrink-0" />
                )}
                <span className="w-7 h-7 rounded-lg bg-primary text-on-primary font-mono text-[14px] font-bold inline-flex items-center justify-center shrink-0 shadow-xs">
                  1
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-title text-[15px] sm:text-[16px] leading-6 font-semibold text-on-surface">
                    Thang điểm chung
                  </h2>
                  <p className="font-body text-[12px] sm:text-[13px] leading-[18px] text-on-surface-variant truncate">
                    Đánh giá theo {sections.length} nhóm nội dung
                  </p>
                </div>
              </button>
              <div className="shrink-0 flex items-center gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={fillAllMax}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 text-primary font-label text-[12px] font-medium hover:bg-primary/15 transition-colors whitespace-nowrap"
                  >
                    <input
                      type="checkbox"
                      readOnly
                      checked={allChecked}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="w-3.5 h-3.5 rounded border-outline-variant text-primary pointer-events-none accent-primary"
                    />
                    <span>{allChecked ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</span>
                  </button>
                </div>
              </div>
            </header>

            {isCriteriaExpanded && (
            <div className="divide-y divide-outline-variant">
              {visibleSections.length === 0 ? (
                <div className="p-8 text-center font-body text-[14px] text-on-surface-variant">
                  Không tìm thấy tiêu chí nào khớp với từ khóa &quot;{globalSearch}&quot;.
                </div>
              ) : (
                visibleSections.map((sec) => {
                  const secCode = sec.section.code;
                  const isCollapsed = !globalSearch.trim() && !expandedSections[secCode];
                  const secScore =
                    Math.round(
                      sec.items.reduce(
                        (acc, it) => acc + (criteriaValues[it.code] ?? 0),
                        0,
                      ) * 10,
                    ) / 10;
                  const secSelf =
                    Math.round(
                      sec.items.reduce((acc, it) => acc + (selfValues[it.code] ?? 0), 0) * 10,
                    ) / 10;

                  return (
                    <div key={sec.section.id} className="bg-surface-container-lowest">
                      <div className="px-4 sm:px-6 py-3.5 bg-surface-container-low/70 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                        <button
                          type="button"
                          onClick={() => toggleSection(secCode)}
                          aria-expanded={!isCollapsed}
                          className="flex items-start gap-2 text-left flex-1 min-w-[min(100%,240px)]"
                        >
                          {isCollapsed ? (
                            <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0 mt-0.5" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-on-surface-variant shrink-0 mt-0.5" />
                          )}
                          <span className="font-mono text-[13px] font-semibold text-primary shrink-0">
                            {secCode}.
                          </span>
                          <span className="font-title text-[14px] leading-snug font-semibold text-on-surface">
                            {sec.section.name}
                          </span>
                        </button>

                        <div className="flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 shrink-0 ml-auto">
                          {(() => {
                            const secAllChecked =
                              sec.items.length > 0 &&
                              sec.items.every((item) => (criteriaValues[item.code] ?? 0) > 0);
                            return (
                              <button
                                type="button"
                                onClick={() => fillMaxSection(sec)}
                                className="inline-flex items-center gap-1.5 font-label text-[12px] font-medium text-primary hover:underline whitespace-nowrap"
                              >
                                <input
                                  type="checkbox"
                                  readOnly
                                  checked={secAllChecked}
                                  tabIndex={-1}
                                  aria-hidden="true"
                                  className="w-3.5 h-3.5 rounded border-outline-variant text-primary pointer-events-none accent-primary"
                                />
                                <span>{secAllChecked ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</span>
                              </button>
                            );
                          })()}
                        </div>
                      </div>

                      {!isCollapsed && (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <tbody className="divide-y divide-outline-variant/60">
                              {sec.items.map((item) => {
                                const val = criteriaValues[item.code] ?? 0;
                                const isChecked = val > 0;
                                return (
                                  <tr key={item.id} className="hover:bg-surface-container-low/40">
                                    <td className="px-4 py-3 font-mono text-[13px] font-medium text-on-surface-variant tabular-nums align-top w-14">
                                      {item.code}
                                    </td>
                                    <td className="px-4 py-3 align-top">
                                      <p className="font-body text-[13px] text-on-surface leading-relaxed">
                                        {item.desc || item.name}
                                      </p>
                                    </td>
                                    <td className="px-4 py-3 text-center align-top w-16">
                                      <input
                                        type="checkbox"
                                        aria-label={`Cộng điểm mục ${item.code}`}
                                        checked={isChecked}
                                        onChange={(e) =>
                                          updateCriterionValue(
                                            'command',
                                            item.code,
                                            e.target.checked ? String(item.max) : '0',
                                            item.max,
                                          )
                                        }
                                        className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary/20 cursor-pointer accent-primary"
                                      />
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            )}
          </section>
            );
          })()}

          {/* 2. Bonus & Penalty Events */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-xs">
            <header
              className={`px-4 sm:px-5 py-3 bg-surface-container-low/60 flex items-center justify-between gap-3 ${
                bonusPenaltyExpanded ? 'border-b border-outline-variant' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => setBonusPenaltyExpanded((prev) => !prev)}
                aria-expanded={bonusPenaltyExpanded}
                className="flex items-center gap-3 text-left min-w-0 flex-1"
              >
                {bonusPenaltyExpanded ? (
                  <ChevronDown className="w-5 h-5 text-on-surface-variant shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-on-surface-variant shrink-0" />
                )}
                <span className="w-7 h-7 rounded-lg bg-warning text-on-warning font-mono text-[14px] font-bold inline-flex items-center justify-center shrink-0 shadow-xs">
                  2
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-title text-[15px] sm:text-[16px] leading-6 font-semibold text-on-surface">
                    Điểm cộng (tối đa 05 điểm) &amp; Điểm trừ vi phạm
                  </h2>
                  <p className="font-body text-[12px] sm:text-[13px] leading-[18px] text-on-surface-variant truncate">
                    Tích chọn trực tiếp các nội dung điểm cộng, điểm trừ và điều chỉnh mức điểm tương ứng nếu cần
                  </p>
                </div>
              </button>
              <div className="shrink-0 flex items-center gap-2.5">
                <span className="font-mono text-[13px] font-semibold text-success tabular-nums">
                  +{appliedBonus.toFixed(1)}
                </span>
                <span className="text-outline-variant">·</span>
                <span className="font-mono text-[13px] font-semibold text-error tabular-nums">
                  -{penaltyTotal.toFixed(1)}
                </span>
              </div>
            </header>

            {bonusPenaltyExpanded && (
            <div className="@container p-4 sm:p-6 flex flex-col gap-4">
            {rawBonusTotal > 5 && (
              <div className="rounded-lg bg-warning-container p-3 font-body text-[13px] text-on-warning-container">
                Tổng điểm cộng từ các mục đạt {rawBonusTotal.toFixed(1)} điểm — theo quy định mục 2, hệ thống tự động giới hạn mức cộng tối đa là 5.0 điểm.
              </div>
            )}

            <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4">
              {/* Bonus Checkboxes */}
              <div className="rounded-xl border border-outline-variant bg-surface-container-low/30 overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="px-4 py-3 bg-surface-container-low/70 border-b border-outline-variant flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <PlusCircle className="w-4 h-4 text-success shrink-0" />
                      <span className="font-title text-[13px] font-semibold text-on-surface truncate">
                        Điểm cộng (tối đa 5 điểm)
                      </span>
                    </div>
                    <span className="font-mono text-[13px] font-semibold text-success tabular-nums shrink-0">
                      +{appliedBonus.toFixed(1)}
                    </span>
                  </div>

                  <div className="p-3 flex flex-col gap-1.5">
                    {bonusPresets.length === 0 &&
                    legacyEvents.filter((ev) => ev.type === 'bonus').length === 0 ? (
                      <p className="font-body text-[12px] text-on-surface-variant py-2 px-1">
                        Chưa có tiêu chí điểm cộng đang bật.
                      </p>
                    ) : (
                      <>
                        {bonusPresets.map((preset) => {
                          if (editingPreset?.mode === 'bonus' && editingPreset.preset.id === preset.id) {
                            return (
                              <div
                                key={preset.id}
                                className="p-3 rounded border border-success/50 bg-surface-container-lowest flex flex-col gap-2.5"
                              >
                                <div className="grid grid-cols-3 gap-2">
                                  <div>
                                    <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
                                      Mã
                                    </label>
                                    <input
                                      type="text"
                                      value={editCritCode}
                                      onChange={(e) => setEditCritCode(e.target.value)}
                                      className="w-full rounded border border-outline-variant bg-surface-container-low font-mono text-[12px] text-on-surface py-1.5 px-2 focus:border-success focus:outline-none"
                                    />
                                  </div>
                                  <div className="col-span-2">
                                    <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
                                      Điểm tối đa
                                    </label>
                                    <input
                                      type="number"
                                      inputMode="numeric"
                                      min={1}
                                      step={1}
                                      value={editCritMax}
                                      onChange={(e) =>
                                        setEditCritMax(e.target.value.replace(/[^0-9]/g, ''))
                                      }
                                      className="w-full rounded border border-outline-variant bg-surface-container-low font-mono text-[12px] text-on-surface py-1.5 px-2 focus:border-success focus:outline-none tabular-nums"
                                    />
                                  </div>
                                </div>
                                <div>
                                  <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
                                    Tên mục điểm cộng <span className="text-error">*</span>
                                  </label>
                                  <input
                                    type="text"
                                    value={editCritName}
                                    onChange={(e) => setEditCritName(e.target.value)}
                                    className="w-full rounded border border-outline-variant bg-surface-container-low font-body text-[13px] text-on-surface py-1.5 px-2.5 focus:border-success focus:outline-none"
                                  />
                                </div>
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setEditingPreset(null)}
                                    className="px-2.5 py-1 rounded border border-outline-variant bg-surface-container-low text-on-surface font-label text-[12px] font-medium hover:bg-surface-container"
                                  >
                                    Hủy
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handleSaveEditEventCriterion}
                                    className="px-3 py-1 rounded bg-success text-on-success font-label text-[12px] font-medium hover:opacity-90"
                                  >
                                    Lưu thay đổi
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          const matched = findEventForPreset('bonus', preset.title);
                          const checked = Boolean(matched);
                          const currentPts = matched ? Math.abs(matched.points) : preset.points;
                          return (
                            <div
                              key={preset.id}
                              className={`flex items-start justify-between gap-2 px-2.5 py-2 rounded border transition-colors ${
                                checked
                                  ? 'bg-success-container/65 border-success/35 text-on-surface'
                                  : 'border-transparent hover:bg-success-container/35 text-on-surface'
                              }`}
                            >
                              <label className="flex items-start gap-2 cursor-pointer flex-1 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => togglePresetEvent('bonus', preset)}
                                  className="mt-0.5 w-4 h-4 accent-success rounded shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="flex items-start gap-1.5">
                                    <span className="px-1.5 py-0.5 rounded bg-success-container text-on-success-container font-mono text-[10px] font-semibold shrink-0 mt-0.5">
                                      {preset.code}
                                    </span>
                                    <span className="font-body text-[13px] leading-[18px]">
                                      {preset.title}
                                    </span>
                                  </div>
                                  <span className="block font-label text-[11px] text-on-surface-variant mt-0.5">
                                    {preset.rangeLabel}
                                  </span>
                                </div>
                              </label>

                              <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                                {checked && (
                                  <div className="flex items-center gap-1">
                                    <span className="font-mono text-[12px] font-semibold text-success">
                                      +
                                    </span>
                                    <input
                                      type="number"
                                      inputMode="numeric"
                                      aria-label={`Điểm cộng cho ${preset.title}`}
                                      min={preset.min}
                                      max={preset.max}
                                      step={1}
                                      value={currentPts}
                                      onChange={(e) =>
                                        updatePresetEventPoints('bonus', preset, e.target.value)
                                      }
                                      className="w-14 rounded border border-success/40 bg-surface-container-lowest font-mono text-[13px] text-right text-on-surface py-1 px-2 focus:border-success focus:outline-none tabular-nums"
                                    />
                                  </div>
                                )}
                                {isAdmin && (
                                  <div className="flex items-center gap-0.5">
                                    <button
                                      type="button"
                                      onClick={() => openInlineEdit('bonus', preset)}
                                      title={`Sửa ${preset.title}`}
                                      aria-label={`Sửa ${preset.title}`}
                                      className="p-1 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container-lowest transition-colors"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeletingPreset({ mode: 'bonus', preset })}
                                      title={`Xóa ${preset.title}`}
                                      aria-label={`Xóa ${preset.title}`}
                                      className="p-1 rounded text-on-surface-variant hover:text-error hover:bg-surface-container-lowest transition-colors"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {legacyEvents
                          .filter((ev) => ev.type === 'bonus')
                          .map((ev) => (
                            <div
                              key={ev.id}
                              className="flex items-start justify-between gap-2 px-2.5 py-2 rounded border border-success/35 bg-success-container/65 text-on-surface"
                            >
                              <label className="flex items-start gap-2 cursor-pointer flex-1 min-w-0">
                                <input
                                  type="checkbox"
                                  checked
                                  onChange={() =>
                                    setEvents((prev) => prev.filter((item) => item.id !== ev.id))
                                  }
                                  className="mt-0.5 w-4 h-4 accent-success rounded shrink-0"
                                />
                                <span className="font-body text-[13px] leading-[18px]">
                                  {ev.title}
                                </span>
                              </label>
                              <span className="font-mono text-[12px] font-semibold text-success shrink-0 tabular-nums pt-0.5">
                                +{Math.abs(ev.points)}
                              </span>
                            </div>
                          ))}
                      </>
                    )}

                    {isAdmin && addingCategory === 'bonus' && (
                      <div className="mt-2 p-3 rounded border border-success/40 bg-surface-container-lowest flex flex-col gap-2.5">
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
                              Mã
                            </label>
                            <input
                              type="text"
                              value={newCritCode}
                              onChange={(e) => setNewCritCode(e.target.value)}
                              placeholder="VD: C3"
                              className="w-full rounded border border-outline-variant bg-surface-container-low font-mono text-[12px] text-on-surface py-1.5 px-2 focus:border-success focus:outline-none"
                            />
                          </div>
                          <div className="col-span-2">
                            <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
                              Điểm tối đa
                            </label>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={1}
                              step={1}
                              value={newCritMax}
                              onChange={(e) => setNewCritMax(e.target.value.replace(/[^0-9]/g, ''))}
                              className="w-full rounded border border-outline-variant bg-surface-container-low font-mono text-[12px] text-on-surface py-1.5 px-2 focus:border-success focus:outline-none tabular-nums"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
                            Tên mục điểm cộng <span className="text-error">*</span>
                          </label>
                          <input
                            type="text"
                            value={newCritName}
                            onChange={(e) => setNewCritName(e.target.value)}
                            placeholder="Nhập nội dung điểm cộng..."
                            className="w-full rounded border border-outline-variant bg-surface-container-low font-body text-[13px] text-on-surface py-1.5 px-2.5 focus:border-success focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setAddingCategory(null)}
                            className="px-2.5 py-1 rounded border border-outline-variant bg-surface-container-low text-on-surface font-label text-[12px] font-medium hover:bg-surface-container"
                          >
                            Hủy
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveNewEventCriterion('bonus')}
                            className="px-3 py-1 rounded bg-success text-on-success font-label text-[12px] font-medium hover:opacity-90"
                          >
                            Lưu mục
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {isAdmin && (
                  <div className="px-3 py-2.5 border-t border-outline-variant bg-surface-container-low/50">
                    <button
                      type="button"
                      onClick={() => openInlineAdd('bonus')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success text-on-success font-label text-[12px] font-medium hover:opacity-95 transition-opacity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm mục điểm cộng</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Penalty Checkboxes */}
              <div className="rounded-xl border border-outline-variant bg-surface-container-low/30 overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="px-4 py-3 bg-surface-container-low/70 border-b border-outline-variant flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <MinusCircle className="w-4 h-4 text-error shrink-0" />
                      <span className="font-title text-[13px] font-semibold text-on-surface truncate">
                        Điểm trừ vi phạm
                      </span>
                    </div>
                    <span className="font-mono text-[13px] font-semibold text-error tabular-nums shrink-0">
                      -{penaltyTotal.toFixed(1)}
                    </span>
                  </div>

                  <div className="p-3 flex flex-col gap-1.5">
                    {penaltyPresets.length === 0 &&
                    legacyEvents.filter((ev) => ev.type === 'penalty').length === 0 ? (
                      <p className="font-body text-[12px] text-on-surface-variant py-2 px-1">
                        Chưa có tiêu chí điểm trừ đang bật.
                      </p>
                    ) : (
                      <>
                        {penaltyPresets.map((preset) => {
                          if (
                            editingPreset?.mode === 'penalty' &&
                            editingPreset.preset.id === preset.id
                          ) {
                            return (
                              <div
                                key={preset.id}
                                className="p-3 rounded border border-error/50 bg-surface-container-lowest flex flex-col gap-2.5"
                              >
                                <div className="grid grid-cols-3 gap-2">
                                  <div>
                                    <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
                                      Mã
                                    </label>
                                    <input
                                      type="text"
                                      value={editCritCode}
                                      onChange={(e) => setEditCritCode(e.target.value)}
                                      className="w-full rounded border border-outline-variant bg-surface-container-low font-mono text-[12px] text-on-surface py-1.5 px-2 focus:border-error focus:outline-none"
                                    />
                                  </div>
                                  <div className="col-span-2">
                                    <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
                                      Điểm trừ tối đa
                                    </label>
                                    <input
                                      type="number"
                                      inputMode="numeric"
                                      min={1}
                                      step={1}
                                      value={editCritMax}
                                      onChange={(e) =>
                                        setEditCritMax(e.target.value.replace(/[^0-9]/g, ''))
                                      }
                                      className="w-full rounded border border-outline-variant bg-surface-container-low font-mono text-[12px] text-on-surface py-1.5 px-2 focus:border-error focus:outline-none tabular-nums"
                                    />
                                  </div>
                                </div>
                                <div>
                                  <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
                                    Tên mục điểm trừ <span className="text-error">*</span>
                                  </label>
                                  <input
                                    type="text"
                                    value={editCritName}
                                    onChange={(e) => setEditCritName(e.target.value)}
                                    className="w-full rounded border border-outline-variant bg-surface-container-low font-body text-[13px] text-on-surface py-1.5 px-2.5 focus:border-error focus:outline-none"
                                  />
                                </div>
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setEditingPreset(null)}
                                    className="px-2.5 py-1 rounded border border-outline-variant bg-surface-container-low text-on-surface font-label text-[12px] font-medium hover:bg-surface-container"
                                  >
                                    Hủy
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handleSaveEditEventCriterion}
                                    className="px-3 py-1 rounded bg-error text-on-error font-label text-[12px] font-medium hover:opacity-90"
                                  >
                                    Lưu thay đổi
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          const matched = findEventForPreset('penalty', preset.title);
                          const checked = Boolean(matched);
                          const currentPts = matched ? Math.abs(matched.points) : preset.points;
                          return (
                            <div
                              key={preset.id}
                              className={`flex items-start justify-between gap-2 px-2.5 py-2 rounded border transition-colors ${
                                checked
                                  ? 'bg-error-container/65 border-error/35 text-on-surface'
                                  : 'border-transparent hover:bg-error-container/35 text-on-surface'
                              }`}
                            >
                              <label className="flex items-start gap-2 cursor-pointer flex-1 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => togglePresetEvent('penalty', preset)}
                                  className="mt-0.5 w-4 h-4 accent-error rounded shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="flex items-start gap-1.5">
                                    <span className="px-1.5 py-0.5 rounded bg-error-container text-on-error-container font-mono text-[10px] font-semibold shrink-0 mt-0.5">
                                      {preset.code}
                                    </span>
                                    <span className="font-body text-[13px] leading-[18px]">
                                      {preset.title}
                                    </span>
                                  </div>
                                  <span className="block font-label text-[11px] text-on-surface-variant mt-0.5">
                                    {preset.rangeLabel}
                                  </span>
                                </div>
                              </label>

                              <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                                {checked && (
                                  <div className="flex items-center gap-1">
                                    <span className="font-mono text-[12px] font-semibold text-error">
                                      -
                                    </span>
                                    <input
                                      type="number"
                                      inputMode="numeric"
                                      aria-label={`Điểm trừ cho ${preset.title}`}
                                      min={preset.min}
                                      max={preset.max}
                                      step={1}
                                      value={currentPts}
                                      onChange={(e) =>
                                        updatePresetEventPoints('penalty', preset, e.target.value)
                                      }
                                      className="w-14 rounded border border-error/40 bg-surface-container-lowest font-mono text-[13px] text-right text-on-surface py-1 px-2 focus:border-error focus:outline-none tabular-nums"
                                    />
                                  </div>
                                )}
                                {isAdmin && (
                                  <div className="flex items-center gap-0.5">
                                    <button
                                      type="button"
                                      onClick={() => openInlineEdit('penalty', preset)}
                                      title={`Sửa ${preset.title}`}
                                      aria-label={`Sửa ${preset.title}`}
                                      className="p-1 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container-lowest transition-colors"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeletingPreset({ mode: 'penalty', preset })}
                                      title={`Xóa ${preset.title}`}
                                      aria-label={`Xóa ${preset.title}`}
                                      className="p-1 rounded text-on-surface-variant hover:text-error hover:bg-surface-container-lowest transition-colors"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {legacyEvents
                          .filter((ev) => ev.type === 'penalty')
                          .map((ev) => (
                            <div
                              key={ev.id}
                              className="flex items-start justify-between gap-2 px-2.5 py-2 rounded border border-error/35 bg-error-container/65 text-on-surface"
                            >
                              <label className="flex items-start gap-2 cursor-pointer flex-1 min-w-0">
                                <input
                                  type="checkbox"
                                  checked
                                  onChange={() =>
                                    setEvents((prev) => prev.filter((item) => item.id !== ev.id))
                                  }
                                  className="mt-0.5 w-4 h-4 accent-error rounded shrink-0"
                                />
                                <span className="font-body text-[13px] leading-[18px]">
                                  {ev.title}
                                </span>
                              </label>
                              <span className="font-mono text-[12px] font-semibold text-error shrink-0 tabular-nums pt-0.5">
                                -{Math.abs(ev.points)}
                              </span>
                            </div>
                          ))}
                      </>
                    )}

                    {isAdmin && addingCategory === 'penalty' && (
                      <div className="mt-2 p-3 rounded border border-error/40 bg-surface-container-lowest flex flex-col gap-2.5">
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
                              Mã
                            </label>
                            <input
                              type="text"
                              value={newCritCode}
                              onChange={(e) => setNewCritCode(e.target.value)}
                              placeholder="VD: T4"
                              className="w-full rounded border border-outline-variant bg-surface-container-low font-mono text-[12px] text-on-surface py-1.5 px-2 focus:border-error focus:outline-none"
                            />
                          </div>
                          <div className="col-span-2">
                            <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
                              Điểm trừ tối đa
                            </label>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={1}
                              step={1}
                              value={newCritMax}
                              onChange={(e) => setNewCritMax(e.target.value.replace(/[^0-9]/g, ''))}
                              className="w-full rounded border border-outline-variant bg-surface-container-low font-mono text-[12px] text-on-surface py-1.5 px-2 focus:border-error focus:outline-none tabular-nums"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-label text-[11px] font-medium text-on-surface-variant mb-1">
                            Tên mục điểm trừ <span className="text-error">*</span>
                          </label>
                          <input
                            type="text"
                            value={newCritName}
                            onChange={(e) => setNewCritName(e.target.value)}
                            placeholder="Nhập nội dung điểm trừ..."
                            className="w-full rounded border border-outline-variant bg-surface-container-low font-body text-[13px] text-on-surface py-1.5 px-2.5 focus:border-error focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setAddingCategory(null)}
                            className="px-2.5 py-1 rounded border border-outline-variant bg-surface-container-low text-on-surface font-label text-[12px] font-medium hover:bg-surface-container"
                          >
                            Hủy
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveNewEventCriterion('penalty')}
                            className="px-3 py-1 rounded bg-error text-on-error font-label text-[12px] font-medium hover:opacity-90"
                          >
                            Lưu mục
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {isAdmin && (
                  <div className="px-3 py-2.5 border-t border-outline-variant bg-surface-container-low/50">
                    <button
                      type="button"
                      onClick={() => openInlineAdd('penalty')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-error text-on-error font-label text-[12px] font-medium hover:opacity-95 transition-opacity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm mục điểm trừ</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
            </div>
            )}
          </section>

          {/* Article 14 Serious Violation */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-xs">
            <header
              className={`px-4 sm:px-5 py-3 bg-surface-container-low/60 flex items-center justify-between gap-3 ${
                article14Expanded ? 'border-b border-outline-variant' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => setArticle14Expanded((prev) => !prev)}
                aria-expanded={article14Expanded}
                className="flex items-center gap-3 text-left min-w-0 flex-1"
              >
                {article14Expanded ? (
                  <ChevronDown className="w-5 h-5 text-on-surface-variant shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-on-surface-variant shrink-0" />
                )}
                <AlertTriangle className="w-5 h-5 text-error shrink-0" />
                <div className="min-w-0 flex-1">
                  <h2 className="font-title text-[14px] sm:text-[15px] leading-5 font-semibold text-on-surface">
                    Vi phạm nghiêm trọng một trong các nội dung thuộc Điều 14 Bộ Quy tắc
                  </h2>
                  <p className="font-body text-[12px] sm:text-[13px] leading-[18px] text-on-surface-variant truncate">
                    Nếu tích chọn, trường hợp này không đánh giá chấm điểm khen thưởng và tự động xếp loại Không đạt.
                  </p>
                </div>
              </button>

              {(() => {
                const allArticle14Checked = article14Items.length === ARTICLE_14_ITEMS.length;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      if (allArticle14Checked) {
                        setArticle14Items([]);
                        setArticle14Checked(false);
                      } else {
                        setArticle14Items(ARTICLE_14_ITEMS.map((_, i) => i + 1));
                        setArticle14Checked(true);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-error/10 text-error font-label text-[12px] font-medium hover:bg-error/15 transition-colors whitespace-nowrap shrink-0"
                  >
                    <input
                      type="checkbox"
                      readOnly
                      checked={allArticle14Checked}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="w-3.5 h-3.5 rounded border-outline-variant text-error pointer-events-none accent-error"
                    />
                    <span>{allArticle14Checked ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</span>
                  </button>
                );
              })()}
            </header>

            {article14Expanded && (
              <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3 bg-surface-container-low/20">
                {ARTICLE_14_ITEMS.map((text, idx) => {
                  const num = idx + 1;
                  const checked = article14Items.includes(num);
                  return (
                    <label
                      key={num}
                      className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                        checked
                          ? 'border-error/40 bg-error/5'
                          : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low/50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setArticle14Items((prev) => [...prev, num]);
                            setArticle14Checked(true);
                          } else {
                            setArticle14Items((prev) => {
                              const next = prev.filter((n) => n !== num);
                              if (next.length === 0) setArticle14Checked(false);
                              return next;
                            });
                          }
                        }}
                        className="mt-0.5 w-4 h-4 rounded border-outline-variant text-error focus:ring-error/20 cursor-pointer accent-error shrink-0"
                      />
                      <span className="font-body text-[13px] leading-relaxed text-on-surface">
                        <strong className="font-mono font-semibold text-on-surface mr-1">
                          {num}.
                        </strong>
                        {text}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Bottom: Separate Score Summary Panel */}
        <div className="mt-6">
        <aside>
          <article className="@container bg-surface-container-lowest border border-outline-variant rounded-xl p-5 xl:p-6 shadow-xs flex flex-col gap-5">
            <header className="border-b border-outline-variant pb-3.5 flex items-center justify-between gap-2">
              <h2 className="font-title text-[16px] leading-6 font-semibold text-on-surface">
                Tổng hợp điểm tháng {selectedMonthShort.split('/')[0]}
              </h2>
              {isArticle14Violated && (
                <span
                  className="inline-flex items-center text-error shrink-0"
                  title="Vi phạm Điều 14 Bộ Quy tắc"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                </span>
              )}
            </header>

            <dl className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <dt className="font-body text-[13px] text-on-surface-variant">
                  Tổng điểm chung
                </dt>
                <dd className="font-mono text-[14px] text-on-surface font-medium tabular-nums">
                  {criteriaSum.toFixed(1)} / {maxCriteriaTotal}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="font-body text-[13px] text-on-surface-variant">
                  Điểm cộng (tối đa 5.0)
                </dt>
                <dd className="font-mono text-[14px] text-success font-medium tabular-nums">
                  +{appliedBonus.toFixed(1)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="font-body text-[13px] text-on-surface-variant">Tổng điểm trừ</dt>
                <dd className="font-mono text-[14px] text-error font-medium tabular-nums">
                  -{penaltyTotal.toFixed(1)}
                </dd>
              </div>

              <div className="pt-3.5 border-t border-outline-variant flex items-baseline justify-between">
                <dt className="font-title text-[14px] font-semibold text-on-surface">
                  Tổng điểm cá nhân
                </dt>
                <dd className="font-display text-[32px] leading-[38px] font-bold text-primary tabular-nums tracking-tight">
                  {finalScore.toFixed(1)}
                </dd>
              </div>

              <div className="flex flex-col @[320px]:flex-row @[320px]:items-center @[320px]:justify-between pt-1 gap-1.5 @[320px]:gap-2">
                <dt className="font-body text-[13px] text-on-surface-variant shrink-0">
                  Dự kiến xếp loại
                </dt>
                <dd className="flex @[320px]:justify-end min-w-0">
                  <span
                    className={`inline-flex items-center gap-1.5 font-label text-[13px] font-semibold ${getToneTextClasses(classification.tone)}`}
                  >
                    {classification.tone === 'success' ? (
                      <Award className="w-4 h-4 shrink-0" />
                    ) : classification.tone === 'primary' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : classification.tone === 'info' ? (
                      <TrendingUp className="w-4 h-4 shrink-0" />
                    ) : classification.tone === 'warning' ? (
                      <MinusCircle className="w-4 h-4 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{classification.label}</span>
                  </span>
                </dd>
              </div>
            </dl>

            <footer className="flex flex-wrap items-center justify-end gap-2.5 pt-3.5 border-t border-outline-variant">
              <button
                type="button"
                disabled={!hasChanges}
                onClick={() => {
                  if (!savedSnapshot) return;
                  try {
                    const parsed = JSON.parse(savedSnapshot);
                    setCriteriaValues(parsed.criteriaValues ?? {});
                    setEvents(parsed.events ?? []);
                    setArticle14Checked(Boolean(parsed.article14Checked));
                    setArticle14Items(Array.isArray(parsed.article14Items) ? parsed.article14Items : []);
                    setManualAdjust(Number(parsed.manualAdjust ?? 0));
                    showToast('Đã hủy các thay đổi chưa lưu.');
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-[13px] font-medium hover:bg-surface-container-low transition-colors whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none"
              >
                <span>Hủy</span>
              </button>
              <button
                type="button"
                disabled={!hasChanges}
                onClick={() => handleSave('Đã lưu')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13px] font-medium hover:opacity-95 shadow-xs transition-all whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none"
              >
                <Save className="w-4 h-4 shrink-0" />
                <span>Lưu kết quả</span>
              </button>
            </footer>
          </article>
        </aside>
        </div>
        </>
      )}

      {/* Evaluation & Classification Reference Table */}
      {currentSubject && (
        <ClassificationReferenceSection
          scope={currentSubject.type === 'Tập thể' ? 'collective' : 'individual'}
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
