import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from '@/services/api/apiClient';
import { AppConfig } from '@/constants/config';
import { STORAGE_KEYS } from '@/services/storage/appStorage';

type FakeResponseInit = {
  ok?: boolean;
  status?: number;
  statusText?: string;
  contentType?: string | null;
  json?: unknown;
  text?: string;
};

function fakeResponse(init: FakeResponseInit = {}) {
  const { ok = true, status = 200, statusText = 'OK', contentType = 'application/json', json, text = '' } = init;
  return {
    ok,
    status,
    statusText,
    headers: { get: (name: string) => (name.toLowerCase() === 'content-type' ? contentType : null) },
    json: jest.fn(async () => json),
    text: jest.fn(async () => text),
  };
}

const BASE = AppConfig.API.BASE_URL;
const originalFetch = globalThis.fetch;
let mockFetch: jest.Mock;

type FetchInit = { method?: string; body?: unknown; headers: Record<string, string>; signal: AbortSignal };
const lastCall = () => mockFetch.mock.calls.at(-1) as [string, FetchInit];

beforeEach(async () => {
  await AsyncStorage.clear();
  mockFetch = jest.fn(async () => fakeResponse({ json: { hello: 'world' } }));
  globalThis.fetch = mockFetch as never;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('URL building', () => {
  it('prefixes relative endpoints with the configured base URL', async () => {
    await apiClient.get('/users');
    expect(lastCall()[0]).toBe(`${BASE}/users`);
  });

  it('keeps absolute http(s) URLs as they are', async () => {
    await apiClient.get('https://other.example.org/a');
    expect(lastCall()[0]).toBe('https://other.example.org/a');
    await apiClient.get('http://plain.example.org/b');
    expect(lastCall()[0]).toBe('http://plain.example.org/b');
  });

  it('appends params as a query string and stringifies numbers and booleans', async () => {
    await apiClient.get('/search', { params: { q: 'a b', page: 2, done: false } });
    expect(lastCall()[0]).toBe(`${BASE}/search?q=a+b&page=2&done=false`);
  });

  it('uses & when the endpoint already has a query', async () => {
    await apiClient.get('/search?sort=asc', { params: { page: 1 } });
    expect(lastCall()[0]).toBe(`${BASE}/search?sort=asc&page=1`);
  });

  it('escapes reserved characters in params', async () => {
    await apiClient.get('/x', { params: { q: 'a&b=c' } });
    expect(lastCall()[0]).toBe(`${BASE}/x?q=a%26b%3Dc`);
  });

  it('leaves the URL alone for an empty params object', async () => {
    await apiClient.get('/x', { params: {} });
    expect(lastCall()[0]).toBe(`${BASE}/x`);
  });
});

describe('headers', () => {
  it('sends JSON headers and no Authorization when there is no token', async () => {
    await apiClient.get('/x');
    expect(lastCall()[1].headers).toEqual({ Accept: 'application/json', 'Content-Type': 'application/json' });
  });

  it('adds a Bearer token read from storage', async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, JSON.stringify('tok-123'));
    await apiClient.get('/x');
    expect(lastCall()[1].headers.Authorization).toBe('Bearer tok-123');
    expect(AsyncStorage.getItem).toHaveBeenCalledWith(STORAGE_KEYS.AUTH_TOKEN);
  });

  it('skips Authorization when the stored token is an empty string', async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, JSON.stringify(''));
    await apiClient.get('/x');
    expect(lastCall()[1].headers).not.toHaveProperty('Authorization');
  });

  it('skips Authorization when the stored token is corrupt JSON', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, '{not json');
    await apiClient.get('/x');
    expect(lastCall()[1].headers).not.toHaveProperty('Authorization');
  });

  it('lets caller headers override the defaults', async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, JSON.stringify('tok'));
    await apiClient.get('/x', { headers: { Accept: 'text/plain', Authorization: 'Basic abc', 'X-Extra': '1' } });
    expect(lastCall()[1].headers).toEqual({
      Accept: 'text/plain',
      'Content-Type': 'application/json',
      Authorization: 'Basic abc',
      'X-Extra': '1',
    });
  });

  it('omits Content-Type for FormData uploads so the boundary is set natively', async () => {
    const form = new FormData();
    form.append('name', 'value');
    await apiClient.upload('/files', form);
    const [, init] = lastCall();
    expect(init.method).toBe('POST');
    expect(init.body).toBe(form);
    expect(init.headers).not.toHaveProperty('Content-Type');
    expect(init.headers.Accept).toBe('application/json');
  });

  it('always passes an AbortSignal to fetch', async () => {
    await apiClient.get('/x');
    expect(lastCall()[1].signal).toBeInstanceOf(AbortSignal);
    expect(lastCall()[1].signal.aborted).toBe(false);
  });
});

describe('methods and bodies', () => {
  it.each([
    ['post', 'POST'],
    ['put', 'PUT'],
    ['patch', 'PATCH'],
  ] as const)('%s serialises the body as JSON', async (method, verb) => {
    await apiClient[method]('/items', { a: 1, b: [true] });
    const [, init] = lastCall();
    expect(init.method).toBe(verb);
    expect(init.body).toBe('{"a":1,"b":[true]}');
  });

  it.each(['post', 'put', 'patch'] as const)('%s sends no body when none is given', async method => {
    await apiClient[method]('/items');
    expect(lastCall()[1].body).toBeUndefined();
  });

  it('get and delete use the right verb and no body', async () => {
    await apiClient.get('/a');
    expect(lastCall()[1]).toMatchObject({ method: 'GET' });
    expect(lastCall()[1].body).toBeUndefined();
    await apiClient.delete('/a');
    expect(lastCall()[1]).toMatchObject({ method: 'DELETE' });
  });

  it('cannot be overridden into another verb through options', async () => {
    await apiClient.get('/a', { method: 'POST' });
    expect(lastCall()[1].method).toBe('GET');
  });

  it('passes other RequestInit options through to fetch', async () => {
    await apiClient.get('/a', { credentials: 'include' });
    expect(lastCall()[1]).toMatchObject({ credentials: 'include' });
  });

  it('does not forward its own timeout or params options to fetch', async () => {
    await apiClient.get('/a', { timeout: 10, params: { x: 1 } });
    expect(lastCall()[1]).not.toHaveProperty('timeout');
    expect(lastCall()[1]).not.toHaveProperty('params');
  });
});

describe('responses', () => {
  it('returns parsed JSON on success', async () => {
    const res = await apiClient.get<{ hello: string }>('/x');
    expect(res).toEqual({ data: { hello: 'world' }, error: null, status: 200, ok: true });
  });

  it('accepts JSON content types with a charset', async () => {
    mockFetch.mockResolvedValueOnce(fakeResponse({ contentType: 'application/json; charset=utf-8', json: [1, 2] }));
    await expect(apiClient.get('/x')).resolves.toMatchObject({ data: [1, 2], ok: true });
  });

  it('reads text when the response is not JSON', async () => {
    const response = fakeResponse({ contentType: 'text/plain', text: 'pong', status: 201 });
    mockFetch.mockResolvedValueOnce(response);
    await expect(apiClient.get('/ping')).resolves.toEqual({ data: 'pong', error: null, status: 201, ok: true });
    expect(response.json).not.toHaveBeenCalled();
  });

  it('reads text when there is no content-type header (e.g. 204)', async () => {
    mockFetch.mockResolvedValueOnce(fakeResponse({ contentType: null, status: 204, text: '' }));
    await expect(apiClient.delete('/x')).resolves.toEqual({ data: '', error: null, status: 204, ok: true });
  });

  it('uses the server message for JSON errors', async () => {
    mockFetch.mockResolvedValueOnce(
      fakeResponse({ ok: false, status: 422, statusText: 'Unprocessable', json: { message: 'Bad email' } }),
    );
    await expect(apiClient.post('/x', { a: 1 })).resolves.toEqual({ data: null, error: 'Bad email', status: 422, ok: false });
  });

  it('falls back to statusText when the error body has no message', async () => {
    mockFetch.mockResolvedValueOnce(fakeResponse({ ok: false, status: 404, statusText: 'Not Found', json: {} }));
    await expect(apiClient.get('/x')).resolves.toEqual({ data: null, error: 'Not Found', status: 404, ok: false });
  });

  it('falls back to statusText for text error bodies', async () => {
    mockFetch.mockResolvedValueOnce(
      fakeResponse({ ok: false, status: 500, statusText: 'Server Error', contentType: 'text/html', text: '<h1>oops</h1>' }),
    );
    await expect(apiClient.get('/x')).resolves.toMatchObject({ error: 'Server Error', status: 500, ok: false });
  });

  it('uses a generic message when there is no body message or statusText', async () => {
    mockFetch.mockResolvedValueOnce(fakeResponse({ ok: false, status: 503, statusText: '', json: null }));
    await expect(apiClient.get('/x')).resolves.toEqual({ data: null, error: 'Request failed', status: 503, ok: false });
  });

  it('reports a network error message', async () => {
    mockFetch.mockRejectedValueOnce(new TypeError('Network request failed'));
    await expect(apiClient.get('/x')).resolves.toEqual({ data: null, error: 'Network request failed', status: 0, ok: false });
  });

  it('reports a generic network error when the thrown error has no message', async () => {
    mockFetch.mockRejectedValueOnce(new Error(''));
    await expect(apiClient.get('/x')).resolves.toEqual({ data: null, error: 'Network error', status: 0, ok: false });
  });

  it('reports a body parse failure as an error', async () => {
    const response = fakeResponse();
    response.json.mockRejectedValueOnce(new SyntaxError('Unexpected token <'));
    mockFetch.mockResolvedValueOnce(response);
    await expect(apiClient.get('/x')).resolves.toEqual({ data: null, error: 'Unexpected token <', status: 0, ok: false });
  });

  it('maps an AbortError to a 408 timeout', async () => {
    const abort = new Error('aborted');
    abort.name = 'AbortError';
    mockFetch.mockRejectedValueOnce(abort);
    await expect(apiClient.get('/x')).resolves.toEqual({ data: null, error: 'Request timeout', status: 408, ok: false });
  });
});

describe('timeout', () => {
  function hangingFetch() {
    mockFetch.mockImplementationOnce(
      (_url: string, init: FetchInit) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener('abort', () => {
            const err = new Error('The operation was aborted');
            err.name = 'AbortError';
            reject(err);
          });
        }),
    );
  }

  it('aborts after the custom timeout and returns 408', async () => {
    jest.useFakeTimers();
    hangingFetch();
    const pending = apiClient.get('/slow', { timeout: 500 });
    await jest.advanceTimersByTimeAsync(499);
    expect(lastCall()[1].signal.aborted).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    await expect(pending).resolves.toEqual({ data: null, error: 'Request timeout', status: 408, ok: false });
    expect(lastCall()[1].signal.aborted).toBe(true);
  });

  it('uses the configured default timeout', async () => {
    jest.useFakeTimers();
    hangingFetch();
    const pending = apiClient.get('/slow');
    await jest.advanceTimersByTimeAsync(AppConfig.API.TIMEOUT_MS - 1);
    expect(lastCall()[1].signal.aborted).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    await expect(pending).resolves.toMatchObject({ status: 408 });
  });

  it("lets the caller cancel through its own signal", async () => {
    hangingFetch();
    const caller = new AbortController();
    const pending = apiClient.get('/slow', { signal: caller.signal });
    await Promise.resolve();
    await Promise.resolve();
    caller.abort();
    await expect(pending).resolves.toEqual({ data: null, error: 'Request cancelled', status: 0, ok: false });
  });

  it('sends nothing when the caller already cancelled', async () => {
    const caller = new AbortController();
    caller.abort();
    await expect(apiClient.get('/slow', { signal: caller.signal })).resolves.toEqual({
      data: null,
      error: 'Request cancelled',
      status: 0,
      ok: false,
    });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('stops listening to the caller signal afterwards', async () => {
    const caller = new AbortController();
    const remove = jest.spyOn(caller.signal, 'removeEventListener');
    await apiClient.get('/fast', { signal: caller.signal });
    expect(remove).toHaveBeenCalledWith('abort', expect.any(Function));
  });

  it('clears the timer once a response arrives', async () => {
    jest.useFakeTimers();
    const clear = jest.spyOn(globalThis, 'clearTimeout');
    await apiClient.get('/fast', { timeout: 100 });
    expect(clear).toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
    expect(lastCall()[1].signal.aborted).toBe(false);
  });

  it('clears the timer when fetch fails', async () => {
    jest.useFakeTimers();
    mockFetch.mockRejectedValueOnce(new Error('offline'));
    await apiClient.get('/x', { timeout: 100 });
    expect(jest.getTimerCount()).toBe(0);
  });
});

describe('falsy bodies', () => {
  it.each([
    ['post', 0, '0'],
    ['put', false, 'false'],
    ['patch', '', '""'],
    ['post', null, 'null'],
  ] as const)('%s sends %p as %s', async (method, body, sent) => {
    await apiClient[method]('/x', body);
    expect(lastCall()[1].body).toBe(sent);
  });

  it('sends no body when none is given', async () => {
    await apiClient.post('/x');
    expect(lastCall()[1].body).toBeUndefined();
  });
});
