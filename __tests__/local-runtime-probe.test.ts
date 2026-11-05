import { createRuntimeProbe } from '@/services/ai/onDevice/runtimeProbe';

function port() {
  return {
    installJsi: jest.fn<Promise<void>, []>().mockResolvedValue(undefined),
    getBackendDevicesInfo: jest.fn().mockResolvedValue([{ backend: 'CPU' }]),
  };
}
afterEach(() => jest.useRealTimers());
test('checks the actual JSI bridge without initializing or downloading a model', async () => {
  const runtime = port();
  const load = jest.fn(() => runtime);
  const fetch = jest.spyOn(globalThis, 'fetch');
  try {
    expect(await createRuntimeProbe('android', load)()).toEqual({
      status: 'ready', version: '0.13.0-rc.9', backendCount: 1,
    });
    expect(runtime.installJsi).toHaveBeenCalledTimes(1);
    expect(runtime.getBackendDevicesInfo).toHaveBeenCalledTimes(1);
    expect(fetch).not.toHaveBeenCalled();
  } finally { fetch.mockRestore(); }
});
test('module absence fails closed and can be retried after recovery', async () => {
  const runtime = port();
  const load = jest.fn(() => runtime).mockImplementationOnce(() => { throw new Error('module absent'); });
  const probe = createRuntimeProbe('android', load);
  expect((await probe()).status).toBe('unavailable');
  expect((await probe()).status).toBe('ready');
});
test('native install rejection does not claim a linked runtime', async () => {
  const runtime = port();
  runtime.installJsi.mockRejectedValue(new Error('JSI failed'));
  expect((await createRuntimeProbe('ios', () => runtime)()).status).toBe('unavailable');
  expect(runtime.getBackendDevicesInfo).not.toHaveBeenCalled();
});
test('unsupported platforms do not touch native modules', async () => {
  const load = jest.fn(() => port());
  expect((await createRuntimeProbe('web', load)()).status).toBe('unsupported');
  expect(load).not.toHaveBeenCalled();
});
test('overlapping refreshes share one JSI installation and clear deadline timers', async () => {
  jest.useFakeTimers();
  const runtime = port();
  let finish: () => void = () => { throw new Error('not initialized'); };
  runtime.installJsi.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  const probe = createRuntimeProbe('android', () => runtime);
  const first = probe(); const second = probe();
  await Promise.resolve();
  expect(runtime.installJsi).toHaveBeenCalledTimes(1);
  finish();
  expect((await Promise.all([first, second])).map(item => item.status)).toEqual(['ready', 'ready']);
  expect(jest.getTimerCount()).toBe(0);
});
test('a hung bridge times out without starting a second installation', async () => {
  jest.useFakeTimers();
  const runtime = port();
  let finish: () => void = () => { throw new Error('not initialized'); };
  runtime.installJsi.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  const probe = createRuntimeProbe('android', () => runtime);
  const first = probe();
  await jest.advanceTimersByTimeAsync(3000);
  expect((await first).status).toBe('unavailable');
  const second = probe();
  await jest.advanceTimersByTimeAsync(3000);
  expect((await second).status).toBe('unavailable');
  expect(runtime.installJsi).toHaveBeenCalledTimes(1);
  finish();
  await Promise.resolve();
});
