import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createDataSourceOptions, IncidentEntity, MonitorEntity } from '@shm/database';
import {
  CheckRecorder,
  HttpChecker,
  OutboundPolicy,
  parseAllowedCidrs,
  type CheckOutcome,
} from '@shm/monitoring';
import type { Job } from 'bullmq';
import { DataSource } from 'typeorm';
import { CheckProcessor } from '../src/check.processor.js';
import type { WorkerConfig } from '../src/worker-config.js';
import { resetDatabase, testUrls } from './test-env.js';

const UP: CheckOutcome = {
  status: 'up',
  statusCode: 200,
  responseTimeMs: 12,
  errorCategory: null,
  errorMessage: null,
};
const DOWN: CheckOutcome = {
  status: 'down',
  statusCode: 503,
  responseTimeMs: 4,
  errorCategory: 'unexpected_status',
  errorMessage: 'Expected HTTP 200 but received HTTP 503.',
};

describe('check lifecycle (database integration)', () => {
  let dataSource: DataSource;
  let recorder: CheckRecorder;

  const createMonitor = async (overrides: Partial<MonitorEntity> = {}) => {
    const repo = dataSource.getRepository(MonitorEntity);
    return repo.save(
      repo.create({
        name: 'Test',
        url: 'https://example.com',
        method: 'GET',
        expectedStatus: 200,
        intervalSeconds: 60,
        timeoutMs: 1000,
        enabled: true,
        status: 'pending',
        statusChangedAt: new Date(),
        ...overrides,
      }),
    );
  };
  const incidentsFor = (monitorId: string) =>
    dataSource
      .getRepository(IncidentEntity)
      .find({ where: { monitorId }, order: { startedAt: 'ASC' } });
  const at = (secondsFromStart: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, secondsFromStart));

  beforeAll(async () => {
    const { databaseUrl } = testUrls();
    await resetDatabase(databaseUrl);
    dataSource = new DataSource(createDataSourceOptions({ url: databaseUrl, poolSize: 12 }));
    await dataSource.initialize();
    recorder = new CheckRecorder(dataSource);
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('opens one incident on the first failure and resolves it on recovery', async () => {
    const monitor = await createMonitor();
    expect(await recorder.record(monitor.id, UP, at(0))).toEqual({
      recorded: true,
      transition: 'none',
    });
    expect(await recorder.record(monitor.id, DOWN, at(60))).toEqual({
      recorded: true,
      transition: 'incident_opened',
    });
    expect(await recorder.record(monitor.id, DOWN, at(120))).toEqual({
      recorded: true,
      transition: 'none',
    });
    expect(await recorder.record(monitor.id, UP, at(180))).toEqual({
      recorded: true,
      transition: 'incident_resolved',
    });

    const incidents = await incidentsFor(monitor.id);
    expect(incidents).toHaveLength(1);
    expect(incidents[0]).toMatchObject({
      startedAt: at(60),
      resolvedAt: at(180),
      resolution: 'recovered',
      causeCategory: 'unexpected_status',
    });
    const saved = await dataSource.getRepository(MonitorEntity).findOneByOrFail({ id: monitor.id });
    expect(saved).toMatchObject({
      status: 'up',
      statusChangedAt: at(180),
      lastCheckedAt: at(180),
      lastStatusCode: 200,
    });
  });

  it('opens an incident when the very first check fails', async () => {
    const monitor = await createMonitor();
    await recorder.record(monitor.id, DOWN, at(0));
    expect(await incidentsFor(monitor.id)).toHaveLength(1);
  });

  it('discards results for paused and deleted monitors', async () => {
    const paused = await createMonitor({ enabled: false, status: 'paused' });
    expect(await recorder.record(paused.id, DOWN, at(0))).toEqual({
      recorded: false,
      reason: 'monitor_paused',
    });
    expect(await recorder.record('00000000-0000-4000-8000-000000000000', DOWN, at(0))).toEqual({
      recorded: false,
      reason: 'monitor_not_found',
    });
    const [{ count }] = await dataSource.query(
      'SELECT count(*) FROM check_results WHERE monitor_id = $1',
      [paused.id],
    );
    expect(Number(count)).toBe(0);
  });

  it('creates a single incident when failures for one monitor are recorded concurrently', async () => {
    const monitor = await createMonitor({ status: 'up' });
    await Promise.all(
      Array.from({ length: 8 }, (_, i) => recorder.record(monitor.id, DOWN, at(i))),
    );
    expect(await incidentsFor(monitor.id)).toHaveLength(1);
    const [{ count }] = await dataSource.query(
      'SELECT count(*) FROM check_results WHERE monitor_id = $1',
      [monitor.id],
    );
    expect(Number(count)).toBe(8);
  });

  it('enforces one open incident per monitor in the database itself', async () => {
    const monitor = await createMonitor();
    const repo = dataSource.getRepository(IncidentEntity);
    await repo.insert({ monitorId: monitor.id, startedAt: at(0) });
    await expect(repo.insert({ monitorId: monitor.id, startedAt: at(1) })).rejects.toThrow(
      /uq_incidents_one_open_per_monitor/,
    );
  });

  describe('CheckProcessor with a local HTTP service', () => {
    let server: Server;
    let healthy = true;
    let slow = false;
    let base: string;
    let processor: CheckProcessor;

    beforeAll(async () => {
      server = createServer((_req, res) => {
        if (slow) {
          setTimeout(() => res.writeHead(200).end(), 1_500).unref();
          return;
        }
        res.writeHead(healthy ? 200 : 500).end();
      });
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
      const checker = new HttpChecker(new OutboundPolicy(parseAllowedCidrs('127.0.0.1/32')));
      processor = new CheckProcessor(dataSource.getRepository(MonitorEntity), checker, recorder, {
        concurrency: 1,
      } as WorkerConfig);
    });

    afterAll(async () => {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    });

    const runJob = (monitorId: string) =>
      processor.process({ data: { monitorId } } as Job<{ monitorId: string }>);

    it('moves through success, failure, timeout and recovery', async () => {
      const monitor = await createMonitor({ url: `${base}/health`, timeoutMs: 1_000 });

      healthy = true;
      await runJob(monitor.id);
      healthy = false;
      expect(await runJob(monitor.id)).toEqual({ recorded: true, transition: 'incident_opened' });
      slow = true;
      expect(await runJob(monitor.id)).toEqual({ recorded: true, transition: 'none' });
      slow = false;
      healthy = true;
      expect(await runJob(monitor.id)).toEqual({ recorded: true, transition: 'incident_resolved' });

      const rows: { status: string; error_category: string | null }[] = await dataSource.query(
        'SELECT status, error_category FROM check_results WHERE monitor_id = $1 ORDER BY checked_at',
        [monitor.id],
      );
      expect(rows).toEqual([
        { status: 'up', error_category: null },
        { status: 'down', error_category: 'unexpected_status' },
        { status: 'down', error_category: 'timeout' },
        { status: 'up', error_category: null },
      ]);
    });

    it('does not contact the target for a paused monitor', async () => {
      const monitor = await createMonitor({
        url: `${base}/health`,
        enabled: false,
        status: 'paused',
      });
      expect(await runJob(monitor.id)).toEqual({ recorded: false, reason: 'monitor_paused' });
    });
  });
});
