import 'reflect-metadata';
import { createDataSourceOptions } from '@shm/database';
import { DataSource } from 'typeorm';

const url = process.env['DATABASE_URL'];
if (!url) {
  console.error('DATABASE_URL is not set.');
  process.exit(1);
}

const dataSource = new DataSource(createDataSourceOptions({ url }));
await dataSource.initialize();
try {
  const applied = await dataSource.runMigrations({ transaction: 'each' });
  console.log(
    applied.length === 0
      ? 'The database schema is up to date.'
      : `Applied ${applied.length} migration(s): ${applied.map((m) => m.name).join(', ')}`,
  );
} finally {
  await dataSource.destroy();
}
