import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { PriceDisplay } from '@/components/PriceDisplay';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenContainer } from '@/components/ScreenContainer';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import {
  BrandColors,
  CATEGORY_LABELS,
  Radii,
  formatCurrency,
} from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';
import { useFirestoreSubscription } from '@/hooks/useFirestoreSubscription';
import {
  subscribeDealerProductById,
  subscribeProductById,
} from '@/services/firestoreService';
import { CatalogProduct } from '@/types/domain';

export function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { profile, isFirebaseConfigured } = useAuth();
  const { addToCart } = useCart();

  const isApprovedDealer =
    profile?.role === 'dealer' && profile?.dealerStatus === 'approved';
  const buyerRole = isApprovedDealer ? 'dealer' : 'customer';

  const subscribeCustomerProduct = useCallback(
    (
      onData: (item: CatalogProduct | null) => void,
      onError: (err: Error) => void
    ) => subscribeProductById(id || '', onData, onError),
    [id]
  );

  const subscribeDealerProduct = useCallback(
    (
      onData: (item: CatalogProduct | null) => void,
      onError: (err: Error) => void
    ) => subscribeDealerProductById(id || '', onData, onError),
    [id]
  );

  const customerSub = useFirestoreSubscription(
    subscribeCustomerProduct,
    Boolean(id && isFirebaseConfigured && !isApprovedDealer)
  );

  const dealerSub = useFirestoreSubscription(
    subscribeDealerProduct,
    Boolean(id && isFirebaseConfigured && isApprovedDealer)
  );

  const product = isApprovedDealer ? dealerSub.data : customerSub.data;
  const loading = isApprovedDealer ? dealerSub.loading : customerSub.loading;
  const error = isApprovedDealer ? dealerSub.error : customerSub.error;
  const retry = isApprovedDealer ? dealerSub.retry : customerSub.retry;

  const [customQty, setCustomQty] = useState<number | null>(null);

  if (loading) {
    return (
      <ScreenContainer edges={['top', 'bottom']}>
        <AppHeader title="Purifier Details" showBack showActions={false} />
        <LoadingView message="Loading product details..." />
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer edges={['top', 'bottom']}>
        <AppHeader title="Purifier Details" showBack showActions={false} />
        <ErrorView message={error} onRetry={retry} />
      </ScreenContainer>
    );
  }

  if (!product) {
    return (
      <ScreenContainer edges={['top', 'bottom']}>
        <AppHeader title="Purifier Details" showBack showActions={false} />
        <EmptyView
          title="Product not found"
          description="This water purifier model may have been removed."
          actionLabel="Go Back"
          onAction={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  const hasDealerPrice = Boolean(product.dealerPricing);
  const minQty =
    isApprovedDealer && product.dealerPricing
      ? Math.max(1, product.dealerPricing.minimumOrderQuantity)
      : 1;
  const qty = customQty ?? minQty;
  const activePrice = isApprovedDealer
    ? product.dealerPricing?.dealerPrice ?? 0
    : product.customerPrice;
  const mrp = isApprovedDealer ? undefined : product.mrpPrice;
  const outOfStock = product.stock <= 0;
  const blockedBulk = outOfStock || (isApprovedDealer && !hasDealerPrice);

  const handleAddToCart = () => {
    if (blockedBulk) return;
    addToCart(product, qty, buyerRole);
    Alert.alert(
      'Added to Cart',
      `${qty} × ${product.name} added to your ${isApprovedDealer ? 'bulk' : 'shopping'} cart.`,
      [
        { text: 'Continue Shopping', style: 'cancel' },
        {
          text: 'View Cart',
          onPress: () =>
            router.push(isApprovedDealer ? '/(dealer)/bulk-cart' : '/(customer)/cart'),
        },
      ]
    );
  };

  const handleBuyNow = () => {
    if (blockedBulk) return;
    addToCart(product, qty, buyerRole);
    router.push({
      pathname: '/checkout',
      params: { buyerRole },
    });
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <AppHeader
        title="Purifier Details"
        showBack
        isWholesale={isApprovedDealer}
        cartTarget={isApprovedDealer ? '/(dealer)/bulk-cart' : '/(customer)/cart'}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.heroWrap}>
          {product.imageUrl ? (
            <Image
              source={{ uri: product.imageUrl }}
              style={styles.heroImage}
              contentFit="cover"
            />
          ) : (
            <View style={styles.heroPlaceholder}>
              <Ionicons name="water" size={64} color={BrandColors.navy} />
            </View>
          )}
          <View style={styles.heroTopBadges}>
            <View style={styles.catBadge}>
              <Text style={styles.catBadgeText}>
                {CATEGORY_LABELS[product.category]}
              </Text>
            </View>
            {product.rating ? (
              <View style={styles.ratingPill}>
                <Ionicons name="star" size={13} color="#F59E0B" />
                <Text style={styles.ratingText}>
                  {product.rating.toFixed(1)} ({product.reviewCount ?? 50}+)
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.bodyCard}>
          <Text style={styles.sku}>SKU {product.sku}</Text>
          <Text style={styles.name}>{product.name}</Text>

          <View style={styles.priceSection}>
            {isApprovedDealer && !hasDealerPrice ? (
              <Text style={styles.pendingText}>
                Wholesale dealerPricing not configured for this SKU yet.
              </Text>
            ) : (
              <PriceDisplay
                price={activePrice}
                mrp={mrp}
                size="lg"
                wholesaleLabel={
                  isApprovedDealer && product.dealerPricing
                    ? `Dealer Wholesale Price · MOQ ${product.dealerPricing.minimumOrderQuantity} units`
                    : undefined
                }
              />
            )}
            <Text style={styles.stockStatus}>
              {outOfStock
                ? 'Currently out of stock'
                : `In Stock (${product.stock} units)`}
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Key Highlights</Text>
          <View style={styles.chips}>
            {product.specifications.highlights.map((spec) => (
              <View key={spec} style={styles.chip}>
                <Ionicons
                  name="checkmark-circle"
                  size={14}
                  color={BrandColors.accent}
                />
                <Text style={styles.chipText}>{spec}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>{product.description}</Text>

          <Text style={styles.sectionTitle}>Technical Specifications</Text>
          <View style={styles.specTable}>
            {[
              {
                label: 'Purification Stages',
                value: `${product.specifications.purificationStages}-Stage`,
              },
              {
                label: 'Purification Capacity',
                value: `${product.specifications.capacityLitersPerHour} LPH`,
              },
              {
                label: 'Storage Tank',
                value:
                  product.specifications.storageCapacityLiters > 0
                    ? `${product.specifications.storageCapacityLiters} Liters`
                    : 'Direct Flow / Inline',
              },
              {
                label: 'Warranty Coverage',
                value: `${product.specifications.warrantyMonths} Months`,
              },
              {
                label: 'Supported Input TDS',
                value: product.specifications.tdsRange || 'Up to 2000 ppm',
              },
            ].map((row, idx) => (
              <View
                key={row.label}
                style={[styles.specRow, idx > 0 ? styles.specRowBorder : null]}
              >
                <Text style={styles.specLabel}>{row.label}</Text>
                <Text style={styles.specValue}>{row.value}</Text>
              </View>
            ))}
          </View>

          <View style={styles.qtyRow}>
            <View>
              <Text style={styles.qtyTitle}>
                Quantity {isApprovedDealer ? `(Min ${minQty})` : ''}
              </Text>
              <Text style={styles.qtySub}>
                {isApprovedDealer && !hasDealerPrice
                  ? 'Pricing pending'
                  : `Total: ${formatCurrency(activePrice * qty)}`}
              </Text>
            </View>
            <View style={styles.stepper}>
              <Pressable
                onPress={() => setCustomQty(Math.max(minQty, qty - 1))}
                style={styles.stepBtn}
              >
                <Ionicons name="remove" size={18} color={BrandColors.navy} />
              </Pressable>
              <Text style={styles.stepVal}>{qty}</Text>
              <Pressable
                onPress={() => setCustomQty(Math.min(product.stock, qty + 1))}
                style={styles.stepBtn}
              >
                <Ionicons name="add" size={18} color={BrandColors.navy} />
              </Pressable>
            </View>
          </View>

          <View style={styles.ctaRow}>
            <PrimaryButton
              title={outOfStock ? 'Out of Stock' : isApprovedDealer ? 'Add Bulk' : 'Add to Cart'}
              icon="cart-outline"
              variant="soft"
              disabled={blockedBulk}
              onPress={handleAddToCart}
              style={styles.ctaHalf}
            />
            <PrimaryButton
              title={isApprovedDealer ? 'Bulk Checkout' : 'Buy Now'}
              icon="flash-outline"
              variant={isApprovedDealer ? 'secondary' : 'primary'}
              disabled={blockedBulk}
              onPress={handleBuyNow}
              style={styles.ctaHalf}
            />
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 32 },
  heroWrap: {
    marginHorizontal: 16,
    height: 250,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    backgroundColor: BrandColors.skySurface,
    position: 'relative',
  },
  heroImage: { width: '100%', height: '100%' },
  heroPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroTopBadges: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catBadge: {
    backgroundColor: 'rgba(11, 31, 58, 0.86)',
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  catBadgeText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  ratingText: { fontSize: 12, fontWeight: '800', color: BrandColors.navy },
  bodyCard: {
    marginHorizontal: 16,
    marginTop: 14,
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 18,
  },
  sku: { fontSize: 11, fontWeight: '700', color: BrandColors.inkSubtle },
  name: { fontSize: 21, fontWeight: '800', color: BrandColors.navy, marginTop: 4, lineHeight: 27 },
  priceSection: {
    marginTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: BrandColors.border,
    marginBottom: 16,
  },
  pendingText: { fontSize: 14, fontWeight: '700', color: BrandColors.warning },
  stockStatus: { fontSize: 12, fontWeight: '600', color: BrandColors.success, marginTop: 6 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: BrandColors.navy, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: BrandColors.skySurface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  chipText: { fontSize: 12, fontWeight: '600', color: BrandColors.navy },
  description: { fontSize: 14, lineHeight: 21, color: BrandColors.inkMuted, marginBottom: 18 },
  specTable: {
    backgroundColor: BrandColors.skySurface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.border,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  specRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 11 },
  specRowBorder: { borderTopWidth: 1, borderTopColor: BrandColors.border },
  specLabel: { fontSize: 12, color: BrandColors.inkMuted, fontWeight: '500' },
  specValue: { fontSize: 12, color: BrandColors.navy, fontWeight: '700' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  qtyTitle: { fontSize: 14, fontWeight: '700', color: BrandColors.navy },
  qtySub: { fontSize: 12, color: BrandColors.inkSubtle, marginTop: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.sm,
    backgroundColor: BrandColors.skySurface,
    borderWidth: 1,
    borderColor: BrandColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: { fontSize: 16, fontWeight: '800', color: BrandColors.navy, minWidth: 26, textAlign: 'center' },
  ctaRow: { flexDirection: 'row', gap: 10 },
  ctaHalf: { flex: 1 },
});
