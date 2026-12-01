import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { PrimaryButton } from '@/components/PrimaryButton';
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

export function OrderConfirmationScreen() {
  const { id, razorpayOrderId, razorpayPaymentId, razorpayError } =
    useLocalSearchParams<{
      id: string;
      razorpayOrderId?: string;
      razorpayPaymentId?: string;
      razorpayError?: string;
    }>();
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
        <AppHeader title="Order Confirmation" showActions={false} />
        <LoadingView message="Confirming your order..." />
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer edges={['top', 'bottom']}>
        <AppHeader title="Order Confirmation" showActions={false} />
        <ErrorView message={error} onRetry={retry} />
      </ScreenContainer>
    );
  }

  if (!order) {
    return (
      <ScreenContainer edges={['top', 'bottom']}>
        <AppHeader title="Order Confirmation" showActions={false} />
        <EmptyView
          title="Order not found"
          description="Unable to load confirmation details for this order."
          actionLabel="Go Home"
          onAction={() => router.replace('/(customer)')}
        />
      </ScreenContainer>
    );
  }

  const isDealer = order.buyerRole === 'dealer';

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <AppHeader title="Order Confirmed" showActions={false} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.heroCard}>
          <View style={styles.checkCircle}>
            <Ionicons name="checkmark" size={38} color="#FFFFFF" />
          </View>
          <Text style={styles.heroTitle}>Thank You for Your Order!</Text>
          <Text style={styles.heroSub}>
            Your Califnco order has been validated by the server and saved to Firestore.
          </Text>
          <View style={styles.orderNumPill}>
            <Text style={styles.orderNumText}>{order.orderNumber}</Text>
          </View>
        </View>

        {order.paymentMethod === 'razorpay' ? (
          <View style={styles.infoBanner}>
            <Text style={styles.infoBannerTitle}>
              {order.paymentStatus === 'paid'
                ? 'Razorpay Payment Verified'
                : 'Razorpay Order Initialized'}
            </Text>
            <Text style={styles.infoBannerText}>
              Razorpay Order: {order.razorpayOrderId || razorpayOrderId || 'N/A'}
              {order.paymentReference || razorpayPaymentId
                ? `\nPayment ID: ${order.paymentReference || razorpayPaymentId}`
                : ''}
            </Text>
          </View>
        ) : null}

        {razorpayError ? (
          <View style={styles.warnBanner}>
            <Text style={styles.warnBannerTitle}>Online Payment Pending</Text>
            <Text style={styles.warnBannerText}>{razorpayError}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Order Summary</Text>
            <StatusPill status={order.orderStatus} />
          </View>
          <Text style={styles.metaText}>
            Placed on {formatDateTime(order.createdAt)} ·{' '}
            {order.paymentMethod.toUpperCase()}
          </Text>

          <View style={styles.divider} />

          {order.items.map((item) => (
            <View key={item.productId} style={styles.itemRow}>
              <Text style={styles.itemName} numberOfLines={1}>
                {item.quantity} × {item.name}
              </Text>
              <Text style={styles.itemVal}>{formatCurrency(item.subtotal)}</Text>
            </View>
          ))}

          <View style={styles.divider} />

          <View style={styles.rowBetween}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalVal}>{formatCurrency(order.totalAmount)}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Delivering To</Text>
          <Text style={styles.addrText}>{order.shippingAddress.fullName}</Text>
          <Text style={styles.addrText}>{order.shippingAddress.phone}</Text>
          <Text style={styles.addrText}>
            {order.shippingAddress.line1}, {order.shippingAddress.city},{' '}
            {order.shippingAddress.state} {order.shippingAddress.postalCode}
          </Text>
        </View>

        <PrimaryButton
          title="View Order Details"
          icon="document-text-outline"
          onPress={() => router.replace(`/order/${order.orderId}`)}
        />
        <PrimaryButton
          title="Go to Order History"
          variant="soft"
          onPress={() =>
            router.replace(isDealer ? '/(dealer)/orders' : '/(customer)/orders')
          }
          style={{ marginTop: 10 }}
        />
        <PrimaryButton
          title="Continue Shopping"
          variant="outline"
          onPress={() => router.replace(isDealer ? '/(dealer)' : '/(customer)')}
          style={{ marginTop: 10 }}
        />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  heroCard: {
    backgroundColor: BrandColors.navy,
    borderRadius: Radii.xl,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },
  checkCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: BrandColors.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  heroSub: {
    fontSize: 13,
    color: '#CBD5E1',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  orderNumPill: {
    marginTop: 14,
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  orderNumText: {
    fontSize: 14,
    fontWeight: '800',
    color: BrandColors.accentLight,
    letterSpacing: 0.6,
  },
  infoBanner: {
    backgroundColor: BrandColors.skySurface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    padding: 12,
    marginBottom: 14,
  },
  infoBannerTitle: { fontSize: 13, fontWeight: '700', color: BrandColors.navy },
  infoBannerText: { fontSize: 12, color: BrandColors.inkMuted, marginTop: 2 },
  warnBanner: {
    backgroundColor: BrandColors.warningSoft,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: 12,
    marginBottom: 14,
  },
  warnBannerTitle: { fontSize: 13, fontWeight: '700', color: BrandColors.warning },
  warnBannerText: { fontSize: 12, color: '#92400E', marginTop: 2 },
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
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: BrandColors.navy },
  metaText: { fontSize: 12, color: BrandColors.inkSubtle, marginTop: 4 },
  divider: { height: 1, backgroundColor: BrandColors.border, marginVertical: 12 },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 8,
  },
  itemName: { flex: 1, fontSize: 13, fontWeight: '600', color: BrandColors.navy },
  itemVal: { fontSize: 13, fontWeight: '700', color: BrandColors.navy },
  totalLabel: { fontSize: 15, fontWeight: '800', color: BrandColors.navy },
  totalVal: { fontSize: 18, fontWeight: '800', color: BrandColors.accent },
  addrText: { fontSize: 13, color: BrandColors.inkMuted, lineHeight: 20, marginTop: 2 },
});
