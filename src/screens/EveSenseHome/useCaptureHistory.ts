import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { offlineQueue, onOutboxChanged } from '@/services/evesense';
import type { QueuedOfflineEvent } from '@/services/evesense';
import { dispatchHistory, onHistoryChanged } from '@/services/evesense/dispatchHistory';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';

/**
 * Captures waiting on the phone and those already sent, reloaded when the
 * screen gains focus and whenever either store changes.
 */
export function useCaptureHistory() {
  const [localEvents, setLocalEvents] = useState<QueuedOfflineEvent[]>([]);
  const [historyError, setHistoryError] = useState(false);
  const [sentEntries, setSentEntries] = useState<DispatchHistoryEntry[]>([]);

  const refreshHistory = useCallback(async () => {
    try {
      setLocalEvents(await offlineQueue.getQueue());
      setHistoryError(false);
    } catch {
      setHistoryError(true);
    }
    // The row is a shortcut; an unreadable journal is reported on Activity.
    setSentEntries(await dispatchHistory.read().catch(() => []));
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshHistory();
    }, [refreshHistory]),
  );
  useEffect(() => onOutboxChanged(() => refreshHistory()), [refreshHistory]);
  useEffect(() => onHistoryChanged(() => refreshHistory()), [refreshHistory]);

  return { localEvents, sentEntries, historyError, refreshHistory };
}
