import mongoose from 'mongoose';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { app, columnState, createBoard, missingId, seedColumn } from './helpers/api.js';
import type { CardResponse, ErrorResponse } from './helpers/api.js';

let boardId: string;

beforeEach(async () => {
  const board = await createBoard('Board for moves');
  boardId = board._id;
});

const move = (cardId: string, body: Record<string, unknown>): request.Test =>
  request(app).patch(`/api/cards/${cardId}/move`).send(body);

describe('PATCH /api/cards/:id/move within a column', () => {
  it('moves a card to the end of the column', async () => {
    const cards = await seedColumn(boardId, 'todo', ['A', 'B', 'C']);

    await move(cards[0]._id, { status: 'todo', order: 2 }).expect(200);

    expect(await columnState(boardId, 'todo')).toEqual(['B:0', 'C:1', 'A:2']);
  });

  it('moves a card to the start of the column', async () => {
    const cards = await seedColumn(boardId, 'todo', ['A', 'B', 'C']);

    await move(cards[2]._id, { status: 'todo', order: 0 }).expect(200);

    expect(await columnState(boardId, 'todo')).toEqual(['C:0', 'A:1', 'B:2']);
  });

  it('moves a card into the middle of the column', async () => {
    const cards = await seedColumn(boardId, 'todo', ['A', 'B', 'C', 'D']);

    await move(cards[3]._id, { status: 'todo', order: 1 }).expect(200);

    expect(await columnState(boardId, 'todo')).toEqual(['A:0', 'D:1', 'B:2', 'C:3']);
  });

  it('returns the card unchanged when the position is the same', async () => {
    const cards = await seedColumn(boardId, 'todo', ['A', 'B', 'C']);

    const response = await move(cards[1]._id, { status: 'todo', order: 1 }).expect(200);
    const card = response.body as CardResponse;

    expect(card._id).toBe(cards[1]._id);
    expect(card.order).toBe(1);
    expect(await columnState(boardId, 'todo')).toEqual(['A:0', 'B:1', 'C:2']);
  });

  it('clamps the position to the end of the column when order exceeds its size', async () => {
    const cards = await seedColumn(boardId, 'todo', ['A', 'B', 'C']);

    const response = await move(cards[0]._id, { status: 'todo', order: 99 }).expect(200);

    expect((response.body as CardResponse).order).toBe(2);
    expect(await columnState(boardId, 'todo')).toEqual(['B:0', 'C:1', 'A:2']);
  });

  it('handles moving the only card in the column', async () => {
    const cards = await seedColumn(boardId, 'todo', ['A']);

    await move(cards[0]._id, { status: 'todo', order: 0 }).expect(200);

    expect(await columnState(boardId, 'todo')).toEqual(['A:0']);
  });
});

describe('PATCH /api/cards/:id/move across columns', () => {
  it('inserts the card at the start of the target column and compacts the source', async () => {
    const todo = await seedColumn(boardId, 'todo', ['A', 'B', 'C']);
    await seedColumn(boardId, 'in-progress', ['X', 'Y']);

    const response = await move(todo[1]._id, { status: 'in-progress', order: 0 }).expect(200);
    const card = response.body as CardResponse;

    expect(card.status).toBe('in-progress');
    expect(card.order).toBe(0);
    expect(await columnState(boardId, 'todo')).toEqual(['A:0', 'C:1']);
    expect(await columnState(boardId, 'in-progress')).toEqual(['B:0', 'X:1', 'Y:2']);
  });

  it('inserts the card at the end of the target column', async () => {
    const todo = await seedColumn(boardId, 'todo', ['A', 'B', 'C']);
    await seedColumn(boardId, 'in-progress', ['X', 'Y']);

    await move(todo[1]._id, { status: 'in-progress', order: 99 }).expect(200);

    expect(await columnState(boardId, 'todo')).toEqual(['A:0', 'C:1']);
    expect(await columnState(boardId, 'in-progress')).toEqual(['X:0', 'Y:1', 'B:2']);
  });

  it('inserts the card into the middle of the target column', async () => {
    const todo = await seedColumn(boardId, 'todo', ['A']);
    await seedColumn(boardId, 'done', ['D1', 'D2', 'D3']);

    await move(todo[0]._id, { status: 'done', order: 2 }).expect(200);

    expect(await columnState(boardId, 'todo')).toEqual([]);
    expect(await columnState(boardId, 'done')).toEqual(['D1:0', 'D2:1', 'A:2', 'D3:3']);
  });

  it('moves the card into an empty column', async () => {
    const todo = await seedColumn(boardId, 'todo', ['A', 'B']);

    await move(todo[0]._id, { status: 'done', order: 0 }).expect(200);

    expect(await columnState(boardId, 'todo')).toEqual(['B:0']);
    expect(await columnState(boardId, 'done')).toEqual(['A:0']);
  });

  it('leaves the cards of another board untouched', async () => {
    const other = await createBoard('Other board');
    const todo = await seedColumn(boardId, 'todo', ['A', 'B']);
    await seedColumn(other._id, 'in-progress', ['X', 'Y']);

    await move(todo[0]._id, { status: 'in-progress', order: 0 }).expect(200);

    expect(await columnState(other._id, 'in-progress')).toEqual(['X:0', 'Y:1']);
  });

  it('keeps positions contiguous after a series of moves', async () => {
    const todo = await seedColumn(boardId, 'todo', ['A', 'B', 'C', 'D']);

    await move(todo[0]._id, { status: 'in-progress', order: 0 }).expect(200);
    await move(todo[3]._id, { status: 'in-progress', order: 0 }).expect(200);
    await move(todo[1]._id, { status: 'done', order: 5 }).expect(200);
    await move(todo[0]._id, { status: 'done', order: 0 }).expect(200);

    expect(await columnState(boardId, 'todo')).toEqual(['C:0']);
    expect(await columnState(boardId, 'in-progress')).toEqual(['D:0']);
    expect(await columnState(boardId, 'done')).toEqual(['A:0', 'B:1']);
  });
});

describe('PATCH /api/cards/:id/move errors', () => {
  it('responds with 404 for a card that does not exist', async () => {
    const response = await move(missingId(), { status: 'todo', order: 0 }).expect(404);
    expect(response.body as ErrorResponse).toEqual({ error: 'Card not found' });
  });

  it('responds with 400 for an invalid id', async () => {
    await move('abc', { status: 'todo', order: 0 }).expect(400);
  });

  const invalidPayloads: [string, Record<string, unknown>][] = [
    ['an unknown status', { status: 'archived', order: 0 }],
    ['a missing status', { order: 0 }],
    ['a negative order', { status: 'todo', order: -1 }],
    ['a fractional order', { status: 'todo', order: 1.5 }],
    ['order as a string', { status: 'todo', order: '1' }],
    ['a missing order', { status: 'todo' }],
    ['an empty body', {}],
  ];

  it.each(invalidPayloads)('responds with 400 on %s', async (_name, payload) => {
    const cards = await seedColumn(boardId, 'todo', ['A']);

    const response = await move(cards[0]._id, payload).expect(400);
    expect((response.body as ErrorResponse).error).toBeTruthy();
  });

  it('leaves the column unchanged on an invalid request', async () => {
    const cards = await seedColumn(boardId, 'todo', ['A', 'B']);

    await move(cards[0]._id, { status: 'todo', order: -1 }).expect(400);

    expect(await columnState(boardId, 'todo')).toEqual(['A:0', 'B:1']);
  });
});

describe('PATCH /api/cards/:id/move without transaction support', () => {
  it('completes the move through the fallback when transactions are unavailable', async () => {
    const cards = await seedColumn(boardId, 'todo', ['A', 'B', 'C']);

    // Simulate a standalone server: withTransaction fails the same way mongod
    // does without a replica set, and moveCard must retry without a session.
    const replicaSetError = Object.assign(
      new Error('Transaction numbers are only allowed on a replica set member or mongos'),
      { code: 20 },
    );
    const fakeSession = {
      withTransaction: () => Promise.reject(replicaSetError),
      endSession: () => Promise.resolve(),
    } as unknown as mongoose.ClientSession;
    const startSession = vi.spyOn(mongoose, 'startSession').mockResolvedValue(fakeSession);

    try {
      await move(cards[0]._id, { status: 'in-progress', order: 0 }).expect(200);
    } finally {
      startSession.mockRestore();
    }

    expect(await columnState(boardId, 'todo')).toEqual(['B:0', 'C:1']);
    expect(await columnState(boardId, 'in-progress')).toEqual(['A:0']);
  });

  const unrelatedFailures: [string, unknown][] = [
    ['a regular error', new Error('Unexpected storage failure')],
    ['a thrown non-object value', 'a string instead of an error'],
  ];

  it.each(unrelatedFailures)(
    'rethrows %s instead of retrying without a transaction',
    async (_name, failure) => {
      const cards = await seedColumn(boardId, 'todo', ['A']);
      vi.spyOn(console, 'error').mockImplementation(() => undefined);

      const fakeSession = {
        withTransaction: () => Promise.reject(failure),
        endSession: () => Promise.resolve(),
      } as unknown as mongoose.ClientSession;
      const startSession = vi.spyOn(mongoose, 'startSession').mockResolvedValue(fakeSession);

      try {
        await move(cards[0]._id, { status: 'done', order: 0 }).expect(500);
      } finally {
        startSession.mockRestore();
        vi.restoreAllMocks();
      }

      expect(await columnState(boardId, 'todo')).toEqual(['A:0']);
    },
  );
});
