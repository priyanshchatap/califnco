import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BrandColors, Radii } from '@/constants/branding';
import { useCart } from '@/hooks/useCart';
import { useNotifications } from '@/hooks/useNotifications';

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  showBrand = false,
  showActions = true,
  cartTarget = '/(customer)/cart',
  isWholesale = false,
}: {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  showBrand?: boolean;
  showActions?: boolean;
  cartTarget?: '/(customer)/cart' | '/(dealer)/bulk-cart';
  isWholesale?: boolean;
}) {
  const router = useRouter();
  const { customerCount, dealerCount } = useCart();
  const { unreadCount } = useNotifications();
  const cartBadge = isWholesale ? dealerCount : customerCount;

  return (
    <View style={styles.header}>
      <View style={styles.left}>
        {showBack ? (
          <Pressable
            onPress={() => router.back()}
            style={styles.iconBtn}
            hitSlop={8}
          >
            <Ionicons name="arrow-back" size={20} color={BrandColors.navy} />
          </Pressable>
        ) : showBrand ? (
          <View style={styles.brandMark}>
            <Ionicons name="water" size={20} color="#FFFFFF" />
          </View>
        ) : null}

        <View style={styles.titleWrap}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {showActions ? (
        <View style={styles.actions}>
          <Pressable
            onPress={() => router.push('/notifications')}
            style={styles.iconBtn}
            hitSlop={6}
          >
            <Ionicons
              name="notifications-outline"
              size={20}
              color={BrandColors.navy}
            />
            {unreadCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            ) : null}
          </Pressable>

          <Pressable
            onPress={() => router.push(cartTarget)}
            style={styles.iconBtn}
            hitSlop={6}
          >
            <Ionicons name="cart-outline" size={20} color={BrandColors.navy} />
            {cartBadge > 0 ? (
              <View style={[styles.badge, { backgroundColor: BrandColors.accent }]}>
                <Text style={styles.badgeText}>
                  {cartBadge > 99 ? '99+' : cartBadge}
                </Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: BrandColors.background,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingRight: 8,
  },
  brandMark: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: BrandColors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: { flex: 1 },
  title: { fontSize: 19, fontWeight: '800', color: BrandColors.navy },
  subtitle: { fontSize: 12, color: BrandColors.inkSubtle, marginTop: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: BrandColors.surface,
    borderWidth: 1,
    borderColor: BrandColors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: BrandColors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
});
