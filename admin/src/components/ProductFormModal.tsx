'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { X } from 'lucide-react';
import { CATEGORY_LABELS } from '@/lib/format';
import {
  AdminCatalogInput,
  AdminCatalogItem,
  ProductCategory,
} from '@/types/domain';

interface ProductFormModalProps {
  open: boolean;
  initialItem?: AdminCatalogItem | null;
  onClose: () => void;
  onSubmit: (input: AdminCatalogInput) => Promise<void>;
}

const DEFAULT_FORM: AdminCatalogInput = {
  sku: '',
  name: '',
  category: 'ro_purifier',
  description: '',
  customerPrice: 14999,
  mrpPrice: 18999,
  dealerPrice: 10500,
  minimumOrderQuantity: 5,
  stock: 25,
  imageUrl: '',
  specifications: {
    purificationStages: 8,
    capacityLitersPerHour: 15,
    storageCapacityLiters: 12,
    warrantyMonths: 12,
    tdsRange: 'Up to 2000 ppm',
    highlights: ['RO + UV + UF', 'Smart TDS Controller', '12L Tank'],
  },
  active: true,
  featured: false,
};

function ProductFormBody({
  initialItem,
  onClose,
  onSubmit,
}: {
  initialItem?: AdminCatalogItem | null;
  onClose: () => void;
  onSubmit: (input: AdminCatalogInput) => Promise<void>;
}) {
  const [form, setForm] = useState<AdminCatalogInput>(() =>
    initialItem
      ? {
          sku: initialItem.product.sku,
          name: initialItem.product.name,
          category: initialItem.product.category,
          description: initialItem.product.description,
          customerPrice: initialItem.product.customerPrice,
          mrpPrice: initialItem.product.mrpPrice,
          dealerPrice: initialItem.dealerPricing.dealerPrice,
          minimumOrderQuantity: initialItem.dealerPricing.minimumOrderQuantity,
          stock: initialItem.product.stock,
          imageUrl: initialItem.product.imageUrl,
          specifications: initialItem.product.specifications,
          active: initialItem.product.active,
          featured: initialItem.product.featured ?? false,
        }
      : DEFAULT_FORM
  );
  const [specsText, setSpecsText] = useState(() =>
    initialItem
      ? initialItem.product.specifications.highlights.join(', ')
      : DEFAULT_FORM.specifications.highlights.join(', ')
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.name.trim() || !form.sku.trim()) {
      setError('Product name and SKU are required.');
      return;
    }
    if (form.dealerPrice > form.customerPrice) {
      setError('Dealer price cannot exceed customer price.');
      return;
    }

    const highlights = specsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      await onSubmit({
        ...form,
        sku: form.sku.trim().toUpperCase(),
        name: form.name.trim(),
        specifications: {
          ...form.specifications,
          highlights,
        },
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-6">
      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Product Name
          </label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="Califnco AquaPure Elite RO"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">SKU</label>
          <input
            type="text"
            required
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
            placeholder="CAL-RO-1201"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
          <select
            value={form.category}
            onChange={(e) =>
              setForm({ ...form, category: e.target.value as ProductCategory })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Image URL
          </label>
          <input
            type="url"
            value={form.imageUrl}
            onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="https://..."
          />
          {form.imageUrl ? (
            <Image
              src={form.imageUrl}
              alt="Preview"
              width={96}
              height={64}
              className="mt-2 h-16 w-24 rounded-lg border border-slate-200 object-cover"
            />
          ) : null}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Customer Price (INR)
          </label>
          <input
            type="number"
            min={1}
            required
            value={form.customerPrice}
            onChange={(e) =>
              setForm({ ...form, customerPrice: Number(e.target.value) })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Dealer Price (dealerPricing collection)
          </label>
          <input
            type="number"
            min={1}
            required
            value={form.dealerPrice}
            onChange={(e) => setForm({ ...form, dealerPrice: Number(e.target.value) })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Min Order Qty (Dealers)
          </label>
          <input
            type="number"
            min={1}
            required
            value={form.minimumOrderQuantity}
            onChange={(e) =>
              setForm({ ...form, minimumOrderQuantity: Number(e.target.value) })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">Stock</label>
          <input
            type="number"
            min={0}
            required
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Purification Stages
          </label>
          <input
            type="number"
            min={1}
            value={form.specifications.purificationStages}
            onChange={(e) =>
              setForm({
                ...form,
                specifications: {
                  ...form.specifications,
                  purificationStages: Number(e.target.value),
                },
              })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Flow Capacity (LPH)
          </label>
          <input
            type="number"
            min={1}
            value={form.specifications.capacityLitersPerHour}
            onChange={(e) =>
              setForm({
                ...form,
                specifications: {
                  ...form.specifications,
                  capacityLitersPerHour: Number(e.target.value),
                },
              })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Storage Tank (Liters)
          </label>
          <input
            type="number"
            min={0}
            value={form.specifications.storageCapacityLiters}
            onChange={(e) =>
              setForm({
                ...form,
                specifications: {
                  ...form.specifications,
                  storageCapacityLiters: Number(e.target.value),
                },
              })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Warranty (Months)
          </label>
          <input
            type="number"
            min={0}
            value={form.specifications.warrantyMonths}
            onChange={(e) =>
              setForm({
                ...form,
                specifications: {
                  ...form.specifications,
                  warrantyMonths: Number(e.target.value),
                },
              })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-700">
          Highlight Specs (comma-separated)
        </label>
        <input
          type="text"
          value={specsText}
          onChange={(e) => setSpecsText(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
        <textarea
          rows={3}
          required
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-6 pt-1">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) => setForm({ ...form, active: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-sky-600"
          />
          Active in Catalog
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={Boolean(form.featured)}
            onChange={(e) => setForm({ ...form, featured: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-sky-600"
          />
          Featured on Home
        </label>
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
        >
          {saving ? 'Saving...' : initialItem ? 'Save Changes' : 'Create Product'}
        </button>
      </div>
    </form>
  );
}

export function ProductFormModal({
  open,
  initialItem,
  onClose,
  onSubmit,
}: ProductFormModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">
            {initialItem ? 'Edit Product & Dealer Pricing' : 'Add Water Purifier Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ProductFormBody
          key={initialItem?.product.productId ?? 'new'}
          initialItem={initialItem}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      </div>
    </div>
  );
}
