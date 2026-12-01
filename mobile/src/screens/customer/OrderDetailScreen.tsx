import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { ScreenContainer } from '@/components/ScreenContainer';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { StatusPill } from '@/components/StatusPill';
import {
  BrandColors,
  Radii,
  formatCurrency,
  formatDateTime,
} from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';
import { useFirestoreSubscription } from '@/hooks/useFirestoreSubscription';
import { subscribeOrderById } from '@/services/firestoreService';
import { Order } from '@/types/domain';

export function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { profile, isFirebaseConfigured } = useAuth();

  const canQuery = Boolean(id && isFirebaseConfigured && profile);

  const subscribeOrder = useCallback(
    (onData: (order: Order | null) => void, onError: (err: Error) => void) =>
      subscribeOrderById(id || '', onData, onError),
    [id]
  );

  const { data: order, loading, error, retry } = useFirestoreSubscription(
    subscribeOrder,
    canQuery
  );

  if (loading) {
    return (
      <ScreenContainer edges={['top', 'bottom']}>
        <AppHeader title="Order Details" showBack showActions={false} />
        <LoadingView message="Listening for order details..." />
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer edges={['top', 'bottom']}>
        <AppHeader title="Order Details" showBack showActions={false} />
        <ErrorView message={error} onRetry={retry} />
      </ScreenContainer>
    );
  }

  if (!order) {
    return (
      <ScreenContainer edges={['top', 'bottom']}>
        <AppHeader title="Order Details" showBack showActions={false} />
        <EmptyView
          title="Order not found"
          description="Unable to locate this order record."
          actionLabel="Go Back"
          onAction={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <AppHeader
        title="Order Details"
        subtitle={order.orderNumber}
        showBack
        showActions={false}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.orderNumber}>{order.orderNumber}</Text>
            <StatusPill status={order.orderStatus} />
          </View>
          <Text style={styles.meta}>Placed {formatDateTime(order.createdAt)}</Text>
          <View style={styles.badges}>
            <StatusPill
              status={order.buyerRole}
              label={order.buyerRole === 'dealer' ? 'Dealer Bulk' : 'Retail'}
            />
            <StatusPill
              status={order.paymentStatus}
              label={`Payment: ${order.paymentStatus}`}
            />
          </View>
          {order.paymentReference ? (
            <Text style={styles.ref}>Ref / UTR: {order.paymentReference}</Text>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Items</Text>
          {order.items.map((item) => (
            <View key={item.productId} style={styles.itemRow}>
              <View style={styles.itemLeft}>
                <Text style={styles.itemName}>
                  {item.quantity} × {item.name}
                </Text>
                <Text style={styles.itemMeta}>
                  {item.sku} · {formatCurrency(item.unitPrice)} each
                </Text>
              </View>
              <Text style={styles.itemPrice}>{formatCurrency(item.subtotal)}</Text>
            </View>
          ))}
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <Text style={styles.meta}>Subtotal</Text>
            <Text style={styles.metaVal}>{formatCurrency(order.subtotal)}</Text>
          </View>
          {order.taxAmount ? (
            <View style={styles.rowBetween}>
              <Text style={styles.meta}>GST (18%)</Text>
              <Text style={styles.metaVal}>{formatCurrency(order.taxAmount)}</Text>
            </View>
          ) : null}
          <View style={styles.rowBetween}>
            <Text style={styles.meta}>Shipping</Text>
            <Text style={styles.metaVal}>
              {order.shippingCharge === 0
                ? 'Free'
                : formatCurrency(order.shippingCharge)}
            </Text>
          </View>
          <View style={[styles.rowBetween, { marginTop: 8 }]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalVal}>{formatCurrency(order.totalAmount)}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Delivery Address</Text>
          <Text style={styles.addrText}>{order.shippingAddress.fullName}</Text>
          <Text style={styles.addrText}>{order.shippingAddress.phone}</Text>
          <Text style={styles.addrText}>
            {order.shippingAddress.line1}, {order.shippingAddress.city},{' '}
            {order.shippingAddress.state} {order.shippingAddress.postalCode}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Live Status Timeline</Text>
          {order.statusHistory.map((ev, idx) => (
            <View key={`${ev.status}-${idx}`} style={styles.timelineItem}>
              <Text style={styles.timelineStatus}>
                {ev.status.replace(/_/g, ' ').toUpperCase()}
              </Text>
              <Text style={styles.timelineDate}>{formatDateTime(ev.timestamp)}</Text>
              {ev.note ? <Text style={styles.timelineNote}>{ev.note}</Text> : null}
            </View>
          ))}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 16,
    marginBottom: 14,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  orderNumber: { fontSize: 17, fontWeight: '800', color: BrandColors.navy },
  meta: { fontSize: 12, color: BrandColors.inkSubtle },
  metaVal: { fontSize: 13, fontWeight: '600', color: BrandColors.navy },
  badges: { flexDirection: 'row', gap: 8, marginTop: 10 },
  ref: { fontSize: 12, fontWeight: '600', color: BrandColors.accent, marginTop: 8 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: BrandColors.navy, marginBottom: 10 },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  itemLeft: { flex: 1, paddingRight: 8 },
  itemName: { fontSize: 13, fontWeight: '700', color: BrandColors.navy },
  itemMeta: { fontSize: 11, color: BrandColors.inkSubtle, marginTop: 2 },
  itemPrice: { fontSize: 13, fontWeight: '700', color: BrandColors.navy },
  divider: { height: 1, backgroundColor: BrandColors.border, marginVertical: 10 },
  totalLabel: { fontSize: 15, fontWeight: '800', color: BrandColors.navy },
  totalVal: { fontSize: 17, fontWeight: '800', color: BrandColors.accent },
  addrText: { fontSize: 13, color: BrandColors.inkMuted, lineHeight: 20 },
  timelineItem: {
    borderLeftWidth: 2,
    borderLeftColor: BrandColors.navy,
    paddingLeft: 12,
    marginBottom: 12,
  },
  timelineStatus: { fontSize: 12, fontWeight: '800', color: BrandColors.navy },
  timelineDate: { fontSize: 11, color: BrandColors.inkSubtle },
  timelineNote: { fontSize: 12, color: BrandColors.inkMuted, marginTop: 2 },
});
