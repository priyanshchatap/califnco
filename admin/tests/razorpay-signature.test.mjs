import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  calculateOrderTotals,
  mergeNormalizedItems,
  verifyRazorpaySignature,
} = require('../.test-dist/razorpay-signature.js');

test('verifyRazorpaySignature accepts valid HMAC-SHA256 signatures', () => {
  const orderId = 'order_Test123456';
  const paymentId = 'pay_Test987654';
  const secret = 'rzp_test_secret_abc';
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  assert.equal(
    verifyRazorpaySignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: signature,
      keySecret: secret,
    }),
    true
  );
});

test('verifyRazorpaySignature rejects tampered signatures, wrong order IDs, or non-hex lengths', () => {
  const secret = 'rzp_test_secret_abc';
  const validSig = crypto
    .createHmac('sha256', secret)
    .update('order_A|pay_1')
    .digest('hex');

  assert.equal(
    verifyRazorpaySignature({
      razorpayOrderId: 'order_B',
      razorpayPaymentId: 'pay_1',
      razorpaySignature: validSig,
      keySecret: secret,
    }),
    false
  );

  assert.equal(
    verifyRazorpaySignature({
      razorpayOrderId: 'order_A',
      razorpayPaymentId: 'pay_1',
      razorpaySignature: 'not-valid-hex',
      keySecret: secret,
    }),
    false
  );

  assert.equal(
    verifyRazorpaySignature({
      razorpayOrderId: 'order_A',
      razorpayPaymentId: 'pay_1',
      razorpaySignature: validSig,
      keySecret: 'wrong_secret',
    }),
    false
  );
});

test('calculateOrderTotals computes 18% GST and free shipping threshold correctly', () => {
  const smallCustomer = calculateOrderTotals([5000], 'customer');
  assert.deepEqual(smallCustomer, {
    subtotal: 5000,
    taxAmount: 900,
    shippingCharge: 250,
    totalAmount: 6150,
  });

  const freeShipCustomer = calculateOrderTotals([12000], 'customer');
  assert.deepEqual(freeShipCustomer, {
    subtotal: 12000,
    taxAmount: 2160,
    shippingCharge: 0,
    totalAmount: 14160,
  });

  const dealerOrder = calculateOrderTotals([4000, 3000], 'dealer');
  assert.deepEqual(dealerOrder, {
    subtotal: 7000,
    taxAmount: 1260,
    shippingCharge: 0,
    totalAmount: 8260,
  });
});

test('mergeNormalizedItems combines duplicate productIds to enforce stock & MOQ accurately', () => {
  const merged = mergeNormalizedItems([
    { productId: 'prod_1', quantity: 2 },
    { productId: 'prod_2', quantity: 5 },
    { productId: 'prod_1', quantity: 3 },
  ]);

  assert.deepEqual(merged, [
    { productId: 'prod_1', quantity: 5 },
    { productId: 'prod_2', quantity: 5 },
  ]);
});
