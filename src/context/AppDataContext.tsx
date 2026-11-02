import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { useAppStore } from '@/hooks/useAppStore';
import {
  enableRemoteStudy,
  installRemoteBridge,
  refreshStudy,
} from '@/services/study/syncEngine';
import { useOutboxSync } from '@/hooks/useOutboxSync';
const AppDataContext = createContext<ReturnType<typeof useAppDataValue> | null>(
  null,
);
function useAppDataValue() {
  const data = useAppStore(s => s.studyData);
  const student = useAppStore(s => s.studentProfile);
  return useMemo(
    () => ({ ...data, student, refresh: refreshStudy }),
    [data, student],
  );
}
export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const value = useAppDataValue();
  const hydrated = useAppStore(s => s.studyHydrated);
  const failed = useAppStore(s => s.studyHydrationFailed);
  useOutboxSync();
  useEffect(() => {
    if (!hydrated || failed) return;
    const uninstall = installRemoteBridge();
    enableRemoteStudy().catch(() => undefined);
    return uninstall;
  }, [hydrated, failed]);
  return (
    <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
  );
}
export const useAppData = () => {
  const value = useContext(AppDataContext);
  const fallback = useAppDataValue();
  return value ?? fallback;
};
export default AppDataContext;
