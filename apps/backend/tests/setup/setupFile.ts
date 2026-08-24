import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll, inject } from 'vitest';

// A separate database per worker: test files run in parallel, and the afterEach
// cleanup would otherwise wipe out a sibling file's data.
const dbName = `kanban-test-${process.env.VITEST_WORKER_ID ?? '1'}`;

beforeAll(async () => {
  mongoose.set('strictQuery', true);
  await mongoose.connect(inject('mongoUri'), { dbName });
});

afterEach(async () => {
  const { db } = mongoose.connection;
  if (!db) {
    return;
  }

  const collections = await db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
});
