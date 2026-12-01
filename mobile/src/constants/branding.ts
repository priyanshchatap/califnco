import { IssueType, ProductCategory } from '@/types/domain';

export const BrandColors = {
  // Primary Navy & White + Light Blue theme
  navy: '#0B1F3A',
  navyLight: '#16355E',
  primary: '#0F2A4D',
  primaryDark: '#091A32',
  accent: '#0284C7',
  accentLight: '#38BDF8',
  primarySoft: '#E0F2FE',
  skySurface: '#EFF6FF',
  teal: '#0D9488',
  tealSoft: '#CCFBF1',
  ink: '#0F172A',
  inkMuted: '#475569',
  inkSubtle: '#64748B',
  background: '#F4F8FD',
  surface: '#FFFFFF',
  border: '#DCE6F2',
  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#BE123C',
  dangerSoft: '#FFE4E6',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const Radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  ro_purifier: 'RO Purifiers',
  uv_purifier: 'UV Purifiers',
  alkaline_purifier: 'Alkaline',
  commercial_plant: 'Commercial',
  spare_filter: 'Filters & Kits',
};

export const CATEGORY_ICONS: Record<ProductCategory, string> = {
  ro_purifier: 'water-outline',
  uv_purifier: 'sunny-outline',
  alkaline_purifier: 'flask-outline',
  commercial_plant: 'business-outline',
  spare_filter: 'layers-outline',
};

export const SERVICE_TYPE_LABELS: Record<IssueType, string> = {
  installation: 'New Installation',
  filter_replacement: 'Filter Replacement',
  routine_maintenance: 'Routine Service',
  repair: 'Repair / Leakage',
  amc_renewal: 'AMC Renewal',
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(d);
}
