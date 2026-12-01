import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { PriceDisplay } from '@/components/PriceDisplay';
import { BrandColors, CATEGORY_LABELS, Radii } from '@/constants/branding';
import { BuyerRole, CatalogProduct } from '@/types/domain';

export function ProductCard({
  product,
  buyerRole = 'customer',
  variant = 'list',
  onPress,
  onAdd,
  style,
}: {
  product: CatalogProduct;
  buyerRole?: BuyerRole;
  variant?: 'list' | 'grid' | 'featured';
  onPress: () => void;
  onAdd: () => void;
  style?: ViewStyle;
}) {
  const isDealer = buyerRole === 'dealer';
  const hasDealerPrice = Boolean(product.dealerPricing);
  const activePrice = isDealer
    ? product.dealerPricing?.dealerPrice ?? 0
    : product.customerPrice;
  const mrp = isDealer ? undefined : product.mrpPrice;
  const moq = isDealer
    ? product.dealerPricing?.minimumOrderQuantity ?? 1
    : 1;
  const outOfStock = product.stock <= 0;
  const disabledAdd = outOfStock || (isDealer && !hasDealerPrice);
  const isCompact = variant === 'grid';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        variant === 'featured' ? styles.featuredCard : null,
        isCompact ? styles.gridCard : null,
        pressed ? { opacity: 0.94 } : null,
        style,
      ]}
    >
      <View
        style={[
          styles.imageWrap,
          isCompact ? styles.imageGrid : null,
          variant === 'featured' ? styles.imageFeatured : null,
        ]}
      >
        {product.imageUrl ? (
          <Image
            source={{ uri: product.imageUrl }}
            style={styles.image}
            contentFit="cover"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="water" size={32} color={BrandColors.navy} />
          </View>
        )}

        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText} numberOfLines={1}>
            {CATEGORY_LABELS[product.category]}
          </Text>
        </View>

        {product.rating ? (
          <View style={styles.ratingBadge}>
            <Ionicons name="star" size={11} color="#F59E0B" />
            <Text style={styles.ratingText}>{product.rating.toFixed(1)}</Text>
          </View>
        ) : null}
      </View>

      <View style={[styles.body, isCompact ? styles.bodyCompact : null]}>
        <Text
          style={[styles.name, isCompact ? styles.nameCompact : null]}
          numberOfLines={2}
        >
          {product.name}
        </Text>

        {!isCompact ? (
          <Text style={styles.specs} numberOfLines={1}>
            {product.specifications.highlights.join(' · ') ||
              `${product.specifications.purificationStages}-Stage`}
          </Text>
        ) : null}

        <View style={styles.priceWrap}>
          {isDealer && !hasDealerPrice ? (
            <Text style={styles.pendingPrice}>Wholesale pricing pending</Text>
          ) : (
            <PriceDisplay
              price={activePrice}
              mrp={mrp}
              size={isCompact ? 'sm' : 'md'}
              wholesaleLabel={
                isDealer ? `Dealer Price · MOQ ${moq} units` : undefined
              }
            />
          )}
        </View>

        <View style={styles.footerRow}>
          <Text style={styles.stockText} numberOfLines={1}>
            {outOfStock
              ? 'Sold out'
              : `${product.stock} in stock · ${product.specifications.capacityLitersPerHour} LPH`}
          </Text>
          <Pressable
            disabled={disabledAdd}
            onPress={(e) => {
              e.stopPropagation();
              onAdd();
            }}
            style={[styles.addBtn, disabledAdd ? styles.addBtnDisabled : null]}
          >
            <Ionicons name="add" size={16} color="#FFFFFF" />
            <Text style={styles.addBtnText}>
              {outOfStock ? 'Out' : isDealer ? `+${moq}` : 'Add'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: BrandColors.border,
    overflow: 'hidden',
    marginBottom: 14,
  },
  featuredCard: {
    width: 248,
    marginRight: 14,
    marginBottom: 4,
  },
  gridCard: {
    flex: 1,
    marginBottom: 12,
  },
  imageWrap: {
    height: 156,
    backgroundColor: BrandColors.skySurface,
    position: 'relative',
  },
  imageFeatured: { height: 140 },
  imageGrid: { height: 126 },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  categoryBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(11, 31, 58, 0.85)',
    borderRadius: Radii.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
    maxWidth: '65%',
  },
  categoryText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  ratingBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: Radii.pill,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  ratingText: { fontSize: 11, fontWeight: '800', color: BrandColors.navy },
  body: { padding: 14 },
  bodyCompact: { padding: 11 },
  name: { fontSize: 15, fontWeight: '700', color: BrandColors.navy, lineHeight: 20 },
  nameCompact: { fontSize: 13, lineHeight: 18, minHeight: 36 },
  specs: { fontSize: 12, color: BrandColors.inkSubtle, marginTop: 4 },
  priceWrap: { marginTop: 8 },
  pendingPrice: { fontSize: 12, fontWeight: '700', color: BrandColors.warning },
  footerRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stockText: { flex: 1, fontSize: 11, color: BrandColors.inkSubtle, fontWeight: '500' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: BrandColors.navy,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radii.sm,
  },
  addBtnDisabled: { backgroundColor: '#94A3B8' },
  addBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
});
