import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { PriceDisplay } from '@/components/PriceDisplay';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenContainer } from '@/components/ScreenContainer';
import { EmptyView } from '@/components/StateViews';
import { BrandColors, Radii, formatCurrency } from '@/constants/branding';
import { useCart } from '@/hooks/useCart';
import { calculateOrderTotals } from '@/services/firestoreService';
import { validateBulkCartItems } from '@/services/orderCalculations';
import { BuyerRole } from '@/types/domain';

export function CartView({ buyerRole }: { buyerRole: BuyerRole }) {
  const router = useRouter();
  const { customerItems, dealerItems, updateQuantity, removeFromCart } = useCart();

  const isDealer = buyerRole === 'dealer';
  const items = isDealer ? dealerItems : customerItems;
  const totals = calculateOrderTotals(items, buyerRole);
  const bulkErrors = isDealer ? validateBulkCartItems(items) : [];

  const handleCheckout = () => {
    if (isDealer && bulkErrors.length > 0) {
      Alert.alert('Minimum Order Quantity Required', bulkErrors.join('\n'));
      return;
    }
    router.push({
      pathname: '/checkout',
      params: { buyerRole },
    });
  };

  return (
    <ScreenContainer>
      <AppHeader
        title={isDealer ? 'Wholesale Bulk Cart' : 'Shopping Cart'}
        subtitle={
          items.length > 0
            ? `${totals.itemCount} unit(s) across ${items.length} product(s)`
            : 'Review items before checkout'
        }
        isWholesale={isDealer}
        cartTarget={isDealer ? '/(dealer)/bulk-cart' : '/(customer)/cart'}
      />

      {items.length === 0 ? (
        <EmptyView
          icon={isDealer ? 'business-outline' : 'cart-outline'}
          title={isDealer ? 'Bulk cart is empty' : 'Your cart is empty'}
          description={
            isDealer
              ? 'Add water purifiers meeting minimum wholesale quantities from the catalog.'
              : 'Browse Califnco RO, UV, and Alkaline water purifiers to add items here.'
          }
          actionLabel={isDealer ? 'Browse Wholesale' : 'Shop Water Purifiers'}
          onAction={() =>
            router.push(isDealer ? '/(dealer)' : '/(customer)/products')
          }
        />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {bulkErrors.length > 0 ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color={BrandColors.danger} />
              <View style={{ flex: 1 }}>
                {bulkErrors.map((msg) => (
                  <Text key={msg} style={styles.errorText}>
                    {msg}
                  </Text>
                ))}
              </View>
            </View>
          ) : null}

          {items.map((item) => {
            const unitPrice = isDealer
              ? item.product.dealerPricing?.dealerPrice ?? 0
              : item.product.customerPrice;
            const minQty = isDealer
              ? Math.max(1, item.product.dealerPricing?.minimumOrderQuantity ?? 1)
              : 1;

            return (
              <View key={item.product.productId} style={styles.itemCard}>
                <Pressable
                  onPress={() => router.push(`/product/${item.product.productId}`)}
                  style={styles.thumbWrap}
                >
                  {item.product.imageUrl ? (
                    <Image
                      source={{ uri: item.product.imageUrl }}
                      style={styles.thumb}
                      contentFit="cover"
                    />
                  ) : (
                    <Ionicons name="water" size={24} color={BrandColors.navy} />
                  )}
                </Pressable>

                <View style={styles.itemBody}>
                  <View style={styles.itemTop}>
                    <Pressable
                      onPress={() => router.push(`/product/${item.product.productId}`)}
                      style={{ flex: 1 }}
                    >
                      <Text style={styles.itemName} numberOfLines={2}>
                        {item.product.name}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => removeFromCart(item.product.productId, buyerRole)}
                      hitSlop={8}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color={BrandColors.danger}
                      />
                    </Pressable>
                  </View>

                  <Text style={styles.itemSku}>
                    SKU {item.product.sku} · {formatCurrency(unitPrice)} each
                  </Text>

                  <View style={styles.itemBottom}>
                    <PriceDisplay
                      price={unitPrice * item.quantity}
                      size="sm"
                      wholesaleLabel={
                        isDealer
                          ? `MOQ ${minQty} · Wholesale`
                          : `${item.quantity} × ${formatCurrency(unitPrice)}`
                      }
                    />

                    <View style={styles.stepper}>
                      <Pressable
                        onPress={() => {
                          if (item.quantity <= minQty) {
                            removeFromCart(item.product.productId, buyerRole);
                          } else {
                            updateQuantity(
                              item.product.productId,
                              item.quantity - 1,
                              buyerRole
                            );
                          }
                        }}
                        style={styles.stepBtn}
                      >
                        <Ionicons
                          name="remove"
                          size={15}
                          color={BrandColors.navy}
                        />
                      </Pressable>
                      <Text style={styles.stepVal}>{item.quantity}</Text>
                      <Pressable
                        onPress={() =>
                          updateQuantity(
                            item.product.productId,
                            item.quantity + 1,
                            buyerRole
                          )
                        }
                        style={styles.stepBtn}
                      >
                        <Ionicons name="add" size={15} color={BrandColors.navy} />
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            );
          })}

          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>
              {isDealer ? 'Wholesale Order Summary' : 'Order Summary'}
            </Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                Items ({totals.itemCount} unit{totals.itemCount === 1 ? '' : 's'})
              </Text>
              <Text style={styles.summaryVal}>
                {formatCurrency(totals.subtotal)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>GST (18%)</Text>
              <Text style={styles.summaryVal}>
                {formatCurrency(totals.taxAmount)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Shipping Charges</Text>
              <Text style={styles.summaryVal}>
                {totals.shippingCharge === 0
                  ? 'Free'
                  : formatCurrency(totals.shippingCharge)}
              </Text>
            </View>
            <View style={[styles.summaryRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Final Total</Text>
              <Text style={styles.totalVal}>
                {formatCurrency(totals.totalAmount)}
              </Text>
            </View>

            <PrimaryButton
              title={isDealer ? 'Proceed to Bulk Checkout' : 'Proceed to Checkout'}
              icon="arrow-forward"
              variant={isDealer ? 'secondary' : 'primary'}
              disabled={bulkErrors.length > 0}
              onPress={handleCheckout}
              style={{ marginTop: 14 }}
            />
          </View>
        </ScrollView>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32 },
  errorBanner: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: BrandColors.dangerSoft,
    borderRadius: Radii.md,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { fontSize: 12, color: BrandColors.danger, fontWeight: '600' },
  itemCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 12,
    marginBottom: 12,
  },
  thumbWrap: {
    width: 78,
    height: 78,
    borderRadius: Radii.md,
    backgroundColor: BrandColors.skySurface,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: { width: '100%', height: '100%' },
  itemBody: { flex: 1 },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  itemName: { fontSize: 14, fontWeight: '700', color: BrandColors.navy },
  itemSku: { fontSize: 11, color: BrandColors.inkSubtle, marginTop: 2 },
  itemBottom: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: BrandColors.skySurface,
    borderWidth: 1,
    borderColor: BrandColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: {
    fontSize: 13,
    fontWeight: '800',
    color: BrandColors.navy,
    minWidth: 18,
    textAlign: 'center',
  },
  summaryCard: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 18,
    marginTop: 4,
  },
  summaryTitle: { fontSize: 15, fontWeight: '800', color: BrandColors.navy, marginBottom: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryLabel: { fontSize: 13, color: BrandColors.inkSubtle },
  summaryVal: { fontSize: 13, fontWeight: '700', color: BrandColors.navy },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: BrandColors.border,
    paddingTop: 10,
    marginTop: 4,
    marginBottom: 0,
  },
  totalLabel: { fontSize: 15, fontWeight: '800', color: BrandColors.navy },
  totalVal: { fontSize: 18, fontWeight: '800', color: BrandColors.accent },
});
