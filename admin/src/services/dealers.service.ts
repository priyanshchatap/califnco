import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  writeBatch,
} from 'firebase/firestore';
import { getFirebaseClient } from '@/lib/firebase/client';
import { sendUserNotification } from '@/services/notifications.service';
import { DealerApplication, DealerStatus } from '@/types/domain';

const COLLECTION = 'dealerApplications';

export function subscribeDealerApplications(
  onData: (applications: DealerApplication[]) => void,
  onError?: (err: Error) => void
): () => void {
  const { db } = getFirebaseClient();
  const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          ...(d.data() as Omit<DealerApplication, 'id'>),
          id: d.id,
        }))
      );
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function listDealerApplications(): Promise<DealerApplication[]> {
  const { db } = getFirebaseClient();
  const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({
    ...(d.data() as Omit<DealerApplication, 'id'>),
    id: d.id,
  }));
}

export async function reviewDealerApplication(params: {
  application: DealerApplication;
  decision: Exclude<DealerStatus, 'pending'>;
  reviewNotes: string;
  reviewerUid: string;
}): Promise<{ notificationNote: string }> {
  const { db } = getFirebaseClient();
  const now = new Date().toISOString();
  const batch = writeBatch(db);

  batch.update(doc(db, COLLECTION, params.application.id), {
    status: params.decision,
    reviewNotes: params.reviewNotes.trim(),
    reviewedBy: params.reviewerUid,
    reviewedAt: now,
    updatedAt: now,
  });

  batch.update(doc(db, 'users', params.application.userId), {
    role: 'dealer',
    dealerStatus: params.decision,
    companyName: params.application.companyName,
    gstNumber: params.application.gstNumber,
    businessAddress: params.application.businessAddress,
    updatedAt: now,
  });

  const approved = params.decision === 'approved';
  const title = approved
    ? 'Dealer Application Approved'
    : 'Dealer Application Update';
  const message = approved
    ? `Welcome to Califnco Wholesale, ${params.application.companyName}! Wholesale pricing is now unlocked.`
    : `Your dealer application for ${params.application.companyName} was reviewed: ${
        params.reviewNotes || 'Rejected'
      }.`;

  const notifRef = doc(collection(db, 'notifications'));
  batch.set(notifRef, {
    notificationId: notifRef.id,
    userId: params.application.userId,
    title,
    message,
    read: false,
    createdAt: now,
  });

  await batch.commit();

  const notif = await sendUserNotification({
    userId: params.application.userId,
    title,
    body: message,
    data: {
      type: 'dealer_review',
      status: params.decision,
    },
  });

  return { notificationNote: notif.message };
}
