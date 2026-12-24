import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAppData } from '../context/AppDataContext';
import { PageLoadingFallback } from './Skeleton';

interface AdminOnlyRouteProps {
  children: ReactNode;
}

export function AdminOnlyRoute({ children }: AdminOnlyRouteProps) {
  const { isAdmin, isAppBooting, currentRoute } = useAppData();

  if (isAppBooting) {
    return <PageLoadingFallback route={currentRoute} />;
  }

  if (!isAdmin) {
    return <Navigate to="/tong-quan" replace />;
  }

  return <>{children}</>;
}
