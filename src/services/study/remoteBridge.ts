import type { OutboxAction } from '@/api/types';
// Installed by the app provider. Base/store unit tests remain independent of HTTP.
export const remoteBridge: {
  mutate?: (action: OutboxAction) => Promise<void>;
} = {};
