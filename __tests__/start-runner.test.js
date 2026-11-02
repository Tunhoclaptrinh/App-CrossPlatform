const { EventEmitter } = require('node:events');

describe('Start runner script', () => {
  const originalArgv = process.argv;
  const originalExitCode = process.exitCode;
  let child;
  let signals;
  let kill;
  let mockSpawn;
  let connectionAttempts;

  beforeEach(() => {
    jest.resetModules();
    signals = {};
    connectionAttempts = 0;
    child = new EventEmitter();
    child.pid = 12345;
    kill = jest.spyOn(process, 'kill').mockImplementation(() => true);
    const originalOn = process.on.bind(process);
    jest.spyOn(process, 'on').mockImplementation((event, listener) => {
      if (event === 'SIGINT' || event === 'SIGTERM') signals[event] = listener;
      else originalOn(event, listener);
      return process;
    });
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.doMock('@react-native-community/cli', () => ({ bin: 'fake-cli.js' }));
    mockSpawn = jest.fn(() => child);
    jest.doMock('node:child_process', () => ({
      spawn: mockSpawn,
      execFileSync: jest.fn(),
    }));
    jest.doMock('node:net', () => ({
      createConnection: jest.fn(() => {
        const s = new EventEmitter();
        s.end = jest.fn();
        connectionAttempts++;
        process.nextTick(() => {
          if (connectionAttempts === 1) {
            s.emit('error', new Error('ECONNREFUSED'));
          } else {
            s.emit('connect');
          }
        });
        return s;
      }),
    }));
  });

  afterEach(() => {
    jest.restoreAllMocks();
    process.argv = originalArgv;
    process.exitCode = originalExitCode;
  });

  test('starts both mock server and Metro by default', async () => {
    process.argv = ['node', 'scripts/start.js'];
    require('../scripts/start');
    await Promise.resolve();
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(mockSpawn).toHaveBeenCalled();
    const calls = mockSpawn.mock.calls;
    expect(calls.length).toBeGreaterThanOrEqual(2);
    // First call is json-server
    expect(calls[0][1]).toEqual(
      expect.arrayContaining(['--watch', 'db.json', '--port', '3000']),
    );
    // Second call is Metro CLI
    expect(calls[1][1]).toEqual(['fake-cli.js', 'start']);
  });

  test('disables mock server when --no-server is passed', async () => {
    process.argv = ['node', 'scripts/start.js', '--no-server', '--port', '8082'];
    require('../scripts/start');
    await Promise.resolve();
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(mockSpawn).toHaveBeenCalledTimes(1);
    expect(mockSpawn.mock.calls[0][1]).toEqual([
      'fake-cli.js',
      'start',
      '--port',
      '8082',
    ]);
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('Mock API server disabled'),
    );
  });

  test('cleans up child processes on SIGINT', async () => {
    process.argv = ['node', 'scripts/start.js', '--offline'];
    require('../scripts/start');
    await Promise.resolve();
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(signals.SIGINT).toBeDefined();
    signals.SIGINT();
    expect(process.exitCode).toBe(130);
    expect(kill).toHaveBeenCalledWith(-12345, 'SIGTERM');
  });

  test('displays usage when --help is passed', async () => {
    process.argv = ['node', 'scripts/start.js', '--help'];
    require('../scripts/start');
    await Promise.resolve();

    expect(mockSpawn).not.toHaveBeenCalled();
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('StudyFlow Start Runner'),
    );
  });
});
