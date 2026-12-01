# Califnco System Architecture & Firestore Schema

## 1. High-Level Architecture

Both the **Expo React Native Android app** (`mobile/`) and the **Next.js Admin Web Console** (`admin/`) connect to the exact same Firebase project:

- **Firebase Authentication**: Email/password authentication with AsyncStorage persistence on Android/iOS. Authoritative user roles (`customer`, `dealer`, `admin`) and `dealerStatus` (`pending`, `approved`, `rejected`) are read from Cloud Firestore `users/{uid}`, never trusted from client login UIs.
- **Cloud Firestore**: Six primary collections (`users`, `products`, `dealerPricing`, `orders`, `serviceRequests`, `notifications`) plus `dealerApplications` for GST onboarding review.
- **Separated Wholesale Pricing**: `dealerPricing/{productId}` is stored in its own collection and restricted by `automation/firestore.rules` so only `approved` dealers and `admin` can read wholesale prices and MOQs.
- **Firebase Cloud Messaging (FCM)**: Android acquires a native FCM token via `expo-notifications` (`getDevicePushTokenAsync()`) and saves it to `users/{uid}.fcmTokens`. Admin status updates dispatch FCM notifications via `/api/notifications/send` and write records into `notifications/`.

## 2. Mobile App Modular Structure (`mobile/src/`)

- `services/firebase.ts` — Firebase App, Auth (AsyncStorage persistence), and Firestore initialization.
- `services/authService.ts` — Customer/dealer registration (`role: 'customer'` or `role: 'dealer', dealerStatus: 'pending'`), authoritative Firestore-backed login, logout, password reset, profile updates, and FCM token storage.
- `services/firestoreService.ts` — Product queries, approved-dealer `dealerPricing` merges, atomic `runTransaction` order placement, service request creation/cancellation, and real-time `notifications` subscription.
- `services/notifications.service.ts` — Android notification channel & FCM token acquisition.
- `contexts/` & `hooks/` — `AuthContext`, `NotificationContext`, `CartContext`, `useAuth`, `useNotifications`, `useCart`, `useAsyncQuery`.
- `screens/` & `app/` — Expo Router routes and screens across `(auth)`, `(customer)`, `(dealer)`, `product/[id]`, `order/[id]`, `checkout`, and `notifications`.

## 3. Firestore Collections

- **`users/{uid}`**: `{ uid, name, email, phone, role, dealerStatus, companyName?, gstNumber?, businessAddress?, serviceArea?, address?, fcmTokens[], createdAt, updatedAt }`
- **`dealerApplications/{uid}`**: `{ userId, applicantName, email, phone, companyName, gstNumber, businessAddress, city, state, estimatedMonthlyVolume, status, reviewNotes?, reviewedBy?, reviewedAt?, createdAt, updatedAt }`
- **`products/{productId}`**: `{ productId, name, sku, category, description, customerPrice, mrpPrice?, stock, imageUrl, specifications, active, featured?, createdAt, updatedAt? }`
- **`dealerPricing/{productId}`**: `{ productId, dealerPrice, minimumOrderQuantity, updatedAt? }`
- **`orders/{orderId}`**: `{ orderId, orderNumber, userId, buyerRole, items[], subtotal, taxAmount?, shippingCharge, totalAmount, paymentMethod, paymentStatus, paymentReference?, razorpayOrderId?, orderStatus, shippingAddress, notes?, statusHistory[], createdAt, updatedAt? }`
- **`serviceRequests/{requestId}`**: `{ requestId, ticketNumber?, userId, productName, issueType, description, preferredDate, preferredSlot?, address, status, assignedTechnician?, adminNotes?, createdAt, updatedAt? }`
- **`notifications/{notificationId}`**: `{ notificationId, userId, title, message, read, createdAt }`
