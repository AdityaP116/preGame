import { useState, useEffect, useCallback, useRef } from 'react';
import type { DareItem } from './dare.types';
import { fetchLiveDares } from './daresApi';

export interface UseDaresDataResult {
  dares: readonly DareItem[];
  liveCount: number;
  bossCount: number;
  totalCount: number;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const CACHE_KEY = 'pregame_live_dares_cache_v1';

function getSessionCache(): {
  dares: DareItem[];
  liveCount: number;
  bossCount: number;
} | null {
  if (typeof window === 'undefined' || !window.sessionStorage) return null;
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.dares) && parsed.dares.length > 0) {
      return parsed;
    }
  } catch {
    // Ignore cache parsing errors
  }
  return null;
}

function setSessionCache(data: {
  dares: DareItem[];
  liveCount: number;
  bossCount: number;
}) {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota limits
  }
}

let memoryCache: {
  dares: DareItem[];
  liveCount: number;
  bossCount: number;
} | null = null;

/**
 * Hook to retrieve PREGAME Dares from the live Google Sheets API.
 *
 * - Fetches when enabled (default true) or modal opens.
 * - Stale-while-revalidate session caching for immediate rendering with zero layout shift.
 * - In-memory and sessionStorage layers to protect Google Apps Script quota.
 * - Minimal, robust loading and error states.
 */
export function useDaresData(enabled: boolean = true): UseDaresDataResult {
  const cache = memoryCache ?? getSessionCache();
  if (cache && !memoryCache) {
    memoryCache = cache;
  }

  const [dares, setDares] = useState<readonly DareItem[]>(cache?.dares ?? []);
  const [liveCount, setLiveCount] = useState<number>(cache?.liveCount ?? (cache?.dares?.length ?? 0));
  const [bossCount, setBossCount] = useState<number>(cache?.bossCount ?? 0);
  const [isLoading, setIsLoading] = useState<boolean>(!cache && enabled);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);

  const loadDares = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const result = await fetchLiveDares();

      if (!isMountedRef.current) return;

      memoryCache = result;
      setDares(result.dares);
      setLiveCount(result.liveCount);
      setBossCount(result.bossCount);
      setSessionCache(result);
      setError(null);
    } catch (err: unknown) {
      if (!isMountedRef.current) return;
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to load PREGAME live dares. Please try again.';
      setError(message);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    if (enabled) {
      loadDares();
    }

    return () => {
      isMountedRef.current = false;
    };
  }, [enabled, loadDares]);

  return {
    dares,
    liveCount,
    bossCount,
    totalCount: dares.length,
    isLoading,
    error,
    refetch: loadDares,
  };
}
