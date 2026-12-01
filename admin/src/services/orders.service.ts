import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore';
import { getFirebaseClient } from '@/lib/firebase/client';
import { ORDER_STATUS_LABELS } from '@/lib/format';
import { sendUserNotification } from '@/services/notifications.service';
import { Order, OrderStatus, PaymentStatus } from '@/types/domain';

const COLLECTION = 'orders';

export function subscribeOrders(
  onData: (orders: Order[]) => void,
  onError?: (err: Error) => void
): () => void {
  const { db } = getFirebaseClient();
  const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          ...(d.data() as Omit<Order, 'orderId'>),
          orderId: d.id,
        }))
      );
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function listOrders(): Promise<Order[]> {
  const { db } = getFirebaseClient();
  const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({
    ...(d.data() as Omit<Order, 'orderId'>),
    orderId: d.id,
  }));
}

export async function updateOrderStatus(params: {
  order: Order;
  orderStatus: OrderStatus;
  note?: string;
}): Promise<{ notificationNote: string }> {
  const { db } = getFirebaseClient();
  const now = new Date().toISOString();
  const label = ORDER_STATUS_LABELS[params.orderStatus];
  const message =
    params.note || `Your Califnco order ${params.order.orderNumber} is now ${label}.`;

  await updateDoc(doc(db, COLLECTION, params.order.orderId), {
    orderStatus: params.orderStatus,
    updatedAt: now,
    statusHistory: arrayUnion({
      status: params.orderStatus,
      timestamp: now,
      note: params.note || `Updated to ${label} by admin`,
    }),
  });

  const notifRef = await addDoc(collection(db, 'notifications'), {
    userId: params.order.userId,
    title: `Order ${params.order.orderNumber} ${label}`,
    message,
    read: false,
    createdAt: now,
  });
  await updateDoc(notifRef, { notificationId: notifRef.id });

  const notif = await sendUserNotification({
    userId: params.order.userId,
    title: `Order ${params.order.orderNumber} ${label}`,
    body: message,
    data: {
      type: 'order_update',
      orderId: params.order.orderId,
      status: params.orderStatus,
    },
  });

  return { notificationNote: notif.message };
}

export async function updateOrderPaymentStatus(params: {
  orderId: string;
  paymentStatus: PaymentStatus;
}): Promise<void> {
  const { db } = getFirebaseClient();
  await updateDoc(doc(db, COLLECTION, params.orderId), {
    paymentStatus: params.paymentStatus,
    updatedAt: new Date().toISOString(),
  });
}
