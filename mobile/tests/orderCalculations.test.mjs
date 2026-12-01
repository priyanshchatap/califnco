import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateOrderTotals,
  getEffectiveUnitPrice,
  validateBulkCartItems,
} from '../.test-dist/services/orderCalculations.js';

const samplePurifier = {
  productId: 'cal-ro-elite-12l',
  name: 'Califnco AquaPure Elite',
  sku: 'CAL-RO-1201',
  category: 'ro_purifier',
  description: '8-stage purifier',
  customerPrice: 18999,
  stock: 25,
  imageUrl: '',
  specifications: {
    purificationStages: 8,
    capacityLitersPerHour: 15,
    storageCapacityLiters: 12,
    warrantyMonths: 24,
    highlights: ['RO+UV+UF'],
  },
  active: true,
  createdAt: '2026-12-01T00:00:00.000Z',
  dealerPricing: {
    productId: 'cal-ro-elite-12l',
    dealerPrice: 13200,
    minimumOrderQuantity: 5,
  },
};

const filterKit = {
  ...samplePurifier,
  productId: 'cal-kit-annual-05',
  name: 'Califnco Filter Kit',
  sku: 'CAL-FLT-0505',
  category: 'spare_filter',
  customerPrice: 2899,
  dealerPricing: {
    productId: 'cal-kit-annual-05',
    dealerPrice: 1750,
    minimumOrderQuantity: 15,
  },
};

test('calculates customer order totals with shipping under 10,000 INR', () => {
  const result = calculateOrderTotals(
    [{ product: filterKit, quantity: 2 }],
    'customer'
  );
  assert.equal(result.itemCount, 2);
  assert.equal(result.subtotal, 5798);
  assert.equal(result.taxAmount, Math.round(5798 * 0.18));
  assert.equal(result.shippingCharge, 250);
  assert.equal(result.totalAmount, result.subtotal + result.taxAmount + 250);
});

test('waives shipping for customer orders >= 10,000 INR', () => {
  const result = calculateOrderTotals(
    [{ product: samplePurifier, quantity: 1 }],
    'customer'
  );
  assert.equal(result.itemCount, 1);
  assert.equal(result.subtotal, 18999);
  assert.equal(result.shippingCharge, 0);
  assert.equal(result.totalAmount, result.subtotal + result.taxAmount);
});

test('uses dealerPricing and free shipping for dealer orders', () => {
  const result = calculateOrderTotals(
    [{ product: samplePurifier, quantity: 5 }],
    'dealer'
  );
  assert.equal(result.itemCount, 5);
  assert.equal(result.subtotal, 13200 * 5);
  assert.equal(result.shippingCharge, 0);
  assert.equal(result.totalAmount, result.subtotal + result.taxAmount);
});

test('rejects dealer unit pricing lookup if dealerPricing is missing', () => {
  const withoutDealerPricing = { ...samplePurifier, dealerPricing: undefined };
  assert.throws(
    () => getEffectiveUnitPrice(withoutDealerPricing, 'dealer'),
    /Wholesale pricing unavailable/
  );
});

test('validates minimum order quantity and stock for dealer bulk cart', () => {
  const errors = validateBulkCartItems([
    { product: samplePurifier, quantity: 2 },
    { product: samplePurifier, quantity: 30 },
  ]);
  assert.equal(errors.length, 2);
  assert.match(errors[0], /minimum order quantity is 5/);
  assert.match(errors[1], /exceeds stock \(25\)/);

  const valid = validateBulkCartItems([{ product: samplePurifier, quantity: 5 }]);
  assert.equal(valid.length, 0);
});

test('returns zero totals for empty cart', () => {
  const result = calculateOrderTotals([], 'customer');
  assert.deepEqual(result, {
    itemCount: 0,
    subtotal: 0,
    taxAmount: 0,
    shippingCharge: 0,
    totalAmount: 0,
  });
});
