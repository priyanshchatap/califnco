import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  markAllNotificationsRead,
  markNotificationRead,
  subscribeUserNotifications,
} from '@/services/firestoreService';
import { AppNotification } from '@/types/domain';

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  markRead: (notificationId: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

export const NotificationContext = createContext<NotificationContextValue | null>(
  null
);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { profile, isFirebaseConfigured } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !profile) {
      return;
    }

    const unsubscribe = subscribeUserNotifications(
      profile.uid,
      (items) => {
        setNotifications(items);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [isFirebaseConfigured, profile]);

  const activeNotifications = useMemo(
    () => (isFirebaseConfigured && profile ? notifications : []),
    [isFirebaseConfigured, profile, notifications]
  );
  const unreadCount = activeNotifications.filter((n) => !n.read).length;

  const markRead = useCallback(async (notificationId: string) => {
    await markNotificationRead(notificationId);
  }, []);

  const markAllRead = useCallback(async () => {
    const unreadIds = activeNotifications
      .filter((n) => !n.read)
      .map((n) => n.notificationId);
    await markAllNotificationsRead(unreadIds);
  }, [activeNotifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications: activeNotifications,
        unreadCount,
        loading,
        error,
        markRead,
        markAllRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
