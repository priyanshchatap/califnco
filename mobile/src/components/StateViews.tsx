import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BrandColors, Radii } from '@/constants/branding';

export function LoadingView({ message = 'Loading...' }: { message?: string }) {
  return (
    <View style={styles.center}>
      <View style={styles.loaderRing}>
        <ActivityIndicator size="large" color={BrandColors.navy} />
      </View>
      <Text style={styles.mutedText}>{message}</Text>
    </View>
  );
}

export function ErrorView({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.center}>
      <View style={[styles.iconCircle, { backgroundColor: BrandColors.dangerSoft }]}>
        <Ionicons name="alert-circle" size={28} color={BrandColors.danger} />
      </View>
      <Text style={styles.title}>Unable to load</Text>
      <Text style={styles.subtitle}>{message}</Text>
      {onRetry ? (
        <Pressable style={styles.retryBtn} onPress={onRetry}>
          <Ionicons name="refresh" size={16} color="#FFFFFF" />
          <Text style={styles.retryText}>Try Again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyView({
  icon = 'cube-outline',
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.center}>
      <View style={[styles.iconCircle, { backgroundColor: BrandColors.skySurface }]}>
        <Ionicons name={icon} size={28} color={BrandColors.navy} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{description}</Text>
      {actionLabel && onAction ? (
        <Pressable style={styles.retryBtn} onPress={onAction}>
          <Text style={styles.retryText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function FirebaseConfigBanner() {
  return (
    <View style={styles.banner}>
      <Ionicons name="warning" size={20} color={BrandColors.warning} />
      <View style={styles.bannerBody}>
        <Text style={styles.bannerTitle}>Firebase configuration required</Text>
        <Text style={styles.bannerText}>
          Set EXPO_PUBLIC_FIREBASE_* variables in mobile/.env before authenticating or querying Cloud Firestore.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loaderRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: BrandColors.skySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: BrandColors.navy,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: BrandColors.inkSubtle,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  mutedText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
    color: BrandColors.inkSubtle,
  },
  retryBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: BrandColors.navy,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: Radii.md,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: BrandColors.skySurface,
    borderColor: '#BFDBFE',
    borderWidth: 1,
    borderRadius: Radii.md,
    padding: 12,
    marginBottom: 14,
  },
  bannerBody: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: BrandColors.navy,
  },
  bannerText: {
    fontSize: 12,
    color: BrandColors.inkMuted,
    marginTop: 2,
    lineHeight: 17,
  },
});
