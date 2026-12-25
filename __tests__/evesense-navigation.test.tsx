import React from 'react';
import { AppState, Modal, Share, TextInput } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import {
  NavigationContainer,
  createNavigationContainerRef,
  getStateFromPath,
} from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ConfirmDialog } from '@/components';
import { AppNavigator } from '@/navigation/AppNavigator';
import { linking } from '@/navigation/linking';
import { useAppStore } from '@/hooks/useAppStore';
import type { RootStackParamList } from '@/navigation/types';
import i18n from '@/i18n';
import { decryptBackup } from '@/services/security';
import { getNativeCrypto } from '@/services/security/nativeCrypto';
import { offlineQueue } from '@/services/evesense';
import { createConfigurationBackup } from '@/services/evesense/configurationBackup';
import * as nativeMedia from '@/services/evesense/nativeMedia';
import type { RecordingPort } from '@/services/evesense/recordingSession';
import { MultimodalDialogueSheet } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import { evidenceArchive } from '@/services/evesense/evidenceArchiveStorage';
import { ACCOUNT_GATEWAY_URL } from '@/screens/Auth/accountGatewayConfig';
import type { EvidenceArchiveEntry, SaveQuickTaskInput, SaveConnectionInput } from '@/types/evesense';

const navigation = createNavigationContainerRef<RootStackParamList>();
let view: TestRenderer.ReactTestRenderer;

async function press(id: string) {
  const button = view.root.findAll(
    node =>
      node.props.testID === id && typeof node.props.onPress === 'function',
  )[0];
  expect(button).toBeDefined();
  await act(async () => {
    await button.props.onPress();
  });
}

async function openExpenseEditor() {
  await press('open-template-library');
  expect(navigation.getCurrentRoute()?.name).toBe('TemplateLibrary');
  await press('view-template-expense');
  expect(navigation.getCurrentRoute()?.name).toBe('TemplateDetails');
  expect(JSON.stringify(view.toJSON())).toContain('Gateway');
  await press('install-template');
  expect(navigation.getCurrentRoute()?.name).toBe('QuickTaskEditor');
}

const draftInput = () => view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
const messageMenus = () => [...new Set(view.root.findAll(node => typeof node.props.testID === 'string' && node.props.testID.startsWith('message-menu-') && typeof node.props.onPress === 'function').map(node => node.props.testID as string))];
async function typeDraft(text: string) { await act(async () => draftInput().props.onChangeText(text)); }
async function openLocalDraft() {
  await offlineQueue.clearAll();
  await act(async () => { await useAppStore.getState().setRoutingMode('edge_local'); });
  await press('write-task');
}
const PHOTO_FIXTURE = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/fFoAAAAASUVORK5CYII=';
async function attachDraftPhoto() {
  await press('attach-image');
  await press('attach-other'); await press('advanced-attachment');
  const input = view.root.findAll(node => node.props.testID === 'attachment-data-uri' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => input.props.onChangeText(`data:image/png;base64,${PHOTO_FIXTURE}`));
  await press('use-attached-image');
  const preview = view.root.findAll(node => node.props.accessibilityLabel === 'Ảnh đính kèm xem trước' && typeof node.props.onLoad === 'function')[0];
  await act(async () => preview.props.onLoad());
}

beforeEach(async () => {
  await useAppStore.persist.rehydrate();
  await useAppStore.setState({
    quickTasks: [],
    evidenceArchiveEntries: [],
    storeHydrationStatus: 'ready',
    // The first-run introduction covers Capture; it has its own test.
    introSeen: true,
    language: 'vi',
    themeMode: 'light',
    themeStyle: 'default',
    reduceMotion: true,
    routingMode: 'hybrid_auto',
  });
  await i18n.changeLanguage('vi');
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 24, left: 0, right: 0, bottom: 20 },
        }}
      >
        <NavigationContainer ref={navigation}>
          <AppNavigator />
        </NavigationContainer>
      </SafeAreaProvider>,
    );
  });
});

afterEach(async () => {
  await act(async () => view.unmount());
  jest.restoreAllMocks();
});

test('opens account sign-in without a URL and displays workflows from its Gateways', async () => {
  const base = ACCOUNT_GATEWAY_URL;
  const vault = getNativeCrypto()!;
  const vaultKey = `auth.gateway.password.${base}`;
  await vault.vaultDelete(vaultKey);
  const peer = 'https://peer.example';
  const session = {
    status: 'complete', token: 't'.repeat(43), expiresAt: Date.now() + 60_000,
    user: { id: 'member', email: 'member@gmail.com', name: 'Member', owner: false },
  };
  const request = jest.spyOn(globalThis, 'fetch').mockImplementation(async input => {
    const url = String(input);
    const body = url === base + '/v1/auth/email/config' ? { apiKey: `AIza${'x'.repeat(35)}` }
      : /^https:\/\/identitytoolkit\.googleapis\.com\/v1\/accounts:(signInWithPassword|signUp|sendOobCode)\?/.test(url) ? { idToken: 'firebase-id' }
        : url === base + '/v1/auth/email/finish' ? session
          : url === base + '/v1/auth/account/gateways' ? { sessions: [{ ...session, base: peer, token: 'p'.repeat(43) }] }
          : url === base + '/v1/workflows' ? { workflows: [
            { id: 'default', name: 'Sổ thu chi', access: 'active', dispatchUrl: base + '/v1/tasks/dispatch' },
          ] }
          : url === peer + '/v1/workflows' ? { workflows: [
            { id: 'default', name: 'Bàn giao', access: 'invited', dispatchUrl: peer + '/v1/tasks/dispatch' },
          ] }
          : undefined;
    if (!body) throw new Error(`Unexpected request: ${url}`);
    return { ok: true, json: async () => body } as Response;
  });
  const emailInput = () => view.root.findAllByType(TextInput).find(input => input.props.autoComplete === 'email');
  try {
    await act(async () => {
      useAppStore.getState().setGatewayAccount(null);
      navigation.navigate('GoogleAccount');
    });
    expect(emailInput()).toBeUndefined();
    const address = view.root.findAllByType(TextInput).find(input => input.props.testID === 'gateway-account-url');
    expect(address).toBeUndefined();
    await press('gateway-auth-open');
    expect(navigation.getCurrentRoute()).toMatchObject({ name: 'GatewayAuth', params: { base } });
    await press('gateway-auth-tab-signup');
    expect(view.root.findAllByType(TextInput).map(input => input.props.autoComplete))
      .toEqual(['email', 'new-password', 'new-password']);
    await act(async () => {
      emailInput()?.props.onChangeText('member@gmail.com');
      view.root.findAllByType(TextInput).filter(input => input.props.autoComplete === 'new-password')
        .forEach(input => input.props.onChangeText('evesense-test-password'));
    });
    const createAccount = view.root.findAllByProps({ title: i18n.t('evesense.gatewayLogin.createAccount') })
      .find(node => typeof node.props.onPress === 'function');
    await act(async () => { await createAccount?.props.onPress(); });
    const signUpCall = request.mock.calls.find(([input]) => String(input).includes('/accounts:signUp?'));
    expect(JSON.parse(String(signUpCall?.[1]?.body))).toEqual({
      email: 'member@gmail.com', password: 'evesense-test-password', returnSecureToken: true,
    });
    expect(request.mock.calls.some(([input, init]) => String(input).includes('/accounts:sendOobCode?') &&
      JSON.parse(String(init?.body)).requestType === 'VERIFY_EMAIL')).toBe(true);
    expect(await vault.vaultGet(vaultKey)).toBeNull();
    await press('gateway-auth-remember');
    const password = view.root.findAllByType(TextInput).find(input => input.props.autoComplete === 'current-password');
    await act(async () => {
      emailInput()?.props.onChangeText('member@gmail.com');
      password?.props.onChangeText('evesense-test-password');
    });
    const signIn = view.root.findAllByProps({ title: i18n.t('evesense.gatewayLogin.signin') })
      .find(node => typeof node.props.onPress === 'function');
    expect(signIn).toBeDefined();
    await act(async () => { await signIn?.props.onPress(); });
    expect(navigation.getCurrentRoute()?.name).toBe('GoogleAccount');
    expect(JSON.parse((await vault.vaultGet(vaultKey)) ?? '{}')).toEqual({
      email: 'member@gmail.com', password: 'evesense-test-password',
    });
    expect(useAppStore.getState().gatewayAccount).toMatchObject({ base, user: session.user, peerAccounts: [{ base: peer }] });
    expect(JSON.stringify(view.toJSON())).toContain('Sổ thu chi');
    expect(JSON.stringify(view.toJSON())).toContain('Bàn giao');
    await act(async () => { navigation.navigate('AdvancedSettings'); });
    expect(JSON.stringify(view.toJSON())).toContain('Chưa kết nối trên máy này');
    expect(JSON.stringify(view.toJSON())).toContain('Sổ thu chi');
    expect(JSON.stringify(view.toJSON())).toContain('Bàn giao');
    await press(`gateway-connection-settings-${base}`);
    expect(navigation.getCurrentRoute()?.name).toBe('AdvancedSettings');
    expect(JSON.stringify(view.toJSON())).toContain(i18n.t('evesense.connections.addConnection'));
    expect(view.root.findAllByProps({ testID: 'connection-delete' })).toHaveLength(0);
    expect(view.root.findAllByType(TextInput).some(input =>
      input.props.value === base + '/v1/tasks/dispatch')).toBe(true);
    const cancelSettings = view.root.findAllByProps({ title: i18n.t('common.cancel') })
      .find(node => typeof node.props.onPress === 'function');
    expect(cancelSettings).toBeDefined();
    await act(async () => cancelSettings?.props.onPress());
    await act(async () => {
      await useAppStore.getState().saveConnection({
        id: 'gateway-editor-check', provider: 'gateway', name: 'Gateway',
        webhookUrl: base + '/v1/tasks/dispatch',
      });
    });
    await press('edit-connection-gateway-editor-check');
    expect(view.root.findAllByProps({ testID: 'connection-delete' }).length).toBeGreaterThan(0);
    expect(view.root.findAllByProps({ testID: 'connection-save' }).length).toBeGreaterThan(0);
    await act(async () => { await useAppStore.getState().removeConnection('gateway-editor-check'); });
    await press(`gateway-admin-base-${base}`);
    expect(navigation.getCurrentRoute()).toMatchObject({ name: 'GatewayDeviceAdmin', params: { gatewayBase: base } });
    expect(JSON.stringify(view.toJSON())).toContain(i18n.t('evesense.device.portal'));
    await act(async () => navigation.goBack());
    await press(`join-available-workflow-${base}/v1/tasks/dispatch`);
    expect(JSON.stringify(view.toJSON())).toContain(i18n.t('evesense.pairing.title'));
    expect(useAppStore.getState().connections.some(item => item.webhookUrl === base + '/v1/tasks/dispatch')).toBe(false);
    await act(async () => {
      await useAppStore.getState().setGatewayAccount(null);
      navigation.navigate('GatewayAuth', { base });
    });
    expect(emailInput()?.props.value).toBe('member@gmail.com');
    expect(view.root.findAllByType(TextInput).find(input => input.props.autoComplete === 'current-password')?.props)
      .toMatchObject({ value: 'evesense-test-password', secureTextEntry: true });
    await press('gateway-auth-remember');
    expect(await vault.vaultGet(vaultKey)).toBeNull();
  } finally {
    await vault.vaultDelete(vaultKey);
    await act(async () => useAppStore.getState().setGatewayAccount(null));
  }
});

test('installs a template twice through navigation and edits only the selected instance', async () => {
  await openExpenseEditor();
  await act(async () =>
    view.root.findAllByType(TextInput)[0].props.onChangeText('Chi tiêu công ty'),
  );
  await press('save-quick-task');
  expect(navigation.getCurrentRoute()?.name).toBe('EveSenseHome');
  const first = useAppStore.getState().quickTasks[0];
  expect(first.name).toBe('Chi tiêu công ty');
  await openExpenseEditor();
  await press('save-quick-task');
  expect(useAppStore.getState().quickTasks).toHaveLength(2);
  await press(`edit-task-${first.id}`);
  await act(async () =>
    view.root.findAllByType(TextInput)[0].props.onChangeText('Chi tiêu dự án'),
  );
  await press('save-quick-task');
  expect(useAppStore.getState().quickTasks.map(task => task.name)).toEqual([
    'Chi tiêu dự án',
    'Hóa đơn / chi tiêu',
  ]);
  await act(async () => {
    await useAppStore.persist.rehydrate();
  });
  expect(JSON.stringify(view.toJSON())).toContain('Chi tiêu dự án');
});

test('invalid names and failed writes keep the editor open with a recovery path', async () => {
  await openExpenseEditor();
  await act(async () =>
    view.root.findAllByType(TextInput)[0].props.onChangeText('   '),
  );
  await press('save-quick-task');
  expect(useAppStore.getState().quickTasks).toHaveLength(0);
  expect(JSON.stringify(view.toJSON())).toContain('không chỉ có khoảng trắng');
  await act(async () =>
    view.root.findAllByType(TextInput)[0].props.onChangeText('Khoản chi'),
  );
  jest
    .mocked(AsyncStorage.setItem)
    .mockRejectedValueOnce(new Error('Disk full'));
  await press('save-quick-task');
  expect(navigation.getCurrentRoute()?.name).toBe('QuickTaskEditor');
  expect(useAppStore.getState().quickTasks).toHaveLength(0);
  expect(JSON.stringify(view.toJSON())).toContain('Chưa lưu được thay đổi');
  await press('save-quick-task');
  expect(navigation.getCurrentRoute()?.name).toBe('EveSenseHome');
  expect(useAppStore.getState().quickTasks[0].name).toBe('Khoản chi');
});

test('back navigation asks before discarding edits and does not create a task', async () => {
  await openExpenseEditor();
  await act(async () =>
    view.root.findAllByType(TextInput)[0].props.onChangeText('Chưa lưu'),
  );
  await act(async () => navigation.goBack());
  expect(navigation.getCurrentRoute()?.name).toBe('QuickTaskEditor');
  const dialog = view.root.findAll(
    node =>
      node.type === (ConfirmDialog as unknown as { type: unknown }).type &&
      node.props.visible,
  )[0];
  expect(dialog).toBeDefined();
  await act(async () => dialog.props.onConfirm());
  expect(navigation.getCurrentRoute()?.name).toBe('TemplateDetails');
  expect(useAppStore.getState().quickTasks).toHaveLength(0);
});

test('an unsupported template from a deep link cannot install configuration', async () => {
  await act(async () =>
    navigation.navigate('TemplateDetails', {
      templateId: 'unknown' as 'expense',
    }),
  );
  expect(
    view.root.findAll(node => node.props.testID === 'install-template'),
  ).toHaveLength(0);
  expect(JSON.stringify(view.toJSON())).toContain('Không tìm thấy tác vụ');
  expect(useAppStore.getState().quickTasks).toHaveLength(0);
});

test('opens directly into tasks and switches real tabs without adding stack screens', async () => {
  expect(navigation.getCurrentRoute()?.name).toBe('EveSenseHome');
  expect(navigation.getRootState()?.routes.map(route => route.name)).toEqual([
    'MainTabs',
  ]);
  await press('tab-TemplateLibrary');
  expect(navigation.getCurrentRoute()?.name).toBe('TemplateLibrary');
  await act(async () => navigation.goBack());
  expect(navigation.getCurrentRoute()?.name).toBe('EveSenseHome');
});

test('settings switch language and theme while keeping saved tasks in place', async () => {
  await openExpenseEditor();
  await press('save-quick-task');
  await press('tab-EveSenseSettings');
  expect(navigation.getCurrentRoute()?.name).toBe('EveSenseSettings');
  const choice = (label: string) =>
    view.root.findAll(
      node =>
        node.props.accessibilityRole === 'tab' &&
        node.props.accessibilityLabel === label &&
        typeof node.props.onPress === 'function',
    )[0];
  await press('open-appearance-settings');
  await act(async () => choice('Tối').props.onPress());
  expect(useAppStore.getState().themeMode).toBe('dark');
  await act(async () => choice('English').props.onPress());
  expect(JSON.stringify(view.toJSON())).toContain('Settings');
  await press('tab-EveSenseHome');
  expect(JSON.stringify(view.toJSON())).toContain('Recent');
  expect(useAppStore.getState().quickTasks[0].name).toBe('Hóa đơn / chi tiêu');
});

test('two save taps in the same render do not install a task twice', async () => {
  await openExpenseEditor();
  const button = view.root.findAll(
    node =>
      node.props.testID === 'save-quick-task' &&
      typeof node.props.onPress === 'function',
  )[0];
  await act(async () => {
    await Promise.all([button.props.onPress(), button.props.onPress()]);
  });
  expect(navigation.getCurrentRoute()?.name).toBe('EveSenseHome');
  expect(useAppStore.getState().quickTasks).toHaveLength(1);
});

test('deletion requires confirmation, can be canceled, and persists after confirmation', async () => {
  await openExpenseEditor();
  // A custom name keeps this task in the pinned rail, where editing is available.
  await act(async () =>
    view.root.findAllByType(TextInput)[0].props.onChangeText('Chi tiêu cần xóa'),
  );
  await press('save-quick-task');
  const id = useAppStore.getState().quickTasks[0].id;
  await press(`edit-task-${id}`);
  const activeDialog = () =>
    view.root.findAll(
      node =>
        node.type === (ConfirmDialog as unknown as { type: unknown }).type &&
        node.props.visible,
    )[0];
  await press('delete-quick-task');
  expect(useAppStore.getState().quickTasks).toHaveLength(1);
  await act(async () => activeDialog().props.onCancel());
  expect(useAppStore.getState().quickTasks).toHaveLength(1);
  await press('delete-quick-task');
  await act(async () => {
    await activeDialog().props.onConfirm();
  });
  expect(navigation.getCurrentRoute()?.name).toBe('EveSenseHome');
  await act(async () => {
    await useAppStore.persist.rehydrate();
  });
  expect(useAppStore.getState().quickTasks).toHaveLength(0);
});

test('deep links resolve nested tabs and keep a back route under detail/editor screens', () => {
  for (const [path, screen] of [
    ['templates', 'TemplateLibrary'],
    ['activity', 'Activity'],
    ['settings', 'EveSenseSettings'],
  ]) {
    const state = getStateFromPath(path, linking.config);
    const tabs = state?.routes.find(route => route.name === 'MainTabs')?.state;
    expect(tabs?.routes[tabs.index ?? tabs.routes.length - 1].name).toBe(
      screen,
    );
  }
  for (const [path, screen] of [
    ['templates/expense', 'TemplateDetails'],
    ['tasks/configure/expense', 'QuickTaskEditor'],
    ['settings/advanced', 'AdvancedSettings'],
    ['settings/shortcuts', 'GestureVoiceSettings'],
  ]) {
    const state = getStateFromPath(path, linking.config);
    expect(state?.routes.map(route => route.name)).toEqual([
      'MainTabs',
      screen,
    ]);
  }
});

test('dashboard opens the dedicated app login with the normalized Gateway and workflow', () => {
  const parse = linking.getStateFromPath!;
  const base = 'https://office.example/team';
  const workflowId = '01234567-89ab-4def-8123-123456789abc';
  const path = 'auth/dashboard-login?' + new URLSearchParams({ base, workflow: workflowId });
  expect(linking.filter?.('evesense://' + path)).toBe(true);
  expect(linking.filter?.('evesense://auth')).toBe(false);
  expect(linking.filter?.('evesense://pair?d=example')).toBe(false);
  expect(parse(path, linking.config)?.routes).toEqual([
    { name: 'MainTabs' }, { name: 'GatewayAuth', params: { base, fromDashboard: true, workflowId } },
  ]);
  for (const badBase of ['http://office.example', 'https://user@office.example', 'https://office.example?next=bad']) {
    expect(parse('auth/dashboard-login?' + new URLSearchParams({ base: badBase }), linking.config)).toBeUndefined();
  }
});

test('Auto detects the draft immediately and stays automatic on the next capture', async () => {
  const profile = (id: string) => view.root.findAll(node => node.props.testID === `profile-${id}` && typeof node.props.onPress === 'function')[0];
  expect(profile('auto').props.accessibilityState.selected).toBe(true);
  await press('capture-task');
  const note = () => view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => note().props.onChangeText('Lưu hóa đơn ăn trưa 65000 đồng'));
  expect(profile('expense').props.accessibilityState.selected).toBe(true);
  const close = view.root.findAll(node => node.props.accessibilityLabel === 'Đóng' && typeof node.props.onPress === 'function')[0];
  await act(async () => close.props.onPress());
  await press('capture-task');
  expect(profile('auto').props.accessibilityState.selected).toBe(true);
  await act(async () => note().props.onChangeText('Ghi nhớ đồ: chìa khóa cất trong ngăn kéo'));
  expect(profile('inventory').props.accessibilityState.selected).toBe(true);
});

test('a cancelled mic touch leaves capture closed and labelled actions open the right draft', async () => {
  const permission = jest.spyOn(nativeMedia, 'requestCapturePermission').mockImplementation(() => new Promise(() => {}));
  const network = jest.spyOn(globalThis, 'fetch');
  await act(async () => { await useAppStore.setState({
    gestureSettings: { ...useAppStore.getState().gestureSettings, holdToTalk: true, holdToTalkAction: 'voice_assistant' },
  }); });
  const mic = () => view.root.findAll(node => node.props.testID === 'record-task' && typeof node.props.onPress === 'function')[0];
  await act(async () => {
    mic().props.onPressIn();
    mic().props.onPressOut(); // cancelled touch / scrolling: no completed press
  });
  expect(view.root.findByType(MultimodalDialogueSheet).props.visible).toBe(false);
  expect(permission).not.toHaveBeenCalled();
  await press('record-task');
  expect(view.root.findByType(MultimodalDialogueSheet).props).toMatchObject({ visible: true, triggerSource: 'push_to_talk' });
  await act(async () => {
    view.root.findAll(node => node.type === Modal && node.props.visible)[0].props.onShow();
  });
  expect(permission).toHaveBeenCalledWith('microphone');
  const close = view.root.findAll(node => node.props.accessibilityLabel === 'Đóng' && typeof node.props.onPress === 'function')[0];
  await act(async () => close.props.onPress());
  await press('discard-capture-draft');
  await press('write-task');
  expect(view.root.findByType(MultimodalDialogueSheet).props).toMatchObject({ visible: true, triggerSource: 'quick_chip' });
  await act(async () => {
    view.root.findAll(node => node.type === Modal && node.props.visible)[0].props.onShow();
  });
  expect(network).not.toHaveBeenCalled();
});

test('manual override stays locked while editing a conflicting note', async () => {
  await press('profile-calendar');
  await press('capture-task');
  const note = view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => note.props.onChangeText('Lưu hóa đơn 65000 đồng'));
  const calendar = view.root.findAll(node => node.props.testID === 'profile-calendar' && typeof node.props.onPress === 'function')[0];
  expect(calendar.props.accessibilityState.selected).toBe(true);
});

test('Settings persists Edge mode and confirmation saves the unsent note without a network call', async () => {
  await offlineQueue.clearAll();
  const network = jest.spyOn(globalThis, 'fetch');
  await press('tab-EveSenseSettings');
  await press('open-advanced-settings');
  expect(navigation.getCurrentRoute()?.name).toBe('AdvancedSettings');
  await press('routing-mode-edge_local');
  await act(async () => navigation.goBack());
  expect(useAppStore.getState().routingMode).toBe('edge_local');
  await act(async () => useAppStore.persist.rehydrate());
  expect(useAppStore.getState().routingMode).toBe('edge_local');
  await press('tab-EveSenseHome');
  await press('capture-task');
  const note = view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => note.props.onChangeText('Lưu hóa đơn Highlands Coffee 65000 đồng'));
  await press('confirm-capture');
  expect(network).not.toHaveBeenCalled();
  expect((await offlineQueue.getQueue())[0].payload).toMatchObject({ note: 'Lưu hóa đơn Highlands Coffee 65000 đồng', routingMode: 'edge_local', inferredIntent: 'expense' });
  expect(JSON.stringify(view.toJSON())).toContain('Đã lưu trữ độc lập');
});

test('chat details can expand and collapse without clearing the composed note', async () => {
  await press('capture-task');
  const note = () => view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
  const details = () => view.root.findAll(node => node.props.testID === 'chat-routing-details' && typeof node.props.onPress === 'function')[0];
  await act(async () => note().props.onChangeText('Ghi nhớ đồ: chìa khóa cất trong ngăn kéo'));
  expect(details().props.accessibilityState.expanded).toBe(false);
  await press('chat-routing-details');
  expect(details().props.accessibilityState.expanded).toBe(true);
  await press('chat-routing-details');
  expect(details().props.accessibilityState.expanded).toBe(false);
  expect(note().props.value).toBe('Ghi nhớ đồ: chìa khóa cất trong ngăn kéo');
});

test('wide chat composer retains submitted text, unsent text and a real image until explicit confirmation', async () => {
  await offlineQueue.clearAll();
  await act(async () => useAppStore.getState().setRoutingMode('edge_local'));
  await press('capture-task');
  const note = () => view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => note().props.onChangeText('Lưu hóa đơn Highlands Coffee 65000 đồng'));
  await press('chat-add-note');
  expect(note().props.value).toBe('');
  expect(await offlineQueue.getQueue()).toHaveLength(0);
  await act(async () => note().props.onChangeText('Thanh toán bằng thẻ'));
  await press('attach-image');
  await press('attach-other'); await press('advanced-attachment');
  const base64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/fFoAAAAASUVORK5CYII=';
  const image = view.root.findAll(node => node.props.testID === 'attachment-data-uri' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => image.props.onChangeText(`data:image/png;base64,${base64}`));
  await press('use-attached-image');
  const confirm = view.root.findAll(node => node.props.testID === 'confirm-capture' && typeof node.props.onPress === 'function')[0];
  expect(confirm.props.disabled).toBe(true);
  const preview = view.root.findAll(node => node.props.accessibilityLabel === 'Ảnh đính kèm xem trước' && typeof node.props.onLoad === 'function')[0];
  await act(async () => preview.props.onLoad());
  await press('chat-routing-details');
  await press('chat-routing-details');
  await press('confirm-capture');
  expect(await offlineQueue.getQueue()).toEqual([expect.objectContaining({ payload: expect.objectContaining({ note: 'Lưu hóa đơn Highlands Coffee 65000 đồng\nThanh toán bằng thẻ', imageBase64: base64, imageMimeType: 'image/png', routingMode: 'edge_local' }) })]);
});

test('editing a draft message preserves pending text, supports cancellation and sends the revised order once', async () => {
  const network = jest.spyOn(globalThis, 'fetch');
  await openLocalDraft();
  await typeDraft('Lưu hóa đơn 65000 đồng');
  await press('chat-add-note');
  await typeDraft('Thanh toán bằng thẻ');
  const first = messageMenus()[0];
  await press(first);
  await press('edit-draft-message');
  expect(draftInput().props.value).toBe('Lưu hóa đơn 65000 đồng');
  await typeDraft('Lưu hóa đơn 75000 đồng');
  const confirm = () => view.root.findAll(node => node.props.testID === 'confirm-capture' && typeof node.props.onPress === 'function')[0];
  expect(confirm().props.disabled).toBe(true);
  await press('cancel-edit-message');
  expect(draftInput().props.value).toBe('Thanh toán bằng thẻ');
  expect(JSON.stringify(view.toJSON())).toContain('Lưu hóa đơn 65000 đồng');
  await press(first);
  await press('edit-draft-message');
  await typeDraft('Lưu hóa đơn 75000 đồng');
  await press('chat-add-note');
  expect(draftInput().props.value).toBe('Thanh toán bằng thẻ');
  expect(await offlineQueue.getQueue()).toHaveLength(0);
  await press('confirm-capture');
  expect((await offlineQueue.getQueue())[0].payload.note).toBe('Lưu hóa đơn 75000 đồng\nThanh toán bằng thẻ');
  const menu = view.root.findAll(node => node.props.testID === first && typeof node.props.onPress === 'function')[0];
  expect(menu.props.disabled).toBe(true);
  expect(network).not.toHaveBeenCalled();
});

test('deleting a draft message requires confirmation and preserves other messages and the composer', async () => {
  const network = jest.spyOn(globalThis, 'fetch');
  await openLocalDraft();
  await typeDraft('ALPHA cần bỏ'); await press('chat-add-note');
  await typeDraft('BETA cần giữ'); await press('chat-add-note');
  await typeDraft('GAMMA đang gõ');
  const first = messageMenus()[0];
  await press(first); await press('delete-draft-message');
  expect(view.root.findAll(node => node.props.testID === 'confirm-capture' && typeof node.props.onPress === 'function')[0].props.disabled).toBe(true);
  expect(JSON.stringify(view.toJSON())).toContain('ALPHA cần bỏ');
  await press('cancel-delete-message');
  expect(draftInput().props.value).toBe('GAMMA đang gõ');
  expect(messageMenus()).toHaveLength(2);
  await press(first); await press('delete-draft-message'); await press('confirm-delete-message');
  expect(messageMenus()).toHaveLength(1);
  expect(draftInput().props.value).toBe('GAMMA đang gõ');
  await press('confirm-capture');
  expect((await offlineQueue.getQueue())[0].payload.note).toBe('BETA cần giữ\nGAMMA đang gõ');
  expect(network).not.toHaveBeenCalled();
});

test('photo viewer and cancelled retake preserve bytes, messages and an unfinished composer', async () => {
  AppState.currentState = 'active';
  const pick = jest.spyOn(nativeMedia, 'pickNativeImage').mockResolvedValue(undefined);
  const network = jest.spyOn(globalThis, 'fetch');
  await openLocalDraft();
  await typeDraft('Ghi nhớ đồ: chìa khóa'); await press('chat-add-note');
  await typeDraft('Trong ngăn kéo');
  await attachDraftPhoto();
  await press('open-photo-viewer');
  const viewer = () => view.root.findAll(node => node.props.testID === 'photo-viewer')[0];
  expect(viewer()).toBeDefined();
  expect(view.root.findAll(node => node.props.testID === 'confirm-capture' && typeof node.props.onPress === 'function')[0].props.disabled).toBe(true);
  expect(view.root.findAll(node => node.type === Modal && node.props.visible)).toHaveLength(1);
  expect(view.root.findAll(node => node.props.importantForAccessibility === 'no-hide-descendants').length).toBeGreaterThan(0);
  const fullImage = viewer().findAll(node => typeof node.props.onError === 'function')[0];
  await act(async () => fullImage.props.onError());
  expect(JSON.stringify(view.toJSON())).toContain(i18n.t('evesense.router.imageUnreadable'));
  await act(async () => view.root.findAll(node => node.type === Modal && node.props.visible)[0].props.onRequestClose());
  expect(viewer()).toBeUndefined();
  expect(draftInput().props.value).toBe('Trong ngăn kéo');
  await press('open-photo-viewer'); await press('retake-photo');
  expect(pick).toHaveBeenCalledWith('camera', expect.any(Function));
  expect(draftInput().props.value).toBe('Trong ngăn kéo');
  await press(messageMenus()[0]); await press('edit-draft-message');
  await typeDraft('Ghi nhớ đồ: chìa khóa dự phòng'); await press('chat-add-note');
  await press('confirm-capture');
  expect((await offlineQueue.getQueue())[0].payload).toMatchObject({ note: 'Ghi nhớ đồ: chìa khóa dự phòng\nTrong ngăn kéo', imageBase64: PHOTO_FIXTURE, imageMimeType: 'image/png' });
  expect(network).not.toHaveBeenCalled();
});

test('recording keeps the photo viewer closed and sending disabled until the recorder is stopped', async () => {
  AppState.currentState = 'active';
  const port: RecordingPort = {
    requestPermission: jest.fn(async () => undefined),
    start: jest.fn(async () => '/cache/evesense-test.m4a'),
    stop: jest.fn(async () => '/cache/evesense-test.m4a'),
    read: jest.fn(),
    removeOwned: jest.fn(async () => undefined),
    release: jest.fn(async () => undefined),
  };
  jest.spyOn(nativeMedia, 'requestCapturePermission').mockResolvedValue(undefined);
  jest.spyOn(nativeMedia, 'createNativeRecordingPort').mockResolvedValue(port);
  const network = jest.spyOn(globalThis, 'fetch');
  await openLocalDraft();
  await attachDraftPhoto();
  const photoButton = () => view.root.findAll(node => node.props.testID === 'open-photo-viewer' && typeof node.props.onPress === 'function')[0];
  expect(photoButton().props.disabled).toBe(false);
  await press('attach-image'); await press('attach-voice'); await press('attach-record');
  expect(port.start).toHaveBeenCalledTimes(1);
  expect(photoButton().props.disabled).toBe(true);
  expect(view.root.findAll(node => node.props.testID === 'photo-viewer')).toHaveLength(0);
  expect(view.root.findAll(node => node.props.testID === 'confirm-capture' && typeof node.props.onPress === 'function')[0].props.disabled).toBe(true);
  const close = view.root.findAll(node => node.props.accessibilityLabel === 'Đóng' && typeof node.props.onPress === 'function')[0];
  await act(async () => close.props.onPress());
  expect(port.stop).not.toHaveBeenCalled();
  expect(view.root.findAll(node => node.props.testID === 'record-audio' && typeof node.props.onPress === 'function')[0].props.disabled).toBe(false);
  expect(JSON.stringify(view.toJSON())).toContain(i18n.t('evesense.chatDraft.discardWhileRecording'));
  await press('discard-capture-draft');
  expect(port.stop).toHaveBeenCalledTimes(1);
  expect(port.read).not.toHaveBeenCalled();
  expect(network).not.toHaveBeenCalled();
});

test('keeping an unsent draft preserves edited and parked text, photo bytes and the final payload', async () => {
  const network = jest.spyOn(globalThis, 'fetch');
  await openLocalDraft();
  await typeDraft('Ghi nhớ đồ: chìa khóa'); await press('chat-add-note');
  await typeDraft('Trong ngăn kéo');
  await attachDraftPhoto();
  await press(messageMenus()[0]); await press('edit-draft-message');
  await typeDraft('Ghi nhớ đồ: chìa khóa dự phòng');
  await press('cancel-capture');
  expect(JSON.stringify(view.toJSON())).toContain(i18n.t('evesense.chatDraft.discardTitle'));
  expect(view.root.findByType(MultimodalDialogueSheet).props.visible).toBe(true);
  expect(view.root.findAll(node => node.props.testID === 'confirm-capture')).toHaveLength(0);
  expect(view.root.findAll(node => node.type === Modal && node.props.visible)).toHaveLength(1);
  expect(await offlineQueue.getQueue()).toHaveLength(0);
  await press('open-photo-viewer');
  await act(async () => view.root.findAll(node => node.type === Modal && node.props.visible)[0].props.onRequestClose());
  expect(view.root.findAll(node => node.props.testID === 'photo-viewer')).toHaveLength(0);
  expect(JSON.stringify(view.toJSON())).toContain(i18n.t('evesense.chatDraft.discardTitle'));
  await press('keep-capture-draft');
  expect(draftInput().props.value).toBe('Ghi nhớ đồ: chìa khóa dự phòng');
  await press('chat-add-note');
  expect(draftInput().props.value).toBe('Trong ngăn kéo');
  await press('confirm-capture');
  expect((await offlineQueue.getQueue())[0].payload).toMatchObject({
    note: 'Ghi nhớ đồ: chìa khóa dự phòng\nTrong ngăn kéo',
    imageBase64: PHOTO_FIXTURE,
  });
  await press('cancel-capture'); // an already saved receipt needs no discard step
  expect(view.root.findByType(MultimodalDialogueSheet).props.visible).toBe(false);
  expect(network).not.toHaveBeenCalled();
});

test('Back cancels the discard choice and an empty draft closes without a prompt', async () => {
  const network = jest.spyOn(globalThis, 'fetch');
  await openLocalDraft();
  await typeDraft('   ');
  await act(async () => view.root.findAll(node => node.type === Modal && node.props.visible)[0].props.onRequestClose());
  expect(view.root.findByType(MultimodalDialogueSheet).props.visible).toBe(false);
  await press('write-task');
  await typeDraft('Chưa thêm vào bong bóng');
  const back = async () => act(async () => view.root.findAll(node => node.type === Modal && node.props.visible)[0].props.onRequestClose());
  await back();
  expect(JSON.stringify(view.toJSON())).toContain(i18n.t('evesense.chatDraft.discardTitle'));
  await back();
  expect(view.root.findAll(node => node.props.testID === 'discard-draft-notice')).toHaveLength(0);
  expect(draftInput().props.value).toBe('Chưa thêm vào bong bóng');
  await press('cancel-capture');
  await press('discard-capture-draft');
  expect(view.root.findByType(MultimodalDialogueSheet).props.visible).toBe(false);
  await press('write-task');
  expect(draftInput().props.value).toBe('');
  expect(view.root.findAll(node => node.props.testID === 'discard-draft-notice')).toHaveLength(0);
  expect(await offlineQueue.getQueue()).toHaveLength(0);
  expect(network).not.toHaveBeenCalled();
});

test('a file-only draft requires discard consent and keeps the owned attachment on cancellation', async () => {
  AppState.currentState = 'active';
  jest.spyOn(nativeMedia, 'pickNativeDocument').mockResolvedValue({
    id: 'draft-test-file', name: 'ghi-chu.txt', mimeType: 'text/plain',
    byteLength: 4, base64: 'dGVzdA==', textContent: 'test',
    uri: 'file:///cache/evesense-test.txt', ownedCachePath: '/cache/evesense-test.txt',
  });
  const remove = jest.spyOn(nativeMedia, 'removeOwnedMedia').mockResolvedValue(undefined);
  const network = jest.spyOn(globalThis, 'fetch');
  await openLocalDraft();
  await press('attach-image'); await press('pick-document');
  await press('cancel-capture'); await press('keep-capture-draft');
  expect(JSON.stringify(view.toJSON())).toContain('ghi-chu.txt');
  expect(remove).not.toHaveBeenCalled();
  await press('cancel-capture'); await press('discard-capture-draft');
  expect(remove).toHaveBeenCalledWith('/cache/evesense-test.txt');
  expect(await offlineQueue.getQueue()).toHaveLength(0);
  expect(network).not.toHaveBeenCalled();
});

test('an unfinished advanced attachment is protected even before bytes are accepted', async () => {
  await openLocalDraft();
  await press('attach-image'); await press('attach-other'); await press('advanced-attachment');
  const input = view.root.findAll(node => node.props.testID === 'attachment-data-uri' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => input.props.onChangeText('data:image/png;base64,chua-nhap-xong'));
  await press('cancel-capture'); await press('keep-capture-draft');
  expect(input.props.value).toBe('data:image/png;base64,chua-nhap-xong');
  expect(await offlineQueue.getQueue()).toHaveLength(0);
});

test('closing an edit and starting another capture does not leak its parked composer or message actions', async () => {
  await openLocalDraft();
  await typeDraft('Nội dung cũ'); await press('chat-add-note');
  await typeDraft('Đang gõ trước đó');
  await press(messageMenus()[0]); await press('edit-draft-message');
  await typeDraft('Chưa lưu chỉnh sửa');
  const close = view.root.findAll(node => node.props.accessibilityLabel === 'Đóng' && typeof node.props.onPress === 'function')[0];
  await act(async () => close.props.onPress());
  await press('discard-capture-draft');
  await press('write-task');
  expect(draftInput().props.value).toBe('');
  expect(messageMenus()).toHaveLength(0);
  expect(view.root.findAll(node => node.props.testID === 'cancel-edit-message')).toHaveLength(0);
  await typeDraft('Chỉ giữ lượt mới'); await press('confirm-capture');
  expect((await offlineQueue.getQueue())[0].payload.note).toBe('Chỉ giữ lượt mới');
});


async function saveTask(input: SaveQuickTaskInput) {
  let id = '';
  await act(async () => { id = await useAppStore.getState().saveQuickTask(input); });
  return id;
}
async function saveConnection(input: SaveConnectionInput) {
  let id = '';
  await act(async () => { id = await useAppStore.getState().saveConnection(input); });
  return id;
}

test('all seven templates are discoverable and archive controls persist only after saving', async () => {
  await press('open-template-library');
  for (const template of EVE_SENSE_TEMPLATES) {
    expect(view.root.findAll(node => node.props.testID === `view-template-${template.id}`).length).toBeGreaterThan(0);
  }
  await press('view-template-conversation_journal'); await press('install-template');
  expect(useAppStore.getState().quickTasks).toHaveLength(0);
  const toggle = view.root.findAll(node => node.props.testID === 'archive-enabled' && typeof node.props.onValueChange === 'function')[0];
  expect(toggle.props.value).toBe(false);
  await act(async () => toggle.props.onValueChange(true));
  const destination = view.root.findAll(node => node.props.label === i18n.t('evesense.archive.destination') && typeof node.props.onSelect === 'function')[0];
  await act(async () => destination.props.onSelect('local'));
  await press('save-quick-task');
  await act(async () => useAppStore.persist.rehydrate());
  expect(useAppStore.getState().quickTasks[0].archive).toMatchObject({ enabled: true, destination: 'local', policyId: 'conversation-v1' });
});

test('save-only archives ordered messages without queue/network and gallery sharing/deletion requires actions', async () => {
  await offlineQueue.clearAll();
  const network = jest.spyOn(globalThis, 'fetch');
  const preset = EVE_SENSE_TEMPLATES.find(item => item.id === 'conversation_journal')!;
  const id = await saveTask({ templateId: preset.id, settings: {
    ...preset.defaults, name: 'QA Conversation', archive: { ...preset.defaults.archive!, enabled: true },
  } });
  let saved: Parameters<typeof evidenceArchive.save>[0] | undefined;
  const entry: EvidenceArchiveEntry = { id: 'session-12345678', revisionId: 'rev-12345678', title: 'QA Conversation',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), status: 'cloud_pending', bytes: 400, fileCount: 0 };
  jest.spyOn(evidenceArchive, 'save').mockImplementation(async input => {
    saved = input; entry.eventId = input.eventId;
    await useAppStore.getState().replaceEvidenceArchiveEntries([entry]); return entry;
  });
  jest.spyOn(evidenceArchive, 'finish').mockResolvedValue(entry);
  jest.spyOn(evidenceArchive, 'read').mockImplementation(async () => ({ entry,
    manifest: { version: 1, eventId: saved!.eventId, title: entry.title, timestamp: entry.createdAt,
      destination: 'both', policyId: 'conversation-v1', keepsConversation: true, messages: saved!.conversation!, files: [] },
    receipt: undefined, files: [], messages: saved!.conversation!,
  }));
  const remove = jest.spyOn(evidenceArchive, 'remove').mockImplementation(async () => { await useAppStore.getState().replaceEvidenceArchiveEntries([]); });
  const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
  await press(`run-task-${id}`);
  await typeDraft('Lời nhắn thứ nhất'); await press('chat-add-note'); await typeDraft('Đoạn đang gõ');
  await press('confirm-capture');
  expect(saved!.conversation?.map(m => m.text)).toEqual(['Lời nhắn thứ nhất', 'Đoạn đang gõ']);
  expect(await offlineQueue.getQueue()).toHaveLength(0);
  expect(network).not.toHaveBeenCalled();
  await press('cancel-capture');
  await act(async () => useAppStore.persist.rehydrate());
  await press('tab-Activity');
  expect(navigation.getCurrentRoute()?.name).toBe('Activity');
  const archiveSegment = view.root.findAll(node => node.props.accessibilityRole === 'tab' && node.props.accessibilityLabel === 'Hồ sơ' && typeof node.props.onPress === 'function')[0];
  await act(async () => archiveSegment.props.onPress());
  await press(`open-archive-${entry.id}`);
  expect(JSON.stringify(view.toJSON())).toContain('Lời nhắn thứ nhất');
  await press('share-archive-conversation');
  expect(share).toHaveBeenCalledWith({ message: expect.stringContaining('Đoạn đang gõ') });
  await press(`remove-archive-${entry.id}`);
  expect(remove).not.toHaveBeenCalled();
  await press(`confirm-remove-archive-${entry.id}`);
  expect(remove).toHaveBeenCalledTimes(1);
  expect(useAppStore.getState().evidenceArchiveEntries).toHaveLength(0);
  expect(network).not.toHaveBeenCalled();
});

test('expense evidence requires an actual decoded image before confirmation', async () => {
  const preset = EVE_SENSE_TEMPLATES.find(item => item.id === 'expense_evidence')!;
  const id = await saveTask({ templateId: preset.id, settings: { ...preset.defaults, name: 'Receipt evidence' } });
  await press(`run-task-${id}`); await typeDraft('Hoa don 65000 VND');
  const confirm = () => view.root.findAll(node => node.props.testID === 'confirm-capture' && typeof node.props.onPress === 'function')[0];
  expect(confirm().props.disabled).toBe(true);
  await attachDraftPhoto();
  expect(confirm().props.disabled).toBe(false);
  expect(view.root.findAll(node => node.props.testID === 'save-capture-archive')).toHaveLength(0); // archive is OFF
});

test('installed tasks use their chosen connection and a fresh event ID for every run', async () => {
  await saveConnection({ name: 'Default endpoint', provider: 'make', webhookUrl: 'https://example.invalid/default' });
  const connectionId = await saveConnection({ name: 'Chosen endpoint', provider: 'make', webhookUrl: 'https://example.invalid/chosen' });
  const preset = EVE_SENSE_TEMPLATES.find(item => item.id === 'conversation_journal')!;
  const id = await saveTask({ templateId: preset.id, settings: {
    ...preset.defaults, name: 'Cloud journal', connectionId, archive: { ...preset.defaults.archive!, enabled: true },
  } });
  const entry: EvidenceArchiveEntry = { id: 'session-abcdef12', revisionId: 'rev-abcdef12', title: 'Cloud journal',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), bytes: 300, fileCount: 0, status: 'cloud_pending' };
  jest.spyOn(evidenceArchive, 'save').mockResolvedValue(entry);
  jest.spyOn(evidenceArchive, 'markAttempted').mockResolvedValue(undefined);
  jest.spyOn(evidenceArchive, 'finish').mockResolvedValue(entry);
  const events: string[] = [];
  const fetch = jest.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    const body = JSON.parse(String(init?.body)); events.push(body.eventId);
    expect(body.archive).toMatchObject({ enabled: true, policyId: 'conversation-v1', extraFileCount: 0 });
    expect(body.conversation).toEqual([expect.objectContaining({ role: 'user', text: expect.stringContaining('Run') })]);
    return { ok: true, status: 200, json: async () => ({ status: 'SUCCESS', eventId: body.eventId, aiReply: 'Confirmed reply',
      evidence: { policyId: 'conversation-v1', requestSnapshot: { id: 'conversation_drive_id' } } }) } as Response;
  });
  for (const text of ['Run one', 'Run two']) {
    await press(`run-task-${id}`); await typeDraft(text); await press('confirm-capture'); await press('cancel-capture');
  }
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch.mock.calls.every(([url]) => url === 'https://example.invalid/chosen')).toBe(true);
  expect(new Set(events).size).toBe(2);
  expect(events).not.toContain(id);
});

test('backup sharing requires explicit private-data consent and never sends a webhook', async () => {
  const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
  const network = jest.spyOn(globalThis, 'fetch');
  await press('tab-EveSenseSettings');
  await press('open-backup-sheet');
  const exportButton = () => view.root.findAll(node => node.props.testID === 'export-configuration' && typeof node.props.onPress === 'function')[0];
  expect(exportButton().props.disabled).toBe(true);
  await press('export-configuration');
  expect(share).not.toHaveBeenCalled();
  const consent = view.root.findAll(node => node.props.testID === 'backup-sensitive-consent' && typeof node.props.onValueChange === 'function')[0];
  await act(async () => consent.props.onValueChange(true));
  // FR-ERR-03: no export without a password of at least 8 characters.
  expect(exportButton().props.disabled).toBe(true);
  const password = view.root.findAll(node => node.props.testID === 'backup-password' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => password.props.onChangeText('correct horse'));
  await press('export-configuration');
  expect(share).toHaveBeenCalledTimes(1);
  const shared = share.mock.calls[0][0].message!;
  expect(JSON.parse(shared).format).toBe('evesense.configuration.encrypted');
  expect(shared).not.toContain('webhookUrl');
  expect(JSON.parse(await decryptBackup(shared, 'correct horse')).format).toBe('evesense.configuration');
  await expect(decryptBackup(shared, 'wrong password')).rejects.toThrow('wrongPassword');
  expect(network).not.toHaveBeenCalled();
});

test('backup restore previews configuration and changes nothing until explicit confirmation', async () => {
  const network = jest.spyOn(globalThis, 'fetch');
  await act(async () => { await useAppStore.setState({ connections: [], fontScale: 'small', globalControlSize: 'sm', headerSize: 'sm' }); });
  const original = createConfigurationBackup(useAppStore.getState());
  await act(async () => { await useAppStore.setState({ fontScale: 'large', globalControlSize: 'lg', headerSize: 'lg' }); });
  await press('tab-EveSenseSettings');
  await press('open-backup-sheet');
  await press('open-configuration-import');
  const input = () => view.root.findAll(node => node.props.testID === 'configuration-import-input' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => input().props.onChangeText(original));
  await press('inspect-configuration');
  expect(useAppStore.getState().fontScale).toBe('large');
  await press('request-configuration-restore');
  const dialog = view.root.findAll(node => node.props.visible && node.props.title === i18n.t('evesense.backup.restoreTitle') && typeof node.props.onConfirm === 'function')[0];
  expect(dialog).toBeDefined();
  expect(useAppStore.getState().fontScale).toBe('large');
  await act(async () => dialog.props.onConfirm());
  expect(useAppStore.getState()).toMatchObject({ fontScale: 'small', globalControlSize: 'sm', headerSize: 'sm' });
  await act(async () => useAppStore.persist.rehydrate());
  expect(useAppStore.getState().fontScale).toBe('small');
  expect(network).not.toHaveBeenCalled();
});

test('editing an import after inspection removes the restore action until revalidated', async () => {
  const original = createConfigurationBackup(useAppStore.getState());
  await press('tab-EveSenseSettings');
  await press('open-backup-sheet');
  await press('open-configuration-import');
  const input = () => view.root.findAll(node => node.props.testID === 'configuration-import-input' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => input().props.onChangeText(original));
  await press('inspect-configuration');
  expect(view.root.findAll(node => node.props.testID === 'request-configuration-restore').length).toBeGreaterThan(0);
  await act(async () => input().props.onChangeText('{broken'));
  expect(view.root.findAll(node => node.props.testID === 'request-configuration-restore')).toHaveLength(0);
  await press('inspect-configuration');
  expect(JSON.stringify(view.toJSON())).toContain('Không dùng được bản sao');
});

test('legacy AI replies remain visible while an uncorrelated HTTP receipt stays unconfirmed', async () => {
  const network = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: true, status: 200,
    json: async () => ({ status: 'SUCCESS', aiReply: 'Legacy assistant response' }),
  } as Response);
  await act(async () => {
    await useAppStore.setState({ connections: [] });
    await useAppStore.getState().saveConnection({ name: 'Make test', provider: 'make', webhookUrl: 'https://example.com/test' });
  });
  await press('capture-task');
  const note = view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => note.props.onChangeText('Ghi nhớ đồ: sổ tay trên bàn'));
  await press('confirm-capture');
  expect(network).toHaveBeenCalledTimes(1);
  const rendered = JSON.stringify(view.toJSON());
  expect(rendered).toContain('Legacy assistant response');
  expect(rendered).toContain('Chưa có xác nhận xử lý nghiệp vụ');
  expect(rendered).toContain('Đóng biên nhận');
  const closeReceipt = view.root.findAll(node => node.props.testID === 'confirm-capture' && typeof node.props.onPress === 'function')[0];
  expect(closeReceipt.props.disabled).toBe(false);
  expect(view.root.findAll(node => node.type === Modal && node.props.visible).length).toBe(1);
  await press('confirm-capture');
  expect(network).toHaveBeenCalledTimes(1);
  expect(view.root.findAll(node => node.type === Modal && node.props.visible).length).toBe(0);
});

test('native image decode failure blocks confirmation and preserves the composed note', async () => {
  await offlineQueue.clearAll();
  await press('capture-task');
  const note = () => view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => note().props.onChangeText('Keep this note even if the image is broken'));
  await press('attach-image');
  await press('attach-other'); await press('advanced-attachment');
  const image = view.root.findAll(node => node.props.testID === 'attachment-data-uri' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => image.props.onChangeText('data:image/png;base64,iVBORw0KGgoAAAAA'));
  await press('use-attached-image');
  const preview = view.root.findAll(node => node.props.accessibilityLabel === 'Ảnh đính kèm xem trước' && typeof node.props.onError === 'function')[0];
  const oldLoad = preview.props.onLoad;
  await act(async () => preview.props.onError());
  const confirm = () => view.root.findAll(node => node.props.testID === 'confirm-capture' && typeof node.props.onPress === 'function')[0];
  expect(confirm().props.disabled).toBe(true);
  await press('confirm-capture');
  expect(await offlineQueue.getQueue()).toHaveLength(0);
  expect(note().props.value).toBe('Keep this note even if the image is broken');
  expect(JSON.stringify(view.toJSON())).toContain('Ảnh chưa đọc được');
  await press('remove-attachment');
  await act(async () => oldLoad());
  expect(view.root.findAll(node => node.props.testID === 'remove-attachment')).toHaveLength(0);
  expect(note().props.value).toBe('Keep this note even if the image is broken');
});

test('shortcut settings open from Settings with a real try-out, not a simulation', async () => {
  await press('tab-EveSenseSettings');
  await press('open-gesture-settings');
  expect(navigation.getCurrentRoute()?.name).toBe('GestureVoiceSettings');
  const rendered = JSON.stringify(view.toJSON());
  expect(rendered).toContain('Không lưu, không gửi đi đâu');
  expect(rendered).not.toContain('mô phỏng');
  expect(rendered).not.toContain('Mô phỏng');
  expect(rendered).not.toContain('buông tay để gửi ngay');
  expect(rendered).not.toContain('Đã nhận diện lệnh thoại');
  expect(rendered).toContain('Chưa hỗ trợ');
  expect(view.root.findAll(node => node.props.testID === 'try-mic').length).toBeGreaterThan(0);
  expect(view.root.findAll(node => node.props.testID === 'try-shake').length).toBeGreaterThan(0);
});

test('a workflow review becomes an editable form and sends typed corrections on the next explicit confirmation', async () => {
  const connectionId = await saveConnection({ name: 'Form workflow', provider: 'make', webhookUrl: 'https://example.invalid/form-review' });
  const preset = EVE_SENSE_TEMPLATES.find(item => item.id === 'conversation_journal')!;
  const taskId = await saveTask({ templateId: preset.id, settings: { ...preset.defaults, name: 'Form review', connectionId } });
  const payloads: Record<string, unknown>[] = [];
  const network = jest.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    const body = JSON.parse(String(init?.body));
    if (body.event === 'evesense.ping') return { ok: true, status: 200, json: async () => ({ status: 'SUCCESS' }) } as Response;
    payloads.push(body);
    return { ok: true, status: 200, json: async () => payloads.length === 1
      ? { eventId: body.eventId, status: 'REVIEW_REQUIRED', aiReply: 'Bổ sung số lượng.',
          fields: { customer: 'An', quantity: null, paid: false },
          fieldSchema: [{ key: 'quantity', label: 'Số lượng', type: 'number', required: true }] }
      : { eventId: body.eventId, status: 'SUCCESS', aiReply: 'Đã nhận chỉnh sửa.', fields: body.data.fields },
    } as Response;
  });
  await press(`run-task-${taskId}`);
  await typeDraft('Phiếu giao hàng thử nghiệm');
  await press('confirm-capture');
  expect(payloads).toHaveLength(1);
  const confirm = () => view.root.findAll(node => node.props.testID === 'confirm-capture' && typeof node.props.onPress === 'function')[0];
  expect(confirm().props.disabled).toBe(true);
  await press('draft-field-workflow-quantity');
  const value = view.root.findAll(node => node.props.testID === 'workflow-field-value' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => value.props.onChangeText('4'));
  await press('workflow-field-save');
  expect(payloads).toHaveLength(1);
  expect(confirm().props.disabled).toBe(false);
  await press('confirm-capture');
  expect(payloads).toHaveLength(2);
  expect(payloads[1]).toMatchObject({ eventId: payloads[0].eventId, data: { fields: { quantity: 4, paid: false, customer: 'An' } } });
  expect(network.mock.calls.every(([url]) => String(url).startsWith('https://example.invalid/'))).toBe(true);
});

test('the same content sent again as a new capture asks once, then a second tap sends it', async () => {
  const network = jest.spyOn(globalThis, 'fetch');
  await AsyncStorage.removeItem('@evesense_dispatch_history_v1');
  await openLocalDraft();
  await typeDraft('Đổ xăng 200k');
  await press('confirm-capture');
  expect(await offlineQueue.getQueue()).toHaveLength(1);
  // Typing after a finished send starts a new capture with a new event ID.
  await typeDraft('Đổ xăng 200k');
  await press('confirm-capture');
  expect(JSON.stringify(view.toJSON())).toContain('Bạn vừa gửi nội dung giống hệt');
  expect(await offlineQueue.getQueue()).toHaveLength(1);
  await press('confirm-capture');
  expect(await offlineQueue.getQueue()).toHaveLength(2);
  expect(network).not.toHaveBeenCalled();
});

test('different content right after a send goes through without a warning', async () => {
  await AsyncStorage.removeItem('@evesense_dispatch_history_v1');
  await openLocalDraft();
  await typeDraft('Đổ xăng 200k');
  await press('confirm-capture');
  await typeDraft('Đổ xăng 300k');
  await press('confirm-capture');
  expect(JSON.stringify(view.toJSON())).not.toContain('Bạn vừa gửi nội dung giống hệt');
  expect(await offlineQueue.getQueue()).toHaveLength(2);
});
