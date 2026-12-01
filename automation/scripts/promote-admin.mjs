import { initFirebaseAdmin } from './firebase-admin-init.mjs';

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error('Usage: node scripts/promote-admin.mjs <user-email>');
    process.exit(1);
  }

  const { auth, db } = initFirebaseAdmin();
  const userRecord = await auth.getUserByEmail(email);

  await auth.setCustomUserClaims(userRecord.uid, {
    ...(userRecord.customClaims || {}),
    admin: true,
    role: 'admin',
  });

  const now = new Date().toISOString();
  await db
    .collection('users')
    .doc(userRecord.uid)
    .set(
      {
        uid: userRecord.uid,
        name: userRecord.displayName || 'Califnco Admin',
        email: userRecord.email ?? email,
        phone: userRecord.phoneNumber || '',
        role: 'admin',
        dealerStatus: null,
        createdAt: now,
        updatedAt: now,
      },
      { merge: true }
    );

  console.log(`Promoted ${email} (uid: ${userRecord.uid}) to admin.`);
}

main().catch((err) => {
  console.error('Failed to promote admin:', err);
  process.exit(1);
});
