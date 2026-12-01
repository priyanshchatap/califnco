import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { PriceDisplay } from '@/components/PriceDisplay';
import { ScreenContainer } from '@/components/ScreenContainer';
import {
  EmptyView,
  ErrorView,
  FirebaseConfigBanner,
  LoadingView,
} from '@/components/StateViews';
import { StatusPill } from '@/components/StatusPill';
import { BrandColors, Radii, formatCurrency, formatDateTime } from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';
import { useFirestoreSubscription } from '@/hooks/useFirestoreSubscription';
import { subscribeUserOrders } from '@/services/firestoreService';
import { BuyerRole, Order } from '@/types/domain';

type OrderTab = 'all' | 'active' | 'delivered' | 'cancelled';

export function OrderListView({ buyerRole }: { buyerRole?: BuyerRole }) {
  const router = useRouter();
  const { profile, isFirebaseConfigured } = useAuth();
  const [tab, setTab] = useState<OrderTab>('all');

  const canQuery = Boolean(isFirebaseConfigured && profile);

  const subscribeOrders = useCallback(
    (onData: (orders: Order[]) => void, onError: (err: Error) => void) =>
      subscribeUserOrders(profile?.uid || '', onData, onError),
    [profile?.uid]
  );

  const { data: liveOrders, loading, error, retry } = useFirestoreSubscription(
    subscribeOrders,
    canQuery
  );

  const orders = (liveOrders ?? []).filter((order) => {
    if (buyerRole && order.buyerRole !== buyerRole) return false;
    if (tab === 'delivered') return order.orderStatus === 'delivered';
    if (tab === 'cancelled') return order.orderStatus === 'cancelled';
    if (tab === 'active') {
      return (
        order.orderStatus !== 'delivered' && order.orderStatus !== 'cancelled'
      );
    }
    return true;
  });

  const isDealer = buyerRole === 'dealer';

  return (
    <ScreenContainer>
      <AppHeader
        title={isDealer ? 'Wholesale Orders' : 'Order History'}
        subtitle={
          isDealer ? 'Live dealer dispatches' : 'Live order & payment tracking'
        }
        isWholesale={isDealer}
        cartTarget={isDealer ? '/(dealer)/bulk-cart' : '/(customer)/cart'}
      />

      {!isFirebaseConfigured ? (
        <View style={styles.pad}>
          <FirebaseConfigBanner />
        </View>
      ) : null}

      {!profile ? (
        <EmptyView
          icon="lock-closed-outline"
          title="Sign in to view your orders"
          description="Order history is securely scoped to your authenticated Firebase account."
          actionLabel="Sign In"
          onAction={() => router.push('/(auth)/login')}
        />
      ) : (
        <>
          <View style={styles.tabsRow}>
            {(['all', 'active', 'delivered', 'cancelled'] as const).map((item) => (
              <Pressable
                key={item}
                onPress={() => setTab(item)}
                style={[styles.tabPill, tab === item ? styles.tabPillActive : null]}
              >
                <Text
                  style={[styles.tabText, tab === item ? styles.tabTextActive : null]}
                >
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>

          {loading ? <LoadingView message="Listening for order updates..." /> : null}
          {error ? <ErrorView message={error} onRetry={retry} /> : null}

          {!loading && !error && orders.length === 0 ? (
            <EmptyView
              icon="receipt-outline"
              title="No orders found"
              description={
                isDealer
                  ? 'Wholesale bulk orders you place will appear here.'
                  : 'Orders you place for Califnco water purifiers will appear here.'
              }
              actionLabel="Shop Purifiers"
              onAction={() =>
                router.push(isDealer ? '/(dealer)' : '/(customer)/products')
              }
            />
          ) : null}

          {!loading && !error && orders.length > 0 ? (
            <FlatList
              data={orders}
              keyExtractor={(item) => item.orderId}
              contentContainerStyle={styles.list}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => router.push(`/order/${item.orderId}`)}
                  style={styles.card}
                >
                  <View style={styles.header}>
                    <Text style={styles.orderNum}>{item.orderNumber}</Text>
                    <StatusPill status={item.orderStatus} />
                  </View>
                  <Text style={styles.date}>{formatDateTime(item.createdAt)}</Text>
                  <View style={styles.itemsBreakdown}>
                    {item.items.map((line) => (
                      <Text key={line.productId} style={styles.itemsText} numberOfLines={1}>
                        {line.quantity}× {line.name} ({line.sku}) @{' '}
                        {formatCurrency(line.unitPrice)}
                      </Text>
                    ))}
                  </View>
                  <View style={styles.footer}>
                    <StatusPill
                      status={item.paymentStatus}
                      label={`Pay: ${item.paymentStatus}`}
                    />
                    <PriceDisplay price={item.totalAmount} size="sm" />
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
  pad: { paddingHorizontal: 16 },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: BrandColors.surface,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  tabPillActive: {
    backgroundColor: BrandColors.navy,
    borderColor: BrandColors.navy,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: BrandColors.inkMuted,
    textTransform: 'capitalize',
  },
  tabTextActive: { color: '#FFFFFF' },
  list: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 14,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  orderNum: { fontSize: 14, fontWeight: '800', color: BrandColors.navy },
  date: { fontSize: 12, color: BrandColors.inkSubtle, marginTop: 4 },
  itemsBreakdown: { marginTop: 8, gap: 2 },
  itemsText: { fontSize: 12, color: BrandColors.inkMuted, lineHeight: 17 },
  footer: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: BrandColors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
