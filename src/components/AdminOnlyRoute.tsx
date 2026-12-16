import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAppData } from '../context/AppDataContext';

interface AdminOnlyRouteProps {
  children: ReactNode;
}

export function AdminOnlyRoute({ children }: AdminOnlyRouteProps) {
  const { isAdmin } = useAppData();

  if (!isAdmin) {
    return <Navigate to="/tong-quan" replace />;
  }

  return <>{children}</>;
}
