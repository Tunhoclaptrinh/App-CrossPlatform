import { useAppStore } from '@/hooks/useAppStore';
import { parseStoredConnections } from '@/utils/evesense';
import { testConnectionPing, dispatchTaskEvent } from '@/services/evesense';
import { openEnvelope } from '@/services/security';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

beforeEach(async () => {
  jest.restoreAllMocks();
  await useAppStore.setState({
    quickTasks: [],
    connections: [],
    storeHydrationStatus: 'ready',
  });
});

describe('EveSense Self-Hosted Gateway & E2EE Security', () => {
  describe('Schema & Provider Validation', () => {
    it('accepts gateway provider and E2EE fields in automation connection schema', () => {
      const gatewayConn: AutomationConnection = {
        id: 'conn-gw-1',
        name: 'My Docker Gateway',
        provider: 'gateway',
        webhookUrl: 'http://10.0.2.2:4000/v1/tasks/dispatch',
        authHeaderKey: 'x-evesense-token',
        authHeaderValue: 'secret_token_123',
        encryptionEnabled: true,
        encryptionKey: 'my_e2ee_secret_key',
        deviceId: 'dev_test_device',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const parsed = parseStoredConnections([gatewayConn]);
      expect(parsed).toHaveLength(1);
      expect(parsed[0].provider).toBe('gateway');
      expect(parsed[0].encryptionEnabled).toBe(true);
      expect(parsed[0].encryptionKey).toBe('my_e2ee_secret_key');
      expect(parsed[0].deviceId).toBe('dev_test_device');
    });
  });

  describe('Store Actions with Gateway Provider', () => {
    it('saves and updates Gateway connection with E2EE credentials', async () => {
      const store = useAppStore.getState();

      const connId = await store.saveConnection({
        name: 'Office Docker Node',
        provider: 'gateway',
        webhookUrl: 'http://192.168.1.100:4000/v1/tasks/dispatch',
        authHeaderKey: 'x-evesense-token',
        authHeaderValue: 'admin_tok_888',
        encryptionEnabled: true,
        encryptionKey: 'custom_e2ee_passphrase',
        deviceId: 'dev_pixel_9',
      });

      expect(connId).toBeDefined();
      const saved = useAppStore.getState().connections.find(c => c.id === connId);
      expect(saved).toBeDefined();
      expect(saved?.provider).toBe('gateway');
      expect(saved?.encryptionEnabled).toBe(true);
      expect(saved?.deviceId).toBe('dev_pixel_9');
    });
  });

  describe('E2EE Cryptographic Packaging & Dispatcher', () => {
    it('packages payload with E2EE crypto envelope, anti-replay nonce and timestamp', async () => {
      const secretKey = 'test_mesh_shared_secret';

      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => ({
          success: true,
          taskId: 'task-e2ee-1',
          isE2EE: true,
          message: 'Decrypted and forwarded to n8n',
        }),
      });
      globalThis.fetch = mockFetch as unknown as typeof fetch;

      const connection: AutomationConnection = {
        id: 'conn-gw-e2ee',
        name: 'Secure Docker Gateway',
        provider: 'gateway',
        webhookUrl: 'http://10.0.2.2:4000/v1/tasks/dispatch',
        authHeaderKey: 'x-evesense-token',
        authHeaderValue: 'token_val',
        encryptionEnabled: true,
        encryptionKey: secretKey,
        signingSecret: 'sign_secret',
        deviceId: 'dev_galaxy_ultra',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const task: QuickTask = {
        id: 'task-e2ee-1',
        templateId: 'expense',
        templateVersion: 1,
        name: 'Báo cáo chi phí bảo mật',
        pinned: true,
        reviewBeforeRun: false,
        includeNote: true,
        feedbackEnabled: true,
        connectionId: connection.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const result = await dispatchTaskEvent(connection, task, {
        note: 'Hóa đơn bảo mật nội bộ công ty',
        imageBase64: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/fFoAAAAASUVORK5CYII=',
      });

      expect(result.success).toBe(true);
      expect(mockFetch).toHaveBeenCalledTimes(1);

      const [calledUrl, calledInit] = mockFetch.mock.calls[0];
      expect(calledUrl).toBe('http://10.0.2.2:4000/v1/tasks/dispatch');

      // Verify Headers: E2EE, anti-replay and HMAC signature (SRS §7.3)
      const headers = calledInit.headers;
      expect(headers['x-evesense-encrypted']).toBe('true');
      expect(headers['x-evesense-device-id']).toBe('dev_galaxy_ultra');
      expect(headers['X-EveSense-Timestamp']).toMatch(/^\d{10}$/);
      expect(headers['x-evesense-nonce']).toBeDefined();
      expect(headers['x-evesense-token']).toBe('token_val');
      const expectedSignature = require('crypto')
        .createHmac('sha256', 'sign_secret')
        .update(`${headers['X-EveSense-Timestamp']}.${calledInit.body}`)
        .digest('hex');
      expect(headers['X-EveSense-Signature']).toBe(`v1=${expectedSignature}`);

      // Verify Body: AES-256-GCM envelope, no legacy XOR fields
      const sentBody = JSON.parse(calledInit.body);
      expect(sentBody.protocol).toBe('evesense-aead-v1');
      expect(sentBody.deviceId).toBe('dev_galaxy_ultra');
      expect(sentBody.nonce).toBe(headers['x-evesense-nonce']);
      expect(sentBody).not.toHaveProperty('combined');
      expect(sentBody).not.toHaveProperty('salt');
      expect(calledInit.body).not.toContain('Hóa đơn bảo mật');

      // Opens with the shared secret and fails closed on tampering or a wrong key
      const decryptedString = await openEnvelope(secretKey, sentBody);
      const originalPayload = JSON.parse(decryptedString);
      expect(originalPayload.taskId).toBe('task-e2ee-1');
      expect(originalPayload.taskName).toBe('Báo cáo chi phí bảo mật');
      expect(originalPayload.note).toBe('Hóa đơn bảo mật nội bộ công ty');
      expect(originalPayload.hasImage).toBe(true);
      expect(originalPayload.image.mimeType).toBe('image/png');
      expect(originalPayload.image.base64).toContain('iVBORw0KGgo');
      await expect(openEnvelope('wrong_secret', sentBody)).rejects.toThrow();
      await expect(openEnvelope(secretKey, { ...sentBody, eventId: 'forged' })).rejects.toThrow();
    });

    it('performs ping test successfully to Gateway', async () => {
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => ({
          success: true,
          message: 'EveSense Gateway đã phản hồi',
        }),
      });
      globalThis.fetch = mockFetch as unknown as typeof fetch;

      const pingResult = await testConnectionPing({
        provider: 'gateway',
        webhookUrl: 'http://10.0.2.2:4000/v1/tasks/dispatch',
        authHeaderKey: 'x-evesense-token',
        authHeaderValue: 'test_token',
      });

      expect(pingResult.success).toBe(true);
      expect(pingResult.status).toBe(200);
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });
  });
});

