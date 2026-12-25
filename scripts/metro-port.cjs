const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');

async function metroStatus(port, projectRoot) {
  return new Promise(resolve => {
    const request = http.get({
      host: '127.0.0.1', port, path: '/status', agent: false, signal: AbortSignal.timeout(1000),
    }, response => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', chunk => {
        body += chunk;
        if (body.length > 256) response.destroy();
      });
      response.on('close', () => resolve('occupied'));
      response.on('error', () => resolve('occupied'));
      response.on('end', () => {
        const header = response.headers['x-react-native-project-root'];
        if (response.statusCode === 200 && body === 'packager-status:running' && sameProject(header, projectRoot)) {
          resolve('ready');
        } else {
          resolve('occupied');
        }
      });
    });
    request.on('error', error => resolve(error.code === 'ECONNREFUSED' ? 'free' : 'occupied'));
  });
}

function sameProject(header, projectRoot) {
  if (typeof header !== 'string') return false;
  try {
    const reportedRoot = decodeURIComponent(header);
    return path.isAbsolute(reportedRoot) && fs.realpathSync.native(reportedRoot) === fs.realpathSync.native(projectRoot);
  } catch {
    return false;
  }
}

function bindablePort(port) {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on('error', error => {
      if (['EADDRINUSE', 'EACCES'].includes(error.code)) resolve(undefined);
      else reject(error);
    });
    server.listen({ host: '127.0.0.1', port, exclusive: true }, () => {
      const boundPort = server.address().port;
      server.close(error => error ? reject(error) : resolve(boundPort));
    });
  });
}

async function selectMetroPort(preferred, projectRoot, { reserved = [], allowFallback = true } = {}) {
  const last = allowFallback ? Math.min(preferred + 20, 65535) : preferred;
  for (let port = preferred; port <= last; port++) {
    if (reserved.includes(port)) continue;
    const status = await metroStatus(port, projectRoot);
    if (status === 'ready' || (status === 'free' && await bindablePort(port))) {
      return { port, running: status === 'ready' };
    }
  }
  if (allowFallback) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const port = await bindablePort(0);
      if (port && !reserved.includes(port)) return { port, running: false };
    }
  }
  throw new Error(`Metro port ${preferred} is unavailable. Pass --port <number>.`);
}

module.exports = { metroStatus, selectMetroPort };
