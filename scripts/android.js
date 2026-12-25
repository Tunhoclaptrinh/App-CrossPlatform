const { spawn, execFileSync } = require('node:child_process');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { bin: cli } = require('@react-native-community/cli');
const { metroStatus, selectMetroPort } = require('./metro-port.cjs');

const projectRoot = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const portOption = args.findIndex(arg => arg === '--port' || arg.startsWith('--port='));
const preferredPort = Number(portOption < 0
  ? process.env.RCT_METRO_PORT || '8081'
  : args[portOption].split('=')[1] || args[portOption + 1]);
const children = new Set();
let stopping = false;
let metroMonitor;

function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  clearInterval(metroMonitor);
  for (const child of children) {
    if (!child.pid) continue;
    try {
      if (process.platform === 'win32') {
        execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      } else {
        // Stop the CLI and its Metro workers / Gradle process together.
        process.kill(-child.pid, 'SIGTERM');
      }
    } catch (error) {
      if (error.code !== 'ESRCH') console.error(error.message);
    }
  }
}

function run(commandArgs) {
  const child = spawn(process.execPath, [cli, ...commandArgs], {
    cwd: projectRoot,
    stdio: 'inherit',
    detached: process.platform !== 'win32',
  });
  children.add(child);
  child.on('exit', () => children.delete(child));
  child.on('error', error => {
    console.error(error.message);
    stop(1);
  });
  return child;
}

async function main() {
  if (!Number.isInteger(preferredPort) || preferredPort < 1 || preferredPort > 65535) {
    throw new Error('Metro port must be an integer between 1 and 65535.');
  }

  // Preserve CLI help and explicit builds that do not need Metro.
  if (args.includes('--help') || args.includes('-h') || args.includes('--no-packager')) {
    run(['run-android', ...args]).on('exit', code => stop(code ?? 1));
    return;
  }

  const { port, running } = await selectMetroPort(preferredPort, projectRoot, {
    reserved: [process.env.GATEWAY_PORT, process.env.N8N_PORT].map(Number),
    allowFallback: !args.some(arg => arg === '--binary-path' || arg.startsWith('--binary-path=')),
  });
  if (stopping) return;
  if (port !== preferredPort) console.log(`[android] Metro port ${preferredPort} is unavailable. Using ${port}.`);
  const status = () => metroStatus(port, projectRoot);
  if (!running) {
    console.log(`[android] Starting Metro on port ${port} in this terminal...`);
    run(['start', '--host', '127.0.0.1', '--port', String(port), '--no-interactive'])
      .on('exit', code => {
        if (!stopping) {
          console.error('[android] Metro stopped.');
          stop(code || 1);
        }
      });
    const deadline = Date.now() + 120000;
    while (!stopping && await status() !== 'ready') {
      if (Date.now() > deadline) throw new Error('Metro did not become ready within 120 seconds.');
      await delay(250);
    }
    if (stopping) return;
  } else {
    console.log(`[android] Using this project's Metro on port ${port}.`);
    console.log('[android] Metro logs remain in its original terminal; this session monitors the server.');
    // The build CLI exits after installation. Keep this session alive while an
    // external Metro serves the app, and report if that server becomes unavailable.
    metroMonitor = setInterval(() => {
      status().then(state => {
        if (!stopping && state !== 'ready') {
          console.error('[android] Existing Metro stopped. Run npm run android again.');
          stop(1);
        }
      }).catch(error => {
        if (!stopping) {
          console.error(`[android] ${error.message}`);
          stop(1);
        }
      });
    }, 2000);
  }

  const buildArgs = [...args];
  if (portOption >= 0) buildArgs.splice(portOption, args[portOption] === '--port' ? 2 : 1);
  run(['run-android', ...buildArgs, '--no-packager', '--port', String(port)])
    .on('exit', code => {
      if (stopping) return;
      if (code !== 0) stop(code ?? 1);
      else console.log('[android] App launched. Session active; press Ctrl+C to exit.');
    });
}

process.on('SIGINT', () => stop(130));
process.on('SIGTERM', () => stop(143));
main().catch(error => {
  if (!stopping) console.error(`[android] ${error.message}`);
  stop(1);
});
