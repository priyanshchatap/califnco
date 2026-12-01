import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenContainer } from '@/components/ScreenContainer';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { BrandColors, Radii, formatDateTime } from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { AppNotification } from '@/types/domain';

export function NotificationsScreen() {
  const router = useRouter();
  const { profile } = useAuth();
  const { notifications, unreadCount, loading, error, markRead, markAllRead } =
    useNotifications();

  const handleOpen = async (item: AppNotification) => {
    if (!item.read) {
      await markRead(item.notificationId);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <AppHeader
        title="Notifications"
        subtitle={
          unreadCount > 0 ? `${unreadCount} unread update(s)` : 'All caught up'
        }
        showBack
        showActions={false}
      />

      {!profile ? (
        <EmptyView
          icon="lock-closed-outline"
          title="Sign in to view notifications"
          description="Order status alerts and service technician updates are stored in Cloud Firestore for your account."
          actionLabel="Sign In"
          onAction={() => router.push('/(auth)/login')}
        />
      ) : (
        <>
          {notifications.length > 0 && unreadCount > 0 ? (
            <View style={styles.topAction}>
              <PrimaryButton
                title="Mark All as Read"
                variant="soft"
                onPress={() => void markAllRead()}
                style={{ minHeight: 38 }}
              />
            </View>
          ) : null}

          {loading ? <LoadingView message="Loading notifications..." /> : null}
          {error ? <ErrorView message={error} /> : null}

          {!loading && !error && notifications.length === 0 ? (
            <EmptyView
              icon="notifications-off-outline"
              title="No notifications yet"
              description="Order status updates, dealer approvals, and service technician assignments will appear here."
            />
          ) : null}

          {!loading && !error && notifications.length > 0 ? (
            <FlatList
              data={notifications}
              keyExtractor={(item) => item.notificationId}
              contentContainerStyle={styles.list}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => void handleOpen(item)}
                  style={[styles.card, !item.read ? styles.unreadCard : null]}
                >
                  <View style={styles.iconBox}>
                    <Ionicons
                      name="notifications-outline"
                      size={20}
                      color={BrandColors.navy}
                    />
                  </View>
                  <View style={styles.body}>
                    <View style={styles.titleRow}>
                      <Text style={styles.title}>{item.title}</Text>
                      {!item.read ? <View style={styles.dot} /> : null}
                    </View>
                    <Text style={styles.message}>{item.message}</Text>
                    <Text style={styles.time}>
                      {formatDateTime(item.createdAt)}
                    </Text>
                  </View>
                </Pressable>
              )}
            />
          ) : null}
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topAction: { paddingHorizontal: 16, paddingBottom: 8 },
  list: { padding: 16, paddingBottom: 32 },
  card: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 14,
    marginBottom: 10,
  },
  unreadCard: {
    backgroundColor: BrandColors.skySurface,
    borderColor: '#BFDBFE',
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: BrandColors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { flex: 1, fontSize: 14, fontWeight: '800', color: BrandColors.navy },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: BrandColors.accent },
  message: { fontSize: 12, color: BrandColors.inkMuted, marginTop: 4, lineHeight: 18 },
  time: { fontSize: 11, color: BrandColors.inkSubtle, marginTop: 6 },
});
