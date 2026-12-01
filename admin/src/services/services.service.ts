import {
  addDoc,
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore';
import { getFirebaseClient } from '@/lib/firebase/client';
import { SERVICE_STATUS_LABELS } from '@/lib/format';
import { sendUserNotification } from '@/services/notifications.service';
import { ServiceRequest, ServiceStatus } from '@/types/domain';

const COLLECTION = 'serviceRequests';

export function subscribeServiceRequests(
  onData: (requests: ServiceRequest[]) => void,
  onError?: (err: Error) => void
): () => void {
  const { db } = getFirebaseClient();
  const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          ...(d.data() as Omit<ServiceRequest, 'requestId'>),
          requestId: d.id,
        }))
      );
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function listServiceRequests(): Promise<ServiceRequest[]> {
  const { db } = getFirebaseClient();
  const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({
    ...(d.data() as Omit<ServiceRequest, 'requestId'>),
    requestId: d.id,
  }));
}

export async function updateServiceRequest(params: {
  request: ServiceRequest;
  status: ServiceStatus;
  assignedTechnician: string;
  adminNotes: string;
}): Promise<{ notificationNote: string }> {
  const { db } = getFirebaseClient();
  const now = new Date().toISOString();

  await updateDoc(doc(db, COLLECTION, params.request.requestId), {
    status: params.status,
    assignedTechnician: params.assignedTechnician.trim(),
    adminNotes: params.adminNotes.trim(),
    updatedAt: now,
  });

  const techText = params.assignedTechnician.trim()
    ? ` Technician: ${params.assignedTechnician.trim()}.`
    : '';
  const ticketLabel = params.request.ticketNumber || params.request.requestId.slice(0, 8);
  const title = `Service ${ticketLabel}: ${SERVICE_STATUS_LABELS[params.status]}`;
  const message = `Your ${params.request.productName} service request is now ${SERVICE_STATUS_LABELS[params.status]}.${techText}`;

  const notifRef = await addDoc(collection(db, 'notifications'), {
    userId: params.request.userId,
    title,
    message,
    read: false,
    createdAt: now,
  });
  await updateDoc(notifRef, { notificationId: notifRef.id });

  const notif = await sendUserNotification({
    userId: params.request.userId,
    title,
    body: message,
    data: {
      type: 'service_update',
      requestId: params.request.requestId,
      status: params.status,
    },
  });

  return { notificationNote: notif.message };
}
