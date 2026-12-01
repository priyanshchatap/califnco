import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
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
import { EmptyView, FirebaseConfigBanner } from '@/components/StateViews';
import { BrandColors, Radii, formatCurrency } from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';
import { addSavedAddress } from '@/services/authService';
import {
  calculateOrderTotals,
  createRazorpayOrder,
  placeOrder,
  verifyRazorpayPayment,
} from '@/services/firestoreService';
import {
  createCheckoutAttemptKey,
  openRazorpayCheckout,
} from '@/services/razorpayCheckout';
import { BuyerRole, Order, PaymentMethod, ShippingAddress } from '@/types/domain';

export function CheckoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ buyerRole?: string }>();
  const buyerRole: BuyerRole =
    params.buyerRole === 'dealer' ? 'dealer' : 'customer';
  const isDealer = buyerRole === 'dealer';

  const { profile, isFirebaseConfigured } = useAuth();
  const { customerItems, dealerItems, clearCart } = useCart();

  const items = isDealer ? dealerItems : customerItems;
  const totals = calculateOrderTotals(items, buyerRole);
  const savedAddresses = profile?.savedAddresses ?? [];

  const [selectedAddressId, setSelectedAddressId] = useState<string>(() => {
    const def = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0];
    return def ? def.id : 'new';
  });

  const [addrLabel, setAddrLabel] = useState('Home');
  const [fullName, setFullName] = useState(() => profile?.name || '');
  const [phone, setPhone] = useState(() => profile?.phone || '');
  const [line1, setLine1] = useState(
    () => profile?.address?.line1 || profile?.businessAddress || ''
  );
  const [city, setCity] = useState(() => profile?.address?.city || '');
  const [stateName, setStateName] = useState(() => profile?.address?.state || '');
  const [postalCode, setPostalCode] = useState(
    () => profile?.address?.postalCode || ''
  );
  const [saveNewAddress, setSaveNewAddress] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<string | null>(null);
  const checkoutAttemptRef = useRef<string | null>(null);

  useEffect(() => {
    checkoutAttemptRef.current = null;
  }, [items, paymentMethod]);

  if (items.length === 0) {
    return (
      <ScreenContainer edges={['top', 'bottom']}>
        <AppHeader title="Checkout" showBack showActions={false} />
        <EmptyView
          icon="cart-outline"
          title="Nothing to check out"
          description="Add a water purifier to your cart before proceeding to checkout."
          actionLabel="Browse Purifiers"
          onAction={() => router.replace('/(customer)/products')}
        />
      </ScreenContainer>
    );
  }

  if (!profile) {
    return (
      <ScreenContainer edges={['top', 'bottom']}>
        <AppHeader title="Checkout" showBack showActions={false} />
        <EmptyView
          icon="lock-closed-outline"
          title="Sign in to place your order"
          description="Your cart is saved. Please sign in with Firebase Authentication to continue checkout."
          actionLabel="Sign In"
          onAction={() =>
            router.push(isDealer ? '/(auth)/dealer-login' : '/(auth)/login')
          }
        />
      </ScreenContainer>
    );
  }

  const useExisting = selectedAddressId !== 'new';
  const chosenSaved = savedAddresses.find((a) => a.id === selectedAddressId);

  const resolveShippingAddress = (): ShippingAddress | null => {
    if (useExisting && chosenSaved) {
      return {
        fullName: chosenSaved.fullName,
        phone: chosenSaved.phone,
        line1: chosenSaved.line1,
        ...(chosenSaved.line2 ? { line2: chosenSaved.line2 } : {}),
        city: chosenSaved.city,
        state: chosenSaved.state,
        postalCode: chosenSaved.postalCode,
      };
    }

    if (
      !fullName.trim() ||
      !phone.trim() ||
      !line1.trim() ||
      !city.trim() ||
      !stateName.trim() ||
      !postalCode.trim()
    ) {
      return null;
    }

    return {
      fullName: fullName.trim(),
      phone: phone.trim(),
      line1: line1.trim(),
      city: city.trim(),
      state: stateName.trim(),
      postalCode: postalCode.trim(),
    };
  };

  const finalizeSuccessfulCheckout = async (
    order: Order,
    shippingAddress: ShippingAddress,
    paymentDetails?: {
      razorpayOrderId: string;
      razorpayPaymentId: string;
    }
  ) => {
    if (!useExisting && saveNewAddress) {
      try {
        await addSavedAddress(profile, {
          label: addrLabel.trim() || 'Home',
          fullName: shippingAddress.fullName,
          phone: shippingAddress.phone,
          line1: shippingAddress.line1,
          city: shippingAddress.city,
          state: shippingAddress.state,
          postalCode: shippingAddress.postalCode,
          isDefault: savedAddresses.length === 0,
        });
      } catch {
        // Non-blocking: order already succeeded
      }
    }

    checkoutAttemptRef.current = null;
    clearCart(buyerRole);
    router.replace({
      pathname: '/order-confirmation/[id]',
      params: {
        id: order.orderId,
        razorpayOrderId: paymentDetails?.razorpayOrderId || '',
        razorpayPaymentId: paymentDetails?.razorpayPaymentId || '',
      },
    });
  };

  const handlePlaceOrder = async () => {
    if (submitting) {
      return;
    }
    if (!isFirebaseConfigured) {
      Alert.alert(
        'Firebase Not Configured',
        'Set EXPO_PUBLIC_FIREBASE_* in mobile/.env before placing orders.'
      );
      return;
    }

    const shippingAddress = resolveShippingAddress();
    if (!shippingAddress) {
      Alert.alert('Missing Address', 'Please select or complete a delivery address.');
      return;
    }

    if (!checkoutAttemptRef.current) {
      checkoutAttemptRef.current = createCheckoutAttemptKey(
        paymentMethod === 'razorpay' ? 'rzp' : 'cod'
      );
    }
    const idempotencyKey = checkoutAttemptRef.current;

    setSubmitting(true);
    try {
      if (paymentMethod === 'razorpay') {
        setSubmitStatus('Preparing Razorpay Order...');
        const rzpOrder = await createRazorpayOrder({
          items,
          shippingAddress,
          notes,
          idempotencyKey,
        });

        setSubmitStatus('Waiting for Razorpay Checkout...');
        const outcome = await openRazorpayCheckout({
          key: rzpOrder.keyId,
          amount: rzpOrder.amount,
          currency: rzpOrder.currency,
          name: 'Califnco Water Systems',
          description: isDealer
            ? `Dealer Bulk Order ${rzpOrder.orderNumber}`
            : `Order ${rzpOrder.orderNumber}`,
          order_id: rzpOrder.razorpayOrderId,
          prefill: rzpOrder.prefill,
          notes: {
            orderNumber: rzpOrder.orderNumber,
            buyerRole,
          },
          theme: { color: BrandColors.navy },
        });

        if (outcome.status === 'cancelled') {
          Alert.alert('Payment Cancelled', outcome.message);
          return;
        }

        if (outcome.status === 'failed') {
          checkoutAttemptRef.current = null;
          Alert.alert('Payment Failed', outcome.message);
          return;
        }

        setSubmitStatus('Verifying Payment Signature...');
        const verified = await verifyRazorpayPayment({
          razorpayOrderId: outcome.razorpayOrderId,
          razorpayPaymentId: outcome.razorpayPaymentId,
          razorpaySignature: outcome.razorpaySignature,
        });

        await finalizeSuccessfulCheckout(verified.order, shippingAddress, {
          razorpayOrderId: outcome.razorpayOrderId,
          razorpayPaymentId: outcome.razorpayPaymentId,
        });
        return;
      }

      setSubmitStatus('Placing Cash on Delivery Order...');
      const response = await placeOrder({
        items,
        buyerRole,
        paymentMethod: 'cod',
        shippingAddress,
        notes,
        idempotencyKey,
      });

      await finalizeSuccessfulCheckout(response.order, shippingAddress);
    } catch (err) {
      checkoutAttemptRef.current = null;
      Alert.alert(
        'Checkout Failed',
        err instanceof Error ? err.message : 'Unable to complete checkout.'
      );
    } finally {
      setSubmitting(false);
      setSubmitStatus(null);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <AppHeader
        title={isDealer ? 'Wholesale Checkout' : 'Checkout'}
        subtitle={`${totals.itemCount} item(s) · ${formatCurrency(totals.totalAmount)}`}
        showBack
        showActions={false}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {!isFirebaseConfigured ? <FirebaseConfigBanner /> : null}

        <Text style={styles.sectionTitle}>Select Delivery Address</Text>
        <View style={styles.card}>
          {savedAddresses.map((addr) => {
            const selected = selectedAddressId === addr.id;
            return (
              <Pressable
                key={addr.id}
                onPress={() => setSelectedAddressId(addr.id)}
                style={[styles.addrOption, selected ? styles.addrSelected : null]}
              >
                <Ionicons
                  name={selected ? 'radio-button-on' : 'radio-button-off'}
                  size={20}
                  color={selected ? BrandColors.navy : BrandColors.inkSubtle}
                />
                <View style={styles.addrBody}>
                  <Text style={styles.addrTitle}>
                    {addr.label} · {addr.fullName}
                  </Text>
                  <Text style={styles.addrSub}>{addr.phone}</Text>
                  <Text style={styles.addrSub}>
                    {addr.line1}, {addr.city}, {addr.state} {addr.postalCode}
                  </Text>
                </View>
              </Pressable>
            );
          })}

          <Pressable
            onPress={() => setSelectedAddressId('new')}
            style={[
              styles.addrOption,
              selectedAddressId === 'new' ? styles.addrSelected : null,
            ]}
          >
            <Ionicons
              name={
                selectedAddressId === 'new' ? 'radio-button-on' : 'radio-button-off'
              }
              size={20}
              color={
                selectedAddressId === 'new' ? BrandColors.navy : BrandColors.inkSubtle
              }
            />
            <View style={styles.addrBody}>
              <Text style={styles.addrTitle}>Enter a New Delivery Address</Text>
              <Text style={styles.addrSub}>
                Deliver to a different home or office address
              </Text>
            </View>
          </Pressable>

          {selectedAddressId === 'new' ? (
            <View style={styles.newAddrForm}>
              <InputField
                label="Address Label (e.g. Home, Office)"
                value={addrLabel}
                onChangeText={setAddrLabel}
              />
              <InputField
                label="Recipient Name"
                value={fullName}
                onChangeText={setFullName}
                placeholder="Aarav Sharma"
              />
              <InputField
                label="Phone Number"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+91 98765 43210"
              />
              <InputField
                label="Street / Apartment / Warehouse"
                value={line1}
                onChangeText={setLine1}
                placeholder="42 Blue Ridge Road"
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
                label="PIN / Postal Code"
                value={postalCode}
                onChangeText={setPostalCode}
                keyboardType="number-pad"
              />

              <Pressable
                onPress={() => setSaveNewAddress((v) => !v)}
                style={styles.saveCheckRow}
              >
                <Ionicons
                  name={saveNewAddress ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={BrandColors.navy}
                />
                <Text style={styles.saveCheckText}>
                  Save this address to my profile
                </Text>
              </Pressable>
            </View>
          ) : null}

          <InputField
            label="Delivery / Installation Notes (Optional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="Preferred installation slot or gate instructions"
          />
        </View>

        <Text style={styles.sectionTitle}>Payment Method</Text>
        <View style={styles.card}>
          {(
            [
              {
                key: 'cod',
                title: isDealer ? 'Pay on Dispatch / COD' : 'Cash on Delivery',
                desc: 'Pay after physical delivery & installation inspection',
              },
              {
                key: 'razorpay',
                title: 'Razorpay Online Payment',
                desc: 'UPI, Cards & NetBanking (verified via secure backend API)',
              },
            ] as const
          ).map((opt) => {
            const selected = paymentMethod === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => setPaymentMethod(opt.key)}
                style={[styles.payOpt, selected ? styles.payOptSelected : null]}
              >
                <Ionicons
                  name={selected ? 'radio-button-on' : 'radio-button-off'}
                  size={20}
                  color={selected ? BrandColors.navy : BrandColors.inkSubtle}
                />
                <View style={styles.payTextWrap}>
                  <Text style={styles.payTitle}>{opt.title}</Text>
                  <Text style={styles.payDesc}>{opt.desc}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>Review Order Summary</Text>
        <View style={styles.card}>
          {items.map((item) => {
            const unitPrice = isDealer
              ? item.product.dealerPricing?.dealerPrice ?? item.product.customerPrice
              : item.product.customerPrice;
            return (
              <View key={item.product.productId} style={styles.reviewItem}>
                <Text style={styles.reviewName} numberOfLines={1}>
                  {item.quantity} × {item.product.name}
                </Text>
                <Text style={styles.reviewPrice}>
                  {formatCurrency(unitPrice * item.quantity)}
                </Text>
              </View>
            );
          })}

          <View style={styles.divider} />

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryVal}>{formatCurrency(totals.subtotal)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>GST (18%)</Text>
            <Text style={styles.summaryVal}>{formatCurrency(totals.taxAmount)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Shipping Charges</Text>
            <Text style={styles.summaryVal}>
              {totals.shippingCharge === 0
                ? 'Free'
                : formatCurrency(totals.shippingCharge)}
            </Text>
          </View>
          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total Payable</Text>
            <Text style={styles.totalVal}>{formatCurrency(totals.totalAmount)}</Text>
          </View>

          <PrimaryButton
            title={
              submitStatus ||
              `${
                paymentMethod === 'razorpay' ? 'Pay with Razorpay' : 'Place Order'
              } · ${formatCurrency(totals.totalAmount)}`
            }
            icon={
              paymentMethod === 'razorpay'
                ? 'card-outline'
                : 'shield-checkmark-outline'
            }
            variant={isDealer ? 'secondary' : 'primary'}
            onPress={handlePlaceOrder}
            loading={submitting}
            style={{ marginTop: 14 }}
          />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: BrandColors.navy,
    marginBottom: 10,
  },
  card: {
    backgroundColor: BrandColors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: BrandColors.border,
    padding: 16,
    marginBottom: 16,
  },
  addrOption: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: Radii.md,
    padding: 12,
    marginBottom: 10,
  },
  addrSelected: {
    borderColor: BrandColors.navy,
    backgroundColor: BrandColors.skySurface,
  },
  addrBody: { flex: 1 },
  addrTitle: { fontSize: 13, fontWeight: '800', color: BrandColors.navy },
  addrSub: { fontSize: 12, color: BrandColors.inkSubtle, marginTop: 2 },
  newAddrForm: { marginTop: 6, marginBottom: 6 },
  row: { flexDirection: 'row', gap: 10 },
  col: { flex: 1 },
  saveCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  saveCheckText: { fontSize: 13, fontWeight: '600', color: BrandColors.navy },
  payOpt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: Radii.md,
    padding: 12,
    marginBottom: 10,
  },
  payOptSelected: { borderColor: BrandColors.navy, backgroundColor: BrandColors.skySurface },
  payTextWrap: { flex: 1 },
  payTitle: { fontSize: 13, fontWeight: '700', color: BrandColors.navy },
  payDesc: { fontSize: 11, color: BrandColors.inkSubtle, marginTop: 2 },
  reviewItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  reviewName: { flex: 1, fontSize: 13, fontWeight: '600', color: BrandColors.navy },
  reviewPrice: { fontSize: 13, fontWeight: '700', color: BrandColors.navy },
  divider: { height: 1, backgroundColor: BrandColors.border, marginVertical: 10 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryLabel: { fontSize: 13, color: BrandColors.inkSubtle },
  summaryVal: { fontSize: 13, fontWeight: '700', color: BrandColors.navy },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: BrandColors.border,
    paddingTop: 10,
    marginTop: 4,
    marginBottom: 0,
  },
  totalLabel: { fontSize: 15, fontWeight: '800', color: BrandColors.navy },
  totalVal: { fontSize: 18, fontWeight: '800', color: BrandColors.accent },
});
