'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/FeedbackStates';
import { StatusBadge } from '@/components/StatusBadge';
import { useRealtimeCollection } from '@/hooks/useRealtimeCollection';
import {
  SERVICE_STATUS_LABELS,
  SERVICE_TYPE_LABELS,
  formatDateTime,
} from '@/lib/format';
import {
  subscribeServiceRequests,
  updateServiceRequest,
} from '@/services/services.service';
import { ServiceRequest, ServiceStatus } from '@/types/domain';

const SERVICE_STATUSES: ServiceStatus[] = [
  'requested',
  'scheduled',
  'in_progress',
  'completed',
  'cancelled',
];

export default function AdminServicesPage() {
  const subServices = useCallback(
    (onData: (reqs: ServiceRequest[]) => void, onErr: (e: Error) => void) =>
      subscribeServiceRequests(onData, onErr),
    []
  );
  const { data: requests, loading, error, retry } =
    useRealtimeCollection(subServices);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ServiceStatus>('all');
  const [techDrafts, setTechDrafts] = useState<Record<string, string>>({});
  const [notesDrafts, setNotesDrafts] = useState<Record<string, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<Record<string, ServiceStatus>>({});
  const [pendingComplete, setPendingComplete] = useState<ServiceRequest | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!requests) return [];
    const needle = search.trim().toLowerCase();
    return requests.filter((req) => {
      const statusOk = statusFilter === 'all' || req.status === statusFilter;
      const searchOk =
        !needle ||
        (req.ticketNumber || req.requestId).toLowerCase().includes(needle) ||
        req.productName.toLowerCase().includes(needle) ||
        (req.userName || '').toLowerCase().includes(needle) ||
        (req.assignedTechnician || '').toLowerCase().includes(needle);
      return statusOk && searchOk;
    });
  }, [requests, statusFilter, search]);

  const executeUpdate = async (
    req: ServiceRequest,
    overrideStatus?: ServiceStatus
  ) => {
    setBusyId(req.requestId);
    setActionError(null);
    setFeedback(null);
    try {
      const nextStatus =
        overrideStatus ?? statusDrafts[req.requestId] ?? req.status;
      const result = await updateServiceRequest({
        request: req,
        status: nextStatus,
        assignedTechnician:
          techDrafts[req.requestId] ?? req.assignedTechnician ?? '',
        adminNotes: notesDrafts[req.requestId] ?? req.adminNotes ?? '',
      });
      setFeedback(
        `Ticket ${req.ticketNumber || req.requestId} updated to ${SERVICE_STATUS_LABELS[nextStatus]} (${result.notificationNote}).`
      );
      setPendingComplete(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update service request.'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell
      title="Service Desk"
      subtitle="Realtime installation, filter replacement, AMC, and repair dispatch"
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ticket, model, customer, technician..."
              className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-[#0B1F3A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['all', ...SERVICE_STATUSES] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === status
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {status === 'all' ? 'All' : SERVICE_STATUS_LABELS[status]}
              </button>
            ))}
          </div>
        </div>

        {feedback ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {feedback}
          </div>
        ) : null}
        {actionError ? <ErrorBanner message={actionError} /> : null}
        {loading ? <LoadingState message="Listening for service requests..." /> : null}
        {error ? <ErrorBanner message={error} onRetry={retry} /> : null}

        {!loading && !error && filtered.length === 0 ? (
          <EmptyState
            title="No service tickets"
            description="Customer service bookings from the mobile app stream here automatically."
          />
        ) : null}

        {!loading && !error && filtered.length > 0 ? (
          <div className="space-y-4">
            {filtered.map((req) => (
              <div
                key={req.requestId}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#0B1F3A]">
                        {req.ticketNumber || req.requestId.slice(0, 8)}
                      </span>
                      <StatusBadge value={req.status} />
                      <span className="rounded-md bg-[#EFF6FF] px-2 py-0.5 text-xs font-semibold text-[#0B1F3A]">
                        {SERVICE_TYPE_LABELS[req.issueType] ?? req.issueType}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-[#0B1F3A]">
                      {req.productName}
                    </p>
                    <p className="text-xs text-slate-600">
                      {req.userName || 'Customer'} ({req.userPhone || '—'}) · Preferred:{' '}
                      {req.preferredDate}
                      {req.preferredSlot ? ` (${req.preferredSlot})` : ''}
                    </p>
                    <p className="text-xs text-slate-500">
                      Address: {req.address.line1}, {req.address.city}, {req.address.state}{' '}
                      {req.address.postalCode}
                    </p>
                  </div>
                  <span className="text-xs text-slate-400">
                    {formatDateTime(req.createdAt)}
                  </span>
                </div>

                <p className="mt-3 rounded-xl bg-[#F4F8FD] p-3 text-xs text-slate-700">
                  {req.description}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-5">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                      Ticket Status
                    </label>
                    <select
                      value={statusDrafts[req.requestId] ?? req.status}
                      onChange={(e) =>
                        setStatusDrafts((prev) => ({
                          ...prev,
                          [req.requestId]: e.target.value as ServiceStatus,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-medium"
                    >
                      {SERVICE_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {SERVICE_STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                      Assign Technician
                    </label>
                    <input
                      type="text"
                      value={techDrafts[req.requestId] ?? req.assignedTechnician ?? ''}
                      onChange={(e) =>
                        setTechDrafts((prev) => ({
                          ...prev,
                          [req.requestId]: e.target.value,
                        }))
                      }
                      placeholder="e.g. Rajesh Kumar (+91...)"
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                      Internal Notes
                    </label>
                    <input
                      type="text"
                      value={notesDrafts[req.requestId] ?? req.adminNotes ?? ''}
                      onChange={(e) =>
                        setNotesDrafts((prev) => ({
                          ...prev,
                          [req.requestId]: e.target.value,
                        }))
                      }
                      placeholder="Internal technician instructions or dispatch notes"
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                    />
                  </div>

                  <div className="flex items-end gap-2">
                    <button
                      type="button"
                      disabled={busyId === req.requestId}
                      onClick={() => void executeUpdate(req)}
                      className="flex-1 rounded-xl bg-[#0B1F3A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#16355E] disabled:opacity-50"
                    >
                      {busyId === req.requestId ? 'Saving...' : 'Save'}
                    </button>
                    {req.status !== 'completed' ? (
                      <button
                        type="button"
                        disabled={busyId === req.requestId}
                        onClick={() => setPendingComplete(req)}
                        title="Mark service completed"
                        className="rounded-xl bg-emerald-600 p-2 text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={Boolean(pendingComplete)}
        title={`Mark ${pendingComplete?.ticketNumber || 'Ticket'} Completed?`}
        description="This closes the service ticket as completed and notifies the customer."
        confirmLabel="Mark Completed"
        tone="emerald"
        busy={Boolean(pendingComplete && busyId === pendingComplete.requestId)}
        onCancel={() => setPendingComplete(null)}
        onConfirm={() => {
          if (pendingComplete) {
            void executeUpdate(pendingComplete, 'completed');
          }
        }}
      />
    </AdminShell>
  );
}
