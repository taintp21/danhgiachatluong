import React, { useMemo } from 'react';
import { Layout } from '../components/Layout';
import { getRouteLabel, useAppData } from '../context/AppDataContext';
import { AVAILABLE_MONTHS } from '../data/initialData';
import { PersonnelIdentityCard } from '../components/personnel/PersonnelIdentityCard';
import { PersonnelScoringHistory } from '../components/personnel/PersonnelScoringHistory';
import { PersonnelServiceHistory } from '../components/personnel/PersonnelServiceHistory';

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

  const monthlyRecords = useMemo(() => {
    return AVAILABLE_MONTHS.map((m) => {
      const monthScores = scores
        .filter((s) => s.period === m.value && s.status === 'Đã lưu')
        .sort((a, b) => b.finalScore - a.finalScore);
      const entry = scores.find((s) => s.subjectId === person.id && s.period === m.value);
      const rankIdx = monthScores.findIndex((s) => s.subjectId === person.id);
      return {
        period: m.short,
        score: entry ? entry.finalScore : null,
        rank: rankIdx >= 0 ? rankIdx + 1 : null,
        status: entry ? entry.status : 'Chưa chấm',
        article14Violation: entry?.article14Violation ?? false,
        events: entry ? entry.events : [],
      };
    });
  }, [scores, person.id]);

  const allEvents = useMemo(() => {
    return scores
      .filter((s) => s.subjectId === person.id)
      .flatMap((s) => s.events);
  }, [scores, person.id]);

  const currentMonthRecord = monthlyRecords[0];

  const statusTextCls =
    person.status === 'Đã chuyển công tác'
      ? 'text-warning'
      : person.status === 'Ngừng quản lý'
        ? 'text-on-surface-variant'
        : 'text-success';

  const isScoreable =
    person.status === 'Đang hoạt động' || person.status === 'Mới tiếp nhận';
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
        currentMonthLabel={AVAILABLE_MONTHS[0].short.split('/')[0]}
        onScore={() => navigate('scoring', { subjectId: person.id })}
      />

      <PersonnelScoringHistory
        monthlyRecords={monthlyRecords}
        allEvents={allEvents}
      />

      <PersonnelServiceHistory person={person} />
    </Layout>
  );
}

