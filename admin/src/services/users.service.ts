import { collection, onSnapshot } from 'firebase/firestore';
import { getFirebaseClient } from '@/lib/firebase/client';
import { UserProfile } from '@/types/domain';

export function subscribeUsers(
  onData: (users: UserProfile[]) => void,
  onError?: (err: Error) => void
): () => void {
  const { db } = getFirebaseClient();
  return onSnapshot(
    collection(db, 'users'),
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as UserProfile));
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}
