import { MongoMemoryReplSet } from 'mongodb-memory-server';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  interface ProvidedContext {
    mongoUri: string;
  }
}

/**
 * A single-node replica set rather than a standalone server: moveCard runs
 * inside a transaction, and on a standalone server the tests would fall through
 * to the fallback branch, leaving the main path unverified.
 */
export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  const replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });

  project.provide('mongoUri', replSet.getUri());

  return async () => {
    await replSet.stop();
  };
}
