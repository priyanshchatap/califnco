import { initFirebaseAdmin } from './firebase-admin-init.mjs';

async function main() {
  const apiKey = process.env.FIREBASE_WEB_API_KEY || process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) {
    throw new Error(
      'Set FIREBASE_WEB_API_KEY (or EXPO_PUBLIC_FIREBASE_API_KEY) and Firebase Admin env vars to run live auth verification.'
    );
  }

  const { auth, db } = initFirebaseAdmin();
  const suffix = Date.now();
  const customerEmail = `test.customer.${suffix}@califnco-verify.local`;
  const dealerEmail = `test.dealer.${suffix}@califnco-verify.local`;
  const password = `Califnco#${suffix}`;

  try {
    // 1. Sign up customer via Identity Toolkit REST API
    const signUpCustomerRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: customerEmail, password, returnSecureToken: true }),
      }
    );
    const customerAuth = await signUpCustomerRes.json();
    if (!signUpCustomerRes.ok) {
      throw new Error(`Customer signup failed: ${JSON.stringify(customerAuth)}`);
    }

    const now = new Date().toISOString();
    await db.collection('users').doc(customerAuth.localId).set({
      uid: customerAuth.localId,
      name: 'Test Customer',
      email: customerEmail,
      phone: '+91 90000 00001',
      role: 'customer',
      dealerStatus: null,
      createdAt: now,
      updatedAt: now,
    });

    // 2. Verify login via Identity Toolkit
    const signInRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: customerEmail, password, returnSecureToken: true }),
      }
    );
    if (!signInRes.ok) {
      throw new Error(`Customer login failed: ${await signInRes.text()}`);
    }

    // 3. Create pending dealer account
    const dealerUser = await auth.createUser({ email: dealerEmail, password, displayName: 'Test Dealer' });
    await db.collection('users').doc(dealerUser.uid).set({
      uid: dealerUser.uid,
      name: 'Test Dealer',
      email: dealerEmail,
      phone: '+91 90000 00002',
      role: 'dealer',
      dealerStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    });

    console.log('Verified Firebase Auth customer signup/login and pending dealer creation.');

    // Cleanup test accounts
    await auth.deleteUsers([customerAuth.localId, dealerUser.uid]);
    await db.collection('users').doc(customerAuth.localId).delete();
    await db.collection('users').doc(dealerUser.uid).delete();
  } catch (err) {
    console.error('Firebase verification failed:', err);
    process.exit(1);
  }
}

main();
