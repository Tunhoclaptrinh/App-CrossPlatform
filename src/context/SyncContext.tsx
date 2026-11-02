import React, { createContext, useContext } from 'react';
import { useAppStore } from '@/hooks/useAppStore';
import { syncNow } from '@/services/study/syncEngine';
const SyncContext = createContext<{
  isOnline: boolean;
  pendingCount: number;
  syncing: boolean;
  syncNow: typeof syncNow;
} | null>(null);
export function SyncProvider({ children }: { children: React.ReactNode }) {
  const remote = useAppStore(s => s.studyRemote);
  return (
    <SyncContext.Provider
      value={{
        isOnline: remote.online,
        pendingCount: remote.outbox.length,
        syncing: remote.syncing,
        syncNow,
      }}
    >
      {children}
    </SyncContext.Provider>
  );
}
export const useSync = () => {
  const value = useContext(SyncContext);
  const remote = useAppStore(s => s.studyRemote);
  return (
    value ?? {
      isOnline: remote.online,
      pendingCount: remote.outbox.length,
      syncing: remote.syncing,
      syncNow,
    }
  );
};
export default SyncContext;
