import { useEffect, useMemo, useState } from 'react';
import { userHasScope } from '../utils/scopeUtils';
import { matchesSimpleQuery } from '../utils/searchText';
import { getDisplayMilitaryCode, getMainSubjectCode } from '../utils/subjectUtils';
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
    () => subjects.filter(
      (subject) => subject.status === 'Đang hoạt động' || subject.status === 'Mới tiếp nhận',
    ),
    [subjects],
  );

  const initialSubject = useMemo(
    () => selectedSubjectId
      ? activeSubjects.find((subject) => subject.id === selectedSubjectId)
      : undefined,
    [activeSubjects, selectedSubjectId],
  );

  const [unitFilter, setUnitFilter] = useState('all');

  const unitSubjects = useMemo(() => {
    if (unitFilter === 'all') return activeSubjects;
    return activeSubjects.filter((subject) => userHasScope(unitFilter, subject.group));
  }, [activeSubjects, unitFilter]);

  const [subjectId, setSubjectId] = useState(() => initialSubject?.id ?? '');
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
    if (subjectId && !unitSubjects.some((subject) => subject.id === subjectId)) {
      setSubjectId('');
    }
  }, [unitSubjects, subjectId]);

  const currentSubject = useMemo(
    () => (subjectId ? activeSubjects.find((subject) => subject.id === subjectId) : undefined),
    [activeSubjects, subjectId],
  );

  const scoreStatusMap = useMemo(() => {
    const map = new Map<string, 'Đã lưu'>();
    scores.forEach((score) => {
      if (score.period === selectedMonth) map.set(score.subjectId, score.status);
    });
    return map;
  }, [scores, selectedMonth]);

  const filteredSubjects = useMemo(() => {
    if (!subjectQuery.trim()) return unitSubjects;
    return unitSubjects.filter((subject) => matchesSimpleQuery(subjectQuery, [
      subject.name,
      getMainSubjectCode(subject),
      getDisplayMilitaryCode(subject),
      subject.rank,
      subject.position,
      subject.group,
      scoreStatusMap.get(subject.id) ?? 'Chưa chấm',
    ]));
  }, [unitSubjects, subjectQuery, scoreStatusMap]);

  return {
    activeSubjects,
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
  };
}
