import React, { useMemo } from 'react';
import { Layout } from '../components/Layout';
import { getRouteLabel, useAppData } from '../context/AppDataContext';
import { CURRENT_MONTH_VALUE } from '../data/initialData';
import { PersonnelIdentityCard } from '../components/personnel/PersonnelIdentityCard';
import { PersonnelScoringHistory } from '../components/personnel/PersonnelScoringHistory';
import { PersonnelServiceHistory } from '../components/personnel/PersonnelServiceHistory';
import { calculateQuarterlyScore, getCompletedQuarterOptions } from '../utils/quarterlyScoring';
import { calculateSixMonthScore, getCompletedSixMonthOptions } from '../utils/sixMonthScoring';
import { calculateAnnualScore, getCompletedAnnualOptions } from '../utils/annualScoring';

export function PersonnelDetailPage() {
  const { subjects, scores, selectedSubjectId, previousRoute, navigate, goBack } = useAppData();

  const person = useMemo(() => {
    const found = subjects.find((s) => s.id === selectedSubjectId);
    if (found) return found;
    return subjects[0];
  }, [subjects, selectedSubjectId]);

  const initials = useMemo(() => {
    const parts = person.name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return person.name.slice(0, 2).toUpperCase();
  }, [person.name]);

  const periodOptions = useMemo(() => {
    const values = [...new Set([CURRENT_MONTH_VALUE, ...scores.map((score) => score.period)])].sort(
      (a, b) => b.localeCompare(a)
    );
    return values.map((value) => {
      const [year, month] = value.split('-');
      return { value, short: `${month}/${year}` };
    });
  }, [scores]);

  const monthlyRecords = useMemo(
    () =>
      periodOptions.map((period) => {
        const monthScores = scores
          .filter((score) => score.period === period.value)
          .sort((a, b) => b.finalScore - a.finalScore);
        const entry = monthScores.find((score) => score.subjectId === person.id);
        const rankIdx = monthScores.findIndex((score) => score.subjectId === person.id);
        return {
          period: period.short,
          score: entry ? entry.finalScore : null,
          rank: rankIdx >= 0 ? rankIdx + 1 : null,
          article14Violation: entry?.article14Violation ?? false,
        };
      }),
    [periodOptions, scores, person.id]
  );

  const quarterlyRecords = useMemo(
    () =>
      getCompletedQuarterOptions(scores.map((score) => score.period)).map((option) => {
        const ranked = subjects
          .map((subject) => {
            const summary = calculateQuarterlyScore(
              scores.filter((score) => score.subjectId === subject.id),
              option.year,
              option.quarter
            );
            return { subjectId: subject.id, ...summary };
          })
          .sort((a, b) => b.score - a.score);
        const own = ranked.find((record) => record.subjectId === person.id);
        return {
          period: option.label,
          score: own?.score ?? 0,
          rank: ranked.findIndex((record) => record.subjectId === person.id) + 1,
          article14Violation: own?.article14Violation ?? false,
        };
      }),
    [scores, subjects, person.id]
  );

  const sixMonthRecords = useMemo(
    () =>
      getCompletedSixMonthOptions(scores.map((score) => score.period)).map((option) => {
        const ranked = subjects
          .map((subject) => {
            const summary = calculateSixMonthScore(
              scores.filter((score) => score.subjectId === subject.id),
              option.startYear,
              option.half
            );
            return { subjectId: subject.id, ...summary };
          })
          .sort((a, b) => b.score - a.score);
        const own = ranked.find((record) => record.subjectId === person.id);
        return {
          period: option.label,
          score: own?.score ?? 0,
          rank: ranked.findIndex((record) => record.subjectId === person.id) + 1,
          article14Violation: own?.article14Violation ?? false,
        };
      }),
    [scores, subjects, person.id]
  );

  const annualRecords = useMemo(
    () =>
      getCompletedAnnualOptions(scores.map((score) => score.period)).map((option) => {
        const ranked = subjects
          .map((subject) => {
            const summary = calculateAnnualScore(
              scores.filter((score) => score.subjectId === subject.id),
              option.startYear
            );
            return { subjectId: subject.id, ...summary };
          })
          .sort((a, b) => b.score - a.score);
        const own = ranked.find((record) => record.subjectId === person.id);
        return {
          period: option.label,
          score: own?.score ?? 0,
          rank: ranked.findIndex((record) => record.subjectId === person.id) + 1,
          article14Violation: own?.article14Violation ?? false,
        };
      }),
    [scores, subjects, person.id]
  );

  const allEvents = useMemo(() => {
    return scores.filter((s) => s.subjectId === person.id).flatMap((s) => s.events);
  }, [scores, person.id]);

  const currentMonthRecord = monthlyRecords.find(
    (record) =>
      record.period === `${CURRENT_MONTH_VALUE.slice(5)}/${CURRENT_MONTH_VALUE.slice(0, 4)}`
  ) ??
    monthlyRecords[0] ?? { score: null, rank: null, article14Violation: false };

  const statusTextCls =
    person.status === 'Đã chuyển công tác'
      ? 'text-warning'
      : person.status === 'Ngừng quản lý'
        ? 'text-on-surface-variant'
        : 'text-success';

  const isScoreable = person.status === 'Đang hoạt động' || person.status === 'Mới tiếp nhận';
  const backTarget = previousRoute ?? 'personnel';

  return (
    <Layout
      title={`Danh sách quân nhân / ${person.name}`}
      backAction={{
        label: `Quay lại ${getRouteLabel(backTarget)}`,
        onClick: () => goBack('personnel'),
      }}
    >
      <PersonnelIdentityCard
        person={person}
        initials={initials}
        statusTextClass={statusTextCls}
        isScoreable={isScoreable}
        currentMonthRecord={currentMonthRecord}
        currentMonthLabel={CURRENT_MONTH_VALUE.slice(5)}
        onScore={() => navigate('scoring', { subjectId: person.id })}
      />

      <PersonnelScoringHistory
        monthlyRecords={monthlyRecords}
        quarterlyRecords={quarterlyRecords}
        sixMonthRecords={sixMonthRecords}
        annualRecords={annualRecords}
        allEvents={allEvents}
      />

      <PersonnelServiceHistory person={person} />
    </Layout>
  );
}
