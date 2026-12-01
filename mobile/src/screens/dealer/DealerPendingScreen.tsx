import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenContainer } from '@/components/ScreenContainer';
import { StatusPill } from '@/components/StatusPill';
import { BrandColors } from '@/constants/branding';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { useAuth } from '@/hooks/useAuth';
import { fetchDealerApplication } from '@/services/authService';

export function DealerPendingScreen() {
  const router = useRouter();
  const { profile, refreshProfile, signOut } = useAuth();
  const [checking, setChecking] = useState(false);

  const fetcher = useCallback(async () => {
    if (!profile) return null;
    return fetchDealerApplication(profile.uid);
  }, [profile]);

  const { data: application, reload } = useAsyncQuery(fetcher, Boolean(profile));

  const handleRefreshStatus = async () => {
    setChecking(true);
    try {
      await refreshProfile();
      await reload();
    } finally {
      setChecking(false);
    }
  };

  const isApproved = profile?.dealerStatus === 'approved';
  const isRejected = profile?.dealerStatus === 'rejected';

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <View
            style={[
              styles.iconCircle,
              {
                backgroundColor: isRejected
                  ? BrandColors.dangerSoft
                  : BrandColors.warningSoft,
              },
            ]}
          >
            <Ionicons
              name={isRejected ? 'close-circle' : 'time'}
              size={34}
              color={isRejected ? BrandColors.danger : BrandColors.warning}
            />
          </View>

          <StatusPill status={profile?.dealerStatus || 'pending'} />

          <Text style={styles.title}>
            {isApproved
              ? 'Application Approved!'
              : isRejected
                ? 'Application Declined'
                : 'Dealer Verification Pending'}
          </Text>
          <Text style={styles.subtitle}>
            {isApproved
              ? 'Your wholesale pricing and bulk order dashboard are now unlocked.'
              : isRejected
                ? application?.reviewNotes ||
                  'Your dealer partnership application was declined by Califnco Admin.'
                : 'Califnco Admin is reviewing your GSTIN and business details. You will receive an FCM alert once approved.'}
          </Text>

          <View style={styles.infoBox}>
            <Text style={styles.infoRow}>
              Company: <Text style={styles.infoVal}>{profile?.companyName || '—'}</Text>
            </Text>
            <Text style={styles.infoRow}>
              GSTIN: <Text style={styles.infoVal}>{profile?.gstNumber || '—'}</Text>
            </Text>
            <Text style={styles.infoRow}>
              Service Area:{' '}
              <Text style={styles.infoVal}>{profile?.serviceArea || '—'}</Text>
            </Text>
          </View>

          {isApproved ? (
            <PrimaryButton
              title="Open Wholesale Dashboard"
              onPress={() => router.replace('/(dealer)')}
              variant="secondary"
            />
          ) : (
            <PrimaryButton
              title="Check Approval Status"
              onPress={handleRefreshStatus}
              loading={checking}
              variant="secondary"
            />
          )}

          <PrimaryButton
            title="Sign Out"
            onPress={() => void signOut()}
            variant="outline"
            style={{ marginTop: 12 }}
          />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: 20, justifyContent: 'center' },
  card: {
    backgroundColor: BrandColors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 22,
    alignItems: 'center',
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: BrandColors.ink,
    marginTop: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: BrandColors.inkSubtle,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  infoBox: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    marginTop: 18,
    marginBottom: 20,
    gap: 6,
  },
  infoRow: { fontSize: 12, color: BrandColors.inkSubtle },
  infoVal: { fontWeight: '700', color: BrandColors.ink },
});
