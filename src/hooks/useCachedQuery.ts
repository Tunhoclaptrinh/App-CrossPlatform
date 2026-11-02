import { useCallback, useEffect, useState } from 'react';
import { useAppStore } from './useAppStore';
import { getCache, setCache } from '@/storage/cache';
export default function useCachedQuery<T>(
  key: string,
  fetcher: () => Promise<T>,
) {
  const cache = useAppStore(s => s.studyRemote.cache[key]);
  const online = useAppStore(s => s.studyRemote.online);
  const [loading, setLoading] = useState(!cache);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      if (useAppStore.getState().studyRemote.online)
        await setCache(key, await fetcher());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được dữ liệu');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [key, fetcher]);
  useEffect(() => {
    refresh();
  }, [refresh, online]);
  return {
    data: (cache ?? getCache(key))?.data as T | undefined,
    lastUpdated: cache?.savedAt,
    loading,
    refreshing,
    error,
    refresh,
  };
}
