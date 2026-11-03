import { useAppStore } from '@/hooks/useAppStore';
import { dispatchTaskEvent } from '@/services/evesense';
import { DEFAULT_GESTURE_SETTINGS } from '@/types/evesense';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

beforeEach(async () => {
  jest.restoreAllMocks();
  await useAppStore.setState({
    quickTasks: [],
    connections: [],
    gestureSettings: DEFAULT_GESTURE_SETTINGS,
    storeHydrationStatus: 'ready',
  });
});

describe('EveSense Sensor-to-Action Node & Multimodal Gestures', () => {
  describe('Gesture Settings & Binding Matrix', () => {
    it('initializes with default action node bindings and sensitivity', () => {
      const { gestureSettings } = useAppStore.getState();
      expect(gestureSettings.shakeToTrigger).toBe(true);
      expect(gestureSettings.shakeAction).toBe('task_field');
      expect(gestureSettings.shakeSensitivity).toBe('medium');
      expect(gestureSettings.doubleTapViewfinder).toBe(true);
      expect(gestureSettings.doubleTapAction).toBe('task_inventory');
      expect(gestureSettings.holdToTalk).toBe(true);
      expect(gestureSettings.holdToTalkAction).toBe('voice_assistant');
    });

    it('updates action node bindings for shake, double-tap, and hold-to-talk', () => {
      const store = useAppStore.getState();
      store.setGestureSettings({
        shakeAction: 'task_expense',
        shakeSensitivity: 'high',
        doubleTapAction: 'quick_capture',
        holdToTalkAction: 'task_field',
      });

      const updated = useAppStore.getState().gestureSettings;
      expect(updated.shakeAction).toBe('task_expense');
      expect(updated.shakeSensitivity).toBe('high');
      expect(updated.doubleTapAction).toBe('quick_capture');
      expect(updated.holdToTalkAction).toBe('task_field');
    });

    it('resets gesture settings back to defaults', () => {
      const store = useAppStore.getState();
      store.setGestureSettings({
        shakeAction: 'none',
        shakeSensitivity: 'low',
      });
      expect(useAppStore.getState().gestureSettings.shakeAction).toBe('none');

      store.resetGestureSettings();
      expect(useAppStore.getState().gestureSettings.shakeAction).toBe(
        DEFAULT_GESTURE_SETTINGS.shakeAction,
      );
    });
  });

  describe('Dispatcher Sensor Context & Trigger Source', () => {
    const mockTask: QuickTask = {
      id: 'task-field-123',
      templateId: 'expense',
      templateVersion: 1,
      name: 'Báo cáo sự cố khẩn',
      pinned: true,
      reviewBeforeRun: false,
      includeNote: true,
      feedbackEnabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    it('dispatches task with shake_gesture trigger source and sensor context', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ status: 'received' }),
      });
      globalThis.fetch = mockFetch as unknown as typeof fetch;

      const connection: AutomationConnection = {
        id: 'conn-webhook-1',
        name: 'Field Webhook',
        provider: 'custom',
        webhookUrl: 'https://api.mycompany.com/webhook/evesense',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const result = await dispatchTaskEvent(connection, mockTask, {
        note: 'Động cơ quá nhiệt',
        triggerSource: 'shake_gesture',
        sensorContext: {
          motion: 'shake_detected',
          batteryLevel: 92,
          hapticFeedback: true,
          location: { lat: 10.7769, lng: 106.7009 },
        },
      });

      expect(result.success).toBe(true);
      expect(mockFetch).toHaveBeenCalledTimes(1);

      const sentBody = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(sentBody.event).toBe('evesense.task.triggered');
      expect(sentBody.triggerSource).toBe('shake_gesture');
      expect(sentBody.sensorContext).toMatchObject({
        motion: 'shake_detected',
        batteryLevel: 92,
        hapticFeedback: true,
        location: { lat: 10.7769, lng: 106.7009 },
      });
    });

    it('dispatches task with double_tap trigger source on viewfinder', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ ok: true }),
      });
      globalThis.fetch = mockFetch as unknown as typeof fetch;

      const connection: AutomationConnection = {
        id: 'conn-n8n',
        name: 'Notion Sync n8n',
        provider: 'n8n',
        webhookUrl: 'https://n8n.mycompany.com/webhook/inventory',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const result = await dispatchTaskEvent(connection, mockTask, {
        triggerSource: 'double_tap',
        sensorContext: {
          motion: 'double_tap',
        },
      });

      expect(result.success).toBe(true);
      const sentBody = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(sentBody.triggerSource).toBe('double_tap');
      expect(sentBody.sensorContext.motion).toBe('double_tap');
    });

    it('dispatches task with push_to_talk trigger source from voice sensor', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ acknowledged: true }),
      });
      globalThis.fetch = mockFetch as unknown as typeof fetch;

      const connection: AutomationConnection = {
        id: 'conn-gateway',
        name: 'Enterprise Gateway',
        provider: 'gateway',
        webhookUrl: 'https://gateway.evesense.internal/v1/tasks/dispatch',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const result = await dispatchTaskEvent(connection, mockTask, {
        note: 'Tiếp đối tác tài chính',
        triggerSource: 'push_to_talk',
      });

      expect(result.success).toBe(true);
      const sentBody = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(sentBody.triggerSource).toBe('push_to_talk');
    });
  });
});
