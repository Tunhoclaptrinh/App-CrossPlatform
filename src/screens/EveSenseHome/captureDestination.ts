import type {
  AutomationConnection,
  EveSenseTemplateId,
  InferredIntent,
  QuickTask,
  RoutingMode,
} from '@/types/evesense';
import type { QueuedOfflineEvent } from '@/services/evesense';
import { plannedSend } from '@/services/evesense/captureText';
import { templateProviders } from '@/screens/TemplateDetails/TemplateDetailsScreen';
import { connectionForTemplate } from '@/screens/QuickTaskEditor/destinationByTemplate';
import { isGatewayWorkflowSignedOut } from '@/services/evesense/gatewayWorkflowAccess';
import { gatewayAccountBase } from '@/services/evesense/gatewayAccount';
import { gatewayAdminBase } from '@/services/evesense/gatewayAdmin';

/** The phone itself, picked as a one-off destination in the chat. */
export const DEVICE_DESTINATION = 'device';

/** An unpaired Gateway root is the management connection. The default workflow
 * can share its dispatch URL, so identify that workflow by its pairing data. */
export function isCaptureDestination(connection: AutomationConnection): boolean {
  if (connection.provider !== 'gateway' || connection.deviceId || connection.pairedAt || connection.gatewayAccountId) {
    return true;
  }
  const base = gatewayAdminBase(connection.webhookUrl);
  return !base || gatewayAccountBase(base) !== base;
}

/**
 * How this capture is processed. Picking the phone keeps it on the device;
 * picking a connection while "on device" is set lets that one capture go out.
 */
export function captureRoutingMode(
  routingMode: RoutingMode,
  destinationId?: string,
): RoutingMode {
  if (destinationId === DEVICE_DESTINATION) return 'edge_local';
  if (destinationId && routingMode === 'edge_local') return 'hybrid_auto';
  return routingMode;
}

/**
 * The one-off destination to set when a task is switched to automatically
 * (e.g. a photo read as a receipt). "On device" keeps the capture on the phone:
 * only a destination the user picks in the chat may let it go out.
 */
export function destinationForPickedTask(
  routingMode: RoutingMode,
  task: Pick<QuickTask, 'connectionId'>,
): string | undefined {
  return routingMode === 'edge_local' ? undefined : task.connectionId;
}

/**
 * Where a capture goes, in this order: nowhere when it stays on the phone,
 * the destination picked in the chat, the saved task's connection, a
 * connection the task's template ships for, then the first Make scenario
 * or any other non-device connection that no saved task is bound to.
 */
export function resolveCaptureConnection({
  mode,
  destinationId,
  selectedTask,
  tasks,
  connections,
}: {
  mode: RoutingMode;
  destinationId?: string;
  selectedTask: QuickTask | null;
  tasks: QuickTask[];
  connections: AutomationConnection[];
}): AutomationConnection | undefined {
  if (mode === 'edge_local') return undefined;
  const destinations = connections.filter(isCaptureDestination);
  if (destinationId) return destinations.find(connection => connection.id === destinationId);
  if (selectedTask && tasks.some(task => task.id === selectedTask.id)) {
    return destinations.find(connection => connection.id === selectedTask.connectionId);
  }
  if (selectedTask && !selectedTask.connectionId) {
    // No own destination: only a kind the template ships for, never the first connection.
    return connectionForTemplate(templateProviders(selectedTask.templateId), destinations);
  }
  // A connection bound to a saved task expects that task's data, so it is not a catch-all.
  return defaultConnection(connections.filter(connection => !tasks.some(task => task.connectionId === connection.id)));
}

/** The connection used when nothing more specific was chosen: Make first, then any non-device one. */
export function defaultConnection(connections: AutomationConnection[]) {
  return (
    connections.find(connection => connection.provider === 'make') ??
    connections.find(connection => connection.provider !== 'device' && isCaptureDestination(connection) && !isGatewayWorkflowSignedOut(connection))
  );
}

/** True when the capture is answered on the phone rather than sent out. */
export function staysOnDevice(mode: RoutingMode, connection?: AutomationConnection): boolean {
  return (
    mode === 'edge_local' ||
    (mode === 'hybrid_auto' && (!connection || connection.provider === 'device'))
  );
}

const EXPENSE_TEMPLATES: readonly EveSenseTemplateId[] = ['ai_invoice', 'expense', 'expense_evidence'];

/** True for the templates that record spending. */
export const isExpenseTemplate = (templateId: EveSenseTemplateId) =>
  EXPENSE_TEMPLATES.includes(templateId);

/** The profile chip that goes with a template; anything else is auto. */
export function profileForTemplate(templateId: EveSenseTemplateId): InferredIntent {
  if (isExpenseTemplate(templateId)) return 'expense';
  if (templateId === 'inventory') return 'inventory';
  if (templateId === 'calendar') return 'calendar';
  if (templateId === 'field_report') return 'incident';
  return 'auto';
}

/**
 * Captures that need the user: failed ones and those waiting to retry.
 * On-device saves and sends planned for later do not count.
 */
export function countUnsent(events: QueuedOfflineEvent[]): number {
  return events.filter(
    event =>
      event.status === 'failed' ||
      (event.status === 'pending' && !!event.nextAttemptAt && !plannedSend(event)),
  ).length;
}
