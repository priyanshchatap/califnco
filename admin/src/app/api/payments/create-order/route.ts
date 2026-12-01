import { NextRequest, NextResponse } from 'next/server';
import { getFirebaseAdmin, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { verifyBearerToken } from '@/lib/firebase/verify-request';
import {
  generateUniqueOrderNumber,
  isValidShippingAddress,
  mapOrderErrorToHttpStatus,
  OrderRequestItemInput,
  parseAndValidateOrderItems,
  PaymentIntentRecord,
  resolveAuthorizedBuyer,
  sanitizeShippingAddress,
  validateAndPriceItems,
} from '@/lib/orders/order-validation';
import type { ShippingAddress } from '@/types/domain';

interface CreateRazorpayOrderBody {
  items?: OrderRequestItemInput[];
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

  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    return NextResponse.json(
      {
        error:
          'Razorpay Test credentials are not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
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

  let body: CreateRazorpayOrderBody;
  try {
    body = (await request.json()) as CreateRazorpayOrderBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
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
  const idempotencyKey = body.idempotencyKey?.trim() || undefined;
  const { db } = getFirebaseAdmin();

  try {
    const buyer = await resolveAuthorizedBuyer(db, uid, shippingAddress.fullName);

    // Server-side validation of products, wholesale pricing, MOQ, stock, and totals.
    const snapshot = await validateAndPriceItems({
      db,
      items: normalizedItems,
      buyerRole: buyer.buyerRole,
    });

    const amountPaise = Math.round(snapshot.totalAmount * 100);
    if (amountPaise < 100) {
      return NextResponse.json(
        { error: 'Minimum Razorpay payable amount is INR 1.00.' },
        { status: 400 }
      );
    }

    // Prevent duplicate Razorpay orders if client retries the exact same checkout session.
    if (idempotencyKey) {
      const existingSnap = await db
        .collection('paymentIntents')
        .where('userId', '==', uid)
        .where('idempotencyKey', '==', idempotencyKey)
        .limit(1)
        .get();

      if (!existingSnap.empty) {
        const existing = existingSnap.docs[0].data() as PaymentIntentRecord;
        if (existing.status === 'verified') {
          return NextResponse.json(
            {
              error:
                'CONFLICT: Payment for this checkout session has already been completed.',
            },
            { status: 409 }
          );
        }
        if (existing.amountPaise === amountPaise && existing.buyerRole === buyer.buyerRole) {
          return NextResponse.json(
            {
              razorpayOrderId: existing.razorpayOrderId,
              amount: existing.amountPaise,
              currency: existing.currency,
              keyId,
              orderId: existing.orderId,
              orderNumber: existing.orderNumber,
              summary: {
                subtotal: existing.subtotal,
                taxAmount: existing.taxAmount,
                shippingCharge: existing.shippingCharge,
                totalAmount: existing.totalAmount,
              },
              prefill: {
                name: existing.userName,
                email: existing.userEmail,
                contact: existing.userPhone || existing.shippingAddress.phone,
              },
            },
            { status: 200 }
          );
        }
      }
    }

    const orderRef = db.collection('orders').doc();
    const orderNumber = generateUniqueOrderNumber();

    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: orderNumber,
        notes: {
          firestoreOrderId: orderRef.id,
          orderNumber,
          userId: uid,
          buyerRole: buyer.buyerRole,
        },
      }),
    });

    if (!rzpRes.ok) {
      const errText = await rzpRes.text();
      return NextResponse.json(
        { error: `Razorpay order creation failed: ${errText}` },
        { status: 502 }
      );
    }

    const rzpOrder = (await rzpRes.json()) as {
      id: string;
      amount: number;
      currency: 'INR';
    };

    const now = new Date().toISOString();
    const intentRecord: PaymentIntentRecord = {
      razorpayOrderId: rzpOrder.id,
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
      amountPaise: rzpOrder.amount,
      currency: rzpOrder.currency || 'INR',
      shippingAddress,
      ...(body.notes?.trim() ? { notes: body.notes.trim() } : {}),
      ...(idempotencyKey ? { idempotencyKey } : {}),
      status: 'created',
      createdAt: now,
      updatedAt: now,
    };

    // Stored in server-only paymentIntents until signature verification succeeds.
    await db.collection('paymentIntents').doc(rzpOrder.id).set(intentRecord);

    return NextResponse.json(
      {
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: intentRecord.currency,
        keyId,
        orderId: orderRef.id,
        orderNumber,
        summary: {
          subtotal: snapshot.subtotal,
          taxAmount: snapshot.taxAmount,
          shippingCharge: snapshot.shippingCharge,
          totalAmount: snapshot.totalAmount,
        },
        prefill: {
          name: buyer.userName,
          email: buyer.userEmail,
          contact: buyer.userPhone || shippingAddress.phone,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to create Razorpay payment order.';
    return NextResponse.json(
      { error: message },
      { status: mapOrderErrorToHttpStatus(message) }
    );
  }
}
