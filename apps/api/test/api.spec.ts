import type { INestApplication } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';
import { getDataSourceToken } from '@nestjs/typeorm';
import { IncidentEntity, MonitorEntity, UserEntity } from '@shm/database';
import { MONITOR_CHECK_QUEUE, schedulerIdFor } from '@shm/monitoring';
import type { Queue } from 'bullmq';
import request from 'supertest';
import type { DataSource } from 'typeorm';
import { hashPassword } from '../src/auth/password.js';
import { createApp } from '../src/bootstrap.js';
import { loadAppConfig } from '../src/config/app-config.js';
import { flushRedis, resetDatabase, testUrls } from './test-env.js';

const ORIGIN = 'http://localhost:4000';
const ADMIN = { email: 'admin@example.com', password: 'a-long-test-password' };

describe('API integration', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  let dataSource: DataSource;
  let queue: Queue;
  let cookie: string;

  const validMonitor = {
    name: 'Example',
    url: 'https://example.com/health',
    method: 'GET',
    expectedStatus: 200,
    intervalSeconds: 60,
    timeoutMs: 5000,
    enabled: true,
  };

  let clientCounter = 0;
  const nextClientIp = () => `203.0.113.${++clientCounter}`;
  const login = (password = ADMIN.password, clientIp = nextClientIp()) =>
    http
      .post('/api/v1/auth/login')
      .set('origin', ORIGIN)
      .set('x-forwarded-for', clientIp)
      .send({ email: ADMIN.email, password });

  const authed = {
    get: (url: string) => http.get(url).set('cookie', cookie),
    post: (url: string, body?: object) =>
      http.post(url).set('cookie', cookie).set('origin', ORIGIN).send(body),
    patch: (url: string, body: object) =>
      http.patch(url).set('cookie', cookie).set('origin', ORIGIN).send(body),
    put: (url: string, body: object) =>
      http.put(url).set('cookie', cookie).set('origin', ORIGIN).send(body),
    delete: (url: string) => http.delete(url).set('cookie', cookie).set('origin', ORIGIN),
  };

  beforeAll(async () => {
    const { databaseUrl, redisUrl } = testUrls();
    await resetDatabase(databaseUrl);
    await flushRedis(redisUrl);
    const config = loadAppConfig({
      NODE_ENV: 'test',
      LOG_LEVEL: 'error',
      DATABASE_URL: databaseUrl,
      REDIS_URL: redisUrl,
      APP_ORIGIN: ORIGIN,
      SWAGGER_ENABLED: 'false',
      TRUST_PROXY_HOPS: '1',
    });
    app = await createApp(config);
    await app.init();
    http = request(app.getHttpServer());
    dataSource = app.get<DataSource>(getDataSourceToken());
    queue = app.get<Queue>(getQueueToken(MONITOR_CHECK_QUEUE));
    await dataSource.getRepository(UserEntity).insert({
      email: ADMIN.email,
      name: 'Admin',
      passwordHash: await hashPassword(ADMIN.password),
      passwordChangedAt: new Date(),
    });
    const response = await login();
    cookie = response.headers['set-cookie']![0]!.split(';')[0]!;
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('health', () => {
    it('reports database and Redis status without authentication', async () => {
      await http.get('/api/v1/health').expect(200, { status: 'ok', database: 'up', redis: 'up' });
    });
  });

  describe('authentication', () => {
    it('rejects requests without a session', async () => {
      const response = await http.get('/api/v1/monitors').expect(401);
      expect(response.body).toEqual({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Please sign in to continue.',
      });
    });

    it('rejects an unknown session token', async () => {
      await http.get('/api/v1/monitors').set('cookie', 'shm_session=forged').expect(401);
    });

    it('returns the same error for a wrong password and an unknown email', async () => {
      const wrongPassword = await login('not-the-password');
      const unknownUser = await http
        .post('/api/v1/auth/login')
        .set('origin', ORIGIN)
        .set('x-forwarded-for', nextClientIp())
        .send({ email: 'nobody@example.com', password: 'whatever-password' });
      expect(wrongPassword.status).toBe(401);
      expect(unknownUser.status).toBe(401);
      expect(wrongPassword.body.message).toBe(unknownUser.body.message);
    });

    it('sets an HttpOnly, SameSite=Strict session cookie and stores only a token hash', async () => {
      const response = await login().expect(200);
      const setCookie = response.headers['set-cookie']![0]!;
      expect(setCookie).toMatch(/^shm_session=/);
      expect(setCookie).toMatch(/HttpOnly/);
      expect(setCookie).toMatch(/SameSite=Strict/);
      expect(response.body.user.email).toBe(ADMIN.email);
      const token = setCookie.split(';')[0]!.split('=')[1]!;
      const [row] = await dataSource.query(
        'SELECT token_hash FROM sessions ORDER BY created_at DESC LIMIT 1',
      );
      expect(row.token_hash).toHaveLength(64);
      expect(row.token_hash).not.toBe(token);
    });

    it('signs out and revokes the session', async () => {
      const response = await login();
      const sessionCookie = response.headers['set-cookie']![0]!.split(';')[0]!;
      await http.get('/api/v1/auth/session').set('cookie', sessionCookie).expect(200);
      await http
        .post('/api/v1/auth/logout')
        .set('cookie', sessionCookie)
        .set('origin', ORIGIN)
        .expect(204);
      await http.get('/api/v1/auth/session').set('cookie', sessionCookie).expect(401);
    });

    it('rejects expired sessions', async () => {
      const response = await login();
      const sessionCookie = response.headers['set-cookie']![0]!.split(';')[0]!;
      await dataSource.query(`UPDATE sessions SET expires_at = now() - interval '1 second' WHERE id = (
        SELECT id FROM sessions ORDER BY created_at DESC LIMIT 1)`);
      await http.get('/api/v1/auth/session').set('cookie', sessionCookie).expect(401);
    });
  });

  describe('cross-site request protection', () => {
    it('blocks state-changing requests from another origin', async () => {
      await http
        .post('/api/v1/monitors')
        .set('cookie', cookie)
        .set('origin', 'https://attacker.example')
        .send(validMonitor)
        .expect(403);
    });

    it('blocks cross-site requests identified by Sec-Fetch-Site', async () => {
      await http
        .post('/api/v1/monitors')
        .set('cookie', cookie)
        .set('sec-fetch-site', 'cross-site')
        .send(validMonitor)
        .expect(403);
    });
  });

  describe('monitors', () => {
    it('validates input and rejects unknown fields', async () => {
      const response = await authed
        .post('/api/v1/monitors', {
          ...validMonitor,
          timeoutMs: 60_000,
          intervalSeconds: 30,
          extra: true,
        })
        .expect(400);
      expect(response.body.details).toEqual(
        expect.arrayContaining([
          'property extra should not exist',
          'The timeout must be shorter than the check interval.',
        ]),
      );
    });

    it.each([
      'http://127.0.0.1/',
      'http://169.254.169.254/latest/meta-data',
      'http://localhost:8080/',
      'file:///etc/passwd',
      'https://user:pass@example.com/',
    ])('rejects the unsafe destination %s', async (url) => {
      await authed.post('/api/v1/monitors', { ...validMonitor, url }).expect(400);
    });

    it('creates, schedules, pauses, resumes and deletes a monitor', async () => {
      const created = await authed.post('/api/v1/monitors', validMonitor).expect(201);
      expect(created.body).toMatchObject({ status: 'pending', enabled: true, lastCheckedAt: null });
      const id: string = created.body.id;
      const schedulerKeys = async () => (await queue.getJobSchedulers(0, -1)).map((s) => s.key);
      expect(await schedulerKeys()).toContain(schedulerIdFor(id));

      await dataSource.getRepository(IncidentEntity).insert({
        monitorId: id,
        startedAt: new Date(Date.now() - 60_000),
        causeCategory: 'timeout',
        causeMessage: 'No response.',
      });
      const paused = await authed.post(`/api/v1/monitors/${id}/pause`).expect(200);
      expect(paused.body).toMatchObject({ status: 'paused', enabled: false });
      expect(await schedulerKeys()).not.toContain(schedulerIdFor(id));
      const incidents = await authed.get(`/api/v1/incidents?monitorId=${id}`).expect(200);
      expect(incidents.body.items[0]).toMatchObject({ resolution: 'monitor_paused' });
      expect(incidents.body.items[0].resolvedAt).not.toBeNull();

      const resumed = await authed.post(`/api/v1/monitors/${id}/resume`).expect(200);
      expect(resumed.body).toMatchObject({ status: 'pending', enabled: true });
      expect(await schedulerKeys()).toContain(schedulerIdFor(id));

      await authed.delete(`/api/v1/monitors/${id}`).expect(204);
      await authed.get(`/api/v1/monitors/${id}`).expect(404);
      expect(await schedulerKeys()).not.toContain(schedulerIdFor(id));
      const [{ count }] = await dataSource.query(
        'SELECT count(*) FROM incidents WHERE monitor_id = $1',
        [id],
      );
      expect(Number(count)).toBe(0);
    });

    it('creates a paused monitor without scheduling it', async () => {
      const created = await authed
        .post('/api/v1/monitors', { ...validMonitor, enabled: false })
        .expect(201);
      expect(created.body.status).toBe('paused');
      expect((await queue.getJobSchedulers(0, -1)).map((s) => s.key)).not.toContain(
        schedulerIdFor(created.body.id),
      );
    });

    it('updates fields and checks the merged timeout against the interval', async () => {
      const { body } = await authed.post('/api/v1/monitors', validMonitor).expect(201);
      const updated = await authed.patch(`/api/v1/monitors/${body.id}`, {
        name: 'Renamed',
        intervalSeconds: 120,
      });
      expect(updated.status).toBe(200);
      expect(updated.body).toMatchObject({ name: 'Renamed', intervalSeconds: 120 });
      const scheduler = (await queue.getJobSchedulers(0, -1)).find(
        (s) => s.key === schedulerIdFor(body.id),
      );
      expect(scheduler?.every).toBe(120_000);
      await authed
        .patch(`/api/v1/monitors/${body.id}`, { intervalSeconds: 30, timeoutMs: 30_000 })
        .expect(400);
    });

    it('searches, filters, sorts and paginates', async () => {
      await dataSource.query('DELETE FROM monitors');
      for (const name of ['Alpha API', 'Beta web', 'Gamma API']) {
        await authed.post('/api/v1/monitors', { ...validMonitor, name }).expect(201);
      }
      await authed
        .post('/api/v1/monitors', { ...validMonitor, name: 'Delta 100%', enabled: false })
        .expect(201);

      const search = await authed.get('/api/v1/monitors?search=api').expect(200);
      expect(search.body.items.map((m: { name: string }) => m.name)).toEqual([
        'Alpha API',
        'Gamma API',
      ]);

      const literalPercent = await authed.get('/api/v1/monitors?search=100%25').expect(200);
      expect(literalPercent.body.total).toBe(1);

      const paused = await authed.get('/api/v1/monitors?status=paused').expect(200);
      expect(paused.body.items.map((m: { name: string }) => m.name)).toEqual(['Delta 100%']);

      const page = await authed
        .get('/api/v1/monitors?page=2&pageSize=2&sort=name&order=desc')
        .expect(200);
      expect(page.body).toMatchObject({ total: 4, page: 2, pageSize: 2 });
      expect(page.body.items.map((m: { name: string }) => m.name)).toEqual([
        'Beta web',
        'Alpha API',
      ]);

      await authed.get('/api/v1/monitors?pageSize=1000').expect(400);
      await authed.get('/api/v1/monitors/not-a-uuid').expect(400);
    });

    it('returns check history and statistics with explicit uptime rules', async () => {
      const { body } = await authed.post('/api/v1/monitors', validMonitor).expect(201);
      const empty = await authed.get(`/api/v1/monitors/${body.id}/stats?range=24h`).expect(200);
      expect(empty.body.uptime).toEqual({ upChecks: 0, downChecks: 0, uptimePercent: null });
      expect(empty.body.buckets).toHaveLength(96);

      const now = Date.now();
      await dataSource.query(
        `INSERT INTO check_results (monitor_id, checked_at, status, status_code, response_time_ms, error_category, error_message)
         VALUES ($1, $2, 'up', 200, 100, NULL, NULL),
                ($1, $3, 'up', 200, 300, NULL, NULL),
                ($1, $4, 'down', 503, 5, 'unexpected_status', 'Expected HTTP 200 but received HTTP 503.')`,
        [body.id, new Date(now - 3_600_000), new Date(now - 1_800_000), new Date(now - 60_000)],
      );
      const stats = await authed.get(`/api/v1/monitors/${body.id}/stats?range=24h`).expect(200);
      expect(stats.body.uptime).toEqual({ upChecks: 2, downChecks: 1, uptimePercent: 66.667 });
      expect(stats.body.avgResponseTimeMs).toBe(200);

      const downOnly = await authed
        .get(`/api/v1/monitors/${body.id}/checks?status=down`)
        .expect(200);
      expect(downOnly.body.total).toBe(1);
      const ranged = await authed
        .get(`/api/v1/monitors/${body.id}/checks?from=${new Date(now - 2_000_000).toISOString()}`)
        .expect(200);
      expect(ranged.body.total).toBe(2);
      await authed.get(`/api/v1/monitors/${body.id}/checks?from=yesterday`).expect(400);
    });
  });

  describe('dashboard', () => {
    it('returns counts, uptime, incidents and a 24-hour trend', async () => {
      const response = await authed.get('/api/v1/dashboard/summary').expect(200);
      const monitorCount = await dataSource.getRepository(MonitorEntity).count();
      expect(response.body.counts.total).toBe(monitorCount);
      expect(response.body.uptime24h.upChecks).toBeGreaterThanOrEqual(2);
      expect(response.body.responseTimeTrend.bucketSeconds).toBe(3600);
      expect(Array.isArray(response.body.recentActivity)).toBe(true);
    });
  });

  describe('settings', () => {
    it('reads and updates defaults with validation', async () => {
      const current = await authed.get('/api/v1/settings').expect(200);
      expect(current.body).toMatchObject({
        defaultIntervalSeconds: 60,
        defaultTimeoutMs: 10000,
        defaultExpectedStatus: 200,
      });
      await authed
        .put('/api/v1/settings', {
          defaultIntervalSeconds: 30,
          defaultTimeoutMs: 30_000,
          defaultExpectedStatus: 200,
        })
        .expect(400);
      const updated = await authed
        .put('/api/v1/settings', {
          defaultIntervalSeconds: 120,
          defaultTimeoutMs: 8000,
          defaultExpectedStatus: 204,
        })
        .expect(200);
      expect(updated.body).toMatchObject({
        defaultIntervalSeconds: 120,
        defaultTimeoutMs: 8000,
        defaultExpectedStatus: 204,
      });
    });
  });

  describe('profile', () => {
    it('updates the profile and normalises the email address', async () => {
      const response = await authed
        .patch('/api/v1/profile', {
          name: 'Ops Admin',
          email: 'ADMIN@example.com',
          themePreference: 'dark',
        })
        .expect(200);
      expect(response.body).toMatchObject({
        name: 'Ops Admin',
        email: 'admin@example.com',
        themePreference: 'dark',
      });
      await authed.patch('/api/v1/profile', { themePreference: 'blue' }).expect(400);
    });

    it('changes the password and signs out other sessions', async () => {
      const other = await login();
      const otherCookie = other.headers['set-cookie']![0]!.split(';')[0]!;
      await authed
        .put('/api/v1/profile/password', {
          currentPassword: 'wrong-password',
          newPassword: 'another-long-password',
        })
        .expect(400);
      await authed
        .put('/api/v1/profile/password', { currentPassword: ADMIN.password, newPassword: 'short' })
        .expect(400);
      await authed
        .put('/api/v1/profile/password', {
          currentPassword: ADMIN.password,
          newPassword: 'another-long-password',
        })
        .expect(204);
      await http.get('/api/v1/auth/session').set('cookie', otherCookie).expect(401);
      await authed.get('/api/v1/auth/session').expect(200);
      ADMIN.password = 'another-long-password';
    });
  });

  describe('rate limiting', () => {
    it('allows five sign-in attempts per minute from one client address', async () => {
      const statuses: number[] = [];
      for (let i = 0; i < 6; i++) {
        statuses.push((await login('wrong-password-attempt', '198.51.100.7')).status);
      }
      expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
      expect((await login(ADMIN.password, '198.51.100.8')).status).toBe(200);
    });
  });
});
