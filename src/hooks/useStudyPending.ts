import { useAppStore } from './useAppStore';
export const useStudyPending = (resource: string, id: string) =>
  useAppStore(s =>
    s.studyRemote.outbox.some(
      a => a.resource === resource && a.entityId === id,
    ),
  );
