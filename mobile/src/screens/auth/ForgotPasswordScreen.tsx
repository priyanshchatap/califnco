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
import { resetPassword } from '@/services/authService';

export function ForgotPasswordScreen() {
  const router = useRouter();
  const { isFirebaseConfigured } = useAuth();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleReset = async () => {
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid registered email address.');
      return;
    }

    if (!isFirebaseConfigured) {
      setError(
        'Firebase Auth is not configured in mobile/.env yet. Add EXPO_PUBLIC_FIREBASE_* keys to send real password reset emails.'
      );
      return;
    }

    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to send reset email.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <AppHeader title="Reset Password" showBack showActions={false} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {!isFirebaseConfigured ? <FirebaseConfigBanner /> : null}

        <View style={styles.card}>
          <View style={styles.iconBox}>
            <Ionicons name="mail-open-outline" size={28} color={BrandColors.navy} />
          </View>
          <Text style={styles.title}>Forgot Your Password?</Text>
          <Text style={styles.subtitle}>
            Enter the email linked to your Califnco Customer or Dealer account and we will send a reset link.
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {sent ? (
            <View style={styles.successBox}>
              <Text style={styles.successText}>
                Password reset instructions sent to {email.trim()}.
              </Text>
            </View>
          ) : null}

          <InputField
            label="Registered Email Address"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="you@example.com"
          />

          <PrimaryButton
            title="Send Reset Link"
            icon="send-outline"
            onPress={handleReset}
            loading={loading}
          />

          <Pressable onPress={() => router.back()} style={styles.backRow}>
            <Text style={styles.backText}>Back to Sign In</Text>
          </Pressable>
        </View>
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
  iconBox: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: BrandColors.skySurface,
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
    lineHeight: 19,
  },
  errorBox: {
    backgroundColor: BrandColors.dangerSoft,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { fontSize: 13, color: BrandColors.danger, fontWeight: '600' },
  successBox: {
    backgroundColor: BrandColors.successSoft,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  successText: { fontSize: 13, color: BrandColors.success, fontWeight: '600' },
  backRow: { marginTop: 16, alignItems: 'center' },
  backText: { fontSize: 13, fontWeight: '700', color: BrandColors.accent },
});
