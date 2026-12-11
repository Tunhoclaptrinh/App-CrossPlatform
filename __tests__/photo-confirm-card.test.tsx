import React from 'react';
import { Image, StyleSheet } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Palette } from '@/constants';
import { useAppStore } from '@/hooks/useAppStore';
import i18n from '@/i18n';
import { MultimodalDialogueSheet } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import * as tools from '@/services/device/captureTools';
import * as nativeMedia from '@/services/evesense/nativeMedia';
import type { QuickTask } from '@/types/evesense';

const task: QuickTask = {
  id: 'photo-style', templateId: 'expense', templateVersion: 1, name: 'Hóa đơn / chi tiêu',
  pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: false,
  createdAt: '2026-12-12T00:00:00Z', updatedAt: '2026-12-12T00:00:00Z',
};
let view: TestRenderer.ReactTestRenderer;
const dispatch = jest.fn().mockResolvedValue(undefined);
const button = (id: string) => view.root.findAll(node => node.props.testID === id && typeof node.props.onPress === 'function')[0];
const press = async (id: string) => { await act(async () => button(id).props.onPress()); };

beforeEach(async () => {
  await i18n.changeLanguage('vi');
  useAppStore.setState({ quickTasks: [task], themeMode: 'light', themeStyle: 'default' });
  jest.spyOn(nativeMedia, 'pickNativeImage').mockResolvedValue({ base64: 'test-photo', mimeType: 'image/png', uri: 'data:image/png;base64,test-photo' });
  jest.spyOn(tools, 'hasCaptureTools').mockReturnValue(true);
  jest.spyOn(tools, 'recognizeText').mockResolvedValue('TỔNG CỘNG: 45.000 đ');
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network disabled'));
  dispatch.mockClear();
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, right: 0, bottom: 0, left: 0 } }}>
        <MultimodalDialogueSheet visible onClose={jest.fn()} selectedTask={task} activeProfileLabel={task.name}
          activeProfileColor="#000000" destinationLabel="Trên máy" routingMode="edge_local" inferredIntent="expense"
          isTransmitting={false} transmissionFeedback={{ type: 'idle', message: '' }} onDraftChange={jest.fn()} onPickTask={jest.fn()} onConfirmDispatch={dispatch} />
      </SafeAreaProvider>,
    );
  });
  await press('attach-image');
  await press('pick-photos');
  const image = view.root.findAllByType(Image).find(node => typeof node.props.onLoad === 'function')!;
  await act(async () => image.props.onLoad());
});
afterEach(async () => {
  await act(async () => view?.unmount());
  jest.restoreAllMocks();
});

test('photo confirmation uses a quiet frame and keeps the primary and secondary actions', async () => {
  const photo = button('open-photo-viewer');
  const card = StyleSheet.flatten(photo.parent!.props.style);
  expect(card).toMatchObject({ borderWidth: 1, backgroundColor: Palette.white });
  expect(card.borderColor).toMatch(/0\.25\)$/);
  expect(card.elevation).toBeLessThanOrEqual(1);
  const links = view.root.findAllByType(TextLinkButton);
  expect(links.map(node => node.props.testID)).toEqual(expect.arrayContaining(['confirm-change-task', 'confirm-details']));
  const confirm = view.root.findAll(node => node.props.testID === 'confirm-capture' && typeof node.props.title === 'string')[0];
  expect(confirm.props.variant ?? 'primary').toBe('primary');
  expect(confirm.props.disabled).toBe(false);
  expect(button('edit-photo').props.disabled).toBe(false);
  await press('confirm-change-task');
  expect(view.root.findAll(node => node.props.testID === 'confirm-task-list').length).toBeGreaterThan(0);
  await press('remove-attachment');
  expect(button('open-photo-viewer')).toBeUndefined();
  expect(dispatch).not.toHaveBeenCalled();
});
