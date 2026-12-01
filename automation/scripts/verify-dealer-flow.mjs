import { initFirebaseAdmin } from './firebase-admin-init.mjs';

async function main() {
  const apiKey = process.env.FIREBASE_WEB_API_KEY || process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  const adminApiUrl = (process.env.ADMIN_API_URL || process.env.EXPO_PUBLIC_ADMIN_API_URL || '').replace(/\/$/, '');

  if (!apiKey || !adminApiUrl) {
    throw new Error(
      'Set FIREBASE_WEB_API_KEY (or EXPO_PUBLIC_FIREBASE_API_KEY), ADMIN_API_URL, and Firebase Admin credentials to run the 7-step Dealer flow verification.'
    );
  }

  const { auth, db } = initFirebaseAdmin();
  const suffix = Date.now();
  const dealerEmail = `test.dealer.${suffix}@califnco-verify.local`;
  const password = `Dealer#${suffix}`;
  let dealerUid = '';
  let createdOrderId = '';

  try {
    // 1. Register Dealer
    const signUpRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: dealerEmail, password, returnSecureToken: true }),
      }
    );
    const signUpJson = await signUpRes.json();
    if (!signUpRes.ok) {
      throw new Error(`Dealer signup failed: ${JSON.stringify(signUpJson)}`);
    }
    dealerUid = signUpJson.localId;

    const now = new Date().toISOString();
    await db.collection('users').doc(dealerUid).set({
      uid: dealerUid,
      name: 'Test Dealer',
      email: dealerEmail,
      phone: '+91 98765 00000',
      role: 'dealer',
      dealerStatus: 'pending',
      companyName: 'Test Aqua Distributors',
      gstNumber: '27AABCU9603R1ZM',
      createdAt: now,
      updatedAt: now,
    });
    await db.collection('dealerApplications').doc(dealerUid).set({
      userId: dealerUid,
      applicantName: 'Test Dealer',
      email: dealerEmail,
      phone: '+91 98765 00000',
      companyName: 'Test Aqua Distributors',
      gstNumber: '27AABCU9603R1ZM',
      businessAddress: 'Industrial Estate Phase 2',
      city: 'Pune',
      state: 'MH',
      estimatedMonthlyVolume: 20,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    });

    // 2. Confirm pending status
    const pendingUser = (await db.collection('users').doc(dealerUid).get()).data();
    if (pendingUser?.dealerStatus !== 'pending') {
      throw new Error('Expected new dealer account to have pending status.');
    }
    console.log('1-2. Registered dealer with pending status.');

    // 3. Approve Dealer (Admin action)
    await db.collection('dealerApplications').doc(dealerUid).update({
      status: 'approved',
      reviewedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    await db.collection('users').doc(dealerUid).update({
      dealerStatus: 'approved',
      updatedAt: new Date().toISOString(),
    });
    console.log('3. Approved dealer in Firestore.');

    // 4. Login as Dealer
    const loginRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: dealerEmail, password, returnSecureToken: true }),
      }
    );
    const loginJson = await loginRes.json();
    if (!loginRes.ok || !loginJson.idToken) {
      throw new Error(`Dealer login failed: ${JSON.stringify(loginJson)}`);
    }
    console.log('4. Logged in as approved dealer.');

    // 5. Verify wholesale pricing from dealerPricing collection
    const pricingSnap = await db.collection('dealerPricing').limit(1).get();
    if (pricingSnap.empty) {
      throw new Error('No dealerPricing records found. Run npm run seed:products first.');
    }
    const pricing = pricingSnap.docs[0].data();
    const productSnap = await db.collection('products').doc(pricing.productId).get();
    const product = productSnap.data();
    if (!product || pricing.dealerPrice >= product.customerPrice) {
      throw new Error('Expected wholesale dealerPrice to be lower than customerPrice.');
    }
    console.log(`5. Verified wholesale pricing for ${product.sku}: ₹${pricing.dealerPrice} (MOQ ${pricing.minimumOrderQuantity}).`);

    // 6. Place bulk order via secure Admin API
    const orderRes = await fetch(`${adminApiUrl}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${loginJson.idToken}`,
      },
      body: JSON.stringify({
        items: [{ productId: pricing.productId, quantity: pricing.minimumOrderQuantity }],
        buyerRole: 'dealer',
        paymentMethod: 'cod',
        shippingAddress: {
          fullName: 'Test Dealer',
          phone: '+91 98765 00000',
          line1: 'Industrial Estate Phase 2',
          city: 'Pune',
          state: 'MH',
          postalCode: '411001',
        },
      }),
    });
    const orderJson = await orderRes.json();
    if (!orderRes.ok || !orderJson.order?.orderId) {
      throw new Error(`Bulk order placement failed: ${JSON.stringify(orderJson)}`);
    }
    createdOrderId = orderJson.order.orderId;
    console.log(`6. Placed bulk order ${orderJson.order.orderNumber}.`);

    // 7. Confirm Dealer order appears in orders collection for Admin Panel
    const storedOrderSnap = await db.collection('orders').doc(createdOrderId).get();
    const storedOrder = storedOrderSnap.data();
    if (!storedOrder || storedOrder.buyerRole !== 'dealer') {
      throw new Error('Dealer order not found with buyerRole=dealer in Firestore.');
    }
    console.log('7. Confirmed dealer order in Firestore orders collection.');
  } finally {
    if (createdOrderId) {
      await db.collection('orders').doc(createdOrderId).delete().catch(() => {});
    }
    if (dealerUid) {
      await auth.deleteUser(dealerUid).catch(() => {});
      await db.collection('users').doc(dealerUid).delete().catch(() => {});
      await db.collection('dealerApplications').doc(dealerUid).delete().catch(() => {});
    }
  }
}

main().catch((err) => {
  console.error('Dealer flow verification failed:', err);
  process.exit(1);
});
