'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/FeedbackStates';
import { OrderDetailModal } from '@/components/OrderDetailModal';
import { StatusBadge } from '@/components/StatusBadge';
import { useRealtimeCollection } from '@/hooks/useRealtimeCollection';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  formatCurrency,
  formatDateTime,
} from '@/lib/format';
import {
  subscribeOrders,
  updateOrderPaymentStatus,
  updateOrderStatus,
} from '@/services/orders.service';
import { BuyerRole, Order, OrderStatus, PaymentStatus } from '@/types/domain';

const ORDER_STATUSES: OrderStatus[] = [
  'placed',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export default function AdminOrdersPage() {
  const subOrders = useCallback(
    (onData: (items: Order[]) => void, onErr: (e: Error) => void) =>
      subscribeOrders(onData, onErr),
    []
  );
  const { data: orders, loading, error, retry } = useRealtimeCollection(subOrders);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | BuyerRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    order: Order;
    nextStatus: OrderStatus;
  } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const selectedOrder =
    orders?.find((o) => o.orderId === selectedOrderId) ?? null;

  const filtered = useMemo(() => {
    if (!orders) return [];
    const needle = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesRole = roleFilter === 'all' || order.buyerRole === roleFilter;
      const matchesStatus = statusFilter === 'all' || order.orderStatus === statusFilter;
      const matchesSearch =
        !needle ||
        order.orderNumber.toLowerCase().includes(needle) ||
        order.orderId.toLowerCase().includes(needle) ||
        (order.userName || order.shippingAddress.fullName)
          .toLowerCase()
          .includes(needle) ||
        order.items.some((i) => i.name.toLowerCase().includes(needle));
      return matchesRole && matchesStatus && matchesSearch;
    });
  }, [orders, roleFilter, statusFilter, search]);

  const executeStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    setBusyId(order.orderId);
    setActionError(null);
    setFeedback(null);
    try {
      const res = await updateOrderStatus({ order, orderStatus: nextStatus });
      setFeedback(
        `Order ${order.orderNumber} updated to ${ORDER_STATUS_LABELS[nextStatus]} (${res.notificationNote}).`
      );
      setPendingConfirm(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update order status.');
    } finally {
      setBusyId(null);
    }
  };

  const requestStatusChange = (order: Order, nextStatus: OrderStatus) => {
    if (nextStatus === 'cancelled' || nextStatus === 'delivered') {
      setPendingConfirm({ order, nextStatus });
      return;
    }
    void executeStatusChange(order, nextStatus);
  };

  const handlePaymentChange = async (order: Order, nextPayment: PaymentStatus) => {
    setBusyId(order.orderId);
    setActionError(null);
    setFeedback(null);
    try {
      await updateOrderPaymentStatus({ orderId: order.orderId, paymentStatus: nextPayment });
      setFeedback(`Payment status for ${order.orderNumber} updated to ${nextPayment}.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update payment status.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell
      title="Order Management"
      subtitle="Realtime customer & dealer orders from Cloud Firestore"
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID, buyer name, or item..."
              className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-[#0B1F3A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | BuyerRole)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700"
            >
              <option value="all">All Buyer Roles</option>
              <option value="customer">Customer (Retail)</option>
              <option value="dealer">Dealer (Wholesale)</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700"
            >
              <option value="all">All Statuses</option>
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {ORDER_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {feedback ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {feedback}
          </div>
        ) : null}
        {actionError ? <ErrorBanner message={actionError} /> : null}
        {loading ? <LoadingState message="Listening for live orders..." /> : null}
        {error ? <ErrorBanner message={error} onRetry={retry} /> : null}

        {!loading && !error && filtered.length === 0 ? (
          <EmptyState
            title="No matching orders"
            description="Orders placed by customers or wholesale dealers stream here automatically."
          />
        ) : null}

        {!loading && !error && filtered.length > 0 ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-[#0B1F3A] text-xs font-semibold uppercase tracking-wide text-sky-100">
                  <tr>
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Customer / Dealer</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((order) => (
                    <tr key={order.orderId} className="hover:bg-[#F4F8FD]">
                      <td className="px-4 py-3.5">
                        <p className="font-mono text-xs font-bold text-[#0B1F3A]">
                          {order.orderNumber}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400">
                          {order.orderId.slice(0, 10)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#0B1F3A]">
                          {order.userName || order.shippingAddress.fullName}
                        </p>
                        <StatusBadge
                          value={order.buyerRole}
                          label={order.buyerRole === 'dealer' ? 'Dealer' : 'Customer'}
                        />
                      </td>
                      <td className="max-w-xs px-4 py-3.5 text-xs text-slate-600">
                        {order.items
                          .map((i) => `${i.quantity}× ${i.name}`)
                          .join(', ')}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[#0B1F3A]">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          value={order.paymentStatus}
                          label={PAYMENT_STATUS_LABELS[order.paymentStatus]}
                        />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDateTime(order.createdAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge value={order.orderStatus} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <select
                            disabled={busyId === order.orderId}
                            value={order.orderStatus}
                            onChange={(e) =>
                              requestStatusChange(order, e.target.value as OrderStatus)
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-[#0B1F3A]"
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {ORDER_STATUS_LABELS[s]}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(order.orderId)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-2.5 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-sky-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Details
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

      <OrderDetailModal
        order={selectedOrder}
        busy={Boolean(selectedOrder && busyId === selectedOrder.orderId)}
        onClose={() => setSelectedOrderId(null)}
        onStatusAction={requestStatusChange}
        onPaymentChange={(order, nextPayment) =>
          void handlePaymentChange(order, nextPayment)
        }
      />

      <ConfirmDialog
        open={Boolean(pendingConfirm)}
        title={
          pendingConfirm?.nextStatus === 'cancelled'
            ? `Cancel Order ${pendingConfirm.order.orderNumber}?`
            : `Mark Order ${pendingConfirm?.order.orderNumber} Delivered?`
        }
        description={
          pendingConfirm?.nextStatus === 'cancelled'
            ? 'This marks the order as cancelled in Firestore and notifies the buyer.'
            : 'This marks fulfillment complete and notifies the buyer.'
        }
        confirmLabel={
          pendingConfirm?.nextStatus === 'cancelled'
            ? 'Yes, Cancel Order'
            : 'Mark Delivered'
        }
        tone={pendingConfirm?.nextStatus === 'cancelled' ? 'danger' : 'emerald'}
        busy={Boolean(pendingConfirm && busyId === pendingConfirm.order.orderId)}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => {
          if (pendingConfirm) {
            void executeStatusChange(
              pendingConfirm.order,
              pendingConfirm.nextStatus
            );
          }
        }}
      />
    </AdminShell>
  );
}
