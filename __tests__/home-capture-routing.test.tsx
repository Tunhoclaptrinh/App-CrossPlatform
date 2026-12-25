import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import type { AutomationConnection, QuickTask } from '@/types/evesense';
import type { QueuedOfflineEvent } from '@/services/evesense';
import {
  captureRoutingMode,
  countUnsent,
  defaultConnection,
  DEVICE_DESTINATION,
  isExpenseTemplate,
  profileForTemplate,
  resolveCaptureConnection,
  staysOnDevice,
} from '@/screens/EveSenseHome/captureDestination';
import {
  pinnedTasksOutsideProfiles,
  profileTemplateId,
  tasksBehindProfiles,
  useSensingProfiles,
} from '@/screens/EveSenseHome/useSensingProfiles';
import type { SensingProfile } from '@/screens/EveSenseHome/types';

let mockProviders: string[] = [];
jest.mock('@/screens/TemplateDetails/TemplateDetailsScreen', () => ({
  templateProviders: () => mockProviders,
}));

const connection = (id: string, provider: AutomationConnection['provider']): AutomationConnection => ({
  id,
  name: `${provider} ${id}`,
  provider,
  webhookUrl: `https://example.com/${id}`,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});
const task = (id: string, extra: Partial<QuickTask> = {}): QuickTask => ({
  id,
  name: `Task ${id}`,
  templateId: 'expense',
  templateVersion: 1,
  pinned: true,
  reviewBeforeRun: false,
  includeNote: true,
  feedbackEnabled: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});

const device = connection('phone', 'device');
const n8n = connection('n1', 'n8n');
const make = connection('m1', 'make');

describe('captureRoutingMode', () => {
  it('keeps the chosen mode without a one-off destination', () => {
    expect(captureRoutingMode('hybrid_auto')).toBe('hybrid_auto');
    expect(captureRoutingMode('edge_local')).toBe('edge_local');
  });

  it('keeps a capture on the phone when the phone is picked', () => {
    expect(captureRoutingMode('hybrid_auto', DEVICE_DESTINATION)).toBe('edge_local');
    expect(captureRoutingMode('edge_local', DEVICE_DESTINATION)).toBe('edge_local');
  });

  it('lets one capture out when a connection is picked in on-device mode', () => {
    expect(captureRoutingMode('edge_local', 'n1')).toBe('hybrid_auto');
  });

  it('keeps other modes when a connection is picked', () => {
    expect(captureRoutingMode('hybrid_auto', 'n1')).toBe('hybrid_auto');
  });
});

describe('resolveCaptureConnection', () => {
  const base = { mode: 'hybrid_auto' as const, selectedTask: null, tasks: [], connections: [device, n8n, make] };

  it('sends nothing out in on-device mode', () => {
    expect(resolveCaptureConnection({ ...base, mode: 'edge_local', destinationId: 'n1' })).toBeUndefined();
  });

  it('uses the destination picked in the chat', () => {
    expect(resolveCaptureConnection({ ...base, destinationId: 'n1' })).toBe(n8n);
    expect(resolveCaptureConnection({ ...base, destinationId: 'gone' })).toBeUndefined();
  });

  it("uses a saved task's own connection", () => {
    const saved = task('t1', { connectionId: 'n1' });
    expect(resolveCaptureConnection({ ...base, selectedTask: saved, tasks: [saved] })).toBe(n8n);
  });

  it('finds nothing when the saved task points at a removed connection', () => {
    const saved = task('t1', { connectionId: 'removed' });
    expect(resolveCaptureConnection({ ...base, selectedTask: saved, tasks: [saved] })).toBeUndefined();
  });

  it('picks a kind the template ships for when the task has no connection', () => {
    mockProviders = ['n8n'];
    const loose = task('draft');
    expect(resolveCaptureConnection({ ...base, connections: [device, make, n8n], selectedTask: loose })).toBe(n8n);
  });

  it('never falls back to the first connection for an unsupported template', () => {
    mockProviders = [];
    const loose = task('draft');
    expect(resolveCaptureConnection({ ...base, selectedTask: loose })).toBeUndefined();
  });

  it('prefers a Make scenario, then any other connection', () => {
    expect(resolveCaptureConnection(base)).toBe(make);
    expect(resolveCaptureConnection({ ...base, connections: [device, n8n] })).toBe(n8n);
    expect(resolveCaptureConnection({ ...base, connections: [device] })).toBeUndefined();
    expect(resolveCaptureConnection({ ...base, connections: [] })).toBeUndefined();
  });

  it('can send to the paired default workflow but never the Gateway management connection at the same URL', () => {
    const gateway = { ...connection('gateway-root', 'gateway'), webhookUrl: 'https://gw.example.com/proxy/v1/tasks/dispatch' };
    const workflow = { ...gateway, id: 'workflow', deviceId: 'phone' };
    const options = { ...base, connections: [gateway, workflow] };
    expect(resolveCaptureConnection(options)).toBe(workflow);
    expect(resolveCaptureConnection({ ...options, destinationId: gateway.id })).toBeUndefined();
    const saved = task('bound-to-root', { connectionId: gateway.id });
    expect(resolveCaptureConnection({ ...options, selectedTask: saved, tasks: [saved] })).toBeUndefined();
  });

  it("never sends an unpicked capture to a connection bound to a saved task", () => {
    const bound = task('t1', { connectionId: 'm1' });
    expect(resolveCaptureConnection({ ...base, tasks: [bound] })).toBe(n8n);
    const both = [bound, task('t2', { connectionId: 'n1' })];
    expect(resolveCaptureConnection({ ...base, tasks: both })).toBeUndefined();
  });

  it('treats a task that is no longer saved with its own connection as a draft', () => {
    const removed = task('old', { connectionId: 'n1' });
    expect(resolveCaptureConnection({ ...base, selectedTask: removed, tasks: [] })).toBe(make);
  });
});

describe('staysOnDevice', () => {
  it('is true in on-device mode', () => {
    expect(staysOnDevice('edge_local', n8n)).toBe(true);
  });

  it('is true in auto mode without a real destination', () => {
    expect(staysOnDevice('hybrid_auto')).toBe(true);
    expect(staysOnDevice('hybrid_auto', device)).toBe(true);
  });

  it('is false in auto mode with a connection', () => {
    expect(staysOnDevice('hybrid_auto', n8n)).toBe(false);
  });
});

describe('defaultConnection', () => {
  it('prefers Make over earlier connections', () => {
    expect(defaultConnection([n8n, make])).toBe(make);
  });

  it('skips the phone', () => {
    expect(defaultConnection([device, n8n])).toBe(n8n);
    expect(defaultConnection([device])).toBeUndefined();
  });
});

describe('templates and profiles', () => {
  it.each([
    ['ai_invoice', 'expense'],
    ['expense', 'expense'],
    ['expense_evidence', 'expense'],
    ['inventory', 'inventory'],
    ['calendar', 'calendar'],
    ['field_report', 'incident'],
    ['conversation_journal', 'auto'],
  ] as const)('shows %s under the %s chip', (templateId, profile) => {
    expect(profileForTemplate(templateId)).toBe(profile);
  });

  it('knows which templates record spending', () => {
    expect(isExpenseTemplate('ai_invoice')).toBe(true);
    expect(isExpenseTemplate('expense_evidence')).toBe(true);
    expect(isExpenseTemplate('inventory')).toBe(false);
    expect(isExpenseTemplate('field_report')).toBe(false);
  });
});

describe('countUnsent', () => {
  const event = (extra: Partial<QueuedOfflineEvent> & { data?: Record<string, unknown> }): QueuedOfflineEvent =>
    ({ id: 'e', status: 'pending', payload: { data: extra.data ?? {} }, ...extra }) as unknown as QueuedOfflineEvent;
  const later = '2026-12-21T09:00:00.000Z';

  it('counts failed captures', () => {
    expect(countUnsent([event({ status: 'failed' }), event({ status: 'failed' })])).toBe(2);
  });

  it('counts captures waiting to retry', () => {
    expect(countUnsent([event({ nextAttemptAt: later, autoAttempts: 1 })])).toBe(1);
  });

  it('ignores captures kept on the phone or already sent', () => {
    expect(countUnsent([event({}), event({ status: 'synced' }), event({ status: 'syncing', nextAttemptAt: later })])).toBe(0);
  });

  it('ignores captures planned for later or for Wi-Fi', () => {
    expect(
      countUnsent([
        event({ nextAttemptAt: later, data: { scheduledAt: later } }),
        event({ nextAttemptAt: later, data: { wifiOnly: true } }),
      ]),
    ).toBe(0);
  });

  it('counts a planned send once it has failed to go out', () => {
    expect(countUnsent([event({ nextAttemptAt: later, retryCount: 1, data: { scheduledAt: later } })])).toBe(1);
  });

  it('is zero for an empty outbox', () => {
    expect(countUnsent([])).toBe(0);
  });
});

describe('sensing profiles', () => {
  let profiles: SensingProfile[] = [];
  const Probe = ({ color }: { color: string }) => {
    profiles = useSensingProfiles(color);
    return null;
  };
  let view: TestRenderer.ReactTestRenderer;

  beforeAll(async () => {
    await i18n.changeLanguage('en');
  });
  beforeEach(() => {
    act(() => {
      view = TestRenderer.create(<Probe color="#123456" />);
    });
  });
  afterEach(() => act(() => view.unmount()));

  it('lists auto first, then the four capture kinds', () => {
    expect(profiles.map(profile => profile.id)).toEqual(['auto', 'expense', 'inventory', 'calendar', 'incident']);
  });

  it('labels and colors every chip', () => {
    profiles.forEach(profile => {
      expect(profile.color).toBe('#123456');
      expect(profile.label).toBeTruthy();
      expect(profile.prompt).toBeTruthy();
      expect(profile.subPrompt).toBeTruthy();
      expect(profile.icon).toBeDefined();
    });
    expect(profiles[1].label).toBe(i18n.t('evesense.templates.expense.title'));
  });

  it('keeps the same list across renders with the same color', () => {
    const first = profiles;
    act(() => {
      view.update(<Probe color="#123456" />);
    });
    expect(profiles).toBe(first);
    act(() => {
      view.update(<Probe color="#654321" />);
    });
    expect(profiles).not.toBe(first);
    expect(profiles[0].color).toBe('#654321');
  });

  it('maps the incident chip to field reports', () => {
    expect(profileTemplateId('incident')).toBe('field_report');
    expect(profileTemplateId('calendar')).toBe('calendar');
  });

  describe('tasks behind chips', () => {
    it('matches a pinned task with the same template and name', () => {
      const expense = task('e', { templateId: 'expense', name: profiles[1].label });
      const report = task('r', { templateId: 'field_report', name: profiles[4].label });
      const map = tasksBehindProfiles(profiles, [expense, report]);
      expect(map.get('expense')).toBe(expense);
      expect(map.get('incident')).toBe(report);
      expect(map.has('auto')).toBe(false);
    });

    it('ignores renamed or unpinned tasks', () => {
      const renamed = task('e', { templateId: 'expense', name: 'Lunch money' });
      const unpinned = task('u', { templateId: 'inventory', name: profiles[2].label, pinned: false });
      expect(tasksBehindProfiles(profiles, [renamed, unpinned]).size).toBe(0);
    });

    it('drops chip tasks from the pinned row only while chips show', () => {
      const chip = task('chip', { templateId: 'expense', name: profiles[1].label });
      const other = task('other', { name: 'Lunch money' });
      const hidden = task('hidden', { pinned: false });
      const map = tasksBehindProfiles(profiles, [chip, other, hidden]);
      expect(pinnedTasksOutsideProfiles([chip, other, hidden], map, true)).toEqual([other]);
      expect(pinnedTasksOutsideProfiles([chip, other, hidden], map, false)).toEqual([chip, other]);
    });
  });
});
