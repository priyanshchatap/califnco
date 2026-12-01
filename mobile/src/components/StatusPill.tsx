import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BrandColors } from '@/constants/branding';

const COLOR_MAP: Record<string, { bg: string; fg: string }> = {
  placed: { bg: BrandColors.primarySoft, fg: BrandColors.primaryDark },
  requested: { bg: BrandColors.primarySoft, fg: BrandColors.primaryDark },
  pending: { bg: BrandColors.warningSoft, fg: BrandColors.warning },
  verification_pending: { bg: BrandColors.warningSoft, fg: BrandColors.warning },
  confirmed: { bg: '#E0E7FF', fg: '#3730A3' },
  scheduled: { bg: '#E0E7FF', fg: '#3730A3' },
  processing: { bg: '#E0E7FF', fg: '#3730A3' },
  in_progress: { bg: '#E0E7FF', fg: '#3730A3' },
  shipped: { bg: BrandColors.tealSoft, fg: BrandColors.teal },
  delivered: { bg: BrandColors.successSoft, fg: BrandColors.success },
  completed: { bg: BrandColors.successSoft, fg: BrandColors.success },
  approved: { bg: BrandColors.successSoft, fg: BrandColors.success },
  paid: { bg: BrandColors.successSoft, fg: BrandColors.success },
  cancelled: { bg: BrandColors.dangerSoft, fg: BrandColors.danger },
  rejected: { bg: BrandColors.dangerSoft, fg: BrandColors.danger },
  failed: { bg: BrandColors.dangerSoft, fg: BrandColors.danger },
};

export function StatusPill({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const palette = COLOR_MAP[status] ?? {
    bg: '#F1F5F9',
    fg: BrandColors.inkMuted,
  };
  const text = (label ?? status).replace(/_/g, ' ');

  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      <Text style={[styles.text, { color: palette.fg }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
});
