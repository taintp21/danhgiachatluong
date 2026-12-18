import React, { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  FileEdit,
  IdCard,
  ListChecks,
  ScrollText,
  Settings,
  TrendingUp,
  UserCog,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { useAppData } from '../context/AppDataContext';
import { hasSystemWideScope, scopesOverlap } from '../utils/scopeUtils';

export function DashboardPage() {
  const {
    isAdmin,
    currentUser,
    subjects,
    scores,
    auditLogs,
    criteria,
    users,
    orgUnits,
    selectedMonth,
    selectedMonthShort,
    globalSearch,
    classifyScore,
    navigate,
  } = useAppData();

  const canManageCriteria = hasSystemWideScope(currentUser?.scope);
  const visibleUsers = useMemo(
    () => isAdmin
      ? users
      : users.filter((user) => scopesOverlap(user.scope, currentUser?.scope)),
    [users, isAdmin, currentUser?.scope],
  );

  const activeSubjects = useMemo(
    () =>
      subjects.filter(
        (s) => s.status === 'Đang hoạt động' || s.status === 'Mới tiếp nhận',
      ),
    [subjects],
  );

  const filteredSubjects = useMemo(() => {
    const q = globalSearch.toLowerCase().trim();
    return activeSubjects.filter((s) => {
      return (
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.group.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q)
      );
    });
  }, [activeSubjects, globalSearch]);

  const monthStats = useMemo(() => {
    const monthScores = scores.filter((sc) => sc.period === selectedMonth);
    const scoreMap = new Map(monthScores.map((sc) => [sc.subjectId, sc]));

    let savedIndiv = 0;
    let savedOrg = 0;
    let draftCount = 0;

    const scoredScores: number[] = [];
    const tierCounts = { xs: 0, tot: 0, kha: 0, ht: 0, kht: 0 };

    filteredSubjects.forEach((subj) => {
      const entry = scoreMap.get(subj.id);
      if (entry && entry.status === 'Đã lưu') {
        if (subj.type === 'Cá nhân') savedIndiv += 1;
        else savedOrg += 1;
        scoredScores.push(entry.finalScore);
        const cls = classifyScore(entry.finalScore, subj.type, entry.article14Violation);
        tierCounts[cls.key] += 1;
      } else {
        draftCount += 1;
      }
    });

    const total = filteredSubjects.length;
    const savedTotal = savedIndiv + savedOrg;
    const progressNum = total > 0 ? (savedTotal / total) * 100 : 0;
    const progressPct = progressNum.toFixed(1);
    const avgScore =
      scoredScores.length > 0
        ? (scoredScores.reduce((acc, s) => acc + s, 0) / scoredScores.length).toFixed(1)
        : '0.0';

    const monthLogsCount = auditLogs.filter((l) => l.month === selectedMonthShort).length;

    return {
      total,
      progressNum,
      progressPct,
      savedTotal,
      savedIndiv,
      savedOrg,
      draftCount,
      avgScore,
      totalScoringTurns: savedTotal + monthLogsCount,
      tierCounts,
    };
  }, [filteredSubjects, scores, auditLogs, selectedMonth, selectedMonthShort, classifyScore]);

  const recentActivities = useMemo(() => auditLogs.slice(0, 6), [auditLogs]);

  const tierRows = [
    { key: 'xs', label: 'Hoàn thành xuất sắc', count: monthStats.tierCounts.xs, colorCls: 'bg-success', textCls: 'text-success' },
    { key: 'tot', label: 'Hoàn thành tốt', count: monthStats.tierCounts.tot, colorCls: 'bg-primary', textCls: 'text-primary' },
    { key: 'kha', label: 'Hoàn thành khá', count: monthStats.tierCounts.kha, colorCls: 'bg-info', textCls: 'text-info' },
    { key: 'ht', label: 'Hoàn thành nhiệm vụ', count: monthStats.tierCounts.ht, colorCls: 'bg-warning', textCls: 'text-warning' },
    { key: 'kht', label: 'Không hoàn thành', count: monthStats.tierCounts.kht, colorCls: 'bg-outline', textCls: 'text-on-surface-variant' },
  ];

  const menuShortcutCards = useMemo(() => {
    const activeCriteriaCount = criteria.filter((c) => c.active !== false).length;
    const activeUsersCount = users.filter((u) => u.active).length;

    const cards: Array<{
      id: 'personnel' | 'scoring' | 'classification' | 'criteria' | 'users' | 'system-log' | 'settings';
      title: string;
      description: string;
      meta: string;
      icon: React.ComponentType<{ className?: string }>;
      adminOnly?: boolean;
      criteriaScopeOnly?: boolean;
    }> = [
      {
        id: 'personnel',
        title: 'Danh sách quân nhân',
        description: 'Tra cứu, thêm mới và quản lý hồ sơ cá nhân, tập thể.',
        meta: `${activeSubjects.length} đối tượng · ${orgUnits.length} đơn vị`,
        icon: IdCard,
      },
      {
        id: 'scoring',
        title: 'Chấm điểm thi đua',
        description: 'Chấm theo thang điểm chung, ghi nhận điểm cộng, điểm trừ và vi phạm Điều 14; hệ thống tự tính kết quả.',
        meta: `${monthStats.savedTotal}/${monthStats.total} đã chốt kỳ ${selectedMonthShort}`,
        icon: FileEdit,
      },
      {
        id: 'classification',
        title: 'Xếp loại nhiệm vụ',
        description: 'Theo dõi kết quả xếp loại theo ngưỡng và xuất báo cáo.',
        meta: `Điểm TB ${monthStats.avgScore} · ${monthStats.tierCounts.xs} xuất sắc`,
        icon: Award,
      },
      {
        id: 'criteria',
        title: 'Quản lý tiêu chí',
        description: 'Quản lý bộ tiêu chí đang được áp dụng trong biểu mẫu chấm điểm.',
        meta: `${activeCriteriaCount}/${criteria.length} tiêu chí đang áp dụng`,
        icon: ListChecks,
        criteriaScopeOnly: true,
      },
      {
        id: 'users',
        title: 'Quản lý tài khoản',
        description: 'Tra cứu tài khoản thuộc phạm vi phụ trách, vai trò và trạng thái hoạt động.',
        meta: `${visibleUsers.filter((u) => u.active).length}/${visibleUsers.length} tài khoản hoạt động trong phạm vi`,
        icon: UserCog,
      },
      {
        id: 'system-log',
        title: 'Nhật ký hệ thống',
        description: 'Theo dõi các thao tác và thay đổi được ghi nhận trong hệ thống.',
        meta: `${auditLogs.length} bản ghi hoạt động`,
        icon: ScrollText,
        adminOnly: true,
      },
      {
        id: 'settings',
        title: 'Cài đặt',
        description: 'Quản lý danh mục đơn vị và ngưỡng xếp loại áp dụng chung.',
        meta: `${orgUnits.length} đơn vị · Ngưỡng xếp loại`,
        icon: Settings,
        adminOnly: true,
      },
    ];

    return cards.filter((card) =>
      card.criteriaScopeOnly ? canManageCriteria : !card.adminOnly || isAdmin,
    );
  }, [
    isAdmin,
    canManageCriteria,
    visibleUsers,
    auditLogs.length,
    activeSubjects.length,
    orgUnits.length,
    monthStats.savedTotal,
    monthStats.total,
    monthStats.avgScore,
    monthStats.tierCounts.xs,
    selectedMonthShort,
    criteria,
    users,
  ]);

  return (
    <Layout title="Tổng quan thi đua" subtitle={`Kỳ tháng ${selectedMonthShort}`}>
      {/* Menu Quick Navigation Cards */}
      <section aria-labelledby="dashboard-menu-cards-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="dashboard-menu-cards-heading"
            className="font-title text-[15.5px] leading-6 font-semibold text-on-surface"
          >
            Danh mục chức năng
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-stretch">
          {menuShortcutCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => navigate(card.id, { clearHistory: true })}
                className="group bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 text-left flex flex-col justify-between gap-3.5 transition-all duration-200 ease-out hover:-translate-y-1 hover:border-primary/70 hover:bg-surface-container-low/60 hover:shadow-lg active:translate-y-0 active:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 transition-all duration-200 group-hover:bg-primary/15 group-hover:scale-110">
                      <Icon className="w-[18px] h-[18px]" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-on-surface-variant group-hover:text-primary group-hover:translate-x-0.5 transition-all duration-150 shrink-0" />
                  </div>

                  <div>
                    <h3 className="font-title text-[14.5px] leading-5 font-semibold text-on-surface group-hover:text-primary transition-colors">
                      {card.title}
                    </h3>
                    <p className="font-body text-[12.5px] leading-[18px] text-on-surface-variant mt-1">
                      {card.description}
                    </p>
                  </div>
                </div>

                <p className="pt-2.5 border-t border-outline-variant/60 font-mono text-[12px] text-on-surface-variant tabular-nums">
                  {card.meta}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </Layout>
  );
}
