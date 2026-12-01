import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenContainer } from '@/components/ScreenContainer';
import { BrandColors, Radii } from '@/constants/branding';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1585421514738-01798e348b17?auto=format&fit=crop&w=1000&q=80';

export function WelcomeScreen() {
  const router = useRouter();

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.heroCard}>
          <Image
            source={{ uri: HERO_IMAGE }}
            style={styles.heroImage}
            contentFit="cover"
          />
          <View style={styles.heroOverlay} />
          <View style={styles.heroContent}>
            <View style={styles.brandRow}>
              <View style={styles.logoChip}>
                <Ionicons name="water" size={18} color="#FFFFFF" />
              </View>
              <Text style={styles.brandTitle}>CALIFNCO</Text>
            </View>
            <Text style={styles.heroHeading}>
              Mineral-Balanced Pure Water for Every Home &amp; Business
            </Text>
            <Text style={styles.heroSub}>
              Shop RO, UV &amp; Alkaline purifiers, book 24h technician visits, or manage wholesale dealer orders.
            </Text>
          </View>
        </View>

        <View style={styles.highlightsRow}>
          {[
            { icon: 'shield-checkmark-outline' as const, label: '2-Yr Warranty' },
            { icon: 'construct-outline' as const, label: 'Free Install' },
            { icon: 'flash-outline' as const, label: 'Smart TDS' },
          ].map((item) => (
            <View key={item.label} style={styles.highlightChip}>
              <Ionicons name={item.icon} size={16} color={BrandColors.navy} />
              <Text style={styles.highlightText}>{item.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.actionsCard}>
          <Text style={styles.actionsTitle}>Choose Your Portal</Text>

          <PrimaryButton
            title="Customer Login"
            icon="person-outline"
            onPress={() => router.push('/(auth)/login')}
          />

          <PrimaryButton
            title="Dealer Login"
            icon="business-outline"
            variant="accent"
            onPress={() => router.push('/(auth)/dealer-login')}
            style={{ marginTop: 10 }}
          />

          <PrimaryButton
            title="Register Account"
            icon="person-add-outline"
            variant="soft"
            onPress={() => router.push('/(auth)/register')}
            style={{ marginTop: 10 }}
          />

          <Pressable
            onPress={() => router.push('/(customer)')}
            style={styles.browseLink}
          >
            <Text style={styles.browseText}>Browse Water Purifiers as Guest</Text>
            <Ionicons name="arrow-forward" size={15} color={BrandColors.accent} />
          </Pressable>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 28,
    justifyContent: 'space-between',
  },
  heroCard: {
    height: 330,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    backgroundColor: BrandColors.navy,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(11, 31, 58, 0.64)',
  },
  heroContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  logoChip: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: BrandColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 2,
    color: '#FFFFFF',
  },
  heroHeading: {
    fontSize: 23,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 29,
  },
  heroSub: {
    fontSize: 13,
    color: '#E0F2FE',
    marginTop: 8,
    lineHeight: 19,
  },
  highlightsRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 14,
  },
  highlightChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: BrandColors.surface,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: Radii.md,
    paddingVertical: 10,
  },
  highlightText: {
    fontSize: 11,
    fontWeight: '700',
    color: BrandColors.navy,
  },
  actionsCard: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 18,
  },
  actionsTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: BrandColors.navy,
    marginBottom: 14,
  },
  browseLink: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  browseText: {
    fontSize: 13,
    fontWeight: '700',
    color: BrandColors.accent,
  },
});
