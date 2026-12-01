import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { InputField } from '@/components/InputField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenContainer } from '@/components/ScreenContainer';
import { FirebaseConfigBanner } from '@/components/StateViews';
import { BrandColors } from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';
import { registerDealer } from '@/services/authService';

export function DealerApplyScreen() {
  const router = useRouter();
  const { isFirebaseConfigured, setProfileDirect } = useAuth();

  const [applicantName, setApplicantName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [monthlyVolume, setMonthlyVolume] = useState('15');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleApply = async () => {
    setError(null);
    if (
      !applicantName.trim() ||
      !companyName.trim() ||
      !gstNumber.trim() ||
      !phone.trim() ||
      !email.trim() ||
      !businessAddress.trim() ||
      !city.trim() ||
      !stateName.trim() ||
      password.length < 6
    ) {
      setError('Complete all business details and choose a password (min 6 chars).');
      return;
    }

    const volume = Number(monthlyVolume) || 10;
    setLoading(true);
    try {
      const profile = await registerDealer({
        applicantName,
        companyName,
        gstNumber,
        phone,
        email,
        businessAddress,
        city,
        state: stateName,
        estimatedMonthlyVolume: volume,
        password,
      });
      setProfileDirect(profile);
      router.replace('/(dealer)/pending');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.');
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
        {!isFirebaseConfigured ? <FirebaseConfigBanner /> : null}

        <View style={styles.card}>
          <Text style={styles.title}>Dealer Partnership Application</Text>
          <Text style={styles.subtitle}>
            Submitted applications are reviewed by Califnco Admin before wholesale pricing is unlocked.
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <InputField
            label="Authorized Person Name"
            value={applicantName}
            onChangeText={setApplicantName}
          />
          <InputField
            label="Company / Enterprise Name"
            value={companyName}
            onChangeText={setCompanyName}
          />
          <InputField
            label="GSTIN"
            value={gstNumber}
            onChangeText={setGstNumber}
            autoCapitalize="characters"
            placeholder="27AABCU9603R1ZM"
          />
          <InputField
            label="Business Phone"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <InputField
            label="Business Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <InputField
            label="Warehouse / Showroom Address"
            value={businessAddress}
            onChangeText={setBusinessAddress}
          />
          <View style={styles.row}>
            <View style={styles.col}>
              <InputField label="City" value={city} onChangeText={setCity} />
            </View>
            <View style={styles.col}>
              <InputField label="State" value={stateName} onChangeText={setStateName} />
            </View>
          </View>
          <InputField
            label="Estimated Monthly Units"
            value={monthlyVolume}
            onChangeText={setMonthlyVolume}
            keyboardType="number-pad"
          />
          <InputField
            label="Account Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <PrimaryButton
            title="Submit Dealer Application"
            onPress={handleApply}
            loading={loading}
            variant="secondary"
            disabled={!isFirebaseConfigured}
          />

          <Pressable onPress={() => router.back()} style={styles.back}>
            <Text style={styles.backText}>Back to Dealer Sign In</Text>
          </Pressable>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: BrandColors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 18,
  },
  title: { fontSize: 19, fontWeight: '800', color: BrandColors.ink },
  subtitle: {
    fontSize: 12,
    color: BrandColors.inkSubtle,
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 18,
  },
  errorBox: {
    backgroundColor: BrandColors.dangerSoft,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { fontSize: 13, color: BrandColors.danger, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 10 },
  col: { flex: 1 },
  back: { marginTop: 16, alignItems: 'center' },
  backText: { fontSize: 13, fontWeight: '700', color: BrandColors.teal },
});
