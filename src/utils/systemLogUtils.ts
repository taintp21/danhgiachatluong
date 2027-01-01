import type { SystemLogCategory } from '../types/emulation';

export function normalizeLogCategory(category: string): SystemLogCategory {
  if (category === 'Đối tượng') return 'Quân nhân';
  if (category === 'Hồ sơ cá nhân') return 'Tài khoản';
  if (category === 'Ngưỡng & Công thức') return 'Ngưỡng điểm';
  return category as SystemLogCategory;
}

export function normalizeLogAction(action: string): string {
  return action.replace(/đối tượng/gi, 'quân nhân');
}

export function normalizeLogDetail(detail: string): string {
  return detail.replace(/^\s*Cá nhân(?:\s*[:·–-]\s*|\s+)?/i, '').trim();
}

export function getCategoryTextClass(category: SystemLogCategory): string {
  switch (category) {
    case 'Chấm điểm':
      return 'text-primary';
    case 'Quân nhân':
      return 'text-info';
    case 'Tiêu chí':
      return 'text-tertiary';
    case 'Tài khoản':
      return 'text-warning';
    case 'Ngưỡng điểm':
      return 'text-success';
    case 'Hệ thống':
    default:
      return 'text-on-surface-variant';
  }
}
