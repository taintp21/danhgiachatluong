import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AdminOnlyRoute } from './components/AdminOnlyRoute';
import './index.css';

const PRELOAD_RELOAD_KEY = 'td-vite-preload-reload-at';
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  try {
    const lastAttempt = Number(sessionStorage.getItem(PRELOAD_RELOAD_KEY) || 0);
    if (Date.now() - lastAttempt > 30_000) {
      sessionStorage.setItem(PRELOAD_RELOAD_KEY, String(Date.now()));
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
});

// Route.lazy để React Router theo dõi thời gian tải module của trang đích.
// Khi module chưa sẵn sàng, useNavigation() chuyển sang trạng thái loading.
const classificationPage = async () => ({
  Component: (await import('./pages/ClassificationPage')).ClassificationPage,
});
const criterionFormPage = async () => ({
  Component: (await import('./pages/CriterionFormPage')).CriterionFormPage,
});
const criteriaPage = async () => ({
  Component: (await import('./pages/CriteriaPage')).CriteriaPage,
});
const dashboardPage = async () => ({
  Component: (await import('./pages/DashboardPage')).DashboardPage,
});
const historyPage = async () => ({ Component: (await import('./pages/HistoryPage')).HistoryPage });
const personnelDetailPage = async () => ({
  Component: (await import('./pages/PersonnelDetailPage')).PersonnelDetailPage,
});
const personnelFormPage = async () => ({
  Component: (await import('./pages/PersonnelFormPage')).PersonnelFormPage,
});
const personnelPage = async () => ({
  Component: (await import('./pages/PersonnelPage')).PersonnelPage,
});
const profilePage = async () => ({ Component: (await import('./pages/ProfilePage')).ProfilePage });
const reportPage = async () => ({ Component: (await import('./pages/ReportPage')).ReportPage });
const scoringPage = async () => ({ Component: (await import('./pages/ScoringPage')).ScoringPage });
const settingsPage = async () => {
  const { SettingsPage } = await import('./pages/SettingsPage');
  return {
    Component: () => (
      <AdminOnlyRoute>
        <SettingsPage />
      </AdminOnlyRoute>
    ),
  };
};
const systemLogPage = async () => {
  const { SystemLogPage } = await import('./pages/SystemLogPage');
  return {
    Component: () => (
      <AdminOnlyRoute>
        <SystemLogPage />
      </AdminOnlyRoute>
    ),
  };
};
const userFormPage = async () => {
  const { UserFormPage } = await import('./pages/UserFormPage');
  return {
    Component: () => (
      <AdminOnlyRoute>
        <UserFormPage />
      </AdminOnlyRoute>
    ),
  };
};
const usersPage = async () => {
  const { UsersPage } = await import('./pages/UsersPage');
  return {
    Component: () => (
      <AdminOnlyRoute>
        <UsersPage />
      </AdminOnlyRoute>
    ),
  };
};

// React Router là nguồn định tuyến duy nhất. Route lazy giữ nguyên deep-link/F5.
const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, lazy: dashboardPage },
      { path: 'tong-quan', lazy: dashboardPage },
      { path: 'dang-nhap', lazy: dashboardPage },

      { path: 'cham-diem-thi-dua', lazy: scoringPage },
      { path: 'cham-diem-thi-dua/:subjectId', lazy: scoringPage },
      { path: 'cham-diem', lazy: scoringPage },
      { path: 'cham-diem/:subjectId', lazy: scoringPage },
      { path: 'lich-su-cham-diem', lazy: historyPage },
      { path: 'cham-diem/lich-su', lazy: historyPage },

      { path: 'doi-tuong-thi-dua', lazy: personnelPage },
      { path: 'doi-tuong', lazy: personnelPage },
      { path: 'doi-tuong-thi-dua/chi-tiet', lazy: personnelDetailPage },
      { path: 'doi-tuong-thi-dua/:subjectId', lazy: personnelDetailPage },
      { path: 'doi-tuong/chi-tiet', lazy: personnelDetailPage },
      { path: 'doi-tuong/:subjectId', lazy: personnelDetailPage },

      { path: 'danh-sach-quan-nhan', lazy: personnelPage },
      { path: 'quan-ly-doi-tuong', lazy: personnelPage },
      { path: 'danh-sach-quan-nhan/tao-moi', lazy: personnelFormPage },
      { path: 'danh-sach-quan-nhan/chinh-sua/:subjectId', lazy: personnelFormPage },
      { path: 'danh-sach-quan-nhan/ho-so', lazy: personnelDetailPage },
      { path: 'danh-sach-quan-nhan/:subjectId', lazy: personnelDetailPage },
      { path: 'quan-ly-doi-tuong/:subjectId', lazy: personnelDetailPage },

      { path: 'xep-loai-nhiem-vu', lazy: classificationPage },
      { path: 'xep-loai', lazy: classificationPage },
      { path: 'thiet-lap-nguong', lazy: settingsPage },
      { path: 'bao-cao-xep-loai', lazy: reportPage },
      { path: 'xep-loai/bao-cao', lazy: reportPage },

      { path: 'quan-ly-tieu-chi', lazy: criteriaPage },
      { path: 'tieu-chi', lazy: criteriaPage },
      { path: 'quan-ly-tieu-chi/tao-moi', lazy: criterionFormPage },
      { path: 'quan-ly-tieu-chi/chinh-sua/:subjectId', lazy: criterionFormPage },

      { path: 'quan-ly-tai-khoan', lazy: usersPage },
      { path: 'quan-ly-tai-khoan/tao-moi', lazy: userFormPage },
      { path: 'quan-ly-tai-khoan/chinh-sua/:subjectId', lazy: userFormPage },

      { path: 'thong-tin-tai-khoan', lazy: profilePage },
      { path: 'cai-dat', lazy: settingsPage },
      { path: 'nhat-ky-he-thong', lazy: systemLogPage },
      { path: '*', element: <Navigate to="/tong-quan" replace /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <RouterProvider router={router} />
  </ErrorBoundary>
);
