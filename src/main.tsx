import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AdminOnlyRoute } from './components/AdminOnlyRoute';
import './index.css';

// Tải từng trang khi route đó được truy cập; React Router vẫn điều hướng SPA.
const ClassificationPage = lazy(() => import('./pages/ClassificationPage').then((m) => ({ default: m.ClassificationPage })));
const CriterionFormPage = lazy(() => import('./pages/CriterionFormPage').then((m) => ({ default: m.CriterionFormPage })));
const CriteriaPage = lazy(() => import('./pages/CriteriaPage').then((m) => ({ default: m.CriteriaPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const HistoryPage = lazy(() => import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage })));
const PersonnelDetailPage = lazy(() => import('./pages/PersonnelDetailPage').then((m) => ({ default: m.PersonnelDetailPage })));
const PersonnelFormPage = lazy(() => import('./pages/PersonnelFormPage').then((m) => ({ default: m.PersonnelFormPage })));
const PersonnelPage = lazy(() => import('./pages/PersonnelPage').then((m) => ({ default: m.PersonnelPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const ReportPage = lazy(() => import('./pages/ReportPage').then((m) => ({ default: m.ReportPage })));
const ScoringPage = lazy(() => import('./pages/ScoringPage').then((m) => ({ default: m.ScoringPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const SubjectDetailPage = lazy(() => import('./pages/SubjectDetailPage').then((m) => ({ default: m.SubjectDetailPage })));
const SubjectsPage = lazy(() => import('./pages/SubjectsPage').then((m) => ({ default: m.SubjectsPage })));
const SystemLogPage = lazy(() => import('./pages/SystemLogPage').then((m) => ({ default: m.SystemLogPage })));
const UserFormPage = lazy(() => import('./pages/UserFormPage').then((m) => ({ default: m.UserFormPage })));
const UsersPage = lazy(() => import('./pages/UsersPage').then((m) => ({ default: m.UsersPage })));

// React Router là nguồn định tuyến duy nhất. Các route động được khai báo
// tường minh để deep-link/F5 tại trang tạo mới, chỉnh sửa vẫn render đúng page.
const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'tong-quan', element: <DashboardPage /> },
      { path: 'dang-nhap', element: <DashboardPage /> },

      { path: 'cham-diem-thi-dua', element: <ScoringPage /> },
      { path: 'cham-diem-thi-dua/:subjectId', element: <ScoringPage /> },
      { path: 'cham-diem', element: <ScoringPage /> },
      { path: 'cham-diem/:subjectId', element: <ScoringPage /> },
      { path: 'lich-su-cham-diem', element: <HistoryPage /> },
      { path: 'cham-diem/lich-su', element: <HistoryPage /> },

      { path: 'doi-tuong-thi-dua', element: <SubjectsPage /> },
      { path: 'doi-tuong', element: <SubjectsPage /> },
      { path: 'doi-tuong-thi-dua/chi-tiet', element: <SubjectDetailPage /> },
      { path: 'doi-tuong-thi-dua/:subjectId', element: <SubjectDetailPage /> },
      { path: 'doi-tuong/chi-tiet', element: <SubjectDetailPage /> },
      { path: 'doi-tuong/:subjectId', element: <SubjectDetailPage /> },

      { path: 'danh-sach-quan-nhan', element: <PersonnelPage /> },
      { path: 'quan-ly-doi-tuong', element: <PersonnelPage /> },
      { path: 'danh-sach-quan-nhan/tao-moi', element: <PersonnelFormPage /> },
      { path: 'danh-sach-quan-nhan/chinh-sua/:subjectId', element: <PersonnelFormPage /> },
      { path: 'danh-sach-quan-nhan/ho-so', element: <PersonnelDetailPage /> },
      { path: 'danh-sach-quan-nhan/:subjectId', element: <PersonnelDetailPage /> },
      { path: 'quan-ly-doi-tuong/:subjectId', element: <PersonnelDetailPage /> },

      { path: 'xep-loai-nhiem-vu', element: <ClassificationPage /> },
      { path: 'xep-loai', element: <ClassificationPage /> },
      { path: 'thiet-lap-nguong', element: <AdminOnlyRoute><SettingsPage /></AdminOnlyRoute> },
      { path: 'bao-cao-xep-loai', element: <ReportPage /> },
      { path: 'xep-loai/bao-cao', element: <ReportPage /> },

      { path: 'quan-ly-tieu-chi', element: <CriteriaPage /> },
      { path: 'tieu-chi', element: <CriteriaPage /> },
      { path: 'quan-ly-tieu-chi/tao-moi', element: <AdminOnlyRoute><CriterionFormPage /></AdminOnlyRoute> },
      { path: 'quan-ly-tieu-chi/chinh-sua/:subjectId', element: <AdminOnlyRoute><CriterionFormPage /></AdminOnlyRoute> },

      { path: 'quan-ly-tai-khoan', element: <AdminOnlyRoute><UsersPage /></AdminOnlyRoute> },
      { path: 'tai-khoan', element: <AdminOnlyRoute><UsersPage /></AdminOnlyRoute> },
      { path: 'quan-ly-tai-khoan/tao-moi', element: <AdminOnlyRoute><UserFormPage /></AdminOnlyRoute> },
      { path: 'quan-ly-tai-khoan/chinh-sua/:subjectId', element: <AdminOnlyRoute><UserFormPage /></AdminOnlyRoute> },

      { path: 'ho-so-ca-nhan', element: <ProfilePage /> },
      { path: 'ho-so', element: <ProfilePage /> },
      { path: 'cai-dat', element: <AdminOnlyRoute><SettingsPage /></AdminOnlyRoute> },
      { path: 'nhat-ky-he-thong', element: <AdminOnlyRoute><SystemLogPage /></AdminOnlyRoute> },
      { path: '*', element: <Navigate to="/tong-quan" replace /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface text-on-surface" role="status" aria-live="polite">
          <span className="font-label text-sm font-medium">Đang tải trang...</span>
        </div>
      }
    >
      <RouterProvider router={router} />
    </Suspense>
  </ErrorBoundary>,
);
