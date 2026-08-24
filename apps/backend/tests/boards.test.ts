import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app, createBoard, createCard, missingId, seedColumn } from './helpers/api.js';
import type { BoardResponse, BoardWithCardsResponse, ErrorResponse } from './helpers/api.js';
import { Card } from '../src/models/Card.js';
import { BOARDS_LIST_MAX_LIMIT, TITLE_MAX_LENGTH } from '../src/validation/limits.js';

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('POST /api/boards', () => {
  it('creates a board and returns its _id', async () => {
    const response = await request(app).post('/api/boards').send({ title: 'Sprint 1' }).expect(201);
    const board = response.body as BoardResponse;

    expect(board._id).toMatch(/^[a-f0-9]{24}$/);
    expect(board.title).toBe('Sprint 1');
    expect(board.createdAt).toBeTruthy();
    expect(board.updatedAt).toBe(board.createdAt);
  });

  it('trims whitespace around the title', async () => {
    const board = await createBoard('   Sprint 2   ');
    expect(board.title).toBe('Sprint 2');
  });

  it.each([
    ['an empty title', { title: '' }],
    ['a whitespace-only title', { title: '   ' }],
    ['a missing title', {}],
    ['a non-string title', { title: 42 }],
    ['a title that is too long', { title: 'a'.repeat(TITLE_MAX_LENGTH + 1) }],
  ])('responds with 400 on %s', async (_name, payload) => {
    const response = await request(app).post('/api/boards').send(payload).expect(400);
    expect((response.body as ErrorResponse).error).toBeTruthy();
  });
});

describe('GET /api/boards', () => {
  it('returns an empty list when there are no boards', async () => {
    const response = await request(app).get('/api/boards').expect(200);
    expect(response.body).toEqual([]);
  });

  it('returns every created board', async () => {
    const created = [await createBoard('A'), await createBoard('B'), await createBoard('C')];

    const response = await request(app).get('/api/boards').expect(200);
    const boards = response.body as BoardResponse[];

    expect(boards).toHaveLength(3);
    expect(boards.map((board) => board._id).sort()).toEqual(
      created.map((board) => board._id).sort(),
    );
  });

  it('sorts boards from newest to oldest', async () => {
    // Pauses between creations: without them createdAt can collide within the
    // same millisecond, leaving the order inside a group undefined.
    const first = await createBoard('First');
    await delay(10);
    const second = await createBoard('Second');
    await delay(10);
    const third = await createBoard('Third');

    const response = await request(app).get('/api/boards').expect(200);
    const boards = response.body as BoardResponse[];

    expect(boards.map((board) => board._id)).toEqual([third._id, second._id, first._id]);
  });

  it('returns only the newest boards when limit is given', async () => {
    const first = await createBoard('First');
    await delay(10);
    const second = await createBoard('Second');
    await delay(10);
    const third = await createBoard('Third');

    const response = await request(app).get('/api/boards?limit=2').expect(200);
    const boards = response.body as BoardResponse[];

    expect(boards.map((board) => board._id)).toEqual([third._id, second._id]);
    expect(boards.map((board) => board._id)).not.toContain(first._id);
  });

  it('returns every board when limit exceeds the collection size', async () => {
    await createBoard('A');
    await createBoard('B');

    const response = await request(app).get('/api/boards?limit=10').expect(200);
    expect(response.body as BoardResponse[]).toHaveLength(2);
  });

  it(`accepts the maximum limit of ${BOARDS_LIST_MAX_LIMIT}`, async () => {
    await createBoard('A');

    const response = await request(app)
      .get(`/api/boards?limit=${BOARDS_LIST_MAX_LIMIT}`)
      .expect(200);
    expect(response.body as BoardResponse[]).toHaveLength(1);
  });

  it.each(['0', '-1', '1.5', 'abc', '', String(BOARDS_LIST_MAX_LIMIT + 1)])(
    'responds with 400 for the invalid limit "%s"',
    async (limit) => {
      const response = await request(app).get(`/api/boards?limit=${limit}`).expect(400);
      expect((response.body as ErrorResponse).error).toBeTruthy();
    },
  );
});

describe('GET /api/boards/:id', () => {
  it('returns the board together with its cards in a single request', async () => {
    const board = await createBoard('With cards');
    await seedColumn(board._id, 'todo', ['A', 'B']);
    await createCard(board._id, { title: 'C', status: 'done' });

    const response = await request(app).get(`/api/boards/${board._id}`).expect(200);
    const body = response.body as BoardWithCardsResponse;

    expect(body._id).toBe(board._id);
    expect(body.title).toBe('With cards');
    expect(body.cards).toHaveLength(3);
  });

  it('sorts cards by column, then by position', async () => {
    const board = await createBoard();
    await seedColumn(board._id, 'todo', ['T1', 'T2']);
    await seedColumn(board._id, 'done', ['D1']);
    await seedColumn(board._id, 'in-progress', ['P1', 'P2']);

    const response = await request(app).get(`/api/boards/${board._id}`).expect(200);
    const { cards } = response.body as BoardWithCardsResponse;

    expect(cards.map((card) => `${card.status}:${card.order}`)).toEqual([
      'done:0',
      'in-progress:0',
      'in-progress:1',
      'todo:0',
      'todo:1',
    ]);
  });

  it('returns an empty cards array for a fresh board', async () => {
    const board = await createBoard();

    const response = await request(app).get(`/api/boards/${board._id}`).expect(200);
    expect((response.body as BoardWithCardsResponse).cards).toEqual([]);
  });

  it('does not mix in cards from another board', async () => {
    const board = await createBoard('Own board');
    const other = await createBoard('Other board');
    await seedColumn(board._id, 'todo', ['Own card']);
    await seedColumn(other._id, 'todo', ['Foreign card']);

    const response = await request(app).get(`/api/boards/${board._id}`).expect(200);
    const { cards } = response.body as BoardWithCardsResponse;

    expect(cards.map((card) => card.title)).toEqual(['Own card']);
  });

  it('responds with 404 for a board that does not exist', async () => {
    const response = await request(app).get(`/api/boards/${missingId()}`).expect(404);
    expect(response.body as ErrorResponse).toEqual({ error: 'Board not found' });
  });

  it.each(['abc', '123', 'zzzzzzzzzzzzzzzzzzzzzzzz'])(
    'responds with 400 for the invalid id "%s"',
    async (id) => {
      const response = await request(app).get(`/api/boards/${id}`).expect(400);
      expect((response.body as ErrorResponse).error).toBeTruthy();
    },
  );
});

describe('PATCH /api/boards/:id', () => {
  it('renames a board', async () => {
    const board = await createBoard('Old name');

    const response = await request(app)
      .patch(`/api/boards/${board._id}`)
      .send({ title: 'New name' })
      .expect(200);
    const updated = response.body as BoardResponse;

    expect(updated.title).toBe('New name');
    expect(updated._id).toBe(board._id);
  });

  it('advances updatedAt but keeps createdAt', async () => {
    const board = await createBoard('Old name');
    await delay(10);

    const response = await request(app)
      .patch(`/api/boards/${board._id}`)
      .send({ title: 'New name' })
      .expect(200);
    const updated = response.body as BoardResponse;

    expect(updated.createdAt).toBe(board.createdAt);
    expect(new Date(updated.updatedAt).getTime()).toBeGreaterThan(
      new Date(board.updatedAt).getTime(),
    );
  });

  it('responds with 400 on an empty title', async () => {
    const board = await createBoard();
    await request(app).patch(`/api/boards/${board._id}`).send({ title: '' }).expect(400);
  });

  it('responds with 404 for a board that does not exist', async () => {
    await request(app).patch(`/api/boards/${missingId()}`).send({ title: 'Name' }).expect(404);
  });

  it('responds with 400 for an invalid id', async () => {
    await request(app).patch('/api/boards/abc').send({ title: 'Name' }).expect(400);
  });
});

describe('DELETE /api/boards/:id', () => {
  it('deletes a board and responds with 204 and no body', async () => {
    const board = await createBoard();

    const response = await request(app).delete(`/api/boards/${board._id}`).expect(204);
    expect(response.body).toEqual({});

    await request(app).get(`/api/boards/${board._id}`).expect(404);
  });

  it('cascades card deletion without touching a neighbouring board', async () => {
    const board = await createBoard('Doomed board');
    const other = await createBoard('Surviving board');
    await seedColumn(board._id, 'todo', ['A', 'B']);
    await seedColumn(board._id, 'done', ['C']);
    await seedColumn(other._id, 'todo', ['X']);

    await request(app).delete(`/api/boards/${board._id}`).expect(204);

    expect(await Card.countDocuments({ boardId: board._id })).toBe(0);
    expect(await Card.countDocuments({ boardId: other._id })).toBe(1);
  });

  it('responds with 404 on a repeated delete', async () => {
    const board = await createBoard();
    await request(app).delete(`/api/boards/${board._id}`).expect(204);
    await request(app).delete(`/api/boards/${board._id}`).expect(404);
  });

  it('responds with 400 for an invalid id', async () => {
    await request(app).delete('/api/boards/abc').expect(400);
  });
});

describe('test isolation', () => {
  // A guard in case the afterEach cleanup ever stops working: leaked documents
  // would otherwise make the tests above falsely green.
  beforeEach(async () => {
    await createBoard('Temporary');
  });

  it('sees only the board created in this test', async () => {
    const response = await request(app).get('/api/boards').expect(200);
    expect(response.body as BoardResponse[]).toHaveLength(1);
  });

  it('and the database is clean again in the next test', async () => {
    const response = await request(app).get('/api/boards').expect(200);
    expect(response.body as BoardResponse[]).toHaveLength(1);
  });
});
