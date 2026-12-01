import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BrandColors, Radii } from '@/constants/branding';

export function CategoryCard({
  label,
  icon,
  active = false,
  compact = false,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active?: boolean;
  compact?: boolean;
  onPress: () => void;
}) {
  if (compact) {
    return (
      <Pressable
        onPress={onPress}
        style={[styles.pill, active ? styles.pillActive : null]}
      >
        <Ionicons
          name={icon}
          size={15}
          color={active ? '#FFFFFF' : BrandColors.navy}
        />
        <Text style={[styles.pillText, active ? styles.pillTextActive : null]}>
          {label}
        </Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        active ? styles.cardActive : null,
        pressed ? { opacity: 0.9 } : null,
      ]}
    >
      <View style={[styles.iconBox, active ? styles.iconBoxActive : null]}>
        <Ionicons
          name={icon}
          size={22}
          color={active ? '#FFFFFF' : BrandColors.navy}
        />
      </View>
      <Text
        style={[styles.cardLabel, active ? styles.cardLabelActive : null]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 96,
    backgroundColor: BrandColors.surface,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: Radii.lg,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 8,
  },
  cardActive: {
    backgroundColor: BrandColors.navy,
    borderColor: BrandColors.navy,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: BrandColors.skySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxActive: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: BrandColors.navy,
    textAlign: 'center',
  },
  cardLabelActive: {
    color: '#FFFFFF',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: BrandColors.surface,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  pillActive: {
    backgroundColor: BrandColors.navy,
    borderColor: BrandColors.navy,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
    color: BrandColors.navy,
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
});
