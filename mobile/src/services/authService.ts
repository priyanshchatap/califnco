import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  arrayUnion,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getFirebaseClients, isFirebaseConfigured } from '@/services/firebase';
import {
  Address,
  DealerApplication,
  SavedAddress,
  UserProfile,
} from '@/types/domain';

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const { db } = getFirebaseClients();
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export function subscribeUserProfile(
  uid: string,
  onProfile: (profile: UserProfile | null) => void,
  onError?: (err: Error) => void
): () => void {
  const { db } = getFirebaseClients();
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      onProfile(snap.exists() ? (snap.data() as UserProfile) : null);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

/**
 * Authenticates via Firebase Auth and reads the authoritative user role from Firestore.
 * Never accepts or trusts a role supplied by the client login screen.
 */
export async function loginWithEmail(
  email: string,
  password: string
): Promise<UserProfile> {
  const { auth } = getFirebaseClients();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profile = await fetchUserProfile(cred.user.uid);

  if (!profile) {
    await signOut(auth);
    throw new Error('User profile document not found in Firestore.');
  }

  return profile;
}

export async function loginCustomer(
  email: string,
  password: string
): Promise<UserProfile> {
  const { auth } = getFirebaseClients();
  const profile = await loginWithEmail(email, password);

  if (profile.role !== 'customer') {
    await signOut(auth);
    throw new Error(
      profile.role === 'dealer'
        ? 'This account is registered as a Dealer. Please sign in through Dealer Login.'
        : 'Admin accounts must sign in using the Califnco Admin Web Console.'
    );
  }

  return profile;
}

export async function loginDealer(
  email: string,
  password: string
): Promise<UserProfile> {
  const { auth } = getFirebaseClients();
  const profile = await loginWithEmail(email, password);

  if (profile.role !== 'dealer') {
    await signOut(auth);
    throw new Error(
      'This account does not have Dealer role in Firestore. Apply for dealership or use Customer Login.'
    );
  }

  return profile;
}

export async function registerCustomer(params: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<UserProfile> {
  const { auth, db } = getFirebaseClients();
  const cred = await createUserWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password
  );
  await updateProfile(cred.user, { displayName: params.name.trim() });

  const now = new Date().toISOString();
  // Role is strictly fixed to 'customer' (users cannot self-assign admin or dealer)
  const profile: UserProfile = {
    uid: cred.user.uid,
    name: params.name.trim(),
    email: params.email.trim().toLowerCase(),
    phone: params.phone.trim(),
    role: 'customer',
    dealerStatus: null,
    fcmTokens: [],
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(doc(db, 'users', cred.user.uid), profile);
  return profile;
}

export async function registerDealer(params: {
  applicantName: string;
  email: string;
  phone: string;
  password: string;
  companyName: string;
  gstNumber: string;
  businessAddress: string;
  city: string;
  state: string;
  estimatedMonthlyVolume: number;
}): Promise<UserProfile> {
  const { auth, db } = getFirebaseClients();
  const cred = await createUserWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password
  );
  await updateProfile(cred.user, { displayName: params.applicantName.trim() });

  const now = new Date().toISOString();
  const uid = cred.user.uid;

  // New dealer accounts always start with dealerStatus: 'pending'
  const profile: UserProfile = {
    uid,
    name: params.applicantName.trim(),
    email: params.email.trim().toLowerCase(),
    phone: params.phone.trim(),
    role: 'dealer',
    dealerStatus: 'pending',
    companyName: params.companyName.trim(),
    gstNumber: params.gstNumber.trim().toUpperCase(),
    businessAddress: `${params.businessAddress.trim()}, ${params.city.trim()}, ${params.state.trim()}`,
    serviceArea: `${params.city.trim()}, ${params.state.trim()}`,
    fcmTokens: [],
    createdAt: now,
    updatedAt: now,
  };

  const application: Omit<DealerApplication, 'id'> = {
    userId: uid,
    applicantName: params.applicantName.trim(),
    email: params.email.trim().toLowerCase(),
    phone: params.phone.trim(),
    companyName: params.companyName.trim(),
    gstNumber: params.gstNumber.trim().toUpperCase(),
    businessAddress: params.businessAddress.trim(),
    city: params.city.trim(),
    state: params.state.trim(),
    estimatedMonthlyVolume: params.estimatedMonthlyVolume,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', uid), profile);
  batch.set(doc(db, 'dealerApplications', uid), application);
  await batch.commit();

  return profile;
}

export async function fetchDealerApplication(
  uid: string
): Promise<DealerApplication | null> {
  const { db } = getFirebaseClients();
  const snap = await getDoc(doc(db, 'dealerApplications', uid));
  if (!snap.exists()) return null;
  return { ...(snap.data() as Omit<DealerApplication, 'id'>), id: snap.id };
}

export async function updateUserProfile(
  uid: string,
  updates: {
    name?: string;
    phone?: string;
    address?: Address;
    savedAddresses?: SavedAddress[];
    businessAddress?: string;
    serviceArea?: string;
  }
): Promise<void> {
  const { db } = getFirebaseClients();
  await updateDoc(doc(db, 'users', uid), {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

export async function addSavedAddress(
  profile: UserProfile,
  newAddress: Omit<SavedAddress, 'id'>
): Promise<SavedAddress[]> {
  const existing = profile.savedAddresses ?? [];
  const created: SavedAddress = {
    ...newAddress,
    isDefault: Boolean(newAddress.isDefault),
    id: `addr-${Date.now()}`,
  };

  const nextList: SavedAddress[] = newAddress.isDefault
    ? [...existing.map((a) => ({ ...a, isDefault: false })), created]
    : [...existing, created];

  await updateUserProfile(profile.uid, {
    savedAddresses: nextList,
    address: {
      line1: created.line1,
      ...(created.line2 ? { line2: created.line2 } : {}),
      city: created.city,
      state: created.state,
      postalCode: created.postalCode,
    },
  });

  return nextList;
}

export async function removeSavedAddress(
  profile: UserProfile,
  addressId: string
): Promise<SavedAddress[]> {
  const nextList = (profile.savedAddresses ?? []).filter((a) => a.id !== addressId);
  await updateUserProfile(profile.uid, { savedAddresses: nextList });
  return nextList;
}

export async function saveUserFcmToken(uid: string, token: string): Promise<void> {
  const { db } = getFirebaseClients();
  await updateDoc(doc(db, 'users', uid), {
    fcmTokens: arrayUnion(token),
    updatedAt: new Date().toISOString(),
  });
}

export async function resetPassword(email: string): Promise<void> {
  const { auth } = getFirebaseClients();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logout(): Promise<void> {
  if (!isFirebaseConfigured) return;
  const { auth } = getFirebaseClients();
  await signOut(auth);
}

export function subscribeAuthState(
  callback: (user: User | null) => void
): () => void {
  if (!isFirebaseConfigured) {
    callback(null);
    return () => {};
  }
  const { auth } = getFirebaseClients();
  return onAuthStateChanged(auth, callback);
}
