import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { ProductCard } from '@/components/ProductCard';
import { ScreenContainer } from '@/components/ScreenContainer';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { StatusPill } from '@/components/StatusPill';
import { BrandColors, Radii, formatCurrency, formatDateTime } from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';
import { useFirestoreSubscription } from '@/hooks/useFirestoreSubscription';
import {
  subscribeDealerCatalogProducts,
  subscribeUserOrders,
} from '@/services/firestoreService';
import { CatalogProduct, Order } from '@/types/domain';

export function DealerDashboardScreen() {
  const router = useRouter();
  const { profile, isFirebaseConfigured } = useAuth();
  const { addToCart } = useCart();

  const canQuery = Boolean(
    isFirebaseConfigured &&
      profile &&
      profile.role === 'dealer' &&
      profile.dealerStatus === 'approved'
  );

  const subscribeProducts = useCallback(
    (onData: (items: CatalogProduct[]) => void, onError: (err: Error) => void) =>
      subscribeDealerCatalogProducts(onData, onError),
    []
  );

  const subscribeOrders = useCallback(
    (onData: (orders: Order[]) => void, onError: (err: Error) => void) =>
      subscribeUserOrders(profile?.uid || '', onData, onError),
    [profile?.uid]
  );

  const productsSub = useFirestoreSubscription(subscribeProducts, canQuery);
  const ordersSub = useFirestoreSubscription(subscribeOrders, canQuery);

  const handleBulkAdd = (product: CatalogProduct) => {
    if (!product.dealerPricing) {
      Alert.alert(
        'Wholesale Pricing Pending',
        `Dealer pricing has not been assigned for ${product.name} yet.`
      );
      return;
    }

    const moq = Math.max(1, product.dealerPricing.minimumOrderQuantity);
    const dealerPrice = product.dealerPricing.dealerPrice;

    if (product.stock < moq) {
      Alert.alert(
        'Insufficient Stock',
        `Minimum wholesale order for ${product.name} is ${moq} units, but only ${product.stock} left.`
      );
      return;
    }

    addToCart(product, moq, 'dealer');
    Alert.alert(
      'Added to Bulk Cart',
      `${moq} units of ${product.name} added at wholesale price (${formatCurrency(
        dealerPrice
      )}/unit).`
    );
  };

  if (productsSub.loading || ordersSub.loading) {
    return <LoadingView message="Syncing wholesale dashboard..." />;
  }

  const combinedError = productsSub.error || ordersSub.error;
  if (combinedError) {
    return (
      <ErrorView
        message={combinedError}
        onRetry={() => {
          productsSub.retry();
          ordersSub.retry();
        }}
      />
    );
  }

  const products = productsSub.data ?? [];
  const availableProducts = products.filter((p) => p.stock > 0).length;
  const orders = (ordersSub.data ?? []).filter((o) => o.buyerRole === 'dealer');
  const activeOrders = orders.filter(
    (o) => o.orderStatus !== 'delivered' && o.orderStatus !== 'cancelled'
  ).length;
  const totalWholesaleSpend = orders
    .filter((o) => o.orderStatus !== 'cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const pricedSkus = products.filter((p) => Boolean(p.dealerPricing)).length;

  return (
    <ScreenContainer>
      <AppHeader
        title="Dealer Dashboard"
        subtitle={profile?.companyName || 'Approved Dealer'}
        isWholesale
        cartTarget="/(dealer)/bulk-cart"
      />
      <FlatList
        data={products}
        keyExtractor={(item) => item.productId}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            <View style={styles.banner}>
              <Text style={styles.company}>
                {profile?.companyName || 'Authorized Dealer'}
              </Text>
              <Text style={styles.gst}>
                GSTIN: {profile?.gstNumber || 'Verified'} · Approved Partner
              </Text>

              <View style={styles.kpiGrid}>
                <View style={styles.kpiBox}>
                  <Text style={styles.kpiLabel}>Total Products</Text>
                  <Text style={styles.kpiVal}>{products.length}</Text>
                </View>
                <View style={styles.kpiBox}>
                  <Text style={styles.kpiLabel}>Available SKUs</Text>
                  <Text style={styles.kpiVal}>{availableProducts}</Text>
                </View>
                <View style={styles.kpiBox}>
                  <Text style={styles.kpiLabel}>Dealer Orders</Text>
                  <Text style={styles.kpiVal}>
                    {orders.length} ({activeOrders} active)
                  </Text>
                </View>
                <View style={styles.kpiBox}>
                  <Text style={styles.kpiLabel}>Previous Purchases</Text>
                  <Text style={styles.kpiVal}>
                    {formatCurrency(totalWholesaleSpend)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Wholesale Pricing Information */}
            <View style={styles.infoCard}>
              <View style={styles.infoHeader}>
                <Ionicons name="pricetag-outline" size={18} color={BrandColors.teal} />
                <Text style={styles.infoTitle}>Wholesale Pricing Information</Text>
              </View>
              <Text style={styles.infoBody}>
                Protected dealerPricing rates active for {pricedSkus}/{products.length} catalog SKUs. Minimum order quantities (MOQ) apply per SKU with zero freight charges and 18% GST tax invoicing.
              </Text>
            </View>

            {/* Previous Purchases Quick Preview */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Previous Purchases</Text>
              <Pressable onPress={() => router.push('/(dealer)/orders')}>
                <Text style={styles.seeAll}>View All Orders</Text>
              </Pressable>
            </View>

            {orders.length === 0 ? (
              <View style={styles.emptyOrdersCard}>
                <Text style={styles.emptyOrdersText}>
                  No bulk orders placed yet. Add MOQ units below to place your first wholesale order.
                </Text>
              </View>
            ) : (
              <View style={styles.recentOrdersWrap}>
                {orders.slice(0, 2).map((order) => (
                  <Pressable
                    key={order.orderId}
                    onPress={() => router.push(`/order/${order.orderId}`)}
                    style={styles.recentOrderCard}
                  >
                    <View style={styles.recentTop}>
                      <Text style={styles.recentNum}>{order.orderNumber}</Text>
                      <StatusPill status={order.orderStatus} />
                    </View>
                    <Text style={styles.recentMeta}>
                      {formatDateTime(order.createdAt)} · {order.items.length} SKU(s)
                    </Text>
                    <Text style={styles.recentTotal}>
                      {formatCurrency(order.totalAmount)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            <Text style={styles.sectionTitle}>Wholesale Product Catalog</Text>
            <Text style={styles.sectionSub}>
              Dealer prices loaded directly from the protected dealerPricing collection.
            </Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyView
            icon="business-outline"
            title="No wholesale SKUs active"
            description="Products published by Califnco Admin will appear here with dealer wholesale rates."
          />
        }
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            buyerRole="dealer"
            onPress={() => router.push(`/product/${item.productId}`)}
            onAdd={() => handleBulkAdd(item)}
          />
        )}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32 },
  banner: {
    backgroundColor: BrandColors.navy,
    borderRadius: Radii.xl,
    padding: 18,
    marginBottom: 14,
  },
  company: { fontSize: 19, fontWeight: '800', color: '#FFFFFF' },
  gst: { fontSize: 12, color: '#BAE6FD', marginTop: 2 },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 14,
  },
  kpiBox: {
    width: '48.5%',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: Radii.md,
    padding: 11,
  },
  kpiLabel: { fontSize: 11, fontWeight: '600', color: '#BAE6FD' },
  kpiVal: { fontSize: 15, fontWeight: '800', color: '#FFFFFF', marginTop: 3 },
  infoCard: {
    backgroundColor: BrandColors.tealSoft,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: '#99F6E4',
    padding: 14,
    marginBottom: 16,
  },
  infoHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  infoTitle: { fontSize: 13, fontWeight: '800', color: BrandColors.teal },
  infoBody: { fontSize: 12, color: '#115E59', lineHeight: 18 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: BrandColors.navy },
  seeAll: { fontSize: 13, fontWeight: '700', color: BrandColors.teal },
  sectionSub: { fontSize: 12, color: BrandColors.inkSubtle, marginTop: 2, marginBottom: 12 },
  emptyOrdersCard: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 14,
    marginBottom: 16,
  },
  emptyOrdersText: { fontSize: 12, color: BrandColors.inkSubtle, lineHeight: 18 },
  recentOrdersWrap: { gap: 10, marginBottom: 18 },
  recentOrderCard: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 13,
  },
  recentTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recentNum: { fontSize: 13, fontWeight: '800', color: BrandColors.navy },
  recentMeta: { fontSize: 11, color: BrandColors.inkSubtle, marginTop: 4 },
  recentTotal: { fontSize: 15, fontWeight: '800', color: BrandColors.teal, marginTop: 6 },
});
