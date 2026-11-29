import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { HttpChecker, MAX_REDIRECTS, classifyError } from './http-checker.js';
import { OutboundPolicy, OutboundPolicyError, parseAllowedCidrs } from './outbound-policy.js';

describe('HttpChecker', () => {
  let server: Server;
  let base: string;
  const timers = new Set<NodeJS.Timeout>();
  const checker = new HttpChecker(new OutboundPolicy(parseAllowedCidrs('127.0.0.1/32')));

  beforeAll(async () => {
    server = createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://localhost');
      switch (url.pathname) {
        case '/ok':
          res.writeHead(200).end('ok');
          return;
        case '/error':
          res.writeHead(503).end('unavailable');
          return;
        case '/slow':
          timers.add(setTimeout(() => res.writeHead(200).end('late'), 2_000));
          return;
        case '/redirect':
          res.writeHead(302, { location: '/ok' }).end();
          return;
        case '/loop':
          res.writeHead(302, { location: '/loop' }).end();
          return;
        case '/to-metadata':
          res.writeHead(302, { location: 'http://169.254.169.254/latest/meta-data' }).end();
          return;
        case '/method':
          res.writeHead(200, { 'x-method': req.method ?? '' }).end();
          return;
        default:
          res.writeHead(404).end();
      }
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    timers.forEach(clearTimeout);
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });

  const run = (path: string, overrides: Partial<Parameters<HttpChecker['check']>[0]> = {}) =>
    checker.check({
      url: `${base}${path}`,
      method: 'GET',
      expectedStatus: 200,
      timeoutMs: 1_000,
      ...overrides,
    });

  it('reports up when the expected status is returned', async () => {
    const outcome = await run('/ok');
    expect(outcome).toMatchObject({ status: 'up', statusCode: 200, errorCategory: null });
    expect(outcome.responseTimeMs).toBeGreaterThanOrEqual(0);
  });

  it('reports down with the received status when it differs', async () => {
    const outcome = await run('/error');
    expect(outcome).toMatchObject({
      status: 'down',
      statusCode: 503,
      errorCategory: 'unexpected_status',
      errorMessage: 'Expected HTTP 200 but received HTTP 503.',
    });
  });

  it('reports a timeout when the server does not answer in time', async () => {
    const outcome = await run('/slow', { timeoutMs: 300 });
    expect(outcome).toMatchObject({
      status: 'down',
      errorCategory: 'timeout',
      responseTimeMs: null,
    });
  });

  it('follows redirects to the final response', async () => {
    expect(await run('/redirect')).toMatchObject({ status: 'up', statusCode: 200 });
  });

  it('treats a redirect as the final answer when it is the expected status', async () => {
    expect(await run('/redirect', { expectedStatus: 302 })).toMatchObject({
      status: 'up',
      statusCode: 302,
    });
  });

  it(`stops after ${MAX_REDIRECTS} redirects`, async () => {
    expect(await run('/loop')).toMatchObject({ status: 'down', errorCategory: 'redirect' });
  });

  it('refuses redirects to blocked destinations', async () => {
    expect(await run('/to-metadata')).toMatchObject({
      status: 'down',
      errorCategory: 'blocked_destination',
    });
  });

  it('sends the configured method', async () => {
    expect(await run('/method', { method: 'HEAD' })).toMatchObject({ status: 'up' });
  });

  it('reports connection failures', async () => {
    const closed = createServer();
    await new Promise<void>((resolve) => closed.listen(0, '127.0.0.1', resolve));
    const port = (closed.address() as AddressInfo).port;
    await new Promise((resolve) => closed.close(resolve));
    const outcome = await checker.check({
      url: `http://127.0.0.1:${port}/`,
      method: 'GET',
      expectedStatus: 200,
      timeoutMs: 1_000,
    });
    expect(outcome).toMatchObject({ status: 'down', errorCategory: 'connection' });
  });

  it('blocks private destinations when they are not allowlisted', async () => {
    const strict = new HttpChecker(new OutboundPolicy());
    const viaLiteral = await strict.check({
      url: `${base}/ok`,
      method: 'GET',
      expectedStatus: 200,
      timeoutMs: 1_000,
    });
    expect(viaLiteral).toMatchObject({ status: 'down', errorCategory: 'blocked_destination' });

    const port = new URL(base).port;
    const viaDns = await strict.check({
      url: `http://localhost:${port}/ok`,
      method: 'GET',
      expectedStatus: 200,
      timeoutMs: 1_000,
    });
    expect(viaDns).toMatchObject({ status: 'down', errorCategory: 'blocked_destination' });
  });

  it('reports DNS failures', async () => {
    const outcome = await checker.check({
      url: 'http://does-not-exist.invalid/',
      method: 'GET',
      expectedStatus: 200,
      timeoutMs: 2_000,
    });
    expect(outcome).toMatchObject({ status: 'down', errorCategory: 'dns' });
  });
});

describe('classifyError', () => {
  it('finds the policy error inside a cause chain', () => {
    const wrapped = new Error('fetch failed', {
      cause: new OutboundPolicyError('blocked_address', 'blocked'),
    });
    expect(classifyError(wrapped).category).toBe('blocked_destination');
  });

  it('classifies TLS errors without exposing the raw message', () => {
    const error = Object.assign(new Error('secret internal detail'), { code: 'CERT_HAS_EXPIRED' });
    expect(classifyError(error)).toEqual({
      category: 'tls',
      message: 'The TLS handshake failed (CERT_HAS_EXPIRED).',
    });
  });
});
