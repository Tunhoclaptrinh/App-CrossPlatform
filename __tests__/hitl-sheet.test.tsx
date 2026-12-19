import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { HitlSheet } from '@/screens/EveSenseHome/components/HitlSheet/HitlSheet';
import type { HitlRecord } from '@/services/evesense';

const mockSend = jest.fn();
jest.mock('@/services/evesense', () => ({
  ...jest.requireActual('@/services/evesense'),
  sendHitlChoice: (...args: unknown[]) => mockSend(...args),
}));

const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
const RECORD: HitlRecord = {
  eventId: 'evt-1',
  connectionId: 'make',
  taskName: 'Expenses',
  receivedAt: '2026-12-20T10:00:00Z',
  status: 'awaiting',
  request: {
    action: 'confirm',
    title: 'Approve payment?',
    summary: [
      { label: 'Amount', value: '500,000 ₫' },
      { label: 'Payee', value: 'Coffee shop' },
    ],
    options: [
      { id: 'approve', label: 'Approve' },
      { id: 'reject', label: 'Reject' },
    ],
    callbackUrl: 'https://hook.eu1.make.com/cb',
    timeoutSeconds: 3,
  },
};

let view: TestRenderer.ReactTestRenderer;
const onClose = jest.fn();
const render = (props: Partial<React.ComponentProps<typeof HitlSheet>> = {}) => {
  act(() => {
    view = TestRenderer.create(<HitlSheet record={RECORD} onClose={onClose} {...props} />);
  });
};
beforeEach(async () => {
  jest.useFakeTimers();
  await i18n.changeLanguage('en');
  jest.spyOn(haptics, 'success').mockImplementation(() => undefined);
  jest.spyOn(haptics, 'warning').mockImplementation(() => undefined);
  useAppStore.setState({ connections: [{ id: 'make' } as never] });
});
afterEach(() => {
  act(() => view?.unmount());
  jest.clearAllMocks();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const find = (testID: string) => view.root.findAll(node => node.props.testID === testID && node.props.onPress)[0];
const texts = () => view.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const sheet = () => view.root.findAll(node => node.props.title === 'Approve payment?' && node.props.onClose)[0];
const choose = async (id: string) => {
  await act(async () => {
    await find(`hitl-option-${id}`).props.onPress();
  });
};

describe('HitlSheet', () => {
  it('renders nothing without a request', () => {
    render({ record: null });
    expect(view.toJSON()).toBeNull();
  });

  it('shows the title, task, summary and every option', () => {
    render();
    expect(sheet().props).toMatchObject({ visible: true, subtitle: 'Expenses' });
    expect(texts()).toEqual(expect.arrayContaining(['Amount', '500,000 ₫', 'Payee', 'Coffee shop']));
    expect(find('hitl-option-approve').props.title).toBe('Approve');
    expect(find('hitl-option-reject').props.title).toBe('Reject');
  });

  it('always offers cancel', () => {
    render();
    act(() => find('hitl-cancel').props.onPress());
    expect(onClose).toHaveBeenCalled();
  });

  describe('choosing', () => {
    it('sends the choice with the saved connections', async () => {
      mockSend.mockResolvedValue('sent');
      render();
      await choose('approve');
      expect(mockSend).toHaveBeenCalledWith(RECORD, 'approve', [{ id: 'make' }]);
    });

    it('confirms, locks the options and closes shortly after', async () => {
      mockSend.mockResolvedValue('sent');
      render();
      await choose('approve');
      expect(texts()).toContain(t('evesense.hitl.outcome.sent'));
      expect(haptics.success).toHaveBeenCalled();
      expect(find('hitl-option-reject').props.disabled).toBe(true);
      expect(onClose).not.toHaveBeenCalled();
      act(() => {
        jest.advanceTimersByTime(1200);
      });
      expect(onClose).toHaveBeenCalled();
    });

    it('shows the chosen option as loading and locks everything while sending', async () => {
      let finish!: (value: string) => void;
      mockSend.mockReturnValue(new Promise(resolve => (finish = resolve)));
      render();
      let pending!: Promise<void>;
      act(() => {
        pending = find('hitl-option-reject').props.onPress();
      });
      expect(find('hitl-option-reject').props.loading).toBe(true);
      expect(find('hitl-option-approve').props).toMatchObject({ loading: false, disabled: true });
      expect(find('hitl-cancel').props.disabled).toBe(true);
      await act(async () => {
        finish('failed');
        await pending;
      });
      expect(find('hitl-cancel').props.disabled).toBe(false);
    });

    it('lets the user try again after a failure', async () => {
      mockSend.mockResolvedValue('failed');
      render();
      await choose('approve');
      expect(texts()).toContain(t('evesense.hitl.outcome.failed'));
      expect(haptics.warning).toHaveBeenCalled();
      expect(find('hitl-option-approve').props.disabled).toBe(false);
      act(() => {
        jest.advanceTimersByTime(5000);
      });
      expect(onClose).not.toHaveBeenCalled();
    });

    it('locks the options when the request expired', async () => {
      mockSend.mockResolvedValue('expired');
      render();
      await choose('approve');
      expect(texts()).toContain(t('evesense.hitl.outcome.expired'));
      expect(find('hitl-option-approve').props.disabled).toBe(true);
    });

    it('does not close on its own after unmount', async () => {
      mockSend.mockResolvedValue('sent');
      render();
      await choose('approve');
      act(() => view.unmount());
      act(() => {
        jest.advanceTimersByTime(1200);
      });
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('countdown', () => {
    it('is hidden for a request opened later', () => {
      render();
      expect(texts().some(text => text.includes(t('evesense.hitl.countdown', { seconds: 3 })))).toBe(false);
    });

    it('counts down and closes when time runs out', () => {
      render({ countdown: true });
      expect(texts()).toContain(t('evesense.hitl.countdown', { seconds: 3 }));
      act(() => {
        jest.advanceTimersByTime(1000);
      });
      expect(texts()).toContain(t('evesense.hitl.countdown', { seconds: 2 }));
      // Each tick schedules the next one after rendering.
      act(() => {
        jest.advanceTimersByTime(1000);
      });
      act(() => {
        jest.advanceTimersByTime(1000);
      });
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('stops while a choice is being sent', () => {
      mockSend.mockReturnValue(new Promise(() => undefined));
      render({ countdown: true });
      act(() => {
        find('hitl-option-approve').props.onPress();
      });
      act(() => {
        jest.advanceTimersByTime(10_000);
      });
      expect(onClose).not.toHaveBeenCalled();
    });

    it('hides once there is an answer', async () => {
      mockSend.mockResolvedValue('failed');
      render({ countdown: true });
      await choose('approve');
      expect(texts().some(text => text.startsWith(t('evesense.hitl.countdown', { seconds: 3 }).slice(0, 5)))).toBe(false);
      act(() => {
        jest.advanceTimersByTime(10_000);
      });
      expect(onClose).not.toHaveBeenCalled();
    });

    it('starts over for a new request', async () => {
      mockSend.mockResolvedValue('failed');
      render({ countdown: true });
      await choose('approve');
      act(() => {
        view.update(<HitlSheet record={{ ...RECORD, eventId: 'evt-2' }} countdown onClose={onClose} />);
      });
      expect(view.root.findAll(node => node.props.testID === 'hitl-outcome')).toHaveLength(0);
      expect(texts()).toContain(t('evesense.hitl.countdown', { seconds: 3 }));
    });
  });
});
