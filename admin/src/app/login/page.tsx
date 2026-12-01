'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Droplets, Lock } from 'lucide-react';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { signInAdmin } from '@/services/admin-auth.service';

export default function AdminLoginPage() {
  const router = useRouter();
  const { session, loading, error: authError, isFirebaseConfigured } = useAdminAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && session) {
      router.replace('/dashboard');
    }
  }, [loading, session, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signInAdmin(email, password);
      router.replace('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0B1F3A] via-[#132E54] to-[#0B1F3A] p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B1F3A] text-white">
            <Droplets className="h-6 w-6 text-sky-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0B1F3A]">Califnco Admin</h1>
            <p className="text-xs text-slate-500">
              Restricted to Firestore users with role = &quot;admin&quot;
            </p>
          </div>
        </div>

        {!isFirebaseConfigured ? (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">Firebase environment variables not configured</p>
              <p className="mt-1 text-amber-800">
                Copy <code className="font-mono">.env.example</code> to{' '}
                <code className="font-mono">.env.local</code> and populate{' '}
                <code className="font-mono">NEXT_PUBLIC_FIREBASE_*</code> before signing in.
              </p>
            </div>
          </div>
        ) : null}

        {error || authError ? (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error || authError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Admin Email
            </label>
            <input
              type="email"
              required
              disabled={!isFirebaseConfigured || submitting}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@califnco.com"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15 disabled:bg-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Password
            </label>
            <input
              type="password"
              required
              disabled={!isFirebaseConfigured || submitting}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15 disabled:bg-slate-100"
            />
          </div>

          <button
            type="submit"
            disabled={!isFirebaseConfigured || submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16355E] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {submitting ? 'Verifying Admin Role...' : 'Sign In to Admin Console'}
          </button>
        </form>
      </div>
    </div>
  );
}
