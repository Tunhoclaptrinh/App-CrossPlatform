import { detectLocalIntent } from '@/services/ai/localParser';
import type {
  InferredIntent,
  IntentDetection,
  RoutingMode,
} from '@/types/evesense';

/** Manual selection stays locked; Cloud AI never runs the local classifier. */
export function resolveIntent(
  routingMode: RoutingMode,
  selectedIntent: InferredIntent,
  transcript: string,
): IntentDetection {
  if (selectedIntent !== 'auto') {
    return { intent: selectedIntent, confidence: 1, matchedKeywords: [] };
  }
  if (routingMode === 'cloud_ai') {
    return { intent: 'auto', confidence: 0, matchedKeywords: [] };
  }
  return detectLocalIntent(transcript);
}
