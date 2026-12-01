import crypto from 'node:crypto';

export const GST_RATE = 0.18;

export interface NormalizedOrderItemInput {
  productId: string;
  quantity: number;
}

/**
 * Computes authoritative subtotal, 18% GST, shipping fee, and grand total.
 * Dealers and orders >= INR 10,000 receive free shipping.
 */
export function calculateOrderTotals(
  itemSubtotals: number[],
  buyerRole: 'customer' | 'dealer'
): {
  subtotal: number;
  taxAmount: number;
  shippingCharge: number;
  totalAmount: number;
} {
  const subtotal = itemSubtotals.reduce((sum, val) => sum + val, 0);
  const taxAmount = Math.round(subtotal * GST_RATE);
  const shippingCharge = buyerRole === 'dealer' || subtotal >= 10000 ? 0 : 250;
  const totalAmount = subtotal + taxAmount + shippingCharge;
  return { subtotal, taxAmount, shippingCharge, totalAmount };
}

/**
 * Merges repeated productId entries in a checkout payload so stock and
 * minimum order quantity checks evaluate total requested units per SKU.
 */
export function mergeNormalizedItems(
  items: NormalizedOrderItemInput[]
): NormalizedOrderItemInput[] {
  const quantitiesByProduct = new Map<string, number>();
  for (const item of items) {
    quantitiesByProduct.set(
      item.productId,
      (quantitiesByProduct.get(item.productId) || 0) + item.quantity
    );
  }
  return Array.from(quantitiesByProduct.entries()).map(([productId, quantity]) => ({
    productId,
    quantity,
  }));
}

/**
 * Verifies a Razorpay payment signature using HMAC-SHA256 over
 * `<razorpayOrderId>|<razorpayPaymentId>` and constant-time comparison.
 */
export function verifyRazorpaySignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  keySecret: string;
}): boolean {
  const orderId = params.razorpayOrderId.trim();
  const paymentId = params.razorpayPaymentId.trim();
  const signature = params.razorpaySignature.trim();
  if (!orderId || !paymentId || !signature || !params.keySecret) {
    return false;
  }

  const expectedHex = crypto
    .createHmac('sha256', params.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const providedBuf = Buffer.from(signature, 'hex');

  if (expectedBuf.length === 0 || expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}
