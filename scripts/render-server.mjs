import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { routeRelease } from '../cloudflare/release.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(rootDir, 'cloudflare-dist');
const template = await readFile(path.join(rootDir, 'cloudflare', 'countdown.html'), 'utf8');

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const blockedPaths = new Set(['/_worker.js', '/_routes.json']);

function safeResolve(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const normalized = path.posix.normalize('/' + decoded);
  if (blockedPaths.has(normalized)) return null;
  const fullPath = path.resolve(publicDir, '.' + normalized);
  if (!fullPath.startsWith(publicDir + path.sep) && fullPath !== publicDir) return null;
  return fullPath;
}

async function resolveAssetFile(pathname) {
  const candidates = [];
  if (pathname === '/') {
    candidates.push('/index.html');
  } else if (pathname.endsWith('/')) {
    candidates.push(pathname + 'index.html');
  } else {
    candidates.push(pathname);
    if (!path.posix.extname(pathname)) {
      candidates.push(pathname + '.html');
      candidates.push(pathname + '/index.html');
    }
  }
  for (const candidate of candidates) {
    const filePath = safeResolve(candidate);
    if (!filePath) continue;
    try {
      const info = await stat(filePath);
      if (info.isFile()) return { filePath, size: info.size };
    } catch {
      // Try next candidate
    }
  }
  return null;
}

const assets = {
  async fetch(request) {
    const url = new URL(request.url);
    const match = await resolveAssetFile(url.pathname);
    if (!match) {
      try {
        const notFound = await readFile(path.join(publicDir, '404.html'));
        return new Response(request.method === 'HEAD' ? null : notFound, {
          status: 404,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      } catch {
        return new Response('Not found', { status: 404 });
      }
    }

    const { filePath, size } = match;
    const ext = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';
    const headers = {
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
      'Accept-Ranges': 'bytes',
      'Cache-Control':
        ext === '.html'
          ? 'public, max-age=0, must-revalidate'
          : ext === '.svg'
            ? 'public, max-age=604800'
            : 'public, max-age=3600',
    };

    const data = await readFile(filePath);
    const range = request.headers.get('Range');
    if (range) {
      const parsed = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (parsed) {
        const start = parsed[1] === '' ? 0 : Number(parsed[1]);
        const end = parsed[2] === '' ? size - 1 : Math.min(Number(parsed[2]), size - 1);
        if (Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start <= end && start < size) {
          const chunk = data.subarray(start, end + 1);
          return new Response(request.method === 'HEAD' ? null : chunk, {
            status: 206,
            headers: {
              ...headers,
              'Content-Range': `bytes ${start}-${end}/${size}`,
              'Content-Length': String(chunk.length),
            },
          });
        }
        return new Response(null, {
          status: 416,
          headers: { 'Content-Range': `bytes */${size}` },
        });
      }
    }

    return new Response(request.method === 'HEAD' ? null : data, {
      status: 200,
      headers: { ...headers, 'Content-Length': String(size) },
    });
  },
};

const port = Number(process.env.PORT || 10000);

const server = http.createServer(async (req, res) => {
  try {
    const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
    const host = req.headers.host || `localhost:${port}`;
    const requestUrl = `${proto}://${host}${req.url || '/'}`;

    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (value === undefined) continue;
      headers.set(key, Array.isArray(value) ? value.join(', ') : value);
    }

    const request = new Request(requestUrl, {
      method: req.method || 'GET',
      headers,
    });

    const response = await routeRelease(request, assets, template);
    res.statusCode = response.status;
    response.headers.forEach((value, key) => {
      res.setHeader(key, value);
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    const body = Buffer.from(await response.arrayBuffer());
    res.end(body);
  } catch (err) {
    console.error(err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Internal server error');
  }
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Kumkum birthday release server listening on port ${port}`);
});
