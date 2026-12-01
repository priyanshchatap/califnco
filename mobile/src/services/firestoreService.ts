import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getFirebaseClients } from '@/services/firebase';
import { calculateOrderTotals } from '@/services/orderCalculations';
import {
  Address,
  AppNotification,
  BuyerRole,
  CartItem,
  CatalogProduct,
  DealerPricing,
  IssueType,
  Order,
  PaymentMethod,
  Product,
  ServiceRequest,
  ServiceSlot,
  ShippingAddress,
  UserProfile,
} from '@/types/domain';

export { calculateOrderTotals };

// ---------------------------------------------------------------------------
// Products & Separate Dealer Pricing (Live Listeners + Fetchers)
// ---------------------------------------------------------------------------

function sortCatalogProducts(items: CatalogProduct[]): CatalogProduct[] {
  return [...items].sort((a, b) => {
    if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

export async function fetchActiveProducts(): Promise<CatalogProduct[]> {
  const { db } = getFirebaseClients();
  const q = query(collection(db, 'products'), where('active', '==', true));
  const snapshot = await getDocs(q);
  const items = snapshot.docs.map((d) => ({
    ...(d.data() as Omit<Product, 'productId'>),
    productId: d.id,
  }));
  return sortCatalogProducts(items);
}

export function subscribeActiveProducts(
  onData: (items: CatalogProduct[]) => void,
  onError?: (err: Error) => void
): () => void {
  const { db } = getFirebaseClients();
  const q = query(collection(db, 'products'), where('active', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<Product, 'productId'>),
        productId: d.id,
      }));
      onData(sortCatalogProducts(items));
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function fetchProductById(
  productId: string
): Promise<CatalogProduct | null> {
  const { db } = getFirebaseClients();
  const snap = await getDoc(doc(db, 'products', productId));
  if (!snap.exists()) return null;
  return { ...(snap.data() as Omit<Product, 'productId'>), productId: snap.id };
}

export function subscribeProductById(
  productId: string,
  onData: (item: CatalogProduct | null) => void,
  onError?: (err: Error) => void
): () => void {
  const { db } = getFirebaseClients();
  return onSnapshot(
    doc(db, 'products', productId),
    (snap) => {
      onData(
        snap.exists()
          ? { ...(snap.data() as Omit<Product, 'productId'>), productId: snap.id }
          : null
      );
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function fetchDealerPricingMap(): Promise<Map<string, DealerPricing>> {
  const { db } = getFirebaseClients();
  const snapshot = await getDocs(collection(db, 'dealerPricing'));
  const map = new Map<string, DealerPricing>();
  snapshot.docs.forEach((d) => {
    const data = d.data() as DealerPricing;
    map.set(d.id, { ...data, productId: d.id });
  });
  return map;
}

export async function fetchDealerCatalogProducts(): Promise<CatalogProduct[]> {
  const [products, pricingMap] = await Promise.all([
    fetchActiveProducts(),
    fetchDealerPricingMap(),
  ]);

  return products.map((product) => ({
    ...product,
    dealerPricing: pricingMap.get(product.productId),
  }));
}

export function subscribeDealerCatalogProducts(
  onData: (items: CatalogProduct[]) => void,
  onError?: (err: Error) => void
): () => void {
  const { db } = getFirebaseClients();
  let latestProducts: Product[] = [];
  let latestPricing = new Map<string, DealerPricing>();
  let productsReady = false;
  let pricingReady = false;

  const emit = () => {
    if (!productsReady || !pricingReady) return;
    const merged = latestProducts.map((product) => ({
      ...product,
      dealerPricing: latestPricing.get(product.productId),
    }));
    onData(sortCatalogProducts(merged));
  };

  const unsubProducts = onSnapshot(
    query(collection(db, 'products'), where('active', '==', true)),
    (snapshot) => {
      latestProducts = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<Product, 'productId'>),
        productId: d.id,
      }));
      productsReady = true;
      emit();
    },
    (error) => {
      if (onError) onError(error);
    }
  );

  const unsubPricing = onSnapshot(
    collection(db, 'dealerPricing'),
    (snapshot) => {
      const nextMap = new Map<string, DealerPricing>();
      snapshot.docs.forEach((d) => {
        const data = d.data() as DealerPricing;
        nextMap.set(d.id, { ...data, productId: d.id });
      });
      latestPricing = nextMap;
      pricingReady = true;
      emit();
    },
    (error) => {
      if (onError) onError(error);
    }
  );

  return () => {
    unsubProducts();
    unsubPricing();
  };
}

export function subscribeDealerProductById(
  productId: string,
  onData: (item: CatalogProduct | null) => void,
  onError?: (err: Error) => void
): () => void {
  const { db } = getFirebaseClients();
  let latestProduct: Product | null = null;
  let latestPricing: DealerPricing | undefined;
  let productReady = false;
  let pricingReady = false;

  const emit = () => {
    if (!productReady || !pricingReady) return;
    if (!latestProduct) {
      onData(null);
      return;
    }
    onData({ ...latestProduct, dealerPricing: latestPricing });
  };

  const unsubProduct = onSnapshot(
    doc(db, 'products', productId),
    (snap) => {
      latestProduct = snap.exists()
        ? { ...(snap.data() as Omit<Product, 'productId'>), productId: snap.id }
        : null;
      productReady = true;
      emit();
    },
    (error) => {
      if (onError) onError(error);
    }
  );

  const unsubPricing = onSnapshot(
    doc(db, 'dealerPricing', productId),
    (snap) => {
      latestPricing = snap.exists()
        ? { ...(snap.data() as DealerPricing), productId: snap.id }
        : undefined;
      pricingReady = true;
      emit();
    },
    (error) => {
      if (onError) onError(error);
    }
  );

  return () => {
    unsubProduct();
    unsubPricing();
  };
}

export async function fetchDealerProductById(
  productId: string
): Promise<CatalogProduct | null> {
  const { db } = getFirebaseClients();
  const [productSnap, pricingSnap] = await Promise.all([
    getDoc(doc(db, 'products', productId)),
    getDoc(doc(db, 'dealerPricing', productId)),
  ]);

  if (!productSnap.exists()) return null;
  const product: CatalogProduct = {
    ...(productSnap.data() as Omit<Product, 'productId'>),
    productId: productSnap.id,
  };

  if (pricingSnap.exists()) {
    product.dealerPricing = {
      ...(pricingSnap.data() as DealerPricing),
      productId: pricingSnap.id,
    };
  }

  return product;
}

// ---------------------------------------------------------------------------
// Secure Backend Order Placement + Razorpay Payment APIs + Order Listeners
// ---------------------------------------------------------------------------

export interface PlaceOrderResponse {
  order: Order;
  alreadyProcessed?: boolean;
}

export interface CreateRazorpayOrderResponse {
  razorpayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
  orderId: string;
  orderNumber: string;
  summary: {
    subtotal: number;
    taxAmount: number;
    shippingCharge: number;
    totalAmount: number;
  };
  prefill: {
    name?: string;
    email?: string;
    contact?: string;
  };
}

export interface VerifyRazorpayPaymentResponse {
  verified: boolean;
  order: Order;
  alreadyProcessed?: boolean;
}

async function postAuthorizedJson<TResponse>(
  path: string,
  body: Record<string, unknown>
): Promise<TResponse> {
  const adminUrl = process.env.EXPO_PUBLIC_ADMIN_API_URL?.replace(/\/$/, '');
  if (!adminUrl) {
    throw new Error(
      `EXPO_PUBLIC_ADMIN_API_URL is not configured. Secure checkout requires the backend API (${path}).`
    );
  }

  const { auth } = getFirebaseClients();
  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) {
    throw new Error('You must be signed in to complete checkout.');
  }

  const response = await fetch(`${adminUrl}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(body),
  });

  const payload = (await response.json()) as TResponse & { error?: string };
  if (!response.ok) {
    throw new Error(
      payload.error || `Request to ${path} failed with HTTP ${response.status}.`
    );
  }

  return payload;
}

/**
 * Places a Cash on Delivery order through `POST /api/orders`.
 * The server verifies the Firebase ID token, recalculates prices and stock,
 * prevents duplicate submissions via idempotencyKey, and persists the order.
 */
export async function placeOrder(params: {
  items: CartItem[];
  buyerRole: BuyerRole;
  paymentMethod: PaymentMethod;
  shippingAddress: ShippingAddress;
  notes?: string;
  idempotencyKey?: string;
}): Promise<PlaceOrderResponse> {
  if (params.items.length === 0) {
    throw new Error('Cannot place an order with an empty cart.');
  }

  const payload = await postAuthorizedJson<PlaceOrderResponse>('/api/orders', {
    items: params.items.map((item) => ({
      productId: item.product.productId,
      quantity: item.quantity,
    })),
    buyerRole: params.buyerRole,
    paymentMethod: params.paymentMethod,
    shippingAddress: params.shippingAddress,
    notes: params.notes,
    idempotencyKey: params.idempotencyKey,
  });

  if (!payload.order) {
    throw new Error('Order API did not return a valid order.');
  }

  return payload;
}

/**
 * Creates a server-validated Razorpay order via `POST /api/payments/create-order`
 * using Firestore product / wholesale pricing and inventory checks.
 */
export async function createRazorpayOrder(params: {
  items: CartItem[];
  shippingAddress: ShippingAddress;
  notes?: string;
  idempotencyKey?: string;
}): Promise<CreateRazorpayOrderResponse> {
  if (params.items.length === 0) {
    throw new Error('Cannot initialize Razorpay payment with an empty cart.');
  }

  return postAuthorizedJson<CreateRazorpayOrderResponse>(
    '/api/payments/create-order',
    {
      items: params.items.map((item) => ({
        productId: item.product.productId,
        quantity: item.quantity,
      })),
      shippingAddress: params.shippingAddress,
      notes: params.notes,
      idempotencyKey: params.idempotencyKey,
    }
  );
}

/**
 * Verifies Razorpay HMAC-SHA256 payment signature on the backend (`POST /api/payments/verify`)
 * and commits the confirmed/paid order into Firestore.
 */
export async function verifyRazorpayPayment(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<VerifyRazorpayPaymentResponse> {
  const payload = await postAuthorizedJson<VerifyRazorpayPaymentResponse>(
    '/api/payments/verify',
    {
      razorpayOrderId: params.razorpayOrderId,
      razorpayPaymentId: params.razorpayPaymentId,
      razorpaySignature: params.razorpaySignature,
    }
  );

  if (!payload.verified || !payload.order) {
    throw new Error('Payment signature verification did not return a verified order.');
  }

  return payload;
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  const { db } = getFirebaseClients();
  const q = query(
    collection(db, 'orders'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({
    ...(d.data() as Omit<Order, 'orderId'>),
    orderId: d.id,
  }));
}

export function subscribeUserOrders(
  uid: string,
  onData: (orders: Order[]) => void,
  onError?: (err: Error) => void
): () => void {
  const { db } = getFirebaseClients();
  const q = query(
    collection(db, 'orders'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc')
  );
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

export async function fetchOrderById(orderId: string): Promise<Order | null> {
  const { db } = getFirebaseClients();
  const snap = await getDoc(doc(db, 'orders', orderId));
  if (!snap.exists()) return null;
  return { ...(snap.data() as Omit<Order, 'orderId'>), orderId: snap.id };
}

export function subscribeOrderById(
  orderId: string,
  onData: (order: Order | null) => void,
  onError?: (err: Error) => void
): () => void {
  const { db } = getFirebaseClients();
  return onSnapshot(
    doc(db, 'orders', orderId),
    (snap) => {
      onData(
        snap.exists()
          ? { ...(snap.data() as Omit<Order, 'orderId'>), orderId: snap.id }
          : null
      );
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

// ---------------------------------------------------------------------------
// Service Requests (Creation + Real-Time Listener)
// ---------------------------------------------------------------------------

export async function createServiceRequest(params: {
  profile: UserProfile;
  productName: string;
  issueType: IssueType;
  description: string;
  preferredDate: string;
  preferredSlot: ServiceSlot;
  address: Address;
}): Promise<ServiceRequest> {
  const { db } = getFirebaseClients();
  const now = new Date().toISOString();
  const reqRef = doc(collection(db, 'serviceRequests'));
  const notifRef = doc(collection(db, 'notifications'));
  const ticketNumber = `SRV-${new Date().getFullYear()}-${Math.floor(
    10000 + Math.random() * 90000
  )}`;

  const payload: ServiceRequest = {
    requestId: reqRef.id,
    ticketNumber,
    userId: params.profile.uid,
    userName: params.profile.name,
    userEmail: params.profile.email,
    userPhone: params.profile.phone,
    productName: params.productName.trim(),
    issueType: params.issueType,
    description: params.description.trim(),
    preferredDate: params.preferredDate.trim(),
    preferredSlot: params.preferredSlot,
    address: params.address,
    status: 'requested',
    createdAt: now,
    updatedAt: now,
  };

  const batch = writeBatch(db);
  batch.set(reqRef, payload);
  batch.set(notifRef, {
    notificationId: notifRef.id,
    userId: params.profile.uid,
    title: `Service Ticket ${ticketNumber}`,
    message: `Your ${params.issueType.replace(/_/g, ' ')} request for ${params.productName.trim()} is scheduled for review.`,
    read: false,
    createdAt: now,
  });
  await batch.commit();

  return payload;
}

export function subscribeUserServiceRequests(
  uid: string,
  onData: (requests: ServiceRequest[]) => void,
  onError?: (err: Error) => void
): () => void {
  const { db } = getFirebaseClients();
  const q = query(
    collection(db, 'serviceRequests'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc')
  );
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

export async function cancelServiceRequest(requestId: string): Promise<void> {
  const { db } = getFirebaseClients();
  await updateDoc(doc(db, 'serviceRequests', requestId), {
    status: 'cancelled',
    updatedAt: new Date().toISOString(),
  });
}

// ---------------------------------------------------------------------------
// Notifications (Real-Time Listener)
// ---------------------------------------------------------------------------

export function subscribeUserNotifications(
  uid: string,
  onData: (items: AppNotification[]) => void,
  onError?: (err: Error) => void
): () => void {
  const { db } = getFirebaseClients();
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          ...(d.data() as Omit<AppNotification, 'notificationId'>),
          notificationId: d.id,
        }))
      );
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const { db } = getFirebaseClients();
  await updateDoc(doc(db, 'notifications', notificationId), {
    read: true,
  });
}

export async function markAllNotificationsRead(
  notificationIds: string[]
): Promise<void> {
  if (notificationIds.length === 0) return;
  const { db } = getFirebaseClients();
  const batch = writeBatch(db);
  notificationIds.forEach((id) => {
    batch.update(doc(db, 'notifications', id), { read: true });
  });
  await batch.commit();
}
