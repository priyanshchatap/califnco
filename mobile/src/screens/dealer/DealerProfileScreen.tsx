import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { InputField } from '@/components/InputField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenContainer } from '@/components/ScreenContainer';
import { BrandColors, Radii } from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';
import { updateUserProfile } from '@/services/authService';

export function DealerProfileScreen() {
  const { profile, pushStatus, refreshProfile, registerPush, signOut } = useAuth();

  const [phone, setPhone] = useState(() => profile?.phone || '');
  const [businessAddress, setBusinessAddress] = useState(
    () => profile?.businessAddress || ''
  );
  const [serviceArea, setServiceArea] = useState(() => profile?.serviceArea || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await updateUserProfile(profile.uid, {
        phone: phone.trim(),
        businessAddress: businessAddress.trim(),
        serviceArea: serviceArea.trim(),
      });
      await refreshProfile();
      Alert.alert('Saved', 'Dealer business profile updated.');
    } catch (err) {
      Alert.alert(
        'Update failed',
        err instanceof Error ? err.message : 'Unable to save dealer details.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <AppHeader
        title="Business Profile"
        subtitle={profile?.companyName || 'Dealer Account'}
        isWholesale
        cartTarget="/(dealer)/bulk-cart"
      />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerCard}>
          <Text style={styles.company}>{profile?.companyName || 'Dealer'}</Text>
          <Text style={styles.meta}>
            {profile?.name} · {profile?.email}
          </Text>
          <Text style={styles.gst}>GSTIN: {profile?.gstNumber || '—'}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Business &amp; Dispatch Details</Text>
          <InputField
            label="Business Phone"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <InputField
            label="Warehouse / Showroom Address"
            value={businessAddress}
            onChangeText={setBusinessAddress}
          />
          <InputField
            label="Distribution Region / City"
            value={serviceArea}
            onChangeText={setServiceArea}
          />
          <PrimaryButton
            title="Save Business Profile"
            onPress={handleSave}
            loading={saving}
            variant="secondary"
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Push Notifications (FCM)</Text>
          <Text style={styles.pushText}>
            {pushStatus?.registered
              ? 'Registered for bulk order & dispatch alerts.'
              : pushStatus?.reason || 'Not registered'}
          </Text>
          <PrimaryButton
            title="Refresh FCM Token"
            onPress={() => void registerPush()}
            variant="soft"
            style={{ marginTop: 10 }}
          />
        </View>

        <PrimaryButton title="Sign Out" onPress={() => void signOut()} variant="danger" />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  headerCard: {
    backgroundColor: BrandColors.navy,
    borderRadius: Radii.xl,
    padding: 18,
    marginBottom: 16,
  },
  company: { fontSize: 20, fontWeight: '800', color: '#FFFFFF' },
  meta: { fontSize: 13, color: '#BAE6FD', marginTop: 3 },
  gst: { fontSize: 12, fontWeight: '700', color: '#7DD3FC', marginTop: 8 },
  card: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: BrandColors.navy, marginBottom: 12 },
  pushText: { fontSize: 13, color: BrandColors.inkMuted },
});
