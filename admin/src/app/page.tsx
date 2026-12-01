'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { LoadingState } from '@/components/FeedbackStates';

export default function RootRedirectPage() {
  const router = useRouter();
  const { session, loading } = useAdminAuth();

  useEffect(() => {
    if (!loading) {
      router.replace(session ? '/dashboard' : '/login');
    }
  }, [loading, session, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-sm">
        <LoadingState message="Checking Califnco admin session..." />
      </div>
    </div>
  );
}
