import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { getFirebaseClient, isFirebaseConfigured } from '@/lib/firebase/client';
import { UserProfile } from '@/types/domain';

export interface AdminSession {
  user: User;
  profile: UserProfile;
}

export async function signInAdmin(email: string, password: string): Promise<AdminSession> {
  const { auth, db } = getFirebaseClient();
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profileSnap = await getDoc(doc(db, 'users', credential.user.uid));

  if (!profileSnap.exists()) {
    await signOut(auth);
    throw new Error('Admin profile document does not exist in Firestore.');
  }

  const profile = profileSnap.data() as UserProfile;
  if (profile.role !== 'admin') {
    await signOut(auth);
    throw new Error('Access denied. This account does not have admin privileges.');
  }

  return { user: credential.user, profile };
}

export async function signOutAdmin(): Promise<void> {
  if (!isFirebaseConfigured) return;
  const { auth } = getFirebaseClient();
  await signOut(auth);
}

export function subscribeAdminAuth(
  onSession: (session: AdminSession | null, error?: string) => void
): () => void {
  if (!isFirebaseConfigured) {
    onSession(null);
    return () => {};
  }

  const { auth, db } = getFirebaseClient();
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      onSession(null);
      return;
    }

    try {
      const profileSnap = await getDoc(doc(db, 'users', user.uid));
      if (!profileSnap.exists()) {
        await signOut(auth);
        onSession(null, 'Account profile not found.');
        return;
      }

      const profile = profileSnap.data() as UserProfile;
      if (profile.role !== 'admin') {
        await signOut(auth);
        onSession(null, 'Unauthorized: Admin role required.');
        return;
      }

      onSession({ user, profile });
    } catch (err) {
      onSession(null, err instanceof Error ? err.message : 'Failed to verify admin session.');
    }
  });
}
