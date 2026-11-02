const { spawn, execFileSync } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { bin: cli } = require('@react-native-community/cli');

const projectRoot = path.resolve(__dirname, '..');
const jsonServerBin = path.resolve(
  projectRoot,
  'node_modules/json-server/lib/cli/bin.js',
);

const rawArgs = process.argv.slice(2);
let enableServer = true;
let serverOnly = false;
const metroArgs = [];

for (const arg of rawArgs) {
  if (
    arg === '--no-server' ||
    arg === '--server=false' ||
    arg === '--offline' ||
    arg === '--without-server'
  ) {
    enableServer = false;
  } else if (
    arg === '--server' ||
    arg === '--server=true' ||
    arg === '--with-server'
  ) {
    enableServer = true;
  } else if (arg === '--only-server' || arg === '--server-only') {
    serverOnly = true;
  } else {
    metroArgs.push(arg);
  }
}

const children = new Set();
let stopping = false;

function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) {
    if (!child.pid) continue;
    try {
      if (process.platform === 'win32') {
        execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
          stdio: 'ignore',
        });
      } else {
        process.kill(-child.pid, 'SIGTERM');
      }
    } catch (error) {
      if (error.code !== 'ESRCH') console.error(error.message);
    }
  }
}

function isPortInUse(port, host = '127.0.0.1') {
  return new Promise(resolve => {
    const socket = net.createConnection({ port, host });
    socket.once('connect', () => {
      socket.end();
      resolve(true);
    });
    socket.once('error', () => {
      resolve(false);
    });
  });
}

async function startServer() {
  const inUse = await isPortInUse(3000);
  if (inUse) {
    console.log(
      '[start] Mock API server is already listening on http://127.0.0.1:3000 (reusing).',
    );
    return null;
  }

  console.log(
    '[start] Starting mock API server (json-server) on http://127.0.0.1:3000 (delay 800ms)...',
  );
  const serverChild = spawn(
    process.execPath,
    [
      jsonServerBin,
      '--watch',
      'db.json',
      '--host',
      '127.0.0.1',
      '--port',
      '3000',
      '--delay',
      '800',
    ],
    {
      cwd: projectRoot,
      stdio: 'inherit',
      detached: process.platform !== 'win32',
    },
  );

  children.add(serverChild);
  serverChild.on('exit', code => {
    children.delete(serverChild);
    if (!stopping && serverOnly) {
      stop(code || 0);
    }
  });
  serverChild.on('error', err => {
    console.error(`[start] Server error: ${err.message}`);
  });

  const deadline = Date.now() + 5000;
  while (!stopping && Date.now() < deadline) {
    if (await isPortInUse(3000)) break;
    await delay(150);
  }
  console.log('[start] Mock API server is ready.');
  return serverChild;
}

function startMetro(args) {
  console.log('[start] Starting Metro bundler...');
  const metroChild = spawn(process.execPath, [cli, 'start', ...args], {
    cwd: projectRoot,
    stdio: 'inherit',
    detached: process.platform !== 'win32',
  });

  children.add(metroChild);
  metroChild.on('exit', code => {
    children.delete(metroChild);
    if (!stopping) {
      stop(code ?? 0);
    }
  });
  metroChild.on('error', err => {
    console.error(`[start] Metro error: ${err.message}`);
    stop(1);
  });
  return metroChild;
}

async function main() {
  if (rawArgs.includes('--help') || rawArgs.includes('-h')) {
    console.log('\nStudyFlow Start Runner\n');
    console.log('Usage: pnpm start [options]\n');
    console.log('Server Options:');
    console.log(
      '  --no-server, --offline, --server=false   Disable mock API server (Metro only, for offline demo)',
    );
    console.log(
      '  --server, --server=true                 Enable mock API server (default)',
    );
    console.log(
      '  --server-only, --only-server            Run mock API server only (no Metro)\n',
    );
    console.log('Metro Options:');
    console.log(
      '  Forwarded directly to React Native CLI (e.g. --port, --reset-cache, --host).\n',
    );
    return;
  }

  if (serverOnly) {
    await startServer();
    console.log('[start] Running in server-only mode. Press Ctrl+C to stop.');
    return;
  }

  if (enableServer) {
    await startServer();
  } else {
    console.log(
      '[start] Mock API server disabled by flag (--no-server / --offline).',
    );
    console.log('[start] Running in offline demo mode (Metro only).');
  }

  if (stopping) return;
  startMetro(metroArgs);
}

process.on('SIGINT', () => stop(130));
process.on('SIGTERM', () => stop(143));
main().catch(err => {
  if (!stopping) console.error(`[start] ${err.message}`);
  stop(1);
});
