import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { InputField } from '@/components/InputField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenContainer } from '@/components/ScreenContainer';
import {
  EmptyView,
  ErrorView,
  FirebaseConfigBanner,
  LoadingView,
} from '@/components/StateViews';
import { StatusPill } from '@/components/StatusPill';
import {
  BrandColors,
  Radii,
  SERVICE_TYPE_LABELS,
  formatDateTime,
} from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';
import { useFirestoreSubscription } from '@/hooks/useFirestoreSubscription';
import {
  cancelServiceRequest,
  createServiceRequest,
  subscribeUserServiceRequests,
} from '@/services/firestoreService';
import { IssueType, ServiceRequest, ServiceSlot } from '@/types/domain';

function getTomorrowIsoDate(): string {
  return new Date(Date.now() + 86400000).toISOString().slice(0, 10);
}

export function CustomerServicesScreen() {
  const router = useRouter();
  const { profile, isFirebaseConfigured } = useAuth();
  const canQuery = Boolean(isFirebaseConfigured && profile);

  const subscribeServices = useCallback(
    (onData: (items: ServiceRequest[]) => void, onError: (err: Error) => void) =>
      subscribeUserServiceRequests(profile?.uid || '', onData, onError),
    [profile?.uid]
  );

  const { data: requests, loading, error, retry } = useFirestoreSubscription(
    subscribeServices,
    canQuery
  );

  const [issueType, setIssueType] = useState<IssueType>('installation');
  const [productName, setProductName] = useState('Califnco AquaPure Elite RO+UV+UF');
  const [preferredDate, setPreferredDate] = useState(getTomorrowIsoDate);
  const [preferredSlot, setPreferredSlot] = useState<ServiceSlot>('morning');
  const [line1, setLine1] = useState(() => profile?.address?.line1 || '');
  const [city, setCity] = useState(() => profile?.address?.city || '');
  const [stateName, setStateName] = useState(() => profile?.address?.state || '');
  const [postalCode, setPostalCode] = useState(
    () => profile?.address?.postalCode || ''
  );
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleBook = async () => {
    if (!profile || !isFirebaseConfigured) {
      Alert.alert('Sign in required', 'Sign in with Firebase to book a technician visit.');
      return;
    }

    if (
      !productName.trim() ||
      !preferredDate.trim() ||
      !line1.trim() ||
      !city.trim() ||
      !stateName.trim() ||
      !postalCode.trim() ||
      !description.trim()
    ) {
      Alert.alert('Missing Details', 'Please complete all service booking fields.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createServiceRequest({
        profile,
        productName,
        issueType,
        description,
        preferredDate,
        preferredSlot,
        address: {
          line1: line1.trim(),
          city: city.trim(),
          state: stateName.trim(),
          postalCode: postalCode.trim(),
        },
      });
      setDescription('');
      Alert.alert(
        'Service Booked',
        `Ticket ${created.ticketNumber || created.requestId} submitted. A technician will be assigned shortly.`
      );
    } catch (err) {
      Alert.alert(
        'Booking failed',
        err instanceof Error ? err.message : 'Unable to submit service request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelTicket = async (requestId: string) => {
    try {
      await cancelServiceRequest(requestId);
    } catch (err) {
      Alert.alert(
        'Unable to cancel',
        err instanceof Error ? err.message : 'Cancel failed.'
      );
    }
  };

  return (
    <ScreenContainer>
      <AppHeader title="Service Booking" subtitle="Installation, AMC, & filter care" />

      {!profile ? (
        <EmptyView
          icon="lock-closed-outline"
          title="Sign in to book a service"
          description="Service tickets are stored securely in Cloud Firestore under your account."
          actionLabel="Sign In"
          onAction={() => router.push('/(auth)/login')}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {!isFirebaseConfigured ? <FirebaseConfigBanner /> : null}

          <View style={styles.card}>
            <Text style={styles.cardHeading}>Request a Technician</Text>
            <Text style={styles.label}>Service Type</Text>
            <View style={styles.pillWrap}>
              {(Object.entries(SERVICE_TYPE_LABELS) as [IssueType, string][]).map(
                ([key, label]) => (
                  <Pressable
                    key={key}
                    onPress={() => setIssueType(key)}
                    style={[
                      styles.choicePill,
                      issueType === key ? styles.choicePillActive : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.choiceText,
                        issueType === key ? styles.choiceTextActive : null,
                      ]}
                    >
                      {label}
                    </Text>
                  </Pressable>
                )
              )}
            </View>

            <InputField
              label="Purifier Model"
              value={productName}
              onChangeText={setProductName}
            />

            <InputField
              label="Preferred Date (YYYY-MM-DD)"
              value={preferredDate}
              onChangeText={setPreferredDate}
            />

            <Text style={styles.label}>Preferred Time Slot</Text>
            <View style={styles.pillWrap}>
              {(['morning', 'afternoon', 'evening'] as const).map((slot) => (
                <Pressable
                  key={slot}
                  onPress={() => setPreferredSlot(slot)}
                  style={[
                    styles.choicePill,
                    preferredSlot === slot ? styles.choicePillActive : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      preferredSlot === slot ? styles.choiceTextActive : null,
                    ]}
                  >
                    {slot}
                  </Text>
                </Pressable>
              ))}
            </View>

            <InputField
              label="Service Address"
              value={line1}
              onChangeText={setLine1}
              placeholder="Flat / House / Building"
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
            <InputField
              label="Issue / Request Details"
              value={description}
              onChangeText={setDescription}
              multiline
              placeholder="Describe TDS reading, leakage, filter change, or installation spot..."
            />

            <PrimaryButton
              title="Book Service Visit"
              icon="calendar-outline"
              onPress={handleBook}
              loading={submitting}
            />
          </View>

          <Text style={styles.sectionTitle}>Your Service Tickets (Live)</Text>
          {loading ? <LoadingView message="Loading service history..." /> : null}
          {error ? <ErrorView message={error} onRetry={retry} /> : null}
          {!loading && !error && (!requests || requests.length === 0) ? (
            <EmptyView
              icon="construct-outline"
              title="No service tickets yet"
              description="Your scheduled installations, AMC visits, and filter requests will appear here."
            />
          ) : null}

          {!loading &&
            !error &&
            requests?.map((req) => (
              <View key={req.requestId} style={styles.ticketCard}>
                <View style={styles.ticketTop}>
                  <Text style={styles.ticketNum}>
                    {req.ticketNumber || req.requestId.slice(0, 8)}
                  </Text>
                  <StatusPill status={req.status} />
                </View>
                <Text style={styles.ticketProduct}>{req.productName}</Text>
                <Text style={styles.ticketMeta}>
                  {SERVICE_TYPE_LABELS[req.issueType]} · {req.preferredDate}
                  {req.preferredSlot ? ` (${req.preferredSlot})` : ''}
                </Text>
                <Text style={styles.ticketDesc}>{req.description}</Text>
                {req.assignedTechnician ? (
                  <Text style={styles.techText}>
                    Technician: {req.assignedTechnician}
                  </Text>
                ) : null}
                {req.adminNotes ? (
                  <Text style={styles.adminNote}>Note: {req.adminNotes}</Text>
                ) : null}
                <View style={styles.ticketFooter}>
                  <Text style={styles.ticketDate}>
                    {formatDateTime(req.createdAt)}
                  </Text>
                  {req.status === 'requested' ? (
                    <Pressable onPress={() => void handleCancelTicket(req.requestId)}>
                      <Text style={styles.cancelLink}>Cancel</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ))}
        </ScrollView>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 16,
    marginBottom: 20,
  },
  cardHeading: { fontSize: 16, fontWeight: '800', color: BrandColors.navy, marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '600', color: BrandColors.inkMuted, marginBottom: 8 },
  pillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  choicePill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: BrandColors.border,
    backgroundColor: BrandColors.skySurface,
  },
  choicePillActive: { backgroundColor: BrandColors.navy, borderColor: BrandColors.navy },
  choiceText: {
    fontSize: 12,
    fontWeight: '600',
    color: BrandColors.navy,
    textTransform: 'capitalize',
  },
  choiceTextActive: { color: '#FFFFFF' },
  row: { flexDirection: 'row', gap: 10 },
  col: { flex: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: BrandColors.navy, marginBottom: 10 },
  ticketCard: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 14,
    marginBottom: 12,
  },
  ticketTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ticketNum: { fontSize: 13, fontWeight: '800', color: BrandColors.navy },
  ticketProduct: { fontSize: 15, fontWeight: '700', color: BrandColors.navy, marginTop: 6 },
  ticketMeta: { fontSize: 12, color: BrandColors.accent, marginTop: 2, fontWeight: '600' },
  ticketDesc: { fontSize: 12, color: BrandColors.inkMuted, marginTop: 8, lineHeight: 18 },
  techText: { fontSize: 12, fontWeight: '700', color: BrandColors.teal, marginTop: 8 },
  adminNote: { fontSize: 12, color: BrandColors.inkSubtle, marginTop: 4 },
  ticketFooter: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: BrandColors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ticketDate: { fontSize: 11, color: BrandColors.inkSubtle },
  cancelLink: { fontSize: 12, fontWeight: '700', color: BrandColors.danger },
});
