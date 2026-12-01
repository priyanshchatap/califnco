'use client';

import React, { useCallback } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  IndianRupee,
  Package,
  ShoppingCart,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/FeedbackStates';
import { StatusBadge } from '@/components/StatusBadge';
import { useRealtimeCollection } from '@/hooks/useRealtimeCollection';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { subscribeDealerApplications } from '@/services/dealers.service';
import { subscribeOrders } from '@/services/orders.service';
import { subscribeCatalogItems } from '@/services/products.service';
import { subscribeServiceRequests } from '@/services/services.service';
import { subscribeUsers } from '@/services/users.service';
import {
  AdminCatalogItem,
  DealerApplication,
  Order,
  ServiceRequest,
  UserProfile,
} from '@/types/domain';

export default function DashboardOverviewPage() {
  const subUsers = useCallback(
    (onData: (u: UserProfile[]) => void, onErr: (e: Error) => void) =>
      subscribeUsers(onData, onErr),
    []
  );
  const subCatalog = useCallback(
    (onData: (c: AdminCatalogItem[]) => void, onErr: (e: Error) => void) =>
      subscribeCatalogItems(onData, onErr),
    []
  );
  const subOrders = useCallback(
    (onData: (o: Order[]) => void, onErr: (e: Error) => void) =>
      subscribeOrders(onData, onErr),
    []
  );
  const subDealers = useCallback(
    (onData: (d: DealerApplication[]) => void, onErr: (e: Error) => void) =>
      subscribeDealerApplications(onData, onErr),
    []
  );
  const subServices = useCallback(
    (onData: (s: ServiceRequest[]) => void, onErr: (e: Error) => void) =>
      subscribeServiceRequests(onData, onErr),
    []
  );

  const usersState = useRealtimeCollection(subUsers);
  const catalogState = useRealtimeCollection(subCatalog);
  const ordersState = useRealtimeCollection(subOrders);
  const dealersState = useRealtimeCollection(subDealers);
  const servicesState = useRealtimeCollection(subServices);

  const loading =
    usersState.loading ||
    catalogState.loading ||
    ordersState.loading ||
    dealersState.loading ||
    servicesState.loading;

  const error =
    usersState.error ||
    catalogState.error ||
    ordersState.error ||
    dealersState.error ||
    servicesState.error;

  const users = usersState.data ?? [];
  const catalog = catalogState.data ?? [];
  const orders = ordersState.data ?? [];
  const dealerApps = dealersState.data ?? [];
  const services = servicesState.data ?? [];

  const totalCustomers = users.filter((u) => u.role === 'customer').length;
  const totalDealers = users.filter((u) => u.role === 'dealer').length;
  const approvedDealers = users.filter(
    (u) => u.role === 'dealer' && u.dealerStatus === 'approved'
  ).length;
  const pendingOrders = orders.filter((o) => o.orderStatus === 'placed').length;
  const confirmedOrPaidRevenue = orders
    .filter(
      (o) =>
        o.orderStatus !== 'cancelled' &&
        (o.paymentStatus === 'paid' ||
          o.orderStatus === 'confirmed' ||
          o.orderStatus === 'processing' ||
          o.orderStatus === 'shipped' ||
          o.orderStatus === 'delivered')
    )
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const pendingDealerApps = dealerApps.filter((d) => d.status === 'pending');
  const openServices = services.filter(
    (s) => s.status !== 'completed' && s.status !== 'cancelled'
  );
  const lowStockProducts = catalog
    .map((c) => c.product)
    .filter((p) => p.active && p.stock <= 10);

  return (
    <AdminShell
      title="Operations Overview"
      subtitle="Realtime analytics across customers, dealers, orders, products, and service desk"
    >
      {loading ? <LoadingState message="Connecting to live Firestore streams..." /> : null}
      {error ? (
        <ErrorBanner
          message={error}
          onRetry={() => {
            usersState.retry();
            catalogState.retry();
            ordersState.retry();
            dealersState.retry();
            servicesState.retry();
          }}
        />
      ) : null}

      {!loading && !error ? (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold uppercase tracking-wide">
                  Revenue (Paid / Confirmed)
                </span>
                <IndianRupee className="h-4 w-4 text-[#0B1F3A]" />
              </div>
              <p className="mt-3 text-2xl font-bold text-[#0B1F3A]">
                {formatCurrency(confirmedOrPaidRevenue)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Excludes unconfirmed &amp; cancelled orders
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold uppercase tracking-wide">
                  Total Orders
                </span>
                <ShoppingCart className="h-4 w-4 text-sky-600" />
              </div>
              <p className="mt-3 text-2xl font-bold text-[#0B1F3A]">{orders.length}</p>
              <p className="mt-1 text-xs text-slate-500">
                {pendingOrders} pending confirmation
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold uppercase tracking-wide">
                  Pending Orders
                </span>
                <Clock className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-3 text-2xl font-bold text-[#0B1F3A]">{pendingOrders}</p>
              <p className="mt-1 text-xs text-slate-500">Awaiting admin action</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold uppercase tracking-wide">
                  Total Customers
                </span>
                <UserCheck className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-3 text-2xl font-bold text-[#0B1F3A]">{totalCustomers}</p>
              <p className="mt-1 text-xs text-slate-500">Registered retail accounts</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold uppercase tracking-wide">
                  Total Dealers
                </span>
                <Users className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-3 text-2xl font-bold text-[#0B1F3A]">{totalDealers}</p>
              <p className="mt-1 text-xs text-slate-500">
                {approvedDealers} approved · {pendingDealerApps.length} pending
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold uppercase tracking-wide">
                  Total Products
                </span>
                <Package className="h-4 w-4 text-[#0B1F3A]" />
              </div>
              <p className="mt-3 text-2xl font-bold text-[#0B1F3A]">{catalog.length}</p>
              <p className="mt-1 text-xs text-slate-500">
                {lowStockProducts.length} low-stock SKU(s)
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:col-span-2">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold uppercase tracking-wide">
                  Service Requests
                </span>
                <Wrench className="h-4 w-4 text-sky-600" />
              </div>
              <p className="mt-3 text-2xl font-bold text-[#0B1F3A]">{services.length}</p>
              <p className="mt-1 text-xs text-slate-500">
                {openServices.length} active open tickets ·{' '}
                {services.filter((s) => s.status === 'completed').length} completed
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-[#0B1F3A]" />
                  <h2 className="text-sm font-bold text-[#0B1F3A]">
                    Live Orders Feed
                  </h2>
                </div>
                <Link
                  href="/dashboard/orders"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-[#0B1F3A]"
                >
                  Manage all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {orders.length === 0 ? (
                <EmptyState
                  title="No orders placed yet"
                  description="Orders placed from the Android app stream here automatically in real time."
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {orders.slice(0, 6).map((order) => (
                    <div
                      key={order.orderId}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#0B1F3A]">
                          {order.orderNumber} ·{' '}
                          {order.userName || order.shippingAddress.fullName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatDateTime(order.createdAt)} · {order.items.length} SKU(s)
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <StatusBadge
                          value={order.buyerRole}
                          label={order.buyerRole === 'dealer' ? 'Dealer' : 'Customer'}
                        />
                        <StatusBadge value={order.orderStatus} />
                        <span className="font-semibold text-[#0B1F3A]">
                          {formatCurrency(order.totalAmount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#0B1F3A]">
                    Dealer Approval Queue
                  </h2>
                  <Link
                    href="/dashboard/dealers"
                    className="text-xs font-semibold text-sky-700 hover:text-[#0B1F3A]"
                  >
                    Review
                  </Link>
                </div>
                {pendingDealerApps.length === 0 ? (
                  <p className="text-xs text-slate-500">No pending dealer applications.</p>
                ) : (
                  <ul className="space-y-3">
                    {pendingDealerApps.slice(0, 4).map((dealer) => (
                      <li
                        key={dealer.id}
                        className="rounded-xl border border-slate-100 bg-[#F4F8FD] p-3"
                      >
                        <p className="text-sm font-semibold text-[#0B1F3A]">
                          {dealer.companyName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {dealer.applicantName} · {dealer.city}, {dealer.state}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="mb-3 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <h2 className="text-sm font-bold text-[#0B1F3A]">Low Stock Watchlist</h2>
                </div>
                {lowStockProducts.length === 0 ? (
                  <p className="text-xs text-slate-500">All active SKUs have healthy stock.</p>
                ) : (
                  <ul className="space-y-2">
                    {lowStockProducts.slice(0, 5).map((p) => (
                      <li
                        key={p.productId}
                        className="flex items-center justify-between text-xs text-slate-700"
                      >
                        <span className="truncate font-medium">{p.name}</span>
                        <span className="ml-2 shrink-0 rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
                          {p.stock} left
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
