import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { InputField } from '@/components/InputField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenContainer } from '@/components/ScreenContainer';
import { FirebaseConfigBanner } from '@/components/StateViews';
import { BrandColors } from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';
import { loginDealer } from '@/services/authService';

export function DealerLoginScreen() {
  const router = useRouter();
  const { isFirebaseConfigured, setProfileDirect } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDealerLogin = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your dealer email and password.');
      return;
    }

    setLoading(true);
    try {
      const profile = await loginDealer(email, password);
      setProfileDirect(profile);
      if (profile.dealerStatus === 'approved') {
        router.replace('/(dealer)');
      } else {
        router.replace('/(dealer)/pending');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dealer sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.badge}>
            <Ionicons name="business" size={26} color="#FFFFFF" />
          </View>
          <Text style={styles.brand}>Califnco Wholesale</Text>
          <Text style={styles.tag}>Authorized Dealer &amp; Distributor Portal</Text>
        </View>

        {!isFirebaseConfigured ? <FirebaseConfigBanner /> : null}

        <View style={styles.card}>
          <Text style={styles.title}>Dealer Sign In</Text>
          <Text style={styles.subtitle}>
            Access wholesale unit pricing, MOQ slabs, and bulk dispatch orders.
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <InputField
            label="Business Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="dealer@company.com"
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
            style={{ alignSelf: 'flex-end', marginBottom: 14, marginTop: -4 }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: BrandColors.teal }}>
              Forgot Password?
            </Text>
          </Pressable>

          <PrimaryButton
            title="Sign In as Dealer"
            onPress={handleDealerLogin}
            loading={loading}
            variant="secondary"
            disabled={!isFirebaseConfigured}
          />

          <Pressable
            onPress={() => router.push('/(auth)/dealer-apply')}
            style={styles.linkRow}
          >
            <Text style={styles.linkMuted}>Want to become a partner? </Text>
            <Text style={styles.linkBold}>Apply for Dealership</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => router.replace('/(auth)/login')}
          style={styles.customerBack}
        >
          <Text style={styles.customerBackText}>← Back to Customer Login</Text>
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: 20, justifyContent: 'center' },
  header: { alignItems: 'center', marginBottom: 22 },
  badge: {
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: BrandColors.teal,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  brand: { fontSize: 24, fontWeight: '800', color: BrandColors.ink },
  tag: { fontSize: 13, color: BrandColors.inkSubtle, marginTop: 2 },
  card: {
    backgroundColor: BrandColors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 20,
  },
  title: { fontSize: 19, fontWeight: '800', color: BrandColors.ink },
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
  linkRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  linkMuted: { fontSize: 13, color: BrandColors.inkSubtle },
  linkBold: { fontSize: 13, fontWeight: '700', color: BrandColors.teal },
  customerBack: { marginTop: 18, alignItems: 'center' },
  customerBackText: { fontSize: 13, fontWeight: '700', color: BrandColors.primary },
});
