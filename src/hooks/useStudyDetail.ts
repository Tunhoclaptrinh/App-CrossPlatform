import { useCallback, useEffect } from 'react';
import useCachedQuery from './useCachedQuery';
import { getDetail, refreshStudy } from '@/services/study/syncEngine';
import { useAppStore } from './useAppStore';
export function useStudyDetail(
  resource: string,
  id: string,
  title: string | undefined,
  navigation: { setOptions?: (options: { title: string }) => void },
) {
  const enabled = useAppStore(s => s.studyRemote.enabled);
  const fetcher = useCallback(async () => {
    if (!enabled) return null;
    const data = await getDetail(resource, id);
    await refreshStudy();
    return data;
  }, [resource, id, enabled]);
  const query = useCachedQuery(`${resource}:${id}`, fetcher);
  useEffect(() => {
    if (!enabled || !query.error) return;
    const state = useAppStore.getState();
    useAppStore.setState({
      studyRemote: { ...state.studyRemote, error: query.error },
    });
  }, [enabled, query.error]);
  useEffect(() => {
    if (title) navigation.setOptions?.({ title });
  }, [navigation, title]);
  return query;
}
