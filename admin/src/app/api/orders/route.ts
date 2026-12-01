import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getFirebaseAdmin, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { verifyBearerToken } from '@/lib/firebase/verify-request';
import {
  generateUniqueOrderNumber,
  isValidShippingAddress,
  mapOrderErrorToHttpStatus,
  OrderRequestItemInput,
  parseAndValidateOrderItems,
  resolveAuthorizedBuyer,
  sanitizeShippingAddress,
  validateAndPriceItems,
} from '@/lib/orders/order-validation';
import type { Order, PaymentMethod, ShippingAddress } from '@/types/domain';

interface CreateOrderBody {
  items?: OrderRequestItemInput[];
  paymentMethod?: PaymentMethod;
  shippingAddress?: Partial<ShippingAddress>;
  notes?: string;
  idempotencyKey?: string;
}

export async function POST(request: NextRequest) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      {
        error:
          'Firebase Admin SDK is not configured on the server. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.',
      },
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

  let body: CreateOrderBody;
  try {
    body = (await request.json()) as CreateOrderBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  if (body.paymentMethod === 'razorpay') {
    return NextResponse.json(
      {
        error:
          'Razorpay payments must be created via POST /api/payments/create-order and confirmed via POST /api/payments/verify.',
      },
      { status: 400 }
    );
  }

  const normalizedItems = parseAndValidateOrderItems(body.items);
  if (!normalizedItems) {
    return NextResponse.json(
      {
        error:
          'Order must contain at least one item with a valid productId and positive integer quantity.',
      },
      { status: 400 }
    );
  }

  if (!isValidShippingAddress(body.shippingAddress)) {
    return NextResponse.json(
      { error: 'Complete delivery address is required.' },
      { status: 400 }
    );
  }

  const shippingAddress = sanitizeShippingAddress(body.shippingAddress);
  const idempotencyKey = body.idempotencyKey?.trim();
  const { db } = getFirebaseAdmin();

  try {
    const buyer = await resolveAuthorizedBuyer(db, uid, shippingAddress.fullName);

    const now = new Date().toISOString();
    const orderRef = db.collection('orders').doc();
    const notifRef = db.collection('notifications').doc();
    const orderNumber = generateUniqueOrderNumber();

    const idempotencyDocId = idempotencyKey
      ? crypto
          .createHash('sha256')
          .update(`${uid}:${idempotencyKey}`)
          .digest('hex')
      : null;

    const result = await db.runTransaction(async (tx) => {
      if (idempotencyDocId) {
        const idemRef = db.collection('codIdempotency').doc(idempotencyDocId);
        const idemSnap = await tx.get(idemRef);
        if (idemSnap.exists) {
          const { orderId } = idemSnap.data() as { orderId: string };
          const existingOrderSnap = await tx.get(db.collection('orders').doc(orderId));
          if (existingOrderSnap.exists) {
            return {
              order: existingOrderSnap.data() as Order,
              duplicate: true,
            };
          }
        }
      }

      const snapshot = await validateAndPriceItems({
        db,
        tx,
        items: normalizedItems,
        buyerRole: buyer.buyerRole,
      });

      for (const stockUpdate of snapshot.stockUpdates) {
        tx.update(db.collection('products').doc(stockUpdate.productId), {
          stock: stockUpdate.nextStock,
          updatedAt: now,
        });
      }

      const order: Order = {
        orderId: orderRef.id,
        orderNumber,
        userId: uid,
        userName: buyer.userName,
        userEmail: buyer.userEmail,
        userPhone: buyer.userPhone || shippingAddress.phone,
        buyerRole: buyer.buyerRole,
        items: snapshot.items,
        subtotal: snapshot.subtotal,
        taxAmount: snapshot.taxAmount,
        shippingCharge: snapshot.shippingCharge,
        totalAmount: snapshot.totalAmount,
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        orderStatus: 'placed',
        shippingAddress,
        ...(body.notes?.trim() ? { notes: body.notes.trim() } : {}),
        statusHistory: [
          {
            status: 'placed',
            timestamp: now,
            note: 'Cash on Delivery order validated and placed via secure backend API',
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      tx.set(orderRef, order);
      if (idempotencyDocId) {
        tx.set(db.collection('codIdempotency').doc(idempotencyDocId), {
          userId: uid,
          orderId: order.orderId,
          orderNumber: order.orderNumber,
          createdAt: now,
        });
      }
      tx.set(notifRef, {
        notificationId: notifRef.id,
        userId: uid,
        title: `Order ${orderNumber} Placed`,
        message: `Your Cash on Delivery order of ${snapshot.items.length} item(s) totaling ₹${snapshot.totalAmount.toLocaleString(
          'en-IN'
        )} has been placed.`,
        read: false,
        createdAt: now,
      });

      return {
        order,
        duplicate: false,
      };
    });

    return NextResponse.json(
      { order: result.order, alreadyProcessed: result.duplicate },
      { status: result.duplicate ? 200 : 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Order placement failed.';
    return NextResponse.json(
      { error: message },
      { status: mapOrderErrorToHttpStatus(message) }
    );
  }
}
