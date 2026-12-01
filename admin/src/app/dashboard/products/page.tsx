'use client';

import React, { useCallback, useMemo, useState } from 'react';
import Image from 'next/image';
import { Edit2, Plus, Search, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/FeedbackStates';
import { ProductFormModal } from '@/components/ProductFormModal';
import { StatusBadge } from '@/components/StatusBadge';
import { useRealtimeCollection } from '@/hooks/useRealtimeCollection';
import { CATEGORY_LABELS, formatCurrency } from '@/lib/format';
import {
  createCatalogItem,
  deleteCatalogItem,
  subscribeCatalogItems,
  updateCatalogItem,
} from '@/services/products.service';
import {
  AdminCatalogInput,
  AdminCatalogItem,
  ProductCategory,
} from '@/types/domain';

export default function AdminProductsPage() {
  const subCatalog = useCallback(
    (onData: (items: AdminCatalogItem[]) => void, onErr: (e: Error) => void) =>
      subscribeCatalogItems(onData, onErr),
    []
  );
  const { data: items, loading, error, retry } = useRealtimeCollection(subCatalog);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCatalogItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminCatalogItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!items) return [];
    return items.filter(({ product }) => {
      const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
      const needle = search.trim().toLowerCase();
      const matchesSearch =
        !needle ||
        product.name.toLowerCase().includes(needle) ||
        product.sku.toLowerCase().includes(needle);
      return matchesCategory && matchesSearch;
    });
  }, [items, categoryFilter, search]);

  const handleSave = async (input: AdminCatalogInput) => {
    setActionError(null);
    if (editing) {
      await updateCatalogItem(editing.product.productId, input);
    } else {
      await createCatalogItem(input);
    }
  };

  const handleToggleActive = async (item: AdminCatalogItem) => {
    setActionError(null);
    try {
      await updateCatalogItem(item.product.productId, {
        active: !item.product.active,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to toggle status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setBusy(true);
    setActionError(null);
    try {
      await deleteCatalogItem(pendingDelete.product.productId);
      setPendingDelete(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete product.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title="Product Management"
      subtitle="Realtime catalog & separated wholesale dealerPricing management"
      actions={
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16355E]"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name or SKU..."
              className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-[#0B1F3A]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | ProductCategory)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700"
          >
            <option value="all">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {actionError ? <ErrorBanner message={actionError} /> : null}
        {loading ? <LoadingState message="Listening for product catalog..." /> : null}
        {error ? <ErrorBanner message={error} onRetry={retry} /> : null}

        {!loading && !error && filtered.length === 0 ? (
          <EmptyState
            title="No matching products"
            description="Add a Califnco water purifier SKU or adjust your search/category filters."
            action={
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
                className="rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16355E]"
              >
                Add First Product
              </button>
            }
          />
        ) : null}

        {!loading && !error && filtered.length > 0 ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-[#0B1F3A] text-xs font-semibold uppercase tracking-wide text-sky-100">
                  <tr>
                    <th className="px-4 py-3">Product / SKU</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Customer Price</th>
                    <th className="px-4 py-3">Dealer Price (MOQ)</th>
                    <th className="px-4 py-3">Inventory</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((item) => {
                    const { product, dealerPricing } = item;
                    return (
                      <tr key={product.productId} className="hover:bg-[#F4F8FD]">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            {product.imageUrl ? (
                              <Image
                                src={product.imageUrl}
                                alt={product.name}
                                width={40}
                                height={40}
                                className="h-10 w-10 rounded-lg border border-slate-200 object-cover"
                              />
                            ) : null}
                            <div>
                              <p className="font-semibold text-[#0B1F3A]">{product.name}</p>
                              <p className="font-mono text-xs text-slate-500">
                                {product.sku}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {CATEGORY_LABELS[product.category]}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-[#0B1F3A]">
                          {formatCurrency(product.customerPrice)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="font-semibold text-indigo-700">
                            {formatCurrency(dealerPricing.dealerPrice)}
                          </span>
                          <span className="ml-1 text-xs text-slate-500">
                            (MOQ {dealerPricing.minimumOrderQuantity})
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`font-semibold ${
                              product.stock <= 10 ? 'text-amber-700' : 'text-slate-700'
                            }`}
                          >
                            {product.stock}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(item)}
                            title="Click to activate or deactivate"
                          >
                            <StatusBadge
                              value={product.active ? 'active' : 'inactive'}
                              label={product.active ? 'Active' : 'Inactive'}
                            />
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(item);
                                setModalOpen(true);
                              }}
                              className="rounded-lg border border-slate-200 p-1.5 text-[#0B1F3A] hover:bg-slate-100"
                              title="Edit product"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(item)}
                              className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                              title="Delete product"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>

      <ProductFormModal
        open={modalOpen}
        initialItem={editing}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Delete ${pendingDelete?.product.name}?`}
        description="This permanently deletes the product and its wholesale dealerPricing record from Firestore. You can also deactivate it instead."
        confirmLabel="Delete Product"
        tone="danger"
        busy={busy}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </AdminShell>
  );
}
