import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { BrandColors } from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';

export function SplashScreenView() {
  const router = useRouter();
  const { profile, loading } = useAuth();

  const scale = useSharedValue(0.86);
  const opacity = useSharedValue(0);
  const progress = useSharedValue(0.12);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 14, stiffness: 120 });
    opacity.value = withTiming(1, { duration: 480 });
    progress.value = withTiming(1, { duration: 1300 });
  }, [opacity, progress, scale]);

  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => {
      if (!profile) {
        router.replace('/welcome');
      } else if (profile.role === 'customer') {
        router.replace('/(customer)');
      } else if (profile.role === 'dealer') {
        router.replace(
          profile.dealerStatus === 'approved' ? '/(dealer)' : '/(dealer)/pending'
        );
      } else {
        router.replace('/welcome');
      }
    }, 1400);

    return () => clearTimeout(timer);
  }, [loading, profile, router]);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const progressAnimatedStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progress.value * 100)}%`,
  }));

  return (
    <View style={styles.container}>
      <View style={styles.circleTop} />
      <View style={styles.circleBottom} />

      <Animated.View style={[styles.centerCard, cardAnimatedStyle]}>
        <View style={styles.logoTile}>
          <Ionicons name="water" size={44} color="#FFFFFF" />
        </View>
        <Text style={styles.brand}>CALIFNCO</Text>
        <Text style={styles.tagline}>Pure Water Engineering</Text>

        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, progressAnimatedStyle]} />
        </View>
        <Text style={styles.loadingLabel}>Preparing purified living...</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BrandColors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  circleTop: {
    position: 'absolute',
    top: -120,
    right: -90,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
  },
  circleBottom: {
    position: 'absolute',
    bottom: -140,
    left: -100,
    width: 340,
    height: 340,
    borderRadius: 170,
    backgroundColor: 'rgba(2, 132, 199, 0.16)',
  },
  centerCard: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  logoTile: {
    width: 88,
    height: 88,
    borderRadius: 26,
    backgroundColor: BrandColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    marginBottom: 20,
  },
  brand: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 3,
    color: '#FFFFFF',
  },
  tagline: {
    fontSize: 13,
    fontWeight: '600',
    color: '#BAE6FD',
    marginTop: 6,
    letterSpacing: 0.6,
  },
  progressTrack: {
    width: 180,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
    marginTop: 32,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: BrandColors.accentLight,
  },
  loadingLabel: {
    fontSize: 12,
    color: '#93C5FD',
    marginTop: 12,
    fontWeight: '500',
  },
});
