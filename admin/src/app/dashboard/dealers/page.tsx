'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { Check, Eye, Search, X, XCircle } from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/FeedbackStates';
import { StatusBadge } from '@/components/StatusBadge';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useRealtimeCollection } from '@/hooks/useRealtimeCollection';
import { formatDateTime } from '@/lib/format';
import {
  reviewDealerApplication,
  subscribeDealerApplications,
} from '@/services/dealers.service';
import { DealerApplication, DealerStatus } from '@/types/domain';

export default function AdminDealersPage() {
  const { session } = useAdminAuth();
  const subDealers = useCallback(
    (onData: (apps: DealerApplication[]) => void, onErr: (e: Error) => void) =>
      subscribeDealerApplications(onData, onErr),
    []
  );
  const { data: applications, loading, error, retry } =
    useRealtimeCollection(subDealers);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | DealerStatus>('all');
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [detailAppId, setDetailAppId] = useState<string | null>(null);
  const [pendingDecision, setPendingDecision] = useState<{
    app: DealerApplication;
    decision: Exclude<DealerStatus, 'pending'>;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const detailApp =
    applications?.find((a) => a.id === detailAppId) ?? null;

  const filtered = useMemo(() => {
    if (!applications) return [];
    const needle = search.trim().toLowerCase();
    return applications.filter((app) => {
      const statusOk = statusFilter === 'all' || app.status === statusFilter;
      const searchOk =
        !needle ||
        app.companyName.toLowerCase().includes(needle) ||
        app.applicantName.toLowerCase().includes(needle) ||
        app.gstNumber.toLowerCase().includes(needle) ||
        app.city.toLowerCase().includes(needle);
      return statusOk && searchOk;
    });
  }, [applications, statusFilter, search]);

  const executeReview = async (
    application: DealerApplication,
    decision: Exclude<DealerStatus, 'pending'>
  ) => {
    if (!session) return;
    setBusyId(application.id);
    setActionError(null);
    setFeedback(null);
    try {
      const result = await reviewDealerApplication({
        application,
        decision,
        reviewNotes: notesById[application.id] ?? application.reviewNotes ?? '',
        reviewerUid: session.user.uid,
      });
      setFeedback(
        `Dealer ${application.companyName} marked ${decision} (${result.notificationNote}).`
      );
      setPendingDecision(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to review application.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell
      title="Dealer Applications"
      subtitle="Verify GST credentials and approve wholesale dealer accounts in real time"
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, GSTIN, applicant, city..."
              className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-[#0B1F3A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  statusFilter === tab
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab}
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
        {loading ? <LoadingState message="Listening for dealer applications..." /> : null}
        {error ? <ErrorBanner message={error} onRetry={retry} /> : null}

        {!loading && !error && filtered.length === 0 ? (
          <EmptyState
            title="No dealer applications"
            description="When prospective distributors apply from the mobile app, their GST and volume details stream here."
          />
        ) : null}

        {!loading && !error && filtered.length > 0 ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-[#0B1F3A] text-xs font-semibold uppercase tracking-wide text-sky-100">
                  <tr>
                    <th className="px-4 py-3">Company / Applicant</th>
                    <th className="px-4 py-3">GSTIN</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Monthly Est.</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Applied</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((app) => (
                    <tr key={app.id} className="hover:bg-[#F4F8FD]">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#0B1F3A]">{app.companyName}</p>
                        <p className="text-xs text-slate-500">
                          {app.applicantName} · {app.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-700">
                        {app.gstNumber}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {app.city}, {app.state}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-[#0B1F3A]">
                        {app.estimatedMonthlyVolume} units/mo
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge value={app.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDateTime(app.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailAppId(app.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-2.5 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-sky-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          <button
                            type="button"
                            disabled={busyId === app.id || app.status === 'approved'}
                            onClick={() =>
                              setPendingDecision({ app, decision: 'approved' })
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === app.id || app.status === 'rejected'}
                            onClick={() =>
                              setPendingDecision({ app, decision: 'rejected' })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>

      {/* Dealer Details Modal */}
      {detailApp ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-[#0B1F3A] px-6 py-4 text-white">
              <div>
                <h2 className="text-base font-bold">{detailApp.companyName}</h2>
                <p className="text-xs text-sky-200">
                  GSTIN: {detailApp.gstNumber} · Applied {formatDateTime(detailApp.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailAppId(null)}
                className="rounded-lg p-1 text-sky-200 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-500">Current Status</span>
                <StatusBadge value={detailApp.status} />
              </div>
              <dl className="grid grid-cols-2 gap-3 rounded-xl bg-[#F4F8FD] p-4">
                <div>
                  <dt className="text-slate-500">Applicant</dt>
                  <dd className="font-semibold text-[#0B1F3A]">
                    {detailApp.applicantName}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Phone</dt>
                  <dd className="font-semibold text-[#0B1F3A]">{detailApp.phone}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="font-semibold text-[#0B1F3A]">{detailApp.email}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-500">Warehouse / Showroom Address</dt>
                  <dd className="font-medium text-slate-800">
                    {detailApp.businessAddress}, {detailApp.city}, {detailApp.state}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Est. Monthly Volume</dt>
                  <dd className="font-semibold text-[#0B1F3A]">
                    {detailApp.estimatedMonthlyVolume} units
                  </dd>
                </div>
              </dl>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Admin Review Notes
                </label>
                <input
                  type="text"
                  value={notesById[detailApp.id] ?? detailApp.reviewNotes ?? ''}
                  onChange={(e) =>
                    setNotesById((prev) => ({
                      ...prev,
                      [detailApp.id]: e.target.value,
                    }))
                  }
                  placeholder="Optional approval or rejection reason..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#0B1F3A]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  disabled={busyId === detailApp.id || detailApp.status === 'approved'}
                  onClick={() =>
                    setPendingDecision({ app: detailApp, decision: 'approved' })
                  }
                  className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                >
                  Approve Dealer
                </button>
                <button
                  type="button"
                  disabled={busyId === detailApp.id || detailApp.status === 'rejected'}
                  onClick={() =>
                    setPendingDecision({ app: detailApp, decision: 'rejected' })
                  }
                  className="flex-1 rounded-xl border border-rose-300 bg-rose-50 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                >
                  Reject Application
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(pendingDecision)}
        title={
          pendingDecision?.decision === 'approved'
            ? `Approve ${pendingDecision.app.companyName}?`
            : `Reject ${pendingDecision?.app.companyName}?`
        }
        description={
          pendingDecision?.decision === 'approved'
            ? 'Approving sets dealerStatus to "approved" in Firestore and unlocks protected wholesale pricing.'
            : 'Rejecting sets dealerStatus to "rejected" and notifies the applicant.'
        }
        confirmLabel={
          pendingDecision?.decision === 'approved'
            ? 'Approve Dealer'
            : 'Reject Application'
        }
        tone={pendingDecision?.decision === 'approved' ? 'emerald' : 'danger'}
        busy={Boolean(pendingDecision && busyId === pendingDecision.app.id)}
        onCancel={() => setPendingDecision(null)}
        onConfirm={() => {
          if (pendingDecision) {
            void executeReview(pendingDecision.app, pendingDecision.decision);
          }
        }}
      />
    </AdminShell>
  );
}
