import React from 'react';
import { AppState } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { DEFAULT_VOICE_SETTINGS } from '@/types/evesense';
import * as native from '@/services/evesense/nativeMedia';
import * as speech from '@/services/device/eveSenseDevice';
import * as reminders from '@/services/evesense/quickReminder';
import * as scheduler from '@/services/device/reminders';
import { captureDrafts } from '@/services/evesense/captureDrafts';
import { useSmartSpeaker, FOLLOW_UP_MS } from '@/screens/EveSenseHome/components/HandsFree/useSmartSpeaker';
import { estimateSpeechMs } from '@/screens/EveSenseHome/components/HandsFree/useFollowUpListening';
import { acquireMicrophone, microphoneOwner } from '@/screens/EveSenseHome/components/HandsFree/microphoneLease';
import { useHandsFreeEntry, ENTRY_COOLDOWN_MS } from '@/screens/EveSenseHome/components/HandsFree/useHandsFreeEntry';

type Options = Parameters<typeof native.createNativeDictation>[0];
let view: TestRenderer.ReactTestRenderer;
let speaker: ReturnType<typeof useSmartSpeaker>;
let sessions: Array<{ options: Options; dispose: jest.Mock }>;
let appListeners: Array<(state: string) => void>;
const review = jest.fn();
const activity = jest.fn();
const close = jest.fn();
function Probe({ active = true, reply }: { active?: boolean; reply?: string }) {
  speaker = useSmartSpeaker({ active, offline: true, reply, onReview: review, onOpenActivity: activity, onClose: close });
  return null;
}
async function mount(reply?: string) { await act(async () => { view = TestRenderer.create(<Probe reply={reply} />); }); }
const advance = async (ms: number) => { await act(async () => { jest.advanceTimersByTime(ms); }); };
async function say(value: string) {
  const session = sessions.at(-1)!;
  expect(session).toBeDefined();
  await act(async () => { session.options.onText(value); session.options.onStop(); });
  await advance(1000);
}
async function readBack() {
  const call = jest.mocked(speech.speak).mock.calls.at(-1)!;
  expect(call).toBeDefined();
  await advance(estimateSpeechMs(call[0], speech.VOICE_TUNING[call[1]].rate * (call[2] ?? 1)));
}
async function wake() { await act(async () => speaker.wake()); }
async function expense() { await wake(); await say('ghi chi tiêu 45 nghìn ăn trưa'); }

beforeEach(async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-12-12T10:00:00+07:00'));
  sessions = [];
  appListeners = [];
  review.mockClear(); activity.mockClear(); close.mockClear();
  await AsyncStorage.clear();
  await i18n.changeLanguage('vi');
  Object.defineProperty(AppState, 'currentState', { configurable: true, value: 'active', writable: true });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
    const call = listener as (state: string) => void;
    appListeners.push(call);
    return { remove: () => { appListeners = appListeners.filter(item => item !== call); } };
  });
  useAppStore.setState({ voiceSettings: { ...DEFAULT_VOICE_SETTINGS, continuousConversation: false }, routingMode: 'edge_local' });
  jest.spyOn(native, 'createNativeDictation').mockImplementation(async options => {
    const session = { options, dispose: jest.fn() };
    sessions.push(session);
    return { start: jest.fn(async () => options.onReady()), stop: jest.fn(), dispose: session.dispose };
  });
  jest.spyOn(speech, 'speak').mockResolvedValue('ok');
  jest.spyOn(speech, 'stopSpeaking').mockImplementation(() => undefined);
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('No network in speaker tests'));
});
afterEach(async () => {
  await act(async () => view?.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
  expect(microphoneOwner()).toBeUndefined();
});

test('tap wakes, expense is read back, only a later send opens the existing review flow', async () => {
  await mount();
  expect(speaker.phase).toBe('waiting');
  expect(sessions).toHaveLength(0);
  await expense();
  expect(speaker.phase).toBe('speaking');
  expect(speech.speak).toHaveBeenCalledWith(expect.stringContaining('45.000'), 'female_warm', 1, 'vi-VN');
  expect(review).not.toHaveBeenCalled();
  expect(sessions[0].options.offline).toBe(true);
  expect(sessions[0].dispose).toHaveBeenCalled();
  await readBack();
  expect(speaker.phase).toBe('listening');
  await say('gửi');
  expect(review).toHaveBeenCalledTimes(1);
  expect(review).toHaveBeenCalledWith(expect.stringContaining('45k'), { templateId: 'expense', intent: 'expense', amount: 45000 });
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test.each(['hủy', 'thôi', 'bỏ', 'Hey Eve hủy'])('%s cancels the pending action without review or reminder', async command => {
  await mount(); await expense(); await readBack(); await say(command);
  expect(speaker.phase).toBe('waiting');
  expect(speaker.pending).toBeUndefined();
  expect(review).not.toHaveBeenCalled();
});

test('wake recognition is prefix-only and ignores case/accents; control words win over the prefix', async () => {
  useAppStore.setState({ voiceSettings: { ...DEFAULT_VOICE_SETTINGS, wakeWordEnabled: true, continuousConversation: false } });
  await mount();
  expect(speaker.phase).toBe('waiting');
  await say('một lời nhắn có Hey Eve ở giữa');
  expect(speech.speak).not.toHaveBeenCalled();
  await say('HÉY ÈVE ghi chi tiêu 45 nghìn ăn trưa');
  expect(speaker.phase).toBe('speaking');
  await readBack();
  await say('Hey Eve đồng ý');
  expect(review).toHaveBeenCalledTimes(1);
});

test('wake word alone during command listening is ignored and TTS cannot wake/confirm itself', async () => {
  useAppStore.setState({ voiceSettings: { ...DEFAULT_VOICE_SETTINGS, wakeWordEnabled: true, continuousConversation: false } });
  await mount(); await wake(); await say('Hey Eve');
  expect(speaker.phase).toBe('listening');
  expect(speech.speak).not.toHaveBeenCalled();
  const stale = sessions.at(-1)!;
  await say('ghi chi tiêu 45 nghìn ăn trưa');
  const count = sessions.length;
  await act(async () => { stale.options.onText('Hey Eve gửi'); stale.options.onStop(); });
  await advance(1000);
  expect(sessions).toHaveLength(count);
  expect(review).not.toHaveBeenCalled();
});

test('an amount correction is read back again and the revised amount alone goes to review', async () => {
  await mount(); await expense(); await readBack();
  await say('sửa số tiền thành 90 nghìn');
  expect(speech.speak).toHaveBeenLastCalledWith(expect.stringContaining('90.000'), expect.any(String), 1, 'vi-VN');
  expect(review).not.toHaveBeenCalled();
  await readBack(); await say('đồng ý');
  expect(review).toHaveBeenCalledWith(expect.stringContaining('90000'), expect.objectContaining({ amount: 90000 }));
});

test('two unclear confirmations are retried, then return to Waiting without execution', async () => {
  await mount(); await expense(); await readBack();
  for (let i = 0; i < 2; i += 1) { await say('không nghe rõ'); await readBack(); }
  await say('vẫn không rõ');
  expect(speaker.phase).toBe('waiting');
  expect(jest.mocked(speech.speak).mock.calls.filter(call => call[0] === i18n.t('evesense.speaker.askAgain'))).toHaveLength(2);
  expect(review).not.toHaveBeenCalled();
});

test('confirmation silence is bounded to two retries too', async () => {
  await mount(); await expense(); await readBack();
  for (let i = 0; i < 2; i += 1) { await advance(FOLLOW_UP_MS); await readBack(); }
  await advance(FOLLOW_UP_MS);
  expect(speaker.phase).toBe('waiting');
  expect(review).not.toHaveBeenCalled();
});

test('unknown commands read the unsupported message with examples, never an action', async () => {
  await mount(); await wake(); await say('bật đèn phòng khách');
  expect(speech.speak).toHaveBeenCalledWith(i18n.t('evesense.speaker.unsupported'), expect.any(String), 1, 'vi-VN');
  await readBack();
  expect(speaker.phase).toBe('waiting');
  expect(review).not.toHaveBeenCalled();
});

test.each([
  ['ghi nợ An 100 nghìn', 'debt_note'],
  ['ghi nhanh hôm nay rất vui', 'conversation_journal'],
])('%s selects %s only after confirmation', async (command, templateId) => {
  await mount(); await wake(); await say(command); await readBack();
  expect(review).not.toHaveBeenCalled();
  await say('gửi');
  expect(review).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ templateId }));
});

test('reminders use the existing quick reminder only after yes, then listen for eight seconds', async () => {
  const schedule = jest.spyOn(reminders, 'scheduleQuickReminder').mockResolvedValue({ result: 'scheduled', label: '20:00' });
  useAppStore.setState({ voiceSettings: { ...DEFAULT_VOICE_SETTINGS, continuousConversation: true } });
  await mount(); await wake(); await say('nhắc tôi 8 giờ tối chia tiền');
  expect(schedule).not.toHaveBeenCalled();
  await readBack(); await say('đồng ý');
  expect(schedule).toHaveBeenCalledTimes(1);
  expect(review).not.toHaveBeenCalled();
  await readBack();
  expect(speaker.phase).toBe('listening');
  await advance(FOLLOW_UP_MS);
  expect(speaker.phase).toBe('waiting');
});

test('an explicit 8 pm after 8 pm stays tomorrow evening, not the quick-reminder 8 am fallback', async () => {
  jest.setSystemTime(new Date(2026, 11, 12, 21));
  const schedule = jest.spyOn(scheduler, 'scheduleReminder').mockResolvedValue('scheduled');
  await mount(); await wake(); await say('nhắc tôi 8 giờ tối chia tiền'); await readBack(); await say('gửi');
  expect(schedule).toHaveBeenCalledWith(expect.objectContaining({ at: new Date(2026, 11, 13, 20).getTime() }));
});

test('read/discard draft uses local drafts and deletion requires its own confirmation', async () => {
  jest.spyOn(captureDrafts, 'list').mockResolvedValue([{ id: 'draft-1', note: 'Nháp giữ riêng', status: 'draft', fields: {}, intent: 'auto', pinned: false, updatedAt: '' }]);
  const remove = jest.spyOn(captureDrafts, 'remove').mockResolvedValue(undefined);
  await mount(); await wake(); await say('đọc lại bản nháp');
  expect(speech.speak).toHaveBeenCalledWith('Nháp giữ riêng', expect.any(String), 1, 'vi-VN');
  await readBack(); await wake(); await say('hủy bản nháp');
  expect(remove).not.toHaveBeenCalled();
  await readBack(); await say('đồng ý');
  expect(remove).toHaveBeenCalledWith('draft-1');
});

test('Activity needs confirmation and never sends a capture', async () => {
  await mount(); await wake(); await say('xem hoạt động hôm nay');
  expect(activity).not.toHaveBeenCalled();
  await readBack(); await say('đồng ý');
  expect(activity).toHaveBeenCalledTimes(1);
  expect(review).not.toHaveBeenCalled();
});

test('close/background stops sessions and late callbacks cannot reopen the microphone', async () => {
  await mount(); await wake();
  const session = sessions.at(-1)!;
  await act(async () => {
    Object.defineProperty(AppState, 'currentState', { configurable: true, value: 'background', writable: true });
    [...appListeners].forEach(listener => listener('background'));
  });
  expect(session.dispose).toHaveBeenCalled();
  expect(microphoneOwner()).toBeUndefined();
  await act(async () => { session.options.onText('ghi chi tiêu 45 nghìn'); session.options.onStop(); });
  await advance(60000);
  expect(review).not.toHaveBeenCalled();
  expect(speech.speak).not.toHaveBeenCalled();
  await act(async () => view.update(<Probe active={false} />));
  expect(microphoneOwner()).toBeUndefined();
});

test('unavailable TTS does not accept voice confirmation as if the summary was read', async () => {
  jest.mocked(speech.speak).mockResolvedValue('unavailable');
  await mount(); await expense();
  expect(speaker.phase).toBe('waiting');
  expect(speaker.message).toContain(i18n.t('evesense.speaker.speechUnavailable'));
  const count = sessions.length;
  await advance(60000);
  expect(sessions).toHaveLength(count);
  expect(review).not.toHaveBeenCalled();
});

test('normal listening expires after thirty seconds of silence, not thirty seconds of active speech', async () => {
  await mount(); await wake();
  await advance(29000);
  await act(async () => sessions.at(-1)!.options.onText('đang nói một câu dài'));
  await advance(2000);
  expect(speaker.phase).toBe('listening');
  await advance(28000);
  expect(speaker.phase).toBe('waiting');
  expect(review).not.toHaveBeenCalled();
});

test('a busy recording microphone is never stolen, and can be acquired after its owner releases it', async () => {
  const recording = acquireMicrophone('recording')!;
  try {
    await mount(); await wake();
    expect(sessions).toHaveLength(0);
    expect(recording.current()).toBe(true);
    expect(speaker.message).toBe(i18n.t('evesense.speaker.micBusy'));
  } finally { recording.release(); }
  await wake();
  expect(speaker.phase).toBe('listening');
  expect(sessions).toHaveLength(1);
});

test('reading a draft has a real Understanding phase and closing cancels the pending read', async () => {
  let resolve!: (items: Awaited<ReturnType<typeof captureDrafts.list>>) => void;
  jest.spyOn(captureDrafts, 'list').mockReturnValue(new Promise(done => { resolve = done; }));
  await mount(); await wake(); await say('đọc lại bản nháp');
  expect(speaker.phase).toBe('understanding');
  await act(async () => view.update(<Probe active={false} />));
  await act(async () => resolve([{ id: 'late', note: 'Không được đọc sau khi đóng', status: 'draft', fields: {}, intent: 'auto', pinned: false, updatedAt: '' }]));
  expect(speech.speak).not.toHaveBeenCalled();
  expect(microphoneOwner()).toBeUndefined();
});

test('an inactive sheet or an unsuccessful mic owner cannot stop another flow’s speech', async () => {
  await act(async () => { view = TestRenderer.create(<Probe active={false} />); });
  expect(speech.stopSpeaking).not.toHaveBeenCalled();
  const recording = acquireMicrophone('recording')!;
  try {
    await act(async () => view.update(<Probe />));
    await act(async () => { speaker.pause(); speaker.examples(); speaker.close(); });
    expect(speech.stopSpeaking).not.toHaveBeenCalled();
    expect(speech.speak).not.toHaveBeenCalled();
    expect(recording.current()).toBe(true);
  } finally { recording.release(); }
});

test('wake default is off but an existing saved on preference is preserved', async () => {
  expect(DEFAULT_VOICE_SETTINGS.wakeWordEnabled).toBe(false);
  const options = useAppStore.persist.getOptions();
  if (!options.name) throw new Error('Store persistence must have a name');
  await AsyncStorage.setItem(options.name, JSON.stringify({ version: options.version, state: { voiceSettings: { ...DEFAULT_VOICE_SETTINGS, wakeWordEnabled: true } } }));
  await act(async () => { await useAppStore.persist.rehydrate(); });
  expect(useAppStore.getState().voiceSettings.wakeWordEnabled).toBe(true);
});

test('one microphone owner prevents a second opener and two triggers share a two-second entry window', async () => {
  let enter!: ReturnType<typeof useHandsFreeEntry>;
  function Entry() { enter = useHandsFreeEntry(); return null; }
  await act(async () => { view = TestRenderer.create(<Entry />); });
  const open = jest.fn(); const vibrate = jest.fn();
  const recording = acquireMicrophone('recording')!;
  expect(enter(open, vibrate)).toBe(false);
  expect(acquireMicrophone('speaker')).toBeUndefined();
  recording.release();
  expect(enter(open, vibrate)).toBe(true);
  expect(enter(open, vibrate)).toBe(false);
  expect(open).toHaveBeenCalledTimes(1);
  expect(vibrate).toHaveBeenCalledTimes(1);
  await advance(ENTRY_COOLDOWN_MS);
  expect(enter(open, vibrate, true)).toBe(false);
  expect(enter(open, vibrate)).toBe(true);
});
