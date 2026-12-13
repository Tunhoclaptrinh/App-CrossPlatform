import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '@/hooks/useAppStore';
import { speak, stopSpeaking, VOICE_TUNING } from '@/services/device';
import { scheduleReminder } from '@/services/device/reminders';
import { scheduleQuickReminder } from '@/services/evesense/quickReminder';
import { captureDrafts } from '@/services/evesense/captureDrafts';
import { estimateSpeechMs } from './useFollowUpListening';
import { acquireMicrophone, type MicrophoneLease } from './microphoneLease';
import { normalizeVoice, parseVoiceCommand, useHandsFree } from './useHandsFree';
import { speakerRequest, withoutWakePrefix, type SpeakerRequest, type SpeakerReview } from './speakerCommands';

export type SpeakerPhase = 'waiting' | 'listening' | 'understanding' | 'speaking';
export const FOLLOW_UP_MS = 8000;
export const CONFIRMATION_RETRIES = 2;
type Pending = Extract<SpeakerRequest, { kind: 'review' | 'reminder' | 'activity' }>
  | { kind: 'discard'; text: string; summary: string; id?: string };

interface SpeakerOptions {
  active: boolean;
  offline: boolean;
  reply?: string;
  onClose(): void;
  onReview(text: string, review?: SpeakerReview): void;
  onOpenActivity?(): void;
}

/** Foreground-only read-back/confirmation around the existing capture and reminder flows. */
export function useSmartSpeaker({ active, offline, reply, onClose, onReview, onOpenActivity }: SpeakerOptions) {
  const { t, i18n } = useTranslation();
  const settings = useAppStore(state => state.voiceSettings);
  const routing = useAppStore(state => state.routingMode);
  const [phase, setPhase] = useState<SpeakerPhase>('waiting');
  const phaseRef = useRef<SpeakerPhase>('waiting');
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPendingState] = useState<Pending>();
  const pendingRef = useRef<Pending | undefined>(undefined);
  const [lease, setLease] = useState<MicrophoneLease>();
  const leaseRef = useRef<MicrophoneLease | undefined>(undefined);
  const [muted, setMuted] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const alive = useRef(false);
  const generation = useRef(0);
  const retries = useRef(0);
  const clarification = useRef('');
  const previousDraft = useRef<Extract<SpeakerRequest, { kind: 'review' }> | undefined>(undefined);
  const speechTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const listeningTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef({ initialize: () => {}, shutdown: () => {}, idle: () => {}, activity: () => {}, receive: (_value: string): boolean => false });
  const voice = useHandsFree({
    active: active && foreground && !muted && Boolean(lease?.current()) && (
      phase === 'listening' || (phase === 'waiting' && settings.wakeWordEnabled)
    ),
    locale: i18n.language.startsWith('vi') ? 'vi-VN' : 'en-US', offline, ownership: lease,
    onCommand: () => undefined,
    onUtterance: value => latest.current.receive(value),
    onSilence: () => latest.current.idle(),
    onActivity: () => latest.current.activity(),
  });
  const changePhase = (next: SpeakerPhase) => { phaseRef.current = next; setPhase(next); };
  const putPending = (value?: Pending) => { pendingRef.current = value; setPendingState(value); };
  const clearTimers = () => {
    clearTimeout(speechTimer.current);
    clearTimeout(listeningTimer.current);
    speechTimer.current = undefined;
    listeningTimer.current = undefined;
  };
  const current = (token: number) => alive.current && token === generation.current && AppState.currentState === 'active';
  const wait = (): void => {
    clearTimers();
    voice.pause();
    changePhase('waiting');
    setMuted(false);
    if (settings.wakeWordEnabled && alive.current) voice.resume();
  };
  const cancel = () => {
    generation.current += 1;
    stopSpeaking();
    putPending(undefined);
    previousDraft.current = undefined;
    clarification.current = '';
    setText('');
    setMessage(t('evesense.speaker.cancelled'));
    wait();
  };
  const listen = (windowMs?: number): void => {
    if (!alive.current || !leaseRef.current?.current() || AppState.currentState !== 'active') return;
    clearTimers();
    setMuted(false);
    changePhase('listening');
    voice.resume();
    if (windowMs) listeningTimer.current = setTimeout(() => {
      if (!alive.current) return;
      if (pendingRef.current || clarification.current) retry();
      else wait();
    }, windowMs);
  };
  const say = async (value: string, done: () => void): Promise<void> => {
    if (!alive.current || !leaseRef.current?.current() || AppState.currentState !== 'active') return;
    clearTimers();
    const token = ++generation.current;
    voice.pause();
    changePhase('speaking');
    setMessage(value);
    stopSpeaking();
    try {
      const result = await speak(value, settings.aiVoice, settings.speechRate, i18n.language.startsWith('vi') ? 'vi-VN' : 'en-US');
      if (!current(token)) return;
      if (result === 'unavailable') throw new Error('speechUnavailable');
      // The native promise means queued, not finished. Never open the mic over TTS.
      const rate = (VOICE_TUNING[settings.aiVoice]?.rate ?? 1) * settings.speechRate;
      speechTimer.current = setTimeout(() => {
        if (current(token)) { stopSpeaking(); done(); }
      }, estimateSpeechMs(value, rate));
    } catch {
      if (!current(token)) return;
      setMessage(`${value}\n${t('evesense.speaker.speechUnavailable')}`);
      changePhase('waiting');
      setMuted(true);
    }
  };
  const afterAction = (): void => {
    putPending(undefined);
    clarification.current = '';
    retries.current = 0;
    if (settings.continuousConversation) listen(FOLLOW_UP_MS);
    else wait();
  };
  const retry = (): void => {
    if (retries.current >= CONFIRMATION_RETRIES) {
      setMessage(t('evesense.speaker.noConfirmation'));
      putPending(undefined);
      clarification.current = '';
      wait();
      return;
    }
    retries.current += 1;
    say(t('evesense.speaker.askAgain'), () => listen(FOLLOW_UP_MS));
  };
  const confirm = async () => {
    const action = pendingRef.current;
    if (!action) { say(t('evesense.speaker.noDraft'), wait); return; }
    putPending(undefined); // consume once, including repeated recognizer finals
    clearTimers();
    voice.pause();
    changePhase('understanding');
    const token = ++generation.current;
    if (action.kind === 'review') {
      if (current(token)) { shutdown(); onReview(action.text, action.review); }
      return;
    }
    if (action.kind === 'activity') {
      if (onOpenActivity) { shutdown(); onOpenActivity(); }
      else say(t('evesense.speaker.unsupported'), afterAction);
      return;
    }
    try {
      if (action.kind === 'discard') {
        if (action.id) await captureDrafts.remove(action.id);
        if (!current(token)) return;
        previousDraft.current = undefined;
        setText('');
        say(t('evesense.speaker.discarded'), afterAction);
      } else {
        const result = action.quick
          ? (await scheduleQuickReminder(t('evesense.speaker.reminderTitle'), action.text, new Date(action.createdAt))).result
          : await scheduleReminder({ id: `voice-${action.createdAt}`, title: t('evesense.speaker.reminderTitle'), body: action.text, at: action.at });
        if (current(token)) say(t(result === 'scheduled' ? 'evesense.speaker.reminderSaved' : 'evesense.speaker.reminderFailed'), afterAction);
      }
    } catch {
      if (current(token)) say(t('evesense.storageError'), afterAction);
    }
  };
  const receive = (value: string) => {
    if (!alive.current || phaseRef.current === 'speaking' || phaseRef.current === 'understanding') return false;
    const tail = withoutWakePrefix(value, settings.wakeWord);
    // Whole control utterances win over the wake phrase, even "Hey Eve, hủy".
    const command = parseVoiceCommand(value) ?? (tail !== undefined ? parseVoiceCommand(tail) : undefined);
    if (command === 'discard') { cancel(); return true; }
    if (command === 'review') { confirm(); return true; }
    if (phaseRef.current === 'waiting') {
      if (!settings.wakeWordEnabled || tail === undefined) return false;
      listen();
      if (!tail) return true;
    } else if (tail === '') return false;
    const utterance = tail ?? value;
    const action = pendingRef.current;
    if (action?.kind === 'review' && /^(doc lai ban nhap|read (?:the )?draft)$/.test(normalizeVoice(utterance))) {
      say(action.summary, () => listen(FOLLOW_UP_MS));
      return true;
    }
    if (action?.kind === 'review' && /^(huy ban nhap|bo ban nhap|discard (?:the )?draft)$/.test(normalizeVoice(utterance))) {
      cancel();
      return true;
    }
    if (action) {
      if (/^(sua so tien(?: thanh)?|change (?:the )?amount(?: to)?)\b/.test(normalizeVoice(utterance)) && action.kind === 'review' && action.review.amount) {
        const update = speakerRequest(`chi tiêu ${utterance}`, routing, t);
        if (update.kind === 'review' && update.review.amount) {
          const revised = speakerRequest(action.text.replace(/\d[\d.,]*\s*(?:k|đồng|dong|vnd|đ)?/i, `${update.review.amount} đồng`), routing, t);
          if (revised.kind === 'review') {
            putPending(revised);
            previousDraft.current = revised;
            setText(revised.text);
            retries.current = 0;
            say(revised.summary, () => listen(FOLLOW_UP_MS));
            return true;
          }
        }
      }
      retry();
      return true;
    }
    setText(utterance.slice(0, 4000));
    changePhase('understanding');
    const token = ++generation.current;
    voice.pause();
    clearTimers();
    const parse = async () => {
      const request = speakerRequest([clarification.current, utterance].filter(Boolean).join(' ').slice(0, 4000), routing, t);
      if (request.kind === 'readDraft' || request.kind === 'discardDraft') {
        const saved = previousDraft.current ? undefined : (await captureDrafts.list()).find(item => item.status === 'draft');
        if (!current(token)) return;
        const draftText = previousDraft.current?.text ?? saved?.note;
        if (!draftText) { say(t('evesense.speaker.noDraft'), wait); return; }
        if (request.kind === 'readDraft') { setText(draftText); say(draftText, afterAction); }
        else {
          const discard: Pending = { kind: 'discard', id: saved?.id, text: draftText, summary: t('evesense.speaker.confirmDiscard') };
          putPending(discard);
          retries.current = 0;
          say(discard.summary, () => listen(FOLLOW_UP_MS));
        }
      } else if (request.kind === 'clarify') {
        clarification.current = [clarification.current, utterance].filter(Boolean).join(' ');
        if (retries.current >= CONFIRMATION_RETRIES) { retry(); return; }
        retries.current += 1;
        say(request.message, () => listen(FOLLOW_UP_MS));
      } else if (request.kind === 'unknown') {
        clarification.current = '';
        say(t('evesense.speaker.unsupported'), afterAction);
      } else {
        if (request.kind === 'activity' && !onOpenActivity) {
          say(t('evesense.speaker.unsupported'), afterAction);
          return;
        }
        putPending(request);
        clarification.current = '';
        retries.current = 0;
        if (request.kind === 'review') previousDraft.current = request;
        say(request.summary, () => listen(FOLLOW_UP_MS));
      }
    };
    parse().catch(() => { if (current(token)) say(t('evesense.storageError'), wait); });
    return true;
  };
  const shutdown = () => {
    alive.current = false;
    generation.current += 1;
    clearTimers();
    voice.pause();
    if (leaseRef.current?.current()) stopSpeaking();
    leaseRef.current?.release();
    leaseRef.current = undefined;
    setLease(undefined);
    changePhase('waiting');
  };
  const initialize = () => {
    alive.current = active && AppState.currentState === 'active';
    putPending(undefined);
    clarification.current = '';
    previousDraft.current = undefined;
    retries.current = 0;
    setText('');
    setMessage('');
    changePhase('waiting');
    setMuted(false);
    if (!alive.current) return;
    const next = acquireMicrophone('speaker');
    leaseRef.current = next;
    setLease(next);
    if (!next) { setMessage(t('evesense.speaker.micBusy')); setMuted(true); }
    else if (reply && settings.continuousConversation) listen(FOLLOW_UP_MS);
  };
  latest.current = {
    initialize, shutdown, receive,
    idle: () => { if (pendingRef.current || clarification.current) retry(); else wait(); },
    activity: () => { if (!pendingRef.current && !clarification.current) clearTimeout(listeningTimer.current); },
  };
  useEffect(() => {
    latest.current.initialize();
    return () => latest.current.shutdown();
  }, [active, offline, i18n.language]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      setForeground(state === 'active');
      if (state !== 'active') { latest.current.shutdown(); setMuted(true); }
    });
    return () => subscription.remove();
  }, []);
  const wake = () => {
    if (!active || AppState.currentState !== 'active') return;
    alive.current = true;
    if (!leaseRef.current?.current()) {
      const next = acquireMicrophone('speaker');
      leaseRef.current = next;
      setLease(next);
      if (!next) { setMessage(t('evesense.speaker.micBusy')); return; }
    }
    generation.current += 1;
    stopSpeaking();
    if (pendingRef.current) say(pendingRef.current.summary, () => listen(FOLLOW_UP_MS));
    else listen(reply ? FOLLOW_UP_MS : undefined);
  };
  return {
    phase, text, message, pending, listening: voice.listening, paused: muted || voice.paused, error: voice.error,
    wake,
    pause: () => { generation.current += 1; clearTimers(); voice.pause(); if (leaseRef.current?.current()) stopSpeaking(); setMuted(true); changePhase('waiting'); },
    review: () => {
      const action = pendingRef.current;
      if (action?.kind === 'review') { putPending(undefined); shutdown(); onReview(action.text, action.review); }
      else if (text.trim()) { shutdown(); onReview(text); }
    },
    examples: () => say(t('evesense.speaker.examples'), wait),
    close: () => { shutdown(); onClose(); },
  };
}
