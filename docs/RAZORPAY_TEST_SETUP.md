# Razorpay Test Mode Setup & Integration Guide

Califnco supports **Razorpay Test Mode** for both **Customer** retail checkout and **Approved Dealer** bulk wholesale checkout alongside **Cash on Delivery (COD)**.

## Security & Architecture Flow

1. **Mobile Checkout (`califnco/mobile`)** calls `POST /api/payments/create-order` with:
   - Firebase ID token (`Authorization: Bearer <idToken>`)
   - Cart line items (`productId`, `quantity`), shipping address, optional notes, and a client `idempotencyKey`
   - No client-supplied prices, totals, payment status, or user roles are trusted.
2. **Backend Order Creation (`califnco/admin/src/app/api/payments/create-order/route.ts`)**:
   - Verifies the Firebase ID token via Firebase Admin SDK (`verifyBearerToken`).
   - Resolves the buyer's authoritative role from Firestore `users/{uid}` (rejecting pending/rejected dealers and admin accounts).
   - Reads `products` (and `dealerPricing` for approved dealers), merges duplicate SKU entries, validates active status, stock, and dealer Minimum Order Quantity (`minimumOrderQuantity`).
   - Computes subtotal, 18% GST, shipping (`INR 0` for approved dealers or orders >= `INR 10,000`, otherwise `INR 250`), and grand total on the server.
   - Calls `https://api.razorpay.com/v1/orders` using server-only `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
   - Persists an unverified record in server-only `paymentIntents/{razorpayOrderId}` (locked in `automation/firestore.rules` with `allow read, write: if false`). Unpaid/abandoned Razorpay checkouts never enter `orders/` or appear in the Admin Panel.
3. **Native Checkout (`react-native-razorpay` in `mobile/src/services/razorpayCheckout.ts`)**:
   - Opens Razorpay Checkout using the server-returned `keyId` (`rzp_test_...`) and `razorpayOrderId`.
   - Handles **success**, **user cancellation** (`code === 0` / `code === 2` / `payment_cancelled`), and **payment failure** cleanly without clearing the cart on cancel/failure.
4. **Backend Signature Verification (`califnco/admin/src/app/api/payments/verify/route.ts`)**:
   - Receives `razorpayOrderId`, `razorpayPaymentId`, and `razorpaySignature`.
   - Computes HMAC-SHA256 of `<razorpayOrderId>|<razorpayPaymentId>` with `RAZORPAY_KEY_SECRET` and verifies it using `crypto.timingSafeEqual`.
   - Runs a Firestore transaction over `paymentIntents/{razorpayOrderId}` to prevent duplicate orders (idempotent if already verified with the same `razorpayPaymentId`), atomically deducts product stock, creates `orders/{orderId}` (`paymentStatus: "paid"`, `orderStatus: "confirmed"`, saving `razorpayOrderId` and `paymentReference`), and sends a user notification.
5. **Cash on Delivery (`POST /api/orders`)**:
   - Uses the same server-side role, pricing, MOQ, and stock validation inside a Firestore transaction, plus `codIdempotency` duplicate-order protection.

---

## 1. Configure Razorpay Test Keys (Backend Only)

In the Razorpay Dashboard, toggle **Test Mode** ON and generate a Test Key Pair under **Account & Settings -> API Keys**.

Set these variables in `califnco/admin/.env.local` (and in Vercel Project Settings -> Environment Variables):

```env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx
```

Never place `RAZORPAY_KEY_SECRET` inside `califnco/mobile/.env` or any `EXPO_PUBLIC_*` / `NEXT_PUBLIC_*` variable.

## 2. Configure Mobile App URL

In `califnco/mobile/.env`, point `EXPO_PUBLIC_ADMIN_API_URL` to your running Next.js Admin server (Vercel URL or local tunnel reachable by the Android device):

```env
EXPO_PUBLIC_ADMIN_API_URL=https://your-califnco-admin.vercel.app
```

## 3. Build an Expo Android Development Build

`react-native-razorpay` includes native Android/iOS checkout code and **cannot execute inside standard Expo Go**.

Run:

```bash
cd califnco/mobile
npm install
npx expo prebuild --platform android
npx expo run:android
```

Or build an Android development APK with EAS:

```bash
eas build --platform android --profile development
```

> If opened inside Expo Go or Web, `openRazorpayCheckout()` detects that `RNRazorpayCheckout` is not linked and displays a clean alert instead of crashing.

## 4. End-to-End Verification Checklist

1. **Deploy Updated Firestore Rules**: Ensure `califnco/automation/firestore.rules` (blocking client writes to `orders` and all access to `paymentIntents` / `codIdempotency`) is deployed to Firebase.
2. **Customer Razorpay Flow**: Add purifier -> Checkout -> select **Razorpay Online Payment** -> pay using Razorpay Test Card or `success@razorpay` UPI -> confirm order status `confirmed` and payment status `paid` in Customer Orders and Admin Panel.
3. **Cancel & Failure Handling**: Dismiss Razorpay modal or trigger failure with `failure@razorpay` -> confirm alert appears, cart items stay intact, and no unpaid order is created in Admin Panel.
4. **Dealer Wholesale Razorpay Flow**: Sign in as an Admin-approved Dealer -> verify wholesale price & MOQ -> pay via Razorpay -> verify server calculates total from `dealerPricing` and order appears as `dealer` in Admin Panel.
5. **Cash on Delivery Flow**: Place an order with **Cash on Delivery** -> confirm `orders/` record has `paymentMethod: "cod"` and `paymentStatus: "pending"`.
