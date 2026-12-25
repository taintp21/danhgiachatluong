import type { RouteId } from '../../types/emulation';

export interface NavigateOptions {
  subjectId?: string;
  scrollToId?: string;
  clearHistory?: boolean;
  navSection?: 'default' | 'settings' | 'thresholds';
  reportMode?: 'month' | 'quarter' | 'half-year' | 'year';
  reportMonth?: string;
  reportQuarter?: string;
  reportSixMonth?: string;
  reportAnnual?: string;
}

export interface NavigationEntry {
  route: RouteId;
  subjectId?: string;
  navSection?: 'default' | 'settings' | 'thresholds';
  scrollY?: number;
}

const ROUTE_LABELS: Record<RouteId, string> = {
  login: 'Đăng nhập',
  dashboard: 'Tổng quan',
  scoring: 'Chấm điểm thi đua',
  subjects: 'Danh sách quân nhân',
  'subject-detail': 'Chi tiết quân nhân',
  personnel: 'Danh sách quân nhân',
  'personnel-detail': 'Hồ sơ quân nhân',
  'personnel-form': 'Thông tin quân nhân',
  classification: 'Xếp loại hoàn thành nhiệm vụ',
  thresholds: 'Thiết lập ngưỡng',
  report: 'Báo cáo xếp loại',
  history: 'Lịch sử chấm điểm',
  criteria: 'Quản lý tiêu chí',
  'criterion-form': 'Thông tin tiêu chí',
  users: 'Quản lý tài khoản',
  'user-form': 'Thông tin tài khoản',
  profile: 'Thông tin tài khoản',
  settings: 'Cài đặt',
  'system-log': 'Nhật ký hệ thống',
};

const ROUTE_PATHS: Record<RouteId, string> = {
  login: '/dang-nhap',
  dashboard: '/tong-quan',
  scoring: '/cham-diem-thi-dua',
  subjects: '/danh-sach-quan-nhan',
  'subject-detail': '/danh-sach-quan-nhan',
  personnel: '/danh-sach-quan-nhan',
  'personnel-detail': '/danh-sach-quan-nhan',
  'personnel-form': '/danh-sach-quan-nhan',
  classification: '/xep-loai-nhiem-vu',
  thresholds: '/thiet-lap-nguong',
  report: '/bao-cao-xep-loai',
  history: '/lich-su-cham-diem',
  criteria: '/quan-ly-tieu-chi',
  'criterion-form': '/quan-ly-tieu-chi',
  users: '/quan-ly-tai-khoan',
  'user-form': '/quan-ly-tai-khoan',
  profile: '/thong-tin-tai-khoan',
  settings: '/cai-dat',
  'system-log': '/nhat-ky-he-thong',
};

export function buildUrlForRoute(
  route: RouteId,
  options?: { subjectId?: string; scrollToId?: string },
): string {
  const basePath = ROUTE_PATHS[route] || '/tong-quan';
  const subjectId = options?.subjectId?.trim();

  let path = basePath;
  if (
    subjectId &&
    (route === 'scoring' || route === 'subject-detail' || route === 'personnel-detail')
  ) {
    path = `${basePath}/${encodeURIComponent(subjectId)}`;
  } else if (route === 'user-form' || route === 'criterion-form' || route === 'personnel-form') {
    path = subjectId
      ? `${basePath}/chinh-sua/${encodeURIComponent(subjectId)}`
      : `${basePath}/tao-moi`;
  } else if (route === 'subject-detail') {
    path = '/doi-tuong-thi-dua/chi-tiet';
  } else if (route === 'personnel-detail') {
    path = '/danh-sach-quan-nhan/ho-so';
  }

  const hash = options?.scrollToId ? `#${options.scrollToId}` : '';

  return `${path}${hash}`;
}

export function parseLocationToRoute(
  pathname: string,
  hash: string,
): {
  route: RouteId;
  subjectId: string;
  navSection: 'default' | 'settings' | 'thresholds';
  scrollToId?: string;
} {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
  const cleanHash = (hash || '').replace(/^#/, '');

  if (cleanPath === '/' || cleanPath === '/tong-quan') {
    return { route: 'dashboard', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/dang-nhap') {
    return { route: 'login', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/cham-diem-thi-dua' || cleanPath === '/cham-diem') {
    return { route: 'scoring', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/lich-su-cham-diem' || cleanPath === '/cham-diem/lich-su') {
    return { route: 'history', subjectId: '', navSection: 'default' };
  }
  if (cleanPath.startsWith('/cham-diem-thi-dua/')) {
    const id = decodeURIComponent(cleanPath.slice('/cham-diem-thi-dua/'.length));
    return { route: 'scoring', subjectId: id, navSection: 'default' };
  }
  if (cleanPath.startsWith('/cham-diem/')) {
    const id = decodeURIComponent(cleanPath.slice('/cham-diem/'.length));
    return { route: 'scoring', subjectId: id, navSection: 'default' };
  }
  if (cleanPath === '/doi-tuong-thi-dua' || cleanPath === '/doi-tuong') {
    return { route: 'subjects', subjectId: '', navSection: 'default' };
  }
  if (cleanPath.startsWith('/doi-tuong-thi-dua/')) {
    const seg = decodeURIComponent(cleanPath.slice('/doi-tuong-thi-dua/'.length));
    return {
      route: 'subject-detail',
      subjectId: seg === 'chi-tiet' ? '' : seg,
      navSection: 'default',
    };
  }
  if (cleanPath.startsWith('/doi-tuong/')) {
    const seg = decodeURIComponent(cleanPath.slice('/doi-tuong/'.length));
    return {
      route: 'subject-detail',
      subjectId: seg === 'chi-tiet' ? '' : seg,
      navSection: 'default',
    };
  }
  if (cleanPath === '/danh-sach-quan-nhan/tao-moi') {
    return { route: 'personnel-form', subjectId: '', navSection: 'default' };
  }
  if (cleanPath.startsWith('/danh-sach-quan-nhan/chinh-sua/')) {
    const id = decodeURIComponent(cleanPath.slice('/danh-sach-quan-nhan/chinh-sua/'.length));
    return { route: 'personnel-form', subjectId: id, navSection: 'default' };
  }
  if (cleanPath === '/danh-sach-quan-nhan' || cleanPath === '/quan-ly-doi-tuong') {
    return { route: 'personnel', subjectId: '', navSection: 'default' };
  }
  if (cleanPath.startsWith('/danh-sach-quan-nhan/')) {
    const seg = decodeURIComponent(cleanPath.slice('/danh-sach-quan-nhan/'.length));
    return {
      route: 'personnel-detail',
      subjectId: seg === 'ho-so' ? '' : seg,
      navSection: 'default',
    };
  }
  if (cleanPath.startsWith('/quan-ly-doi-tuong/')) {
    const seg = decodeURIComponent(cleanPath.slice('/quan-ly-doi-tuong/'.length));
    return {
      route: 'personnel-detail',
      subjectId: seg === 'ho-so' ? '' : seg,
      navSection: 'default',
    };
  }
  if (cleanPath === '/xep-loai-nhiem-vu' || cleanPath === '/xep-loai') {
    return { route: 'classification', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/thiet-lap-nguong') {
    return {
      route: 'thresholds',
      subjectId: '',
      navSection: 'thresholds',
      scrollToId: 'thiet-lap-nguong',
    };
  }
  if (cleanPath === '/bao-cao-xep-loai' || cleanPath === '/xep-loai/bao-cao') {
    return { route: 'report', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/quan-ly-tieu-chi/tao-moi') {
    return { route: 'criterion-form', subjectId: '', navSection: 'default' };
  }
  if (cleanPath.startsWith('/quan-ly-tieu-chi/chinh-sua/')) {
    const id = decodeURIComponent(cleanPath.slice('/quan-ly-tieu-chi/chinh-sua/'.length));
    return { route: 'criterion-form', subjectId: id, navSection: 'default' };
  }
  if (cleanPath === '/quan-ly-tieu-chi' || cleanPath === '/tieu-chi') {
    return { route: 'criteria', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/quan-ly-tai-khoan/tao-moi') {
    return { route: 'user-form', subjectId: '', navSection: 'default' };
  }
  if (cleanPath.startsWith('/quan-ly-tai-khoan/chinh-sua/')) {
    const id = decodeURIComponent(cleanPath.slice('/quan-ly-tai-khoan/chinh-sua/'.length));
    return { route: 'user-form', subjectId: id, navSection: 'default' };
  }
  if (cleanPath === '/quan-ly-tai-khoan') {
    return { route: 'users', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/thong-tin-tai-khoan') {
    return { route: 'profile', subjectId: '', navSection: 'default' };
  }
  if (cleanPath === '/cai-dat') {
    const isThresh = cleanHash === 'thiet-lap-nguong';
    return {
      route: 'settings',
      subjectId: '',
      navSection: isThresh ? 'thresholds' : 'default',
      scrollToId: cleanHash || undefined,
    };
  }
  if (cleanPath === '/nhat-ky-he-thong') {
    return { route: 'system-log', subjectId: '', navSection: 'default' };
  }

  return { route: 'dashboard', subjectId: '', navSection: 'default' };
}

export function getRouteLabel(route: RouteId): string {
  return ROUTE_LABELS[route] || 'Tổng quan';
}

