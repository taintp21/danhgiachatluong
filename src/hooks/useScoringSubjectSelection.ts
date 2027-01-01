import { useEffect, useMemo, useState } from 'react';
import { unitScopeIncludes } from '../utils/scopeUtils';
import type { ScoreEntry, SubjectRecord } from '../types/emulation';

interface UseScoringSubjectSelectionArgs {
  subjects: SubjectRecord[];
  scores: ScoreEntry[];
  selectedMonth: string;
  selectedSubjectId: string;
}

export function useScoringSubjectSelection({
  subjects,
  scores,
  selectedMonth,
  selectedSubjectId,
}: UseScoringSubjectSelectionArgs) {
  const activeSubjects = useMemo(
    () =>
      subjects.filter(
        (subject) => subject.status === 'Đang hoạt động' || subject.status === 'Mới tiếp nhận'
      ),
    [subjects]
  );

  const initialSubject = useMemo(
    () =>
      selectedSubjectId
        ? activeSubjects.find((subject) => subject.id === selectedSubjectId)
        : undefined,
    [activeSubjects, selectedSubjectId]
  );

  const [unitFilter, setUnitFilter] = useState('all');

  const unitSubjects = useMemo(() => {
    if (unitFilter === 'all') return activeSubjects;
    return activeSubjects.filter((subject) => unitScopeIncludes(unitFilter, subject.group));
  }, [activeSubjects, unitFilter]);

  const [subjectId, setSubjectId] = useState(() => initialSubject?.id ?? '');
  useEffect(() => {
    if (selectedSubjectId && initialSubject) {
      setUnitFilter('all');
      setSubjectId(initialSubject.id);
    } else if (!selectedSubjectId) {
      setSubjectId('');
    }
  }, [initialSubject, selectedSubjectId]);

  useEffect(() => {
    if (!selectedSubjectId || !initialSubject || subjectId !== initialSubject.id) return;
    document.getElementById(`score-subject-${initialSubject.id}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    });
  }, [initialSubject, selectedSubjectId, subjectId]);

  useEffect(() => {
    if (subjectId && !unitSubjects.some((subject) => subject.id === subjectId)) {
      setSubjectId('');
    }
  }, [unitSubjects, subjectId]);

  const currentSubject = useMemo(
    () => (subjectId ? activeSubjects.find((subject) => subject.id === subjectId) : undefined),
    [activeSubjects, subjectId]
  );

  const scoreStatusMap = useMemo(() => {
    const map = new Map<string, 'Đã lưu'>();
    scores.forEach((score) => {
      if (score.period === selectedMonth) map.set(score.subjectId, score.status);
    });
    return map;
  }, [scores, selectedMonth]);

  return {
    unitFilter,
    setUnitFilter,
    unitSubjects,
    subjectId,
    setSubjectId,
    currentSubject,
    scoreStatusMap,
  };
}
