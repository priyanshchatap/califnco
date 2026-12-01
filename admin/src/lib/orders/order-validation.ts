import crypto from 'node:crypto';
import type { Firestore, Transaction } from 'firebase-admin/firestore';
import type {
  BuyerRole,
  DealerPricing,
  OrderItem,
  Product,
  ShippingAddress,
} from '@/types/domain';
import {
  calculateOrderTotals,
  mergeNormalizedItems,
  NormalizedOrderItemInput,
} from './razorpay-signature';

export interface OrderRequestItemInput {
  productId?: string;
  quantity?: number;
}

export interface AuthorizedBuyerContext {
  uid: string;
  buyerRole: BuyerRole;
  userName: string;
  userEmail: string;
  userPhone: string;
}

export interface ValidatedOrderSnapshot {
  items: OrderItem[];
  subtotal: number;
  taxAmount: number;
  shippingCharge: number;
  totalAmount: number;
  stockUpdates: Array<{
    productId: string;
    nextStock: number;
  }>;
}

export function generateUniqueOrderNumber(): string {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CAL-${year}-${rand}`;
}

export function isValidShippingAddress(
  addr: Partial<ShippingAddress> | undefined
): addr is ShippingAddress {
  return Boolean(
    addr &&
      addr.fullName?.trim() &&
      addr.phone?.trim() &&
      addr.line1?.trim() &&
      addr.city?.trim() &&
      addr.state?.trim() &&
      addr.postalCode?.trim()
  );
}

export function sanitizeShippingAddress(addr: ShippingAddress): ShippingAddress {
  return {
    fullName: addr.fullName.trim(),
    phone: addr.phone.trim(),
    line1: addr.line1.trim(),
    ...(addr.line2?.trim() ? { line2: addr.line2.trim() } : {}),
    city: addr.city.trim(),
    state: addr.state.trim(),
    postalCode: addr.postalCode.trim(),
  };
}

export function parseAndValidateOrderItems(
  rawItems: unknown
): NormalizedOrderItemInput[] | null {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return null;
  }

  const normalized = (rawItems as OrderRequestItemInput[]).map((item) => ({
    productId: String(item?.productId || '').trim(),
    quantity: Math.floor(Number(item?.quantity)),
  }));

  if (
    normalized.some(
      (item) =>
        !item.productId || !Number.isFinite(item.quantity) || item.quantity < 1
    )
  ) {
    return null;
  }

  return mergeNormalizedItems(normalized);
}

/**
 * Authorizes a buyer from Firestore `users/{uid}` without trusting any
 * client-supplied role claim.
 */
export async function resolveAuthorizedBuyer(
  db: Firestore,
  uid: string,
  fallbackName: string
): Promise<AuthorizedBuyerContext> {
  const userSnap = await db.collection('users').doc(uid).get();
  if (!userSnap.exists) {
    throw new Error('NOT_FOUND: Authenticated user profile not found in Firestore.');
  }

  const userData = userSnap.data() as {
    name?: string;
    email?: string;
    phone?: string;
    role?: string;
    dealerStatus?: string | null;
  };

  let buyerRole: BuyerRole = 'customer';
  if (userData.role === 'dealer') {
    if (userData.dealerStatus !== 'approved') {
      throw new Error(
        'FORBIDDEN: Dealer account is pending Admin approval before placing orders.'
      );
    }
    buyerRole = 'dealer';
  } else if (userData.role !== 'customer') {
    throw new Error('FORBIDDEN: Admin accounts cannot place storefront orders.');
  }

  return {
    uid,
    buyerRole,
    userName: userData.name || fallbackName,
    userEmail: userData.email || '',
    userPhone: userData.phone || '',
  };
}

/**
 * Reads products (and `dealerPricing` for dealers), verifies active flag,
 * stock availability, and dealer MOQ, and computes authoritative totals.
 */
export async function validateAndPriceItems(params: {
  db: Firestore;
  tx?: Transaction;
  items: NormalizedOrderItemInput[];
  buyerRole: BuyerRole;
}): Promise<ValidatedOrderSnapshot> {
  const { db, tx, items, buyerRole } = params;
  const orderItems: OrderItem[] = [];
  const stockUpdates: Array<{ productId: string; nextStock: number }> = [];

  for (const reqItem of items) {
    const productRef = db.collection('products').doc(reqItem.productId);
    const productSnap = tx ? await tx.get(productRef) : await productRef.get();
    if (!productSnap.exists) {
      throw new Error(`BAD_REQUEST: Product ${reqItem.productId} not found.`);
    }

    const product = productSnap.data() as Product;
    if (!product.active) {
      throw new Error(`BAD_REQUEST: Product "${product.name}" is inactive.`);
    }
    if (product.stock < reqItem.quantity) {
      throw new Error(
        `CONFLICT: Insufficient stock for "${product.name}". Available: ${product.stock}.`
      );
    }

    let unitPrice = product.customerPrice;
    if (buyerRole === 'dealer') {
      const pricingRef = db.collection('dealerPricing').doc(reqItem.productId);
      const pricingSnap = tx ? await tx.get(pricingRef) : await pricingRef.get();
      if (!pricingSnap.exists) {
        throw new Error(
          `BAD_REQUEST: Wholesale pricing missing for "${product.name}".`
        );
      }
      const pricing = pricingSnap.data() as DealerPricing;
      if (reqItem.quantity < pricing.minimumOrderQuantity) {
        throw new Error(
          `BAD_REQUEST: "${product.name}" requires minimum ${pricing.minimumOrderQuantity} units.`
        );
      }
      unitPrice = pricing.dealerPrice;
    }

    stockUpdates.push({
      productId: reqItem.productId,
      nextStock: product.stock - reqItem.quantity,
    });

    orderItems.push({
      productId: reqItem.productId,
      sku: product.sku,
      name: product.name,
      imageUrl: product.imageUrl,
      quantity: reqItem.quantity,
      unitPrice,
      subtotal: unitPrice * reqItem.quantity,
    });
  }

  const totals = calculateOrderTotals(
    orderItems.map((item) => item.subtotal),
    buyerRole
  );

  return {
    items: orderItems,
    ...totals,
    stockUpdates,
  };
}

export interface PaymentIntentRecord {
  razorpayOrderId: string;
  orderId: string;
  orderNumber: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  buyerRole: BuyerRole;
  items: OrderItem[];
  subtotal: number;
  taxAmount: number;
  shippingCharge: number;
  totalAmount: number;
  amountPaise: number;
  currency: 'INR';
  shippingAddress: ShippingAddress;
  notes?: string;
  idempotencyKey?: string;
  status: 'created' | 'verified';
  paymentReference?: string;
  createdAt: string;
  verifiedAt?: string;
  updatedAt: string;
}

export function mapOrderErrorToHttpStatus(message: string): number {
  if (message.startsWith('UNAUTHORIZED:')) return 401;
  if (message.startsWith('FORBIDDEN:')) return 403;
  if (message.startsWith('NOT_FOUND:')) return 404;
  if (message.startsWith('CONFLICT:')) return 409;
  if (message.startsWith('BAD_REQUEST:')) return 400;
  return 500;
}
