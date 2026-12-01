import React from 'react';

type BadgeTone = 'slate' | 'sky' | 'amber' | 'emerald' | 'rose' | 'indigo';

const TONE_MAP: Record<string, BadgeTone> = {
  placed: 'sky',
  requested: 'sky',
  pending: 'amber',
  verification_pending: 'amber',
  confirmed: 'indigo',
  scheduled: 'indigo',
  processing: 'indigo',
  in_progress: 'indigo',
  shipped: 'sky',
  delivered: 'emerald',
  completed: 'emerald',
  approved: 'emerald',
  paid: 'emerald',
  active: 'emerald',
  cancelled: 'rose',
  rejected: 'rose',
  failed: 'rose',
  inactive: 'slate',
  refunded: 'slate',
  retail: 'slate',
  bulk_wholesale: 'indigo',
};

const TONE_CLASSES: Record<BadgeTone, string> = {
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
  sky: 'bg-sky-50 text-sky-700 border-sky-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

export function StatusBadge({
  value,
  label,
}: {
  value: string;
  label?: string;
}) {
  const tone = TONE_MAP[value] ?? 'slate';
  const display = label ?? value.replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${TONE_CLASSES[tone]}`}
    >
      {display}
    </span>
  );
}
