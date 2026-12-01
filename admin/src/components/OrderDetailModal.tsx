'use client';

import React from 'react';
import { X } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import {
  PAYMENT_STATUS_LABELS,
  formatCurrency,
  formatDateTime,
} from '@/lib/format';
import { Order, OrderStatus, PaymentStatus } from '@/types/domain';

const PAYMENT_STATUSES: PaymentStatus[] = [
  'pending',
  'verification_pending',
  'paid',
  'failed',
  'refunded',
];

export function OrderDetailModal({
  order,
  busy,
  onClose,
  onStatusAction,
  onPaymentChange,
}: {
  order: Order | null;
  busy: boolean;
  onClose: () => void;
  onStatusAction: (order: Order, status: OrderStatus) => void;
  onPaymentChange: (order: Order, paymentStatus: PaymentStatus) => void;
}) {
  if (!order) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#0B1F3A] px-6 py-4 text-white">
          <div>
            <h2 className="font-mono text-base font-bold">{order.orderNumber}</h2>
            <p className="text-xs text-sky-200">
              Firestore ID: {order.orderId} · Placed {formatDateTime(order.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-sky-200 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F4F8FD] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                value={order.buyerRole}
                label={order.buyerRole === 'dealer' ? 'Dealer Bulk' : 'Customer'}
              />
              <StatusBadge value={order.orderStatus} />
              <StatusBadge
                value={order.paymentStatus}
                label={`Pay: ${PAYMENT_STATUS_LABELS[order.paymentStatus]}`}
              />
            </div>

            <div>
              <label className="mr-2 text-xs font-semibold text-slate-600">
                Payment:
              </label>
              <select
                disabled={busy}
                value={order.paymentStatus}
                onChange={(e) =>
                  onPaymentChange(order, e.target.value as PaymentStatus)
                }
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B1F3A]"
              >
                {PAYMENT_STATUSES.map((ps) => (
                  <option key={ps} value={ps}>
                    {PAYMENT_STATUS_LABELS[ps]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4 text-xs">
              <p className="font-bold text-[#0B1F3A]">Buyer Information</p>
              <p className="mt-1.5 font-semibold text-slate-800">
                {order.userName || order.shippingAddress.fullName}
              </p>
              <p className="text-slate-600">{order.userEmail || '—'}</p>
              <p className="text-slate-600">
                {order.userPhone || order.shippingAddress.phone}
              </p>
              <p className="mt-2 font-medium uppercase text-slate-500">
                Method: {order.paymentMethod.replace(/_/g, ' ')}
              </p>
              {order.paymentReference ? (
                <p className="mt-1 font-mono text-sky-700">
                  Ref: {order.paymentReference}
                </p>
              ) : null}
            </div>

            <div className="rounded-xl border border-slate-200 p-4 text-xs">
              <p className="font-bold text-[#0B1F3A]">Shipping Address</p>
              <p className="mt-1.5 font-semibold text-slate-800">
                {order.shippingAddress.fullName}
              </p>
              <p className="text-slate-600">{order.shippingAddress.phone}</p>
              <p className="mt-1 text-slate-600">
                {order.shippingAddress.line1}
                {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ''}
              </p>
              <p className="text-slate-600">
                {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                {order.shippingAddress.postalCode}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Product</th>
                  <th className="px-4 py-2.5">Qty</th>
                  <th className="px-4 py-2.5">Unit Price</th>
                  <th className="px-4 py-2.5 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {order.items.map((item) => (
                  <tr key={item.productId}>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-[#0B1F3A]">{item.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">{item.sku}</p>
                    </td>
                    <td className="px-4 py-2.5 font-semibold">{item.quantity}</td>
                    <td className="px-4 py-2.5">{formatCurrency(item.unitPrice)}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">
                      {formatCurrency(item.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="space-y-1 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(order.subtotal)}</span>
              </div>
              {order.taxAmount ? (
                <div className="flex justify-between text-slate-600">
                  <span>GST (18%)</span>
                  <span>{formatCurrency(order.taxAmount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span>
                  {order.shippingCharge === 0
                    ? 'Free'
                    : formatCurrency(order.shippingCharge)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-bold text-[#0B1F3A]">
                <span>Total Amount</span>
                <span>{formatCurrency(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-bold text-[#0B1F3A]">Status History</p>
            <div className="space-y-2 border-l-2 border-[#0B1F3A] pl-3">
              {order.statusHistory.map((ev, idx) => (
                <div key={`${ev.status}-${idx}`} className="text-xs">
                  <span className="font-bold uppercase text-[#0B1F3A]">
                    {ev.status}
                  </span>{' '}
                  <span className="text-slate-400">
                    · {formatDateTime(ev.timestamp)}
                  </span>
                  {ev.note ? <p className="text-slate-600">{ev.note}</p> : null}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              disabled={busy || order.orderStatus === 'confirmed'}
              onClick={() => onStatusAction(order, 'confirmed')}
              className="rounded-lg bg-[#0B1F3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#16355E] disabled:opacity-40"
            >
              Confirm Order
            </button>
            <button
              type="button"
              disabled={busy || order.orderStatus === 'processing'}
              onClick={() => onStatusAction(order, 'processing')}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
            >
              Process Order
            </button>
            <button
              type="button"
              disabled={busy || order.orderStatus === 'shipped'}
              onClick={() => onStatusAction(order, 'shipped')}
              className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-40"
            >
              Mark Shipped
            </button>
            <button
              type="button"
              disabled={busy || order.orderStatus === 'delivered'}
              onClick={() => onStatusAction(order, 'delivered')}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
            >
              Mark Delivered
            </button>
            <button
              type="button"
              disabled={busy || order.orderStatus === 'cancelled'}
              onClick={() => onStatusAction(order, 'cancelled')}
              className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
            >
              Cancel Order
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
