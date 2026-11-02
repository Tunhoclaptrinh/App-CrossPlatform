import { useEffect } from 'react';
import { useAppStore } from './useAppStore';
import { refreshStudy } from '@/services/study/syncEngine';

interface FocusNavigation {
  isFocused?: () => boolean;
  addListener?: (event: 'focus', listener: () => void) => () => void;
}
/** Cached content remains visible while each focused study tab revalidates. */
export function useStudyRefreshOnFocus(navigation: FocusNavigation) {
  const enabled = useAppStore(s => s.studyRemote.enabled);
  useEffect(() => {
    if (!enabled || !navigation.addListener) return;
    const refresh = () => {
      refreshStudy().catch(() => undefined);
    };
    if (navigation.isFocused?.()) refresh();
    return navigation.addListener('focus', refresh);
  }, [navigation, enabled]);
}
