type Service = typeof import('@/services/realtime/socketService').socketService;

/** In-memory stand-in for the platform WebSocket. */
class FakeSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;
  static instances: FakeSocket[] = [];
  static throwOnCreate = false;

  readyState = FakeSocket.CONNECTING;
  sent: string[] = [];
  closed = false;
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onerror: ((error: unknown) => void) | null = null;
  onclose: (() => void) | null = null;

  constructor(public url: string) {
    if (FakeSocket.throwOnCreate) throw new Error('bad url');
    FakeSocket.instances.push(this);
  }
  send(data: string) {
    this.sent.push(data);
  }
  close() {
    this.closed = true;
    this.readyState = FakeSocket.CLOSED;
    this.onclose?.();
  }
  // Test helpers
  open() {
    this.readyState = FakeSocket.OPEN;
    this.onopen?.();
  }
  receive(data: string) {
    this.onmessage?.({ data });
  }
  drop() {
    this.readyState = FakeSocket.CLOSED;
    this.onclose?.();
  }
  fail(error: unknown = new Error('network')) {
    this.onerror?.(error);
  }
}

const OriginalWebSocket = globalThis.WebSocket;
let service: Service;
const latest = () => FakeSocket.instances[FakeSocket.instances.length - 1];

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  FakeSocket.instances = [];
  FakeSocket.throwOnCreate = false;
  (globalThis as any).WebSocket = FakeSocket;
  jest.isolateModules(() => {
    service = require('@/services/realtime/socketService').socketService;
  });
});

afterEach(() => {
  service.disconnect();
  (globalThis as any).WebSocket = OriginalWebSocket;
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const states = () => {
  const seen: string[] = [];
  service.onStateChange(state => seen.push(state));
  seen.length = 0;
  return seen;
};

describe('connecting', () => {
  it('uses the echo server by default', () => {
    service.connect();
    expect(latest().url).toBe('wss://echo.websocket.org');
  });

  it('uses a configured url', () => {
    service.configure({ url: 'wss://gateway.test/ws' });
    service.connect();
    expect(latest().url).toBe('wss://gateway.test/ws');
  });

  it('lets connect override the url', () => {
    service.configure({ url: 'wss://a.test' });
    service.connect('wss://b.test');
    expect(latest().url).toBe('wss://b.test');
  });

  it('goes connecting then connected', () => {
    const seen = states();
    service.connect();
    expect(service.getState()).toBe('connecting');
    latest().open();
    expect(service.getState()).toBe('connected');
    expect(seen).toEqual(['connecting', 'connected']);
  });

  it('does not open a second socket while one is connecting or open', () => {
    service.connect();
    service.connect();
    expect(FakeSocket.instances).toHaveLength(1);
    latest().open();
    service.connect();
    expect(FakeSocket.instances).toHaveLength(1);
  });

  it('opens a new socket after the old one closed', () => {
    service.connect();
    latest().open();
    service.disconnect();
    service.connect();
    expect(FakeSocket.instances).toHaveLength(2);
  });
});

describe('state listeners', () => {
  it('hears the current state straight away', () => {
    const listener = jest.fn();
    service.onStateChange(listener);
    expect(listener).toHaveBeenCalledWith('disconnected');
  });

  it('stops hearing after unsubscribe', () => {
    const listener = jest.fn();
    const unsubscribe = service.onStateChange(listener);
    unsubscribe();
    service.connect();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('sending', () => {
  beforeEach(() => jest.setSystemTime(new Date('2026-12-20T00:00:00Z')));

  it('sends a JSON envelope when open', () => {
    service.connect();
    latest().open();
    expect(service.emit('capture', { id: 1 })).toBe(true);
    expect(JSON.parse(latest().sent[0])).toEqual({
      event: 'capture',
      data: { id: 1 },
      timestamp: Date.parse('2026-12-20T00:00:00Z'),
    });
  });

  it('queues while offline and flushes in order on open', () => {
    expect(service.emit('a', 1)).toBe(false);
    expect(service.emit('b', 2)).toBe(false);
    service.connect();
    expect(latest().sent).toEqual([]);
    latest().open();
    expect(latest().sent.map(raw => JSON.parse(raw).event)).toEqual(['a', 'b']);
  });

  it('queues while still connecting', () => {
    service.connect();
    expect(service.emit('early', true)).toBe(false);
    latest().open();
    expect(latest().sent).toHaveLength(1);
  });

  it('does not send the queue twice', () => {
    service.emit('once', 1);
    service.connect();
    latest().open();
    latest().drop();
    jest.advanceTimersByTime(2000);
    latest().open();
    expect(FakeSocket.instances[1].sent).toEqual([]);
  });
});

describe('receiving', () => {
  beforeEach(() => {
    service.connect();
    latest().open();
  });

  it('routes JSON messages to listeners of that event', () => {
    const onCapture = jest.fn();
    const onOther = jest.fn();
    service.on('capture', onCapture);
    service.on('other', onOther);
    latest().receive(JSON.stringify({ event: 'capture', data: { ok: true } }));
    expect(onCapture).toHaveBeenCalledWith({ ok: true });
    expect(onOther).not.toHaveBeenCalled();
  });

  it('calls every listener for an event', () => {
    const first = jest.fn();
    const second = jest.fn();
    service.on('tick', first);
    service.on('tick', second);
    latest().receive(JSON.stringify({ event: 'tick', data: 1 }));
    expect(first).toHaveBeenCalledWith(1);
    expect(second).toHaveBeenCalledWith(1);
  });

  it('sends plain text to "message" listeners', () => {
    const onMessage = jest.fn();
    service.on('message', onMessage);
    latest().receive('hello there');
    expect(onMessage).toHaveBeenCalledWith('hello there');
  });

  it('ignores ping and pong frames', () => {
    const onMessage = jest.fn();
    service.on('message', onMessage);
    latest().receive('ping');
    latest().receive('pong');
    expect(onMessage).not.toHaveBeenCalled();
  });

  it('stops calling a listener after off', () => {
    const listener = jest.fn();
    service.on('tick', listener);
    service.off('tick', listener);
    latest().receive(JSON.stringify({ event: 'tick', data: 1 }));
    expect(listener).not.toHaveBeenCalled();
  });

  it('ignores off for an unknown event', () => {
    expect(() => service.off('never', jest.fn())).not.toThrow();
  });
});

describe('heartbeat', () => {
  it('pings every 30 seconds while open', () => {
    service.connect();
    latest().open();
    jest.advanceTimersByTime(29_999);
    expect(latest().sent).toEqual([]);
    jest.advanceTimersByTime(1);
    expect(latest().sent).toEqual(['ping']);
    jest.advanceTimersByTime(30_000);
    expect(latest().sent).toEqual(['ping', 'ping']);
  });

  it('stops pinging after disconnect', () => {
    service.connect();
    const socket = latest();
    socket.open();
    service.disconnect();
    jest.advanceTimersByTime(90_000);
    expect(socket.sent).toEqual([]);
  });
});

describe('reconnecting', () => {
  it('retries with growing delays after a drop', () => {
    service.connect();
    latest().open();
    latest().drop();
    expect(service.getState()).toBe('reconnecting');
    jest.advanceTimersByTime(1999);
    expect(FakeSocket.instances).toHaveLength(1);
    jest.advanceTimersByTime(1);
    expect(FakeSocket.instances).toHaveLength(2);
    latest().drop();
    jest.advanceTimersByTime(3999);
    expect(FakeSocket.instances).toHaveLength(2);
    jest.advanceTimersByTime(1);
    expect(FakeSocket.instances).toHaveLength(3);
  });

  it('caps the delay at 10 seconds', () => {
    service.configure({ maxReconnectAttempts: 10 });
    service.connect();
    const delays = [2000, 4000, 8000, 10_000, 10_000];
    for (const delay of delays) {
      const before = FakeSocket.instances.length;
      latest().drop();
      jest.advanceTimersByTime(delay - 1);
      expect(FakeSocket.instances).toHaveLength(before);
      jest.advanceTimersByTime(1);
      expect(FakeSocket.instances).toHaveLength(before + 1);
    }
  });

  it('gives up after the maximum number of attempts', () => {
    service.configure({ maxReconnectAttempts: 2 });
    service.connect();
    latest().drop();
    jest.advanceTimersByTime(2000);
    latest().drop();
    jest.advanceTimersByTime(4000);
    latest().drop();
    expect(service.getState()).toBe('disconnected');
    jest.advanceTimersByTime(60_000);
    expect(FakeSocket.instances).toHaveLength(3);
  });

  it('resets the attempt count once connected', () => {
    service.configure({ maxReconnectAttempts: 1 });
    service.connect();
    latest().drop();
    jest.advanceTimersByTime(2000);
    latest().open();
    latest().drop();
    expect(service.getState()).toBe('reconnecting');
  });

  it('reports an error and then reconnects', () => {
    const seen = states();
    service.connect();
    latest().fail();
    expect(service.getState()).toBe('error');
    latest().drop();
    expect(seen).toEqual(['connecting', 'error', 'reconnecting']);
  });

  it('does not reconnect after a deliberate disconnect', () => {
    service.connect();
    latest().open();
    service.disconnect();
    jest.advanceTimersByTime(60_000);
    expect(FakeSocket.instances).toHaveLength(1);
    expect(service.getState()).toBe('disconnected');
  });

  it('cancels a pending retry on disconnect', () => {
    service.connect();
    latest().drop();
    service.disconnect();
    jest.advanceTimersByTime(60_000);
    expect(FakeSocket.instances).toHaveLength(1);
  });

  it('retries when the socket cannot even be created', () => {
    FakeSocket.throwOnCreate = true;
    service.connect();
    expect(service.getState()).toBe('reconnecting');
    FakeSocket.throwOnCreate = false;
    jest.advanceTimersByTime(2000);
    expect(FakeSocket.instances).toHaveLength(1);
  });
});

describe('disconnect', () => {
  it('closes the socket', () => {
    service.connect();
    const socket = latest();
    socket.open();
    service.disconnect();
    expect(socket.closed).toBe(true);
    expect(service.getState()).toBe('disconnected');
  });

  it('is safe when never connected', () => {
    expect(() => service.disconnect()).not.toThrow();
    expect(service.getState()).toBe('disconnected');
  });
});
