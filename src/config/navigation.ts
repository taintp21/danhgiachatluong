import type { ComponentType } from 'react';
import {
  Award,
  FileEdit,
  IdCard,
  LayoutDashboard,
  ListChecks,
  ScrollText,
  Settings,
  UserCog,
} from 'lucide-react';
import type { RouteId } from '../types/emulation';

export interface NavItem {
  id: RouteId | 'settings';
  label: string;
  icon: ComponentType<{ className?: string }>;
  matchRoutes: RouteId[];
  adminOnly?: boolean;
  criteriaScopeOnly?: boolean;
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard, matchRoutes: ['dashboard'] },
  {
    id: 'personnel',
    label: 'Danh sách quân nhân',
    icon: IdCard,
    matchRoutes: ['personnel', 'personnel-detail', 'personnel-form', 'subject-detail', 'subjects'],
  },
  {
    id: 'scoring',
    label: 'Chấm điểm thi đua',
    icon: FileEdit,
    matchRoutes: ['scoring', 'history'],
  },
  {
    id: 'classification',
    label: 'Xếp loại hoàn thành nhiệm vụ',
    icon: Award,
    matchRoutes: ['classification', 'report'],
  },
  {
    id: 'criteria',
    label: 'Quản lý tiêu chí',
    icon: ListChecks,
    matchRoutes: ['criteria', 'criterion-form'],
    criteriaScopeOnly: true,
  },
  {
    id: 'users',
    label: 'Quản lý tài khoản',
    icon: UserCog,
    matchRoutes: ['users', 'user-form'],
    adminOnly: true,
  },
];

export const SYSTEM_NAV_ITEMS: NavItem[] = [
  {
    id: 'system-log',
    label: 'Nhật ký hệ thống',
    icon: ScrollText,
    matchRoutes: ['system-log'],
    adminOnly: true,
  },
  { id: 'settings', label: 'Cài đặt', icon: Settings, matchRoutes: ['settings'], adminOnly: true },
];
