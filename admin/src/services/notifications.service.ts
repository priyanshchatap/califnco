import { getFirebaseClient } from '@/lib/firebase/client';

export interface NotificationDispatchResult {
  dispatched: boolean;
  message: string;
}

export async function sendUserNotification(params: {
  userId: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}): Promise<NotificationDispatchResult> {
  try {
    const { auth } = getFirebaseClient();
    const idToken = await auth.currentUser?.getIdToken();
    if (!idToken) {
      return { dispatched: false, message: 'No active admin token for notification dispatch.' };
    }

    const res = await fetch('/api/notifications/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(params),
    });

    const json = (await res.json()) as {
      sentCount?: number;
      reason?: string;
      error?: string;
    };

    if (!res.ok) {
      return {
        dispatched: false,
        message: json.error || `Notification API returned ${res.status}`,
      };
    }

    if (json.sentCount && json.sentCount > 0) {
      return { dispatched: true, message: `Push sent to ${json.sentCount} device(s).` };
    }

    return {
      dispatched: false,
      message: json.reason || 'No registered FCM devices for this user.',
    };
  } catch (err) {
    return {
      dispatched: false,
      message: err instanceof Error ? err.message : 'Notification dispatch failed.',
    };
  }
}
