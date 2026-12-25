import { gatewayAccountBase } from '@/services/evesense/gatewayAccount';
import { gatewayAdminBase } from '@/services/evesense/gatewayAdmin';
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

export function groupGatewayConnections(connections: AutomationConnection[], catalog: AccountGatewayWorkflows[]): ConnectionGroup[] {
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
  const paired = new Set(connections.filter(item => item.provider === 'gateway' && item.deviceId).map(item => item.webhookUrl));
  for (const entry of catalog) {
    const available = entry.workflows.filter(workflow => !paired.has(workflow.dispatchUrl));
    if (!available.length) continue;
    const local = byGateway.get(entry.base);
    if (local) {
      local.available = available;
      const dispatchUrls = new Set(available.map(workflow => workflow.dispatchUrl));
      local.workflows = local.workflows.filter(connection => !dispatchUrls.has(connection.webhookUrl));
    } else {
      groups.push({ gatewayBase: entry.base, workflows: [], available });
    }
  }
  return groups;
}
