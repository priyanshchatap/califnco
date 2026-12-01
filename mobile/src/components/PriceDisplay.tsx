import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BrandColors, Radii, formatCurrency } from '@/constants/branding';

export function PriceDisplay({
  price,
  mrp,
  size = 'md',
  wholesaleLabel,
}: {
  price: number;
  mrp?: number;
  size?: 'sm' | 'md' | 'lg';
  wholesaleLabel?: string;
}) {
  const hasDiscount = Boolean(mrp && mrp > price);
  const discountPct =
    hasDiscount && mrp ? Math.round(((mrp - price) / mrp) * 100) : 0;

  const fontSize = size === 'lg' ? 24 : size === 'sm' ? 15 : 18;
  const mrpSize = size === 'lg' ? 14 : 11;

  return (
    <View>
      <View style={styles.row}>
        <Text style={[styles.price, { fontSize }]}>{formatCurrency(price)}</Text>
        {hasDiscount && mrp ? (
          <Text style={[styles.mrp, { fontSize: mrpSize }]}>
            {formatCurrency(mrp)}
          </Text>
        ) : null}
        {hasDiscount && discountPct > 0 ? (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>{discountPct}% OFF</Text>
          </View>
        ) : null}
      </View>
      {wholesaleLabel ? (
        <Text style={styles.wholesale}>{wholesaleLabel}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  price: {
    fontWeight: '800',
    color: BrandColors.navy,
  },
  mrp: {
    color: BrandColors.inkSubtle,
    textDecorationLine: 'line-through',
    fontWeight: '500',
  },
  discountBadge: {
    backgroundColor: BrandColors.primarySoft,
    borderRadius: Radii.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  discountText: {
    fontSize: 10,
    fontWeight: '800',
    color: BrandColors.accent,
  },
  wholesale: {
    fontSize: 11,
    fontWeight: '700',
    color: BrandColors.teal,
    marginTop: 2,
  },
});
