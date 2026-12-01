import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { InputField } from '@/components/InputField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenContainer } from '@/components/ScreenContainer';
import { FirebaseConfigBanner } from '@/components/StateViews';
import { BrandColors, Radii } from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';
import { loginCustomer } from '@/services/authService';

export function CustomerLoginScreen() {
  const router = useRouter();
  const { isFirebaseConfigured, setProfileDirect } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }

    if (!isFirebaseConfigured) {
      setError(
        'Firebase is not configured. Populate EXPO_PUBLIC_FIREBASE_* in mobile/.env.'
      );
      return;
    }

    setLoading(true);
    try {
      const profile = await loginCustomer(email, password);
      setProfileDirect(profile);
      router.replace('/(customer)');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <AppHeader title="Customer Sign In" showBack showActions={false} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {!isFirebaseConfigured ? <FirebaseConfigBanner /> : null}

        <View style={styles.card}>
          <View style={styles.logoBadge}>
            <Ionicons name="water" size={26} color="#FFFFFF" />
          </View>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>
            Sign in with Firebase Authentication to shop purifiers, view orders, and manage service tickets.
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <InputField
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="you@example.com"
          />

          <InputField
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
          />

          <Pressable
            onPress={() => router.push('/(auth)/forgot-password')}
            style={styles.forgotWrap}
          >
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </Pressable>

          <PrimaryButton
            title="Sign In"
            onPress={handleLogin}
            loading={loading}
            disabled={!isFirebaseConfigured}
          />

          <Pressable
            onPress={() => router.push('/(auth)/register')}
            style={styles.linkRow}
          >
            <Text style={styles.linkMuted}>New to Califnco? </Text>
            <Text style={styles.linkBold}>Create Customer Account</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => router.push('/(auth)/dealer-login')}
          style={styles.dealerSwitch}
        >
          <Ionicons name="business-outline" size={18} color={BrandColors.navy} />
          <Text style={styles.dealerSwitchText}>
            Distributor? Open Dealer Login
          </Text>
          <Ionicons name="chevron-forward" size={16} color={BrandColors.navy} />
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: 16, justifyContent: 'center' },
  card: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 20,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: BrandColors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: { fontSize: 20, fontWeight: '800', color: BrandColors.navy },
  subtitle: {
    fontSize: 13,
    color: BrandColors.inkSubtle,
    marginTop: 4,
    marginBottom: 16,
  },
  errorBox: {
    backgroundColor: BrandColors.dangerSoft,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { fontSize: 13, color: BrandColors.danger, fontWeight: '600' },
  forgotWrap: { alignSelf: 'flex-end', marginBottom: 16, marginTop: -4 },
  forgotText: { fontSize: 12, fontWeight: '700', color: BrandColors.accent },
  linkRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  linkMuted: { fontSize: 13, color: BrandColors.inkSubtle },
  linkBold: { fontSize: 13, fontWeight: '700', color: BrandColors.navy },
  dealerSwitch: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: BrandColors.primarySoft,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: Radii.md,
  },
  dealerSwitchText: { fontSize: 13, fontWeight: '700', color: BrandColors.navy },
});
