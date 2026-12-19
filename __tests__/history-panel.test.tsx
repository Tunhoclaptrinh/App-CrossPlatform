import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '@/i18n';
import { Colors } from '@/constants';
import { RadiusPresets } from '@/constants/theme';
import { captureDrafts, type SavedCapture } from '@/services/evesense/captureDrafts';
import { createChatStyles } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/styles';
import {
  HistoryPanel,
  captureTitle,
  useSavedCaptures,
} from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/HistoryPanel';

const styles = createChatStyles(Colors.light, false, RadiusPresets.sharp, { top: 0, bottom: 0 });
const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);

const mounted: TestRenderer.ReactTestRenderer[] = [];
const mount = (element: React.ReactElement) => {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(element);
  });
  mounted.push(tree);
  return tree;
};
afterEach(() => {
  act(() => mounted.splice(0).forEach(tree => tree.unmount()));
  jest.restoreAllMocks();
});
beforeEach(async () => {
  await AsyncStorage.clear();
});

const NOW = new Date();
const entry = (id: string, overrides: Partial<SavedCapture> = {}): SavedCapture => ({
  id,
  status: 'draft',
  intent: 'expense',
  note: `Note ${id}`,
  fields: {},
  pinned: false,
  updatedAt: NOW.toISOString(),
  ...overrides,
});

const texts = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const press = (tree: TestRenderer.ReactTestRenderer, testID: string) => {
  const node = tree.root.findAll(item => item.props.testID === testID && typeof item.props.onPress === 'function')[0];
  // Some handlers return a promise; keep act synchronous so it does not treat them as async work.
  act(() => {
    node.props.onPress();
  });
};
const has = (tree: TestRenderer.ReactTestRenderer, testID: string) =>
  tree.root.findAll(item => item.props.testID === testID).length > 0;
const tab = (tree: TestRenderer.ReactTestRenderer, label: string) =>
  tree.root.findAll(node => node.props.role === 'tab' && node.props.label === label)[0];
const search = (tree: TestRenderer.ReactTestRenderer, query: string) => {
  const input = tree.root.findAll(node => node.props.testID === 'drafts-search' && node.props.onChangeText)[0];
  act(() => input.props.onChangeText(query));
};

const render = (entries: SavedCapture[], props: Partial<React.ComponentProps<typeof HistoryPanel>> = {}) => {
  const handlers = { onResume: jest.fn(), onClose: jest.fn(), ...props };
  const tree = mount(<HistoryPanel styles={styles} entries={entries} {...handlers} />);
  return { tree, ...handlers };
};

describe('captureTitle', () => {
  it('uses the first line of the note', () => {
    expect(captureTitle(entry('a', { note: 'Lunch 50k\nwith Minh' }), 'Untitled')).toBe('Lunch 50k');
  });

  it('cuts long titles at 60 characters', () => {
    expect(captureTitle(entry('a', { note: 'x'.repeat(80) }), 'Untitled')).toHaveLength(60);
  });

  it('falls back for an empty note', () => {
    expect(captureTitle(entry('a', { note: '' }), 'Untitled')).toBe('Untitled');
    expect(captureTitle(entry('a', { note: '\nsecond line' }), 'Untitled')).toBe('Untitled');
  });
});

describe('HistoryPanel', () => {
  it('shows an empty state with no entries', () => {
    const { tree } = render([]);
    expect(texts(tree)).toContain(t('evesense.chat.history.empty'));
  });

  it('groups open drafts and finished captures', () => {
    const { tree } = render([entry('d1'), entry('s1', { status: 'sent' })]);
    const all = texts(tree);
    const open = all.indexOf(t('evesense.chat.history.open'));
    const done = all.lastIndexOf(t('evesense.chat.history.finished'));
    expect(open).toBeGreaterThan(-1);
    expect(all.indexOf('Note d1')).toBeGreaterThan(open);
    expect(all.indexOf('Note s1')).toBeGreaterThan(done);
  });

  it.each([
    [{ status: 'draft' as const }, 'evesense.chat.history.draft'],
    [{ status: 'sent' as const }, 'evesense.chat.history.sent'],
    [{ status: 'sent' as const, delivery: 'local' as const }, 'evesense.chat.history.onDevice'],
    [{ status: 'sent' as const, delivery: 'queued' as const }, 'evesense.chat.history.queued'],
  ])('tags %j as %s', (overrides, key) => {
    const { tree } = render([entry('x', overrides)]);
    expect(texts(tree)).toContain(t(key));
  });

  it('adds the amount and photo to the subtitle', () => {
    const { tree } = render([
      entry('x', { fields: { amount: '50000' }, image: { base64: 'AA==', mimeType: 'image/jpeg' } }),
    ]);
    const subtitle = texts(tree).find(text => text.includes(' · '));
    expect(subtitle).toMatch(/50[.,]000/);
    expect(subtitle).toContain(t('evesense.chat.photoCount', { count: 1 }));
  });

  it('shows the time for today and the date for older entries', () => {
    const locale = i18n.language.startsWith('vi') ? 'vi-VN' : 'en-US';
    const old = new Date(2026, 0, 5, 9, 30);
    const { tree } = render([entry('today'), entry('old', { updatedAt: old.toISOString() })]);
    const all = texts(tree);
    expect(all).toContain(NOW.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }));
    expect(all).toContain(old.toLocaleDateString(locale, { day: '2-digit', month: '2-digit' }));
  });

  it('uses a fallback title for an empty note', () => {
    const { tree } = render([entry('x', { note: '' })]);
    expect(texts(tree)).toContain(t('evesense.chat.history.untitled'));
  });

  it('resumes the tapped entry', () => {
    const target = entry('d1');
    const { tree, onResume } = render([target, entry('d2')]);
    press(tree, 'drafts-open-d1');
    expect(onResume).toHaveBeenCalledWith(target);
  });

  describe('filters', () => {
    const entries = [
      entry('draft', { note: 'Coffee 30k' }),
      entry('sent', { status: 'sent', note: 'Rent paid' }),
      entry('pinned', { status: 'sent', pinned: true, note: 'Gym membership' }),
    ];

    it('shows everything at first', () => {
      const { tree } = render(entries);
      ['draft', 'sent', 'pinned'].forEach(id => expect(has(tree, `drafts-open-${id}`)).toBe(true));
    });

    it.each([
      ['draft', ['draft']],
      ['finished', ['sent', 'pinned']],
      ['pinned', ['pinned']],
    ])('tab %s shows %j', (label, ids) => {
      const { tree } = render(entries);
      act(() => tab(tree, t(`evesense.chat.history.${label}`)).props.onPress());
      ['draft', 'sent', 'pinned'].forEach(id => expect(has(tree, `drafts-open-${id}`)).toBe(ids.includes(id)));
    });

    it('searches notes ignoring case and spaces', () => {
      const { tree } = render(entries);
      search(tree, '  RENT ');
      expect(has(tree, 'drafts-open-sent')).toBe(true);
      expect(has(tree, 'drafts-open-draft')).toBe(false);
    });

    it('combines search and tab', () => {
      const { tree } = render(entries);
      act(() => tab(tree, t('evesense.chat.history.pinned')).props.onPress());
      search(tree, 'coffee');
      expect(texts(tree)).toContain(t('evesense.chat.history.empty'));
    });
  });

  describe('pin and delete', () => {
    it('toggles the pin', () => {
      const toggle = jest.spyOn(captureDrafts, 'togglePin').mockResolvedValue(undefined);
      const { tree } = render([entry('d1')]);
      press(tree, 'drafts-pin-d1');
      expect(toggle).toHaveBeenCalledWith('d1');
    });

    it('labels the button by pin state', () => {
      const { tree } = render([entry('a'), entry('b', { pinned: true })]);
      const label = (id: string) => tree.root.findAll(node => node.props.testID === `drafts-pin-${id}`)[0].props.label;
      expect(label('a')).toBe(t('evesense.chat.pin'));
      expect(label('b')).toBe(t('evesense.chat.unpin'));
    });

    it('asks before deleting', () => {
      const remove = jest.spyOn(captureDrafts, 'remove').mockResolvedValue(undefined);
      const { tree } = render([entry('d1')]);
      press(tree, 'drafts-delete-d1');
      expect(remove).not.toHaveBeenCalled();
      expect(has(tree, 'drafts-confirm-delete-d1')).toBe(true);
      press(tree, 'drafts-confirm-delete-d1');
      expect(remove).toHaveBeenCalledWith('d1');
      expect(has(tree, 'drafts-confirm-delete-d1')).toBe(false);
    });

    it('keeps the entry when the user changes their mind', () => {
      const remove = jest.spyOn(captureDrafts, 'remove').mockResolvedValue(undefined);
      const { tree } = render([entry('d1')]);
      press(tree, 'drafts-delete-d1');
      press(tree, 'drafts-keep-d1');
      expect(remove).not.toHaveBeenCalled();
      expect(has(tree, 'drafts-confirm-delete-d1')).toBe(false);
    });

    it('confirms only one row at a time', () => {
      const { tree } = render([entry('a'), entry('b')]);
      press(tree, 'drafts-delete-a');
      press(tree, 'drafts-delete-b');
      expect(has(tree, 'drafts-confirm-delete-a')).toBe(false);
      expect(has(tree, 'drafts-confirm-delete-b')).toBe(true);
    });
  });

  it('links to Activity when given', () => {
    const onOpenActivity = jest.fn();
    const { tree } = render([], { onOpenActivity });
    const link = tree.root.findAll(node => node.props.label === t('evesense.chat.openActivity') && node.props.onPress)[0];
    act(() => link.props.onPress());
    expect(onOpenActivity).toHaveBeenCalled();
  });

  it('has no Activity link otherwise', () => {
    const { tree } = render([]);
    expect(texts(tree)).not.toContain(t('evesense.chat.openActivity'));
  });

  it('closes', () => {
    const { tree, onClose } = render([]);
    const close = tree.root.findAll(node => node.props.accessibilityLabel === t('evesense.chat.close') && node.props.onPress)[0];
    act(() => close.props.onPress());
    expect(onClose).toHaveBeenCalled();
  });
});

describe('useSavedCaptures', () => {
  let result: SavedCapture[] = [];
  const Probe = () => {
    result = useSavedCaptures();
    return null;
  };
  const settle = () => act(async () => {
    await new Promise<void>(resolve => setTimeout(() => resolve(), 0));
  });

  it('loads saved captures and follows changes', async () => {
    await captureDrafts.save({ id: 'one', status: 'draft', intent: 'auto', note: 'first', fields: {} });
    mount(<Probe />);
    await settle();
    expect(result.map(item => item.id)).toEqual(['one']);
    await act(async () => {
      await captureDrafts.save({ id: 'two', status: 'draft', intent: 'auto', note: 'second', fields: {} });
    });
    await settle();
    expect(result.map(item => item.id).sort()).toEqual(['one', 'two']);
  });

  it('stops following after unmount', async () => {
    mount(<Probe />);
    await settle();
    const tree = mounted.pop()!;
    act(() => tree.unmount());
    result = [];
    await act(async () => {
      await captureDrafts.save({ id: 'late', status: 'draft', intent: 'auto', note: 'late', fields: {} });
    });
    await settle();
    expect(result).toEqual([]);
  });

  it('stays empty when storage fails', async () => {
    jest.spyOn(captureDrafts, 'list').mockRejectedValue(new Error('disk'));
    mount(<Probe />);
    await settle();
    expect(result).toEqual([]);
  });
});
