import 'reflect-metadata';
import { createDataSourceOptions, MonitorEntity, UserEntity } from '@shm/database';
import { MONITOR_DEFAULTS, PASSWORD_RULES } from '@shm/shared';
import { DataSource } from 'typeorm';
import { hashPassword } from '../auth/password.js';

const env = process.env;
const url = env['DATABASE_URL'];
const email = env['ADMIN_EMAIL']?.trim().toLowerCase();
const password = env['ADMIN_PASSWORD'];
const name = env['ADMIN_NAME']?.trim() || 'Administrator';

if (!url || !email || !password) {
  console.error('DATABASE_URL, ADMIN_EMAIL and ADMIN_PASSWORD must be set.');
  process.exit(1);
}
if (password.length < PASSWORD_RULES.minLength) {
  console.error(`ADMIN_PASSWORD must have at least ${PASSWORD_RULES.minLength} characters.`);
  process.exit(1);
}

const dataSource = new DataSource(createDataSourceOptions({ url }));
await dataSource.initialize();
try {
  const users = dataSource.getRepository(UserEntity);
  if ((await users.count()) === 0) {
    await users.insert({
      email,
      name,
      passwordHash: await hashPassword(password),
      passwordChangedAt: new Date(),
    });
    console.log(`Created administrator ${email}.`);
  } else {
    console.log('A user already exists. The administrator was not changed.');
  }

  if (env['SEED_DEMO_MONITORS'] === 'true') {
    const monitors = dataSource.getRepository(MonitorEntity);
    if ((await monitors.count()) === 0) {
      const fixture = `http://127.0.0.1:${env['FIXTURE_PORT'] ?? '4002'}`;
      const demo = [
        { name: 'Fixture: healthy', path: '/status/200', description: 'Always returns HTTP 200.' },
        {
          name: 'Fixture: server error',
          path: '/status/503',
          description: 'Always returns HTTP 503.',
        },
        {
          name: 'Fixture: slow response',
          path: '/delay/3000',
          description: 'Responds after 3 seconds.',
        },
        {
          name: 'Fixture: flapping',
          path: '/flaky/demo?every=3',
          description: 'Fails every third request.',
        },
      ];
      const now = new Date();
      await monitors.insert(
        demo.map((d) => ({
          name: d.name,
          url: `${fixture}${d.path}`,
          description: d.description,
          method: MONITOR_DEFAULTS.method,
          expectedStatus: 200,
          intervalSeconds: 30,
          timeoutMs: d.path.startsWith('/delay') ? 2_000 : 5_000,
          enabled: true,
          status: 'pending' as const,
          statusChangedAt: now,
        })),
      );
      console.log(`Created ${demo.length} demo monitors using ${fixture}.`);
    } else {
      console.log('Monitors already exist. Demo monitors were not added.');
    }
  }
} finally {
  await dataSource.destroy();
}
