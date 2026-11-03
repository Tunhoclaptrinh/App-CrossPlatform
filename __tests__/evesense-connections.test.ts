import { useAppStore } from '@/hooks/useAppStore';
import { parseStoredConnections } from '@/utils/evesense';
import { testConnectionPing, dispatchTaskEvent } from '@/services/evesense';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

beforeEach(async () => {
  jest.restoreAllMocks();
  await useAppStore.setState({
    quickTasks: [],
    connections: [],
    storeHydrationStatus: 'ready',
  });
});

describe('EveSense Universal Automation Connections', () => {
  describe('Schema & Validation', () => {
    it('parses valid connections correctly and filters out corrupted entries', () => {
      const validConnection: AutomationConnection = {
        id: 'conn-1',
        name: 'Make.com Scenario',
        provider: 'make',
        webhookUrl: 'https://hook.eu1.make.com/abc123xyz',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const raw = [
        validConnection,
        { id: 'corrupt-1', name: '' }, // invalid: empty name
        { id: 'corrupt-2', name: 'Bad', provider: 'unknown-provider' }, // invalid provider
      ];

      const parsed = parseStoredConnections(raw);
      expect(parsed).toHaveLength(1);
      expect(parsed[0].id).toBe('conn-1');
      expect(parsed[0].provider).toBe('make');
    });
  });

  describe('Zustand Store Actions', () => {
    it('creates, updates and removes automation connections with persistence', async () => {
      const store = useAppStore.getState();

      // 1. Create Make.com connection
      const connId = await store.saveConnection({
        name: 'Company Make Hub',
        provider: 'make',
        webhookUrl: 'https://hook.make.com/finance',
        authHeaderKey: 'x-make-token',
        authHeaderValue: 'secret_123',
      });

      expect(connId).toBeDefined();
      expect(useAppStore.getState().connections).toHaveLength(1);
      expect(useAppStore.getState().connections[0]).toMatchObject({
        id: connId,
        name: 'Company Make Hub',
        provider: 'make',
        webhookUrl: 'https://hook.make.com/finance',
        authHeaderKey: 'x-make-token',
        authHeaderValue: 'secret_123',
      });

      // 2. Update existing connection
      await useAppStore.getState().saveConnection({
        id: connId,
        name: 'Company Make Hub v2',
        provider: 'make',
        webhookUrl: 'https://hook.make.com/finance-v2',
      });

      expect(useAppStore.getState().connections[0].name).toBe('Company Make Hub v2');
      expect(useAppStore.getState().connections[0].webhookUrl).toBe('https://hook.make.com/finance-v2');

      // 3. Remove connection
      await useAppStore.getState().removeConnection(connId);
      expect(useAppStore.getState().connections).toHaveLength(0);
    });

    it('binds a quick task to an automation connection and retains binding across rehydration', async () => {
      // Create n8n connection
      const connId = await useAppStore.getState().saveConnection({
        name: 'Home Lab n8n',
        provider: 'n8n',
        webhookUrl: 'https://n8n.local/webhook/evesense',
      });

      // Create quick task bound to that connection
      const taskId = await useAppStore.getState().saveQuickTask({
        templateId: 'expense',
        settings: {
          name: 'Quét hóa đơn công ty',
          pinned: true,
          reviewBeforeRun: true,
          includeNote: true,
          feedbackEnabled: true,
          connectionId: connId,
        },
      });

      const task = useAppStore.getState().quickTasks.find(t => t.id === taskId);
      expect(task).toBeDefined();
      expect(task?.connectionId).toBe(connId);

      // Verify persistence rehydrate
      await useAppStore.persist.rehydrate();
      const rehydratedTask = useAppStore.getState().quickTasks.find(t => t.id === taskId);
      expect(rehydratedTask?.connectionId).toBe(connId);
    });
  });

  describe('Dispatcher Service', () => {
    it('returns instant success when testing device provider', async () => {
      const result = await testConnectionPing({
        provider: 'device',
        webhookUrl: '',
      });
      expect(result.success).toBe(true);
      expect(result.message).toContain('Thiết bị cục bộ');
    });

    it('dispatches task to device locally without network call', async () => {
      const dummyTask: QuickTask = {
        id: 'task-local',
        templateId: 'inventory',
        templateVersion: 1,
        name: 'Ghi nhớ đồ vật',
        pinned: false,
        reviewBeforeRun: false,
        includeNote: false,
        feedbackEnabled: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const result = await dispatchTaskEvent(undefined, dummyTask);
      expect(result.success).toBe(true);
      expect(result.message).toContain('trên thiết bị');
    });

    it('handles remote HTTP POST to Make.com / n8n webhook with auth headers', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        statusText: 'OK',
        text: async () => JSON.stringify({ received: true }),
      });
      globalThis.fetch = mockFetch as unknown as typeof fetch;

      const connection: AutomationConnection = {
        id: 'conn-make',
        name: 'Make Production',
        provider: 'make',
        webhookUrl: 'https://hook.eu1.make.com/test-hook',
        authHeaderKey: 'Authorization',
        authHeaderValue: 'Bearer secret_make_token',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Test Ping
      const pingRes = await testConnectionPing(connection);
      expect(pingRes.success).toBe(true);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://hook.eu1.make.com/test-hook',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            Authorization: 'Bearer secret_make_token',
          }),
        }),
      );

      // Dispatch Task Event
      const dummyTask: QuickTask = {
        id: 'task-make',
        templateId: 'expense',
        templateVersion: 1,
        name: 'OCR Hóa đơn ăn trưa',
        pinned: true,
        reviewBeforeRun: true,
        includeNote: true,
        feedbackEnabled: true,
        connectionId: connection.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const dispatchRes = await dispatchTaskEvent(connection, dummyTask, {
        note: 'Trưa nay ăn phở với team',
      });

      expect(dispatchRes.success).toBe(true);
      expect(mockFetch).toHaveBeenLastCalledWith(
        'https://hook.eu1.make.com/test-hook',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('OCR Hóa đơn ăn trưa'),
        }),
      );
    });

    it('gracefully reports server errors when webhook returns 500 or network fails', async () => {
      globalThis.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: async () => 'Error processing webhook',
      }) as unknown as typeof fetch;

      const connection: AutomationConnection = {
        id: 'conn-fail',
        name: 'Failing Webhook',
        provider: 'custom',
        webhookUrl: 'https://api.mycustombackend.com/fail',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const pingRes = await testConnectionPing(connection);
      expect(pingRes.success).toBe(false);
      expect(pingRes.message).toContain('500');
    });
  });
});
