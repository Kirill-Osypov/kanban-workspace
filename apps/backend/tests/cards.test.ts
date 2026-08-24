import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  app,
  columnState,
  createBoard,
  createCard,
  listCards,
  missingId,
  seedColumn,
} from './helpers/api.js';
import type { CardResponse, ErrorResponse } from './helpers/api.js';
import { DESCRIPTION_MAX_LENGTH, TITLE_MAX_LENGTH } from '../src/validation/limits.js';

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

let boardId: string;

beforeEach(async () => {
  const board = await createBoard('Board for cards');
  boardId = board._id;
});

describe('POST /api/cards', () => {
  it('creates a card with default status and description', async () => {
    const response = await request(app)
      .post('/api/cards')
      .send({ title: 'New task', boardId })
      .expect(201);
    const card = response.body as CardResponse;

    expect(card._id).toMatch(/^[a-f0-9]{24}$/);
    expect(card.title).toBe('New task');
    expect(card.description).toBe('');
    expect(card.status).toBe('todo');
    expect(card.order).toBe(0);
    expect(card.boardId).toBe(boardId);
    expect(card.createdAt).toBeTruthy();
    expect(card.updatedAt).toBe(card.createdAt);
  });

  it('keeps the provided description and status', async () => {
    const card = await createCard(boardId, {
      title: 'In progress',
      description: '  Description  ',
      status: 'in-progress',
    });

    expect(card.description).toBe('Description');
    expect(card.status).toBe('in-progress');
  });

  it('numbers positions within a column in ascending order', async () => {
    const cards = await seedColumn(boardId, 'todo', ['A', 'B', 'C']);
    expect(cards.map((card) => card.order)).toEqual([0, 1, 2]);
  });

  it('numbers positions independently in every column', async () => {
    await seedColumn(boardId, 'todo', ['T1', 'T2']);
    const done = await seedColumn(boardId, 'done', ['D1']);
    const inProgress = await seedColumn(boardId, 'in-progress', ['P1', 'P2']);

    expect(done.map((card) => card.order)).toEqual([0]);
    expect(inProgress.map((card) => card.order)).toEqual([0, 1]);
  });

  it('responds with 404 when the board does not exist', async () => {
    const response = await request(app)
      .post('/api/cards')
      .send({ title: 'Task', boardId: missingId() })
      .expect(404);

    expect(response.body as ErrorResponse).toEqual({ error: 'Board not found' });
  });

  it.each([
    ['an empty title', { title: '' }],
    ['a missing title', {}],
    ['a title that is too long', { title: 'a'.repeat(TITLE_MAX_LENGTH + 1) }],
    [
      'a description that is too long',
      { title: 'Ok', description: 'a'.repeat(DESCRIPTION_MAX_LENGTH + 1) },
    ],
    ['an unknown status', { title: 'Ok', status: 'archived' }],
    ['a non-string status', { title: 'Ok', status: 1 }],
  ])('responds with 400 on %s', async (_name, payload) => {
    const response = await request(app)
      .post('/api/cards')
      .send({ boardId, ...payload })
      .expect(400);

    expect((response.body as ErrorResponse).error).toBeTruthy();
  });

  it.each([
    ['an invalid boardId', { title: 'Ok', boardId: 'abc' }],
    ['a missing boardId', { title: 'Ok' }],
  ])('responds with 400 on %s', async (_name, payload) => {
    await request(app).post('/api/cards').send(payload).expect(400);
  });
});

describe('GET /api/cards', () => {
  it('returns only the cards of the requested board', async () => {
    const other = await createBoard('Other board');
    await seedColumn(boardId, 'todo', ['Own']);
    await seedColumn(other._id, 'todo', ['Foreign']);

    const cards = await listCards(boardId);
    expect(cards.map((card) => card.title)).toEqual(['Own']);
  });

  it('sorts cards by column, then by position', async () => {
    await seedColumn(boardId, 'todo', ['T1', 'T2']);
    await seedColumn(boardId, 'done', ['D1']);
    await seedColumn(boardId, 'in-progress', ['P1']);

    const cards = await listCards(boardId);
    expect(cards.map((card) => `${card.status}:${card.order}`)).toEqual([
      'done:0',
      'in-progress:0',
      'todo:0',
      'todo:1',
    ]);
  });

  it('returns an empty list for a board without cards', async () => {
    expect(await listCards(boardId)).toEqual([]);
  });

  it('responds with 400 when boardId is missing', async () => {
    await request(app).get('/api/cards').expect(400);
  });

  it('responds with 400 on an invalid boardId', async () => {
    await request(app).get('/api/cards').query({ boardId: 'abc' }).expect(400);
  });

  it('responds with 404 for a board that does not exist', async () => {
    await request(app).get('/api/cards').query({ boardId: missingId() }).expect(404);
  });
});

describe('GET /api/cards/:id', () => {
  it('returns a card by id', async () => {
    const created = await createCard(boardId, { title: 'The only one' });

    const response = await request(app).get(`/api/cards/${created._id}`).expect(200);
    const card = response.body as CardResponse;

    expect(card._id).toBe(created._id);
    expect(card.title).toBe('The only one');
  });

  it('responds with 404 for a card that does not exist', async () => {
    const response = await request(app).get(`/api/cards/${missingId()}`).expect(404);
    expect(response.body as ErrorResponse).toEqual({ error: 'Card not found' });
  });

  it('responds with 400 for an invalid id', async () => {
    await request(app).get('/api/cards/abc').expect(400);
  });
});

describe('PATCH /api/cards/:id', () => {
  it('updates the title only', async () => {
    const card = await createCard(boardId, { title: 'Old title', description: 'Description' });

    const response = await request(app)
      .patch(`/api/cards/${card._id}`)
      .send({ title: 'New title' })
      .expect(200);
    const updated = response.body as CardResponse;

    expect(updated.title).toBe('New title');
    expect(updated.description).toBe('Description');
  });

  it('updates the description only', async () => {
    const card = await createCard(boardId, { title: 'Title', description: 'Old description' });

    const response = await request(app)
      .patch(`/api/cards/${card._id}`)
      .send({ description: 'New description' })
      .expect(200);
    const updated = response.body as CardResponse;

    expect(updated.title).toBe('Title');
    expect(updated.description).toBe('New description');
  });

  it('leaves the column and the position untouched', async () => {
    const cards = await seedColumn(boardId, 'in-progress', ['A', 'B']);

    const response = await request(app)
      .patch(`/api/cards/${cards[1]._id}`)
      .send({ title: 'B updated' })
      .expect(200);
    const updated = response.body as CardResponse;

    expect(updated.status).toBe('in-progress');
    expect(updated.order).toBe(1);
  });

  it('responds with 400 when no field is provided', async () => {
    const card = await createCard(boardId);
    await request(app).patch(`/api/cards/${card._id}`).send({}).expect(400);
  });

  it('responds with 400 on an empty title', async () => {
    const card = await createCard(boardId);
    await request(app).patch(`/api/cards/${card._id}`).send({ title: '' }).expect(400);
  });

  it('responds with 404 for a card that does not exist', async () => {
    await request(app).patch(`/api/cards/${missingId()}`).send({ title: 'Title' }).expect(404);
  });

  it('responds with 400 for an invalid id', async () => {
    await request(app).patch('/api/cards/abc').send({ title: 'Title' }).expect(400);
  });
});

describe('DELETE /api/cards/:id', () => {
  it('deletes a card and responds with 204', async () => {
    const card = await createCard(boardId);

    await request(app).delete(`/api/cards/${card._id}`).expect(204);
    await request(app).get(`/api/cards/${card._id}`).expect(404);
  });

  it('compacts the positions of the remaining cards in the column', async () => {
    const cards = await seedColumn(boardId, 'todo', ['A', 'B', 'C', 'D']);

    await request(app).delete(`/api/cards/${cards[1]._id}`).expect(204);

    expect(await columnState(boardId, 'todo')).toEqual(['A:0', 'C:1', 'D:2']);
  });

  it('advances updatedAt on cards whose position was recalculated', async () => {
    // compactColumn renumbers the column through bulkWrite. Query middleware
    // does not run for bulkWrite, so this only holds thanks to the schema-level
    // timestamps that Mongoose applies to bulk operations as well.
    const cards = await seedColumn(boardId, 'todo', ['A', 'B', 'C']);
    await delay(10);

    await request(app).delete(`/api/cards/${cards[1]._id}`).expect(204);

    const remaining = await listCards(boardId);
    const moved = remaining.find((card) => card.title === 'C');

    expect(moved?.order).toBe(1);
    expect(new Date(moved?.updatedAt ?? 0).getTime()).toBeGreaterThan(
      new Date(cards[2].updatedAt).getTime(),
    );
  });

  it('does not affect positions in other columns', async () => {
    const todo = await seedColumn(boardId, 'todo', ['A', 'B']);
    await seedColumn(boardId, 'done', ['D1', 'D2']);

    await request(app).delete(`/api/cards/${todo[0]._id}`).expect(204);

    expect(await columnState(boardId, 'todo')).toEqual(['B:0']);
    expect(await columnState(boardId, 'done')).toEqual(['D1:0', 'D2:1']);
  });

  it('responds with 404 on a repeated delete', async () => {
    const card = await createCard(boardId);
    await request(app).delete(`/api/cards/${card._id}`).expect(204);
    await request(app).delete(`/api/cards/${card._id}`).expect(404);
  });

  it('responds with 400 for an invalid id', async () => {
    await request(app).delete('/api/cards/abc').expect(400);
  });
});
