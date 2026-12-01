import React, { createContext, useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  fetchUserProfile,
  logout,
  subscribeAuthState,
  subscribeUserProfile,
} from '@/services/authService';
import { isFirebaseConfigured } from '@/services/firebase';
import {
  PushRegistrationResult,
  registerForFcmNotifications,
} from '@/services/notifications.service';
import { UserProfile } from '@/types/domain';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  isFirebaseConfigured: boolean;
  pushStatus: PushRegistrationResult | null;
  refreshProfile: () => Promise<void>;
  setProfileDirect: (profile: UserProfile | null) => void;
  signOut: () => Promise<void>;
  registerPush: () => Promise<PushRegistrationResult>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [pushStatus, setPushStatus] = useState<PushRegistrationResult | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      return;
    }

    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = subscribeAuthState((user) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setPushStatus(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      void registerForFcmNotifications(user.uid).then(setPushStatus);

      unsubscribeProfile = subscribeUserProfile(
        user.uid,
        (nextProfile) => {
          setProfile(nextProfile);
          setError(null);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      );
    });

    return () => {
      if (unsubscribeProfile) unsubscribeProfile();
      unsubscribeAuth();
    };
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!firebaseUser) return;
    const nextProfile = await fetchUserProfile(firebaseUser.uid);
    setProfile(nextProfile);
  }, [firebaseUser]);

  const registerPush = useCallback(async (): Promise<PushRegistrationResult> => {
    if (!firebaseUser) {
      return { registered: false, reason: 'Sign in first to enable notifications.' };
    }
    const result = await registerForFcmNotifications(firebaseUser.uid);
    setPushStatus(result);
    return result;
  }, [firebaseUser]);

  const signOut = useCallback(async () => {
    await logout();
    setProfile(null);
    setFirebaseUser(null);
    setPushStatus(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        error,
        isFirebaseConfigured,
        pushStatus,
        refreshProfile,
        setProfileDirect: setProfile,
        signOut,
        registerPush,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
