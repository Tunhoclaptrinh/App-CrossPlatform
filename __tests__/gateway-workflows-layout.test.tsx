import React from 'react';
import { Alert, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { Colors } from '@/constants/colors';
import { RadiusPresets } from '@/constants/theme';
import { useAppStore } from '@/hooks/useAppStore';
import { GatewayWorkflows } from '@/screens/Auth/GatewayWorkflows';
import { createAuthStyles } from '@/screens/Auth/styles';
import { PairingSheet } from '@/screens/EveSenseSettings/components/PairingSheet';
import { groupGatewayConnections } from '@/screens/EveSenseSettings/components/ConnectionOverview/gatewayConnectionGroups';
import { listGatewayWorkflows } from '@/services/evesense/gatewayAccount';
import type { GatewayWorkflow } from '@/services/evesense/gatewayAccount';
import { deleteConnectionSecrets } from '@/services/security';
import i18n from '@/i18n';

jest.mock('@/services/evesense/gatewayAccount', () => ({
  ...jest.requireActual('@/services/evesense/gatewayAccount'), listGatewayWorkflows: jest.fn(),
}));
jest.mock('@/screens/EveSenseSettings/components/PairingSheet', () => ({ PairingSheet: () => null }));
jest.mock('@/services/security', () => ({
  ...jest.requireActual('@/services/security'),
  deleteConnectionSecrets: jest.fn(async () => undefined),
}));
jest.mock('@/components', () => ({
  ...jest.requireActual('@/components'),
  AppCard: ({ children }: { children: React.ReactNode }) => {
    const { View } = jest.requireActual('react-native');
    return <View testID="workflow-card">{children}</View>;
  },
}));

test('keeps device actions in their workflow row and removes only the confirmed local connection', async () => {
  const base = 'https://gateway.example';
  const dispatchUrl = base + '/v1/tasks/dispatch';
  const alternate = base + '/workflows/3acdd761-9bff-4047-bcb2-d8432fa7bb29/v1/tasks/dispatch';
  const otherUrl = base + '/workflows/another/v1/tasks/dispatch';
  jest.mocked(listGatewayWorkflows).mockResolvedValue([
    { id: 'default', name: 'Sổ thu chi', access: 'owner', dispatchUrl, alternateDispatchUrls: [alternate] },
    { id: 'another', name: 'Biên nhận', access: 'pending', dispatchUrl: otherUrl },
  ]);
  const { connections, storeHydrationStatus, gatewayAccount } = useAppStore.getState();
  const account = {
    base, token: 'session', expiresAt: Date.now() + 60_000,
    user: { id: 'member', email: 'member@gmail.com', name: 'Member', owner: false },
  };
  const timestamp = '2026-12-01T00:00:00.000Z';
  const paired = { id: 'paired', name: 'Sổ thu chi', provider: 'gateway' as const, webhookUrl: alternate,
    gatewayAccountId: 'member', deviceId: 'paired-device', createdAt: timestamp, updatedAt: timestamp };
  const unrelated = { ...paired, id: 'different-account', gatewayAccountId: 'someone-else', deviceId: 'different-device' };
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const styles = createAuthStyles(Colors.light, RadiusPresets.standard, false, false);
  let view: TestRenderer.ReactTestRenderer | undefined;
  try {
    await act(async () => {
      useAppStore.setState({ connections: [paired, unrelated], storeHydrationStatus: 'ready', gatewayAccount: account });
      view = TestRenderer.create(<GatewayWorkflows styles={styles} account={account} />);
    });
    if (!view) throw new Error('Expected the Gateway workflow panel to render');
    const card = view.root.findAllByProps({ testID: 'workflow-card' })[0];
    const labels = card.findAllByType(Text).map(text => text.props.children);
    expect(labels).toContain(i18n.t('evesense.gatewayWorkflows.title'));
    expect(labels).toContain('Sổ thu chi');
    expect(labels.filter(label => label === 'Sổ thu chi')).toHaveLength(1);
    expect(labels).not.toContain(i18n.t('evesense.gatewayWorkflows.owner'));
    expect(labels).toContain('Biên nhận');
    expect(card.findAllByProps({ testID: 'gateway-workflow-refresh' }).length).toBeGreaterThan(0);
    expect(card.findAllByProps({ testID: 'gateway-workflow-manage' })).toHaveLength(0);
    expect(view.root.findAllByProps({ testID: 'gateway-workflow-manage' }).length).toBeGreaterThan(0);

    const button = (testID: string) => card.findAllByProps({ testID })
      .find(node => node.props.accessibilityRole === 'button' && typeof node.props.onPress === 'function')!;
    const connect = (id: string) => button('gateway-workflow-connect-' + id);
    const remove = (id: string) => button('gateway-workflow-remove-' + id);
    expect(connect('default').props.disabled).toBe(true);
    expect(remove('another').props.disabled).toBe(true);
    await act(async () => remove('default').props.onPress());
    expect(useAppStore.getState().connections).toEqual([paired, unrelated]);
    const confirm = alert.mock.calls[0][2]?.find(action => action.style === 'destructive');
    await act(async () => { await confirm?.onPress?.(); });
    expect(useAppStore.getState().connections).toEqual([unrelated]);
    expect(deleteConnectionSecrets).toHaveBeenCalledWith('paired');
    expect(connect('default').props.disabled).toBe(false);
    expect(remove('default').props.disabled).toBe(true);
    expect(card.findAllByType(Text).map(text => text.props.children)).toContain('Sổ thu chi');
    expect(card.findAllByType(Text).map(text => text.props.children)).not.toContain(i18n.t('evesense.gatewayWorkflows.owner'));

    await act(async () => connect('another').props.onPress());
    expect(view.root.findByType(PairingSheet).props.payload.webhookUrl).toBe(otherUrl);
  } finally {
    await act(async () => view?.unmount());
    useAppStore.setState({ connections, storeHydrationStatus, gatewayAccount });
    alert.mockRestore();
  }
});

test('groups alternate routes into one connected row in Connections', () => {
  const base = 'https://gateway.example';
  const dispatchUrl = base + '/v1/tasks/dispatch';
  const alternate = base + '/workflows/3acdd761-9bff-4047-bcb2-d8432fa7bb29/v1/tasks/dispatch';
  const workflow: GatewayWorkflow = { id: 'default', name: 'Sổ thu chi', access: 'owner',
    dispatchUrl, alternateDispatchUrls: [alternate] };
  const paired = { id: 'paired', name: workflow.name, provider: 'gateway' as const, webhookUrl: alternate,
    deviceId: 'physical-phone', createdAt: '', updatedAt: '' };
  const legacy = { ...paired, id: 'legacy', webhookUrl: dispatchUrl, deviceId: 'old-pairing' };
  const groups = groupGatewayConnections([paired, legacy], [{ base, workflows: [workflow] }]);
  expect(groups).toHaveLength(1);
  expect(groups[0].workflows).toEqual([paired]);
  expect(groups[0].available).toEqual([]);
  const withoutAccess = groupGatewayConnections([paired, legacy], [{ base, workflows: [] }]);
  expect(withoutAccess[0].workflows).toEqual([]);
  const hiddenAfterDelete = groupGatewayConnections([], [{ base, workflows: [workflow] }], [alternate]);
  expect(hiddenAfterDelete).toEqual([]);
  const revoked = { ...legacy, revokedAt: '2026-12-01T00:00:00.000Z' };
  const hiddenOnExistingRoot = groupGatewayConnections([revoked], [{ base, workflows: [workflow] }], [dispatchUrl]);
  expect(hiddenOnExistingRoot[0].workflows).toEqual([]);
  expect(hiddenOnExistingRoot[0].available).toEqual([]);
});
