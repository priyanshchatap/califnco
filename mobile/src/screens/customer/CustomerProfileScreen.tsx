import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { InputField } from '@/components/InputField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenContainer } from '@/components/ScreenContainer';
import { BrandColors, Radii } from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import {
  addSavedAddress,
  removeSavedAddress,
  updateUserProfile,
} from '@/services/authService';

export function CustomerProfileScreen() {
  const router = useRouter();
  const { profile, pushStatus, registerPush, signOut, isFirebaseConfigured } =
    useAuth();
  const { unreadCount } = useNotifications();

  const [name, setName] = useState(() => profile?.name || '');
  const [phone, setPhone] = useState(() => profile?.phone || '');
  const [addrLabel, setAddrLabel] = useState('Home');
  const [line1, setLine1] = useState(() => profile?.address?.line1 || '');
  const [city, setCity] = useState(() => profile?.address?.city || '');
  const [stateName, setStateName] = useState(() => profile?.address?.state || '');
  const [postalCode, setPostalCode] = useState(
    () => profile?.address?.postalCode || ''
  );
  const [saving, setSaving] = useState(false);

  const savedAddresses = profile?.savedAddresses ?? [];

  const handleSaveProfile = async () => {
    if (!profile || !isFirebaseConfigured) {
      Alert.alert(
        'Sign in required',
        'Sign in with Firebase Authentication to save your profile to Firestore.'
      );
      return;
    }

    setSaving(true);
    try {
      await updateUserProfile(profile.uid, {
        name: name.trim(),
        phone: phone.trim(),
      });
      Alert.alert('Profile Updated', 'Your contact details have been saved.');
    } catch (err) {
      Alert.alert(
        'Update failed',
        err instanceof Error ? err.message : 'Unable to save profile.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddAddress = async () => {
    if (!profile || !isFirebaseConfigured) return;
    if (!line1.trim() || !city.trim() || !stateName.trim() || !postalCode.trim()) {
      Alert.alert('Incomplete Address', 'Enter street, city, state, and PIN code.');
      return;
    }

    setSaving(true);
    try {
      await addSavedAddress(profile, {
        label: addrLabel.trim() || 'Home',
        fullName: name.trim() || profile.name,
        phone: phone.trim() || profile.phone,
        line1: line1.trim(),
        city: city.trim(),
        state: stateName.trim(),
        postalCode: postalCode.trim(),
        isDefault: savedAddresses.length === 0,
      });
      setLine1('');
      setCity('');
      setStateName('');
      setPostalCode('');
      Alert.alert('Address Saved', 'Added to your saved delivery addresses.');
    } catch (err) {
      Alert.alert(
        'Save failed',
        err instanceof Error ? err.message : 'Unable to save address.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    if (!profile) return;
    try {
      await removeSavedAddress(profile, addressId);
    } catch (err) {
      Alert.alert(
        'Delete failed',
        err instanceof Error ? err.message : 'Unable to remove address.'
      );
    }
  };

  const handleEnablePush = async () => {
    const res = await registerPush();
    Alert.alert(
      res.registered ? 'Push Notifications Active' : 'Push Registration Info',
      res.registered
        ? 'Your Android device is registered for Califnco order and service updates.'
        : res.reason || 'Push notifications are not available in this environment.'
    );
  };

  return (
    <ScreenContainer>
      <AppHeader title="My Profile" subtitle="Account, saved addresses & alerts" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerCard}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={26} color={BrandColors.navy} />
          </View>
          <View style={styles.headerCopy}>
            <Text style={styles.name}>{profile?.name || 'Guest Shopper'}</Text>
            <Text style={styles.email}>{profile?.email || 'Not signed in'}</Text>
            <View style={styles.rolePill}>
              <Text style={styles.roleText}>
                {profile ? `Role: ${profile.role}` : 'Sign in for Orders & Services'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.quickCard}>
          {[
            {
              label: 'Order History',
              icon: 'receipt-outline' as const,
              onPress: () => router.push('/(customer)/orders'),
            },
            {
              label: 'Service Bookings',
              icon: 'construct-outline' as const,
              onPress: () => router.push('/(customer)/services'),
            },
            {
              label: `Notifications${unreadCount > 0 ? ` (${unreadCount})` : ''}`,
              icon: 'notifications-outline' as const,
              onPress: () => router.push('/notifications'),
            },
            {
              label: 'Dealer Portal',
              icon: 'business-outline' as const,
              onPress: () => router.push('/(auth)/dealer-login'),
            },
          ].map((item, idx) => (
            <Pressable
              key={item.label}
              onPress={item.onPress}
              style={[styles.quickRow, idx > 0 ? styles.quickBorder : null]}
            >
              <View style={styles.quickLeft}>
                <Ionicons name={item.icon} size={18} color={BrandColors.navy} />
                <Text style={styles.quickLabel}>{item.label}</Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={BrandColors.inkSubtle}
              />
            </Pressable>
          ))}
        </View>

        {profile ? (
          <>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Contact Details</Text>
              <InputField label="Full Name" value={name} onChangeText={setName} />
              <InputField
                label="Phone Number"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
              <PrimaryButton
                title="Update Contact Info"
                onPress={handleSaveProfile}
                loading={saving}
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                Saved Delivery Addresses ({savedAddresses.length})
              </Text>

              {savedAddresses.map((addr) => (
                <View key={addr.id} style={styles.addrCard}>
                  <View style={styles.addrTop}>
                    <Text style={styles.addrLabel}>{addr.label}</Text>
                    <Pressable
                      onPress={() => void handleDeleteAddress(addr.id)}
                      hitSlop={8}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={16}
                        color={BrandColors.danger}
                      />
                    </Pressable>
                  </View>
                  <Text style={styles.addrLine}>
                    {addr.fullName} · {addr.phone}
                  </Text>
                  <Text style={styles.addrLine}>
                    {addr.line1}, {addr.city}, {addr.state} {addr.postalCode}
                  </Text>
                </View>
              ))}

              <Text style={styles.subHeading}>Add New Address</Text>
              <InputField
                label="Label (Home / Office)"
                value={addrLabel}
                onChangeText={setAddrLabel}
              />
              <InputField
                label="Street Address"
                value={line1}
                onChangeText={setLine1}
                placeholder="Flat, building, street"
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
                label="Postal Code"
                value={postalCode}
                onChangeText={setPostalCode}
                keyboardType="number-pad"
              />
              <PrimaryButton
                title="Save New Address"
                variant="soft"
                onPress={handleAddAddress}
                loading={saving}
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Firebase Cloud Messaging</Text>
              <Text style={styles.pushText}>
                Status:{' '}
                {pushStatus?.registered
                  ? 'Registered for Android push alerts'
                  : pushStatus?.reason || 'Not registered'}
              </Text>
              <PrimaryButton
                title="Refresh Push Registration"
                onPress={handleEnablePush}
                variant="soft"
                style={{ marginTop: 10 }}
              />
            </View>

            <PrimaryButton
              title="Sign Out"
              icon="log-out-outline"
              onPress={() => void signOut().then(() => router.replace('/welcome'))}
              variant="danger"
            />
          </>
        ) : (
          <PrimaryButton
            title="Sign In / Register"
            icon="log-in-outline"
            onPress={() => router.push('/welcome')}
          />
        )}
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: BrandColors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: { flex: 1 },
  name: { fontSize: 19, fontWeight: '800', color: '#FFFFFF' },
  email: { fontSize: 12, color: '#CBD5E1', marginTop: 2 },
  rolePill: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '700',
    color: BrandColors.accentLight,
    textTransform: 'capitalize',
  },
  quickCard: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: BrandColors.border,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  quickBorder: { borderTopWidth: 1, borderTopColor: BrandColors.border },
  quickLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  quickLabel: { fontSize: 14, fontWeight: '700', color: BrandColors.navy },
  card: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: BrandColors.navy, marginBottom: 12 },
  subHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: BrandColors.navy,
    marginTop: 8,
    marginBottom: 10,
  },
  addrCard: {
    backgroundColor: BrandColors.skySurface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 12,
    marginBottom: 10,
  },
  addrTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  addrLabel: { fontSize: 12, fontWeight: '800', color: BrandColors.navy },
  addrLine: { fontSize: 12, color: BrandColors.inkMuted, lineHeight: 17 },
  row: { flexDirection: 'row', gap: 10 },
  col: { flex: 1 },
  pushText: { fontSize: 13, color: BrandColors.inkMuted, lineHeight: 19 },
});
