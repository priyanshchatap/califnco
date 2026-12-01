import { NextRequest } from 'next/server';
import { DecodedIdToken } from 'firebase-admin/auth';
import { getFirebaseAdmin } from './admin';

export async function verifyBearerToken(request: NextRequest): Promise<DecodedIdToken> {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('UNAUTHORIZED: Missing Bearer token');
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    throw new Error('UNAUTHORIZED: Empty Bearer token');
  }

  const { auth } = getFirebaseAdmin();
  return auth.verifyIdToken(token);
}

export async function verifyAdminRequest(request: NextRequest): Promise<DecodedIdToken> {
  const decoded = await verifyBearerToken(request);
  if (decoded.admin === true || decoded.role === 'admin') {
    return decoded;
  }

  const { db } = getFirebaseAdmin();
  const userSnap = await db.collection('users').doc(decoded.uid).get();
  if (!userSnap.exists || userSnap.data()?.role !== 'admin') {
    throw new Error('FORBIDDEN: Admin role required');
  }

  return decoded;
}
