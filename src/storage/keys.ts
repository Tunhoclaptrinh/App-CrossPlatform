// Cache/outbox share the existing durable Zustand envelope; no parallel listeners.
export const keys = {
  store: '@app/unified_store',
  cache: 'studyRemote.cache',
  outbox: 'studyRemote.outbox',
} as const;
