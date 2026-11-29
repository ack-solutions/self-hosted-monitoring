import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

const port = Number(process.env['FIXTURE_PORT'] ?? 4002);
const host = process.env['FIXTURE_HOST'] ?? '127.0.0.1';
const flakyCounters = new Map<string, number>();
const toggles = new Map<string, boolean>();
const MAX_KEYS = 1_000;

function send(res: ServerResponse, status: number, body: unknown = { status }): void {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

function handle(req: IncomingMessage, res: ServerResponse): void {
  const url = new URL(req.url ?? '/', `http://${host}`);
  const [kind, arg, action] = url.pathname.split('/').filter(Boolean);

  if (kind === 'status' && arg && /^\d{3}$/.test(arg)) {
    const code = Number(arg);
    if (code >= 300 && code < 400) {
      res.writeHead(code, { location: '/status/200' }).end();
      return;
    }
    send(res, code >= 100 && code <= 599 ? code : 400);
    return;
  }
  if (kind === 'delay' && arg && /^\d+$/.test(arg)) {
    const timer = setTimeout(
      () => send(res, 200, { delayedMs: Number(arg) }),
      Math.min(Number(arg), 30_000),
    );
    res.on('close', () => clearTimeout(timer));
    return;
  }
  if (kind === 'flaky' && arg) {
    const every = Math.max(2, Number(url.searchParams.get('every') ?? 3) || 3);
    if (!flakyCounters.has(arg) && flakyCounters.size >= MAX_KEYS) flakyCounters.clear();
    const count = (flakyCounters.get(arg) ?? 0) + 1;
    flakyCounters.set(arg, count);
    send(res, count % every === 0 ? 503 : 200, { request: count });
    return;
  }
  if (kind === 'toggle' && arg) {
    if (req.method === 'POST' && (action === 'up' || action === 'down')) {
      if (!toggles.has(arg) && toggles.size >= MAX_KEYS) toggles.clear();
      toggles.set(arg, action === 'up');
      send(res, 200, { key: arg, up: action === 'up' });
      return;
    }
    send(res, toggles.get(arg) === false ? 503 : 200, { key: arg });
    return;
  }
  if (kind === 'redirect' && arg && /^\d+$/.test(arg)) {
    const remaining = Number(arg);
    if (remaining <= 0) {
      send(res, 200);
      return;
    }
    res.writeHead(302, { location: `/redirect/${remaining - 1}` }).end();
    return;
  }
  send(res, 404, { error: 'Unknown fixture route' });
}

const server = createServer(handle);
server.listen(port, host, () => {
  console.log(`Fixture server listening on http://${host}:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.closeAllConnections();
    server.close(() => process.exit(0));
  });
}
