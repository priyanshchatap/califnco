'use client';

import { useEffect, useState } from 'react';

export function useRealtimeCollection<T>(
  subscribeFn: (
    onData: (items: T) => void,
    onError: (err: Error) => void
  ) => () => void,
  enabled = true
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    const unsubscribe = subscribeFn(
      (value) => {
        if (!active) return;
        setData(value);
        setError(null);
        setLoading(false);
      },
      (err) => {
        if (!active) return;
        setError(err.message);
        setLoading(false);
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [enabled, subscribeFn, retryKey]);

  return {
    data: enabled ? data : null,
    loading: enabled ? loading : false,
    error: enabled ? error : null,
    retry: () => setRetryKey((k) => k + 1),
  };
}
