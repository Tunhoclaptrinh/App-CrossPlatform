import { gatewayAccountBase, matchesGatewayWorkflow } from '@/services/evesense/gatewayAccount';
import { gatewayAdminBase } from '@/services/evesense/gatewayAdmin';
import { isGatewayWorkflowSignedOut } from '@/services/evesense/gatewayWorkflowAccess';
import type { AutomationConnection } from '@/types/evesense';
import type { GatewayWorkflow } from '@/services/evesense/gatewayAccount';
import type { AccountGatewayWorkflows } from './useAccountGatewayWorkflows';

export function connectionGatewayBase(connection: AutomationConnection) {
  const scoped = connection.provider === 'gateway' && gatewayAdminBase(connection.webhookUrl);
  return scoped ? gatewayAccountBase(scoped) : undefined;
}

interface ConnectionGroup {
  gatewayBase?: string;
  parent?: AutomationConnection;
  workflows: AutomationConnection[];
  available?: GatewayWorkflow[];
}

export function groupGatewayConnections(
  connections: AutomationConnection[],
  catalog: AccountGatewayWorkflows[],
  hiddenUrls: string[] = [],
): ConnectionGroup[] {
  const hidden = new Set(hiddenUrls);
  const isHidden = (workflow: GatewayWorkflow) =>
    hidden.has(workflow.dispatchUrl) || workflow.alternateDispatchUrls?.some(url => hidden.has(url)) === true;
  const groups: ConnectionGroup[] = [];
  const byGateway = new Map<string, ConnectionGroup>();
  for (const connection of connections) {
    const gatewayBase = connectionGatewayBase(connection);
    if (!gatewayBase) {
      groups.push({ parent: connection, workflows: [] });
      continue;
    }
    let group = byGateway.get(gatewayBase);
    if (!group) {
      group = { gatewayBase, workflows: [] };
      byGateway.set(gatewayBase, group);
      groups.push(group);
    }
    if (!group.parent && !connection.deviceId && gatewayAdminBase(connection.webhookUrl) === gatewayBase) {
      group.parent = connection;
    } else {
      group.workflows.push(connection);
    }
  }
  const paired = (item: AutomationConnection) => Boolean(item.deviceId && !item.revokedAt && !isGatewayWorkflowSignedOut(item));
  for (const entry of catalog) {
    const local = byGateway.get(entry.base);
    if (!local) {
      const visible = entry.workflows.filter(workflow => !isHidden(workflow));
      if (visible.length) groups.push({ gatewayBase: entry.base, workflows: [], available: visible });
      continue;
    }
    const candidates = local.workflows;
    local.available = [];
    local.workflows = [];
    for (const workflow of entry.workflows) {
      const connected = candidates.find(item => paired(item) && matchesGatewayWorkflow(workflow, item.webhookUrl));
      if (connected) local.workflows.push(connected);
      else if (!isHidden(workflow)) local.available.push(workflow);
    }
  }
  for (const group of byGateway.values()) {
    const distinct = new Map<string, AutomationConnection>();
    for (const item of group.workflows) {
      const existing = distinct.get(item.webhookUrl);
      if (!existing || (!paired(existing) && paired(item))) distinct.set(item.webhookUrl, item);
    }
    group.workflows = [...distinct.values()];
  }
  return groups;
}
