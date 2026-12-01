// Mock react-native-screens
try {
  require('react-native-screens/mock');
} catch (e) {}

// Mock async-storage
jest.mock('@react-native-async-storage/async-storage', () => {
  const asyncStore = new Map();
  return {
    setItem: jest.fn((key, value) => {
      asyncStore.set(key, value);
      return Promise.resolve();
    }),
    getItem: jest.fn((key) => Promise.resolve(asyncStore.has(key) ? asyncStore.get(key) : null)),
    removeItem: jest.fn((key) => {
      asyncStore.delete(key);
      return Promise.resolve();
    }),
    clear: jest.fn(() => {
      asyncStore.clear();
      return Promise.resolve();
    }),
    getAllKeys: jest.fn(() => Promise.resolve(Array.from(asyncStore.keys()))),
    multiGet: jest.fn((keys) =>
      Promise.resolve(keys.map((k) => [k, asyncStore.has(k) ? asyncStore.get(k) : null]))
    ),
    multiSet: jest.fn((keyValuePairs) => {
      keyValuePairs.forEach(([k, v]) => asyncStore.set(k, v));
      return Promise.resolve();
    }),
    multiRemove: jest.fn((keys) => {
      keys.forEach((k) => asyncStore.delete(k));
      return Promise.resolve();
    }),
  };
});

// Mock op-sqlite
jest.mock('@op-engineering/op-sqlite', () => {
  const store = new Map();
  return {
    open: jest.fn(() => ({
      execute: jest.fn((query, params = []) => {
        const lower = query.toLowerCase().trim();
        if (lower.startsWith('insert or replace into app_files')) {
          const [filename, content, size, mimeType, updatedAt] = params;
          store.set(filename, {
            filename,
            content,
            size,
            mime_type: mimeType,
            updated_at: updatedAt,
          });
          return { rowsAffected: 1, rows: [] };
        }
        if (lower.startsWith('select content from app_files where filename = ?')) {
          const file = store.get(params[0]);
          return {
            rows: file ? [{ content: file.content }] : [],
            rowsAffected: 0,
          };
        }
        if (lower.startsWith('select filename, size, mime_type, updated_at from app_files')) {
          const all = Array.from(store.values()).map((f) => ({
            filename: f.filename,
            size: f.size,
            mime_type: f.mime_type,
            updated_at: f.updated_at,
          }));
          return { rows: all, rowsAffected: 0 };
        }
        if (lower.startsWith('delete from app_files where filename = ?')) {
          const existed = store.delete(params[0]);
          return { rowsAffected: existed ? 1 : 0, rows: [] };
        }
        return { rows: [], rowsAffected: 0 };
      }),
      executeAsync: jest.fn(() => Promise.resolve({ rows: [], rowsAffected: 0 })),
      close: jest.fn(),
    })),
  };
});
// Native dialogs are exercised via their public callbacks in component tests.
jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: 'DateTimePicker',
  DateTimePickerAndroid: { open: jest.fn(), dismiss: jest.fn() },
}));

// In-app Android crypto module (EveSenseCrypto) → Node crypto with the same algorithms.
jest.mock('@/services/security/nativeCrypto', () => {
  const { nodeCrypto } = require('./test-utils/nodeCrypto');
  class CryptoUnavailableError extends Error {
    constructor() {
      super('cryptoUnavailable');
      this.name = 'CryptoUnavailableError';
    }
  }
  return {
    CryptoUnavailableError,
    getNativeCrypto: () => nodeCrypto,
    requireCrypto: () => nodeCrypto,
  };
});
