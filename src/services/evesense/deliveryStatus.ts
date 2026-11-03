export type ProcessingState = 'accepted' | 'completed' | 'review_required' | 'remote_error' | 'unknown' | 'local' | 'queued';

/** HTTP delivery and a correlated business acknowledgement are separate facts. */
export function classifyCloudResponse(data: unknown, eventId: string): ProcessingState {
  if (!data || typeof data !== 'object') return 'accepted';
  const reply = data as Record<string, unknown>;
  if (reply.eventId !== undefined && reply.eventId !== eventId) return 'unknown';
  if (reply.status === 'REVIEW_REQUIRED') return 'review_required';
  if (reply.status === 'ERROR' || reply.status === 'FAILED') return 'remote_error';
  if (reply.eventId === eventId && (reply.status === 'SUCCESS' || reply.status === 'COMPLETED')) return 'completed';
  return 'accepted';
}
