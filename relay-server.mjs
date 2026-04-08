import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 8787;
const TARGET_BASE = 'http://172.22.212.233:18789/v1';
const TARGET_BEARER = 'eric09200726';

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    ...headers
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host}`);

    if (req.method === 'OPTIONS') {
      send(res, 204, '');
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/chat/completions') {
      const payload = await readBody(req);

      const upstream = await fetch(`${TARGET_BASE}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${TARGET_BEARER}`
        },
        body: payload
      });

      const text = await upstream.text();
      send(res, upstream.status, text, {
        'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8'
      });
      return;
    }

    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/Target-Planning.html')) {
      const filePath = path.join(__dirname, 'Target-Planning.html');
      const html = fs.readFileSync(filePath, 'utf8');
      send(res, 200, html, { 'Content-Type': 'text/html; charset=utf-8' });
      return;
    }

    send(res, 404, 'Not Found', { 'Content-Type': 'text/plain; charset=utf-8' });
  } catch (error) {
    send(res, 500, JSON.stringify({ error: String(error?.message || error) }), {
      'Content-Type': 'application/json; charset=utf-8'
    });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Relay server running at http://127.0.0.1:${PORT}`);
});
