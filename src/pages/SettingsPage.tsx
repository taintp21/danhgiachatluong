import { ShieldAlert } from 'lucide-react';
import { Layout } from '../components/Layout';
import { ThresholdConfigSection } from '../components/ThresholdConfigSection';
import { BackgroundSettings } from '../components/BackgroundSettings';
import { ServerConnectionSettings } from '../components/ServerConnectionSettings';
import { OrgUnitManagementSection } from '../components/OrgUnitManagementSection';
import { DemoScoreDataSection } from '../components/DemoScoreDataSection';
import { useAppData } from '../context/AppDataContext';

export function SettingsPage() {
  const { isAdmin, activeNavSection, orgUnits, navigate } = useAppData();

  if (!isAdmin) {
    return (
      <Layout
        title="Cài đặt"
        subtitle="Thiết lập hệ thống"
        backAction={{
          label: 'Quay lại Tổng quan',
          onClick: () => navigate('dashboard'),
        }}
      >
        <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 max-w-xl mx-auto text-center flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-error-container text-on-error-container flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-title text-[18px] font-semibold text-on-surface">
              Không có quyền truy cập
            </h2>
            <p className="font-body text-[14px] text-on-surface-variant">
              Trang Cài đặt chỉ dành riêng cho tài khoản Quản lý hệ thống (Admin).
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[13.5px] font-medium hover:opacity-90 transition-opacity"
          >
            Quay lại Tổng quan
          </button>
        </section>
      </Layout>
    );
  }

  return (
    <Layout
      title="Cài đặt"
      subtitle={`${orgUnits.length} đơn vị · Thiết lập ngưỡng xếp loại`}
      maxWidthClass="max-w-5xl"
    >
      <ServerConnectionSettings />
      <OrgUnitManagementSection />
      <ThresholdConfigSection defaultExpanded={activeNavSection === 'thresholds'} />
      <BackgroundSettings />
      <DemoScoreDataSection />
    </Layout>
  );
}
