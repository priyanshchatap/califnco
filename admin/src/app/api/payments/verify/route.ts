import { NextRequest, NextResponse } from 'next/server';
import { getFirebaseAdmin, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { verifyBearerToken } from '@/lib/firebase/verify-request';
import {
  mapOrderErrorToHttpStatus,
  PaymentIntentRecord,
} from '@/lib/orders/order-validation';
import { verifyRazorpaySignature } from '@/lib/orders/razorpay-signature';
import type { Order, Product } from '@/types/domain';

interface VerifyPaymentBody {
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
}

export async function POST(request: NextRequest) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: 'Firebase Admin SDK is not configured on the server.' },
      { status: 503 }
    );
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keySecret) {
    return NextResponse.json(
      { error: 'RAZORPAY_KEY_SECRET is not configured on the server.' },
      { status: 503 }
    );
  }

  let uid: string;
  try {
    const decoded = await verifyBearerToken(request);
    uid = decoded.uid;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unauthorized' },
      { status: 401 }
    );
  }

  let body: VerifyPaymentBody;
  try {
    body = (await request.json()) as VerifyPaymentBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const razorpayOrderId = (
    body.razorpayOrderId ||
    body.razorpay_order_id ||
    ''
  ).trim();
  const razorpayPaymentId = (
    body.razorpayPaymentId ||
    body.razorpay_payment_id ||
    ''
  ).trim();
  const razorpaySignature = (
    body.razorpaySignature ||
    body.razorpay_signature ||
    ''
  ).trim();

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return NextResponse.json(
      {
        error:
          'razorpayOrderId, razorpayPaymentId, and razorpaySignature are required.',
      },
      { status: 400 }
    );
  }

  const isSignatureValid = verifyRazorpaySignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    keySecret,
  });

  if (!isSignatureValid) {
    return NextResponse.json(
      { error: 'Invalid Razorpay HMAC-SHA256 payment signature.' },
      { status: 400 }
    );
  }

  const { db } = getFirebaseAdmin();
  const intentRef = db.collection('paymentIntents').doc(razorpayOrderId);

  try {
    const result = await db.runTransaction(async (tx) => {
      const intentSnap = await tx.get(intentRef);
      if (!intentSnap.exists) {
        throw new Error('NOT_FOUND: Razorpay payment intent not found.');
      }

      const intent = intentSnap.data() as PaymentIntentRecord;
      if (intent.userId !== uid) {
        throw new Error('FORBIDDEN: You do not own this payment order.');
      }

      const orderRef = db.collection('orders').doc(intent.orderId);

      // Idempotent handling prevents duplicate order creation or double stock deduction.
      if (intent.status === 'verified') {
        if (intent.paymentReference && intent.paymentReference !== razorpayPaymentId) {
          throw new Error(
            'CONFLICT: Razorpay order is already verified with a different payment ID.'
          );
        }
        const existingOrderSnap = await tx.get(orderRef);
        if (existingOrderSnap.exists) {
          return {
            order: existingOrderSnap.data() as Order,
            alreadyProcessed: true,
          };
        }
      }

      // Re-check and deduct inventory atomically before creating the Admin-visible order.
      const now = new Date().toISOString();
      for (const item of intent.items) {
        const productRef = db.collection('products').doc(item.productId);
        const productSnap = await tx.get(productRef);
        if (!productSnap.exists) {
          throw new Error(`BAD_REQUEST: Product ${item.productId} no longer exists.`);
        }
        const product = productSnap.data() as Product;
        if (!product.active) {
          throw new Error(`BAD_REQUEST: Product "${product.name}" is inactive.`);
        }
        if (product.stock < item.quantity) {
          throw new Error(
            `CONFLICT: Insufficient stock for "${product.name}" during payment verification. Available: ${product.stock}.`
          );
        }
        tx.update(productRef, {
          stock: product.stock - item.quantity,
          updatedAt: now,
        });
      }

      const confirmedOrder: Order = {
        orderId: intent.orderId,
        orderNumber: intent.orderNumber,
        userId: intent.userId,
        userName: intent.userName,
        userEmail: intent.userEmail,
        userPhone: intent.userPhone,
        buyerRole: intent.buyerRole,
        items: intent.items,
        subtotal: intent.subtotal,
        taxAmount: intent.taxAmount,
        shippingCharge: intent.shippingCharge,
        totalAmount: intent.totalAmount,
        paymentMethod: 'razorpay',
        paymentStatus: 'paid',
        paymentReference: razorpayPaymentId,
        razorpayOrderId,
        orderStatus: 'confirmed',
        shippingAddress: intent.shippingAddress,
        ...(intent.notes ? { notes: intent.notes } : {}),
        statusHistory: [
          {
            status: 'placed',
            timestamp: intent.createdAt,
            note: 'Razorpay checkout order created',
          },
          {
            status: 'confirmed',
            timestamp: now,
            note: `Razorpay payment verified (${razorpayPaymentId})`,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      const notifRef = db.collection('notifications').doc();

      tx.set(orderRef, confirmedOrder);
      tx.update(intentRef, {
        status: 'verified',
        paymentReference: razorpayPaymentId,
        verifiedAt: now,
        updatedAt: now,
      });
      tx.set(notifRef, {
        notificationId: notifRef.id,
        userId: intent.userId,
        title: `Payment Received • ${intent.orderNumber}`,
        message: `Your payment of ₹${intent.totalAmount.toLocaleString(
          'en-IN'
        )} via Razorpay has been verified and order ${intent.orderNumber} is confirmed.`,
        read: false,
        createdAt: now,
      });

      return {
        order: confirmedOrder,
        alreadyProcessed: false,
      };
    });

    return NextResponse.json(
      {
        verified: true,
        order: result.order,
        alreadyProcessed: result.alreadyProcessed,
      },
      { status: 200 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Payment verification failed.';
    return NextResponse.json(
      { error: message },
      { status: mapOrderErrorToHttpStatus(message) }
    );
  }
}
