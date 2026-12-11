import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { MultimodalDialogueSheet } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import type { MultimodalDialogueSheetProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import { historyFor, parseSuggestions, recordTurn } from '@/services/evesense/chatTurns';

const connection = { id: 'c1', name: 'n8n', provider: 'n8n' } as MultimodalDialogueSheetProps['boundConnection'];
const onConfirmDispatch = jest.fn(async (_draft: Parameters<MultimodalDialogueSheetProps['onConfirmDispatch']>[0]) => undefined);

const base: MultimodalDialogueSheetProps = {
  visible: true,
  onClose: jest.fn(),
  selectedTask: null,
  activeProfileLabel: 'Tự động',
  activeProfileColor: '#000000',
  destinationLabel: 'n8n',
  triggerSource: 'quick_chip',
  routingMode: 'hybrid_auto',
  inferredIntent: 'auto',
  boundConnection: connection,
  onDraftChange: jest.fn(),
  onConfirmDispatch,
  isTransmitting: false,
  transmissionFeedback: { type: 'idle', message: '' },
};

let view: TestRenderer.ReactTestRenderer;
const sheet = (props: Partial<MultimodalDialogueSheetProps>) => (
  <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 24, bottom: 0, left: 0, right: 0 } }}>
    <MultimodalDialogueSheet {...base} {...props} />
  </SafeAreaProvider>
);
const update = (props: Partial<MultimodalDialogueSheetProps>) => act(async () => view.update(sheet(props)));
const find = (testID: string, handler = 'onPress') =>
  view.root.findAll(node => node.props.testID === testID && typeof node.props[handler] === 'function')[0];
const type = (value: string) => act(async () => find('capture-note', 'onChangeText').props.onChangeText(value));
const text = () => JSON.stringify(view.toJSON());

beforeAll(() => i18n.changeLanguage('vi'));
beforeEach(async () => {
  onConfirmDispatch.mockClear();
  await act(async () => {
    view = TestRenderer.create(sheet({}), {
      createNodeMock: () => ({ blur: jest.fn(), scrollTo: jest.fn(), scrollToEnd: jest.fn() }),
    });
  });
});
afterEach(async () => {
  await act(async () => view.unmount());
});

const asked: MultimodalDialogueSheetProps['transmissionFeedback'] = {
  type: 'error',
  message: 'Cần bổ sung',
  processingState: 'review_required',
  reply: 'Ai trả tiền?',
  suggestions: ['Tôi trả', 'Chia đều'],
};

test('a question from the AI shows tappable answers, and one tap sends the answer with the context', async () => {
  await type('Ăn trưa 200k');
  await update({ isTransmitting: true });
  expect(text()).toContain(i18n.t('evesense.chat.thread.waiting', { destination: 'n8n' }));
  await update({ transmissionFeedback: asked });
  expect(text()).toContain('Ai trả tiền?');
  expect(text()).not.toContain('Cần bổ sung');

  await act(async () => find('suggestion-1').props.onPress());
  expect(onConfirmDispatch).toHaveBeenCalledTimes(1);
  const draft = onConfirmDispatch.mock.calls[0][0];
  expect(draft.note).toBe('Ăn trưa 200k\nChia đều');
  expect(draft.history).toEqual([
    { role: 'user', text: 'Ăn trưa 200k' },
    { role: 'assistant', text: 'Ai trả tiền?' },
  ]);
});

test('writing after a reply keeps the exchange on screen and reminds the same destination of it', async () => {
  await type('Mua sữa');
  await update({ transmissionFeedback: { type: 'success', message: 'Xong', processingState: 'completed', reply: 'Đã ghi sữa.' } });
  await type('Thêm bánh');
  expect(view.root.findAll(node => node.props.testID === 'past-turn').length).toBeGreaterThan(0);
  expect(text()).toContain('Đã ghi sữa.');
  const onDraftChange = base.onDraftChange as jest.Mock;
  await update({});
  expect(onDraftChange.mock.calls.at(-1)[0].history).toEqual([
    { role: 'user', text: 'Mua sữa' },
    { role: 'assistant', text: 'Đã ghi sữa.' },
  ]);
  // Another destination has not received it, so it is not told.
  await update({ boundConnection: { ...connection!, id: 'c2' } });
  expect(onDraftChange.mock.calls.at(-1)[0].history).toBeUndefined();
});

test('closing the chat forgets the conversation', async () => {
  await type('Mua sữa');
  await update({ transmissionFeedback: { type: 'success', message: 'Xong', processingState: 'completed', reply: 'Đã ghi.' } });
  await update({ visible: false });
  await update({ visible: true });
  expect(view.root.findAll(node => node.props.testID === 'past-turn')).toHaveLength(0);
});

test('history holds only masked turns the destination already has', () => {
  let turns = recordTurn([], { key: 'a', user: 'thẻ 4111 1111 1111 1111', destination: 'c1', remote: true });
  turns = recordTurn(turns, { key: 'b', user: 'giữ trên máy', destination: 'c1', remote: false });
  turns = recordTurn(turns, { key: 'a', user: 'thẻ 4111 1111 1111 1111', reply: 'ok', destination: 'c1', remote: true });
  expect(turns).toHaveLength(2);
  const history = historyFor(turns, 'c1');
  expect(history.map(item => item.role)).toEqual(['user', 'assistant']);
  expect(history[0].text).not.toContain('4111 1111 1111 1111');
  expect(historyFor(turns, undefined)).toEqual([]);
});

test('suggestions are a few short, distinct strings', () => {
  expect(parseSuggestions({ suggestions: [' Có ', 'Có', 'Không', 5, '', 'x'.repeat(61), 'A', 'B', 'C'] })).toEqual([
    'Có',
    'Không',
    'A',
    'B',
  ]);
  expect(parseSuggestions({ suggestions: 'Có' })).toEqual([]);
  expect(parseSuggestions(undefined)).toEqual([]);
});
