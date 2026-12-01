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
import { registerCustomer } from '@/services/authService';

export function CustomerRegisterScreen() {
  const router = useRouter();
  const { isFirebaseConfigured, setProfileDirect } = useAuth();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async () => {
    setError(null);
    if (!name.trim() || !phone.trim() || !email.trim() || password.length < 6) {
      setError('Complete all fields (password must be at least 6 characters).');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const profile = await registerCustomer({
        name,
        phone,
        email,
        password,
      });
      setProfileDirect(profile);
      router.replace('/(customer)');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <AppHeader title="Customer Registration" showBack showActions={false} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {!isFirebaseConfigured ? <FirebaseConfigBanner /> : null}

        <View style={styles.card}>
          <Text style={styles.title}>Create Customer Account</Text>
          <Text style={styles.subtitle}>
            New accounts are provisioned with the customer role in Cloud Firestore.
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <InputField
            label="Full Name"
            value={name}
            onChangeText={setName}
            placeholder="Aarav Sharma"
          />
          <InputField
            label="Mobile Number"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="+91 98765 43210"
          />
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
            placeholder="Minimum 6 characters"
          />
          <InputField
            label="Confirm Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            placeholder="Re-enter password"
          />

          <PrimaryButton
            title="Create Account"
            onPress={handleRegister}
            loading={loading}
            disabled={!isFirebaseConfigured}
          />

          <Pressable
            onPress={() => router.push('/(auth)/dealer-apply')}
            style={styles.dealerPrompt}
          >
            <Text style={styles.dealerPromptText}>
              Registering as a Distributor / Dealer? Apply Here →
            </Text>
          </Pressable>

          <Pressable onPress={() => router.back()} style={styles.backLink}>
            <Text style={styles.backText}>Already have an account? Sign In</Text>
          </Pressable>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 20,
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
  dealerPrompt: {
    marginTop: 14,
    backgroundColor: BrandColors.skySurface,
    paddingVertical: 10,
    borderRadius: Radii.md,
    alignItems: 'center',
  },
  dealerPromptText: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
  backLink: { marginTop: 14, alignItems: 'center' },
  backText: { fontSize: 13, fontWeight: '700', color: BrandColors.accent },
});
