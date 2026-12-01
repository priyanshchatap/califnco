import { NextResponse } from 'next/server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { isFirebaseConfigured } from '@/lib/firebase/client';

export async function GET() {
  return NextResponse.json({
    service: 'califnco-admin',
    status: 'ok',
    firebaseClientConfigured: isFirebaseConfigured,
    firebaseAdminConfigured: isFirebaseAdminConfigured(),
    razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    timestamp: new Date().toISOString(),
  });
}
