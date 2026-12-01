'use client';

import { useEffect, useState } from 'react';
import { AdminSession, subscribeAdminAuth } from '@/services/admin-auth.service';
import { isFirebaseConfigured } from '@/lib/firebase/client';

export function useAdminAuth() {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      return;
    }

    const unsubscribe = subscribeAdminAuth((nextSession, authError) => {
      setSession(nextSession);
      setError(authError ?? null);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  return {
    session,
    loading,
    error,
    isFirebaseConfigured,
  };
}
