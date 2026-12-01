import { NextRequest, NextResponse } from 'next/server';
import { getFirebaseAdmin, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { verifyAdminRequest } from '@/lib/firebase/verify-request';

interface SendNotificationBody {
  userId?: string;
  title?: string;
  body?: string;
  data?: Record<string, string>;
}

export async function POST(request: NextRequest) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      {
        error:
          'Firebase Admin SDK is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY to send FCM notifications.',
      },
      { status: 503 }
    );
  }

  try {
    await verifyAdminRequest(request);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unauthorized';
    const status = message.startsWith('FORBIDDEN') ? 403 : 401;
    return NextResponse.json({ error: message }, { status });
  }

  let payload: SendNotificationBody;
  try {
    payload = (await request.json()) as SendNotificationBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  if (!payload.userId || !payload.title || !payload.body) {
    return NextResponse.json(
      { error: 'userId, title, and body are required' },
      { status: 400 }
    );
  }

  const { db, messaging } = getFirebaseAdmin();
  const userSnap = await db.collection('users').doc(payload.userId).get();
  if (!userSnap.exists) {
    return NextResponse.json({ error: 'Target user not found' }, { status: 404 });
  }

  const fcmTokens = (userSnap.data()?.fcmTokens as string[] | undefined)?.filter(Boolean) ?? [];
  if (fcmTokens.length === 0) {
    return NextResponse.json({
      sentCount: 0,
      failureCount: 0,
      reason: 'User has no registered FCM tokens',
    });
  }

  const response = await messaging.sendEachForMulticast({
    tokens: fcmTokens,
    notification: {
      title: payload.title,
      body: payload.body,
    },
    data: payload.data ?? {},
    android: {
      priority: 'high',
      notification: {
        channelId: 'califnco-updates',
      },
    },
  });

  const validTokens: string[] = [];
  response.responses.forEach((res, idx) => {
    const code = res.error?.code;
    if (
      res.success ||
      (code !== 'messaging/registration-token-not-registered' &&
        code !== 'messaging/invalid-registration-token')
    ) {
      validTokens.push(fcmTokens[idx]);
    }
  });

  if (validTokens.length !== fcmTokens.length) {
    await db.collection('users').doc(payload.userId).update({
      fcmTokens: validTokens,
      updatedAt: new Date().toISOString(),
    });
  }

  return NextResponse.json({
    sentCount: response.successCount,
    failureCount: response.failureCount,
  });
}
