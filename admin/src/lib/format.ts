import { ProductCategory } from '@/types/domain';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  ro_purifier: 'RO Purifier',
  uv_purifier: 'UV Purifier',
  alkaline_purifier: 'Alkaline Purifier',
  commercial_plant: 'Commercial Plant',
  spare_filter: 'Spare Filter & Kit',
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  placed: 'Placed',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  verification_pending: 'Verification Pending',
  paid: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded',
};

export const SERVICE_TYPE_LABELS: Record<string, string> = {
  installation: 'Installation',
  filter_replacement: 'Filter Replacement',
  routine_maintenance: 'Routine Maintenance',
  repair: 'Repair',
  amc_renewal: 'AMC Renewal',
};

export const SERVICE_STATUS_LABELS: Record<string, string> = {
  requested: 'Requested',
  scheduled: 'Scheduled',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};
