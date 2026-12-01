import { NativeModules, Platform, TurboModuleRegistry } from 'react-native';
import type RazorpayCheckoutClass from 'react-native-razorpay';
import type {
  PaymentErrorData,
  PaymentSuccessData,
  RazorpayOptions,
} from 'react-native-razorpay';

export type RazorpayCheckoutOutcome =
  | {
      status: 'success';
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
    }
  | {
      status: 'cancelled';
      message: string;
    }
  | {
      status: 'failed';
      message: string;
      code?: number;
    };

export function createCheckoutAttemptKey(prefix: 'cod' | 'rzp'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function isRazorpayNativeAvailable(): boolean {
  if (Platform.OS === 'web') {
    return false;
  }
  const hasLegacyModule = Boolean(
    (NativeModules as Record<string, unknown>)?.RNRazorpayCheckout
  );
  if (hasLegacyModule) {
    return true;
  }
  try {
    return Boolean(TurboModuleRegistry?.get?.('RNRazorpayCheckout'));
  } catch {
    return false;
  }
}

function normalizeErrorPayload(rawError: unknown): Partial<PaymentErrorData> {
  if (!rawError) {
    return {};
  }
  if (typeof rawError === 'object') {
    const record = rawError as Record<string, unknown>;
    if (typeof record.description === 'string') {
      try {
        const nested = JSON.parse(record.description) as {
          error?: Partial<PaymentErrorData>;
        };
        if (nested?.error) {
          return {
            code: typeof record.code === 'number' ? record.code : nested.error.code,
            ...nested.error,
          };
        }
      } catch {
        // description is plain text
      }
    }
    return record as Partial<PaymentErrorData>;
  }
  if (typeof rawError === 'string') {
    try {
      return JSON.parse(rawError) as Partial<PaymentErrorData>;
    } catch {
      return { description: rawError };
    }
  }
  return {};
}

function isUserCancellation(err: Partial<PaymentErrorData>): boolean {
  const desc = (err.description || '').toLowerCase();
  const reason = (err.reason || '').toLowerCase();
  // Razorpay Android SDK uses code 0 or 2 (PAYMENT_CANCELLED) when dismissed by user
  return (
    err.code === 0 ||
    err.code === 2 ||
    reason === 'payment_cancelled' ||
    desc.includes('cancelled by user') ||
    desc.includes('payment cancelled')
  );
}

/**
 * Opens native Razorpay Checkout via `react-native-razorpay` inside an Expo
 * development build / standalone Android/iOS build and classifies success,
 * user cancellation, and payment failure without throwing unhandled native errors.
 */
export async function openRazorpayCheckout(
  options: RazorpayOptions
): Promise<RazorpayCheckoutOutcome> {
  if (!isRazorpayNativeAvailable()) {
    return {
      status: 'failed',
      message:
        'Razorpay native checkout module is unavailable in Expo Go or Web. Build an Android Expo Development Build (`npx expo prebuild` / `eas build --profile development`) to run live Razorpay Test Mode checkout.',
    };
  }

  // Require dynamically only after verifying the native module is linked.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const sdkModule = require('react-native-razorpay') as {
    default: typeof RazorpayCheckoutClass;
  };
  const RazorpayCheckout = sdkModule.default;

  try {
    const result: PaymentSuccessData = await RazorpayCheckout.open(options);
    const paymentId = result.razorpay_payment_id?.trim() || '';
    const orderId = (result.razorpay_order_id || options.order_id || '').trim();
    const signature = result.razorpay_signature?.trim() || '';

    if (!paymentId || !orderId || !signature) {
      return {
        status: 'failed',
        message:
          'Razorpay did not return complete verification fields (order ID, payment ID, signature).',
      };
    }

    return {
      status: 'success',
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: signature,
    };
  } catch (rawError) {
    const parsed = normalizeErrorPayload(rawError);
    if (isUserCancellation(parsed)) {
      return {
        status: 'cancelled',
        message:
          'Razorpay checkout was cancelled. No payment was captured and your cart remains intact.',
      };
    }

    return {
      status: 'failed',
      code: typeof parsed.code === 'number' ? parsed.code : undefined,
      message:
        parsed.description ||
        parsed.reason ||
        'Payment failed at Razorpay gateway. Please retry or use Cash on Delivery.',
    };
  }
}
