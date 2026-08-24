import { waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { boardsApi } from '@/store/api/boardsApi';
import { cardsApi } from '@/store/api/cardsApi';
import { makeStore } from '@/store';
import type { Card } from '@/types/board';
import { createGate, mockError, mockJson, mockNoContent, type RequestLog } from '../helpers/api';
import { makeBoardWithCards, makeCard } from '../helpers/fixtures';

const BOARD_ID = 'b'.repeat(24);

type Store = ReturnType<typeof makeStore>;

/** Board seeded into the cache: three cards in To Do, one in Done. */
function seedBoard() {
  const cards = [
    makeCard({ _id: 'card-a', title: 'a', status: 'todo', order: 0 }),
    makeCard({ _id: 'card-b', title: 'b', status: 'todo', order: 1 }),
    makeCard({ _id: 'card-c', title: 'c', status: 'todo', order: 2 }),
    makeCard({ _id: 'card-x', title: 'x', status: 'done', order: 0 }),
  ];
  return makeBoardWithCards(cards, { _id: BOARD_ID, title: 'Board' });
}

let store: Store;
let boardRequests: RequestLog;

/** Cards currently in the getBoard cache, as `title:status:order` triples. */
function cachedCards(): string[] {
  const { data } = boardsApi.endpoints.getBoard.select(BOARD_ID)(store.getState());
  return (data?.cards ?? []).map((card) => `${card.title}:${card.status}:${card.order}`);
}

async function seedCache(): Promise<void> {
  boardRequests = mockJson('get', '/boards/:id', seedBoard());
  await store.dispatch(boardsApi.endpoints.getBoard.initiate(BOARD_ID));
}

beforeEach(async () => {
  store = makeStore();
  await seedCache();
});

describe('moveCard request', () => {
  it('sends status and order to the move route', async () => {
    const log = mockJson('patch', '/cards/:id/move', makeCard({ _id: 'card-a' }));

    await store.dispatch(
      cardsApi.endpoints.moveCard.initiate({
        id: 'card-a',
        boardId: BOARD_ID,
        status: 'done',
        order: 1,
      }),
    );

    expect(log.calls).toHaveLength(1);
    expect(log.calls[0].params.id).toBe('card-a');
    expect(log.calls[0].body).toEqual({ status: 'done', order: 1 });
  });

  it('does not leak boardId into the request body', async () => {
    const log = mockJson('patch', '/cards/:id/move', makeCard({ _id: 'card-a' }));

    await store.dispatch(
      cardsApi.endpoints.moveCard.initiate({
        id: 'card-a',
        boardId: BOARD_ID,
        status: 'todo',
        order: 0,
      }),
    );

    expect(log.calls[0].body).not.toHaveProperty('boardId');
  });
});

describe('moveCard optimistic update', () => {
  it('reorders the cache before the response arrives', async () => {
    const gate = createGate();
    mockJson('patch', '/cards/:id/move', makeCard({ _id: 'card-a' }), { gate });

    const promise = store.dispatch(
      cardsApi.endpoints.moveCard.initiate({
        id: 'card-a',
        boardId: BOARD_ID,
        status: 'todo',
        order: 2,
      }),
    );

    await waitFor(() => {
      expect(cachedCards()).toEqual(['b:todo:0', 'c:todo:1', 'a:todo:2', 'x:done:0']);
    });

    gate.open();
    await promise;
  });

  it('moves a card across columns and renumbers both', async () => {
    const gate = createGate();
    mockJson('patch', '/cards/:id/move', makeCard({ _id: 'card-b' }), { gate });

    const promise = store.dispatch(
      cardsApi.endpoints.moveCard.initiate({
        id: 'card-b',
        boardId: BOARD_ID,
        status: 'done',
        order: 0,
      }),
    );

    await waitFor(() => {
      expect(cachedCards()).toEqual(['a:todo:0', 'c:todo:1', 'b:done:0', 'x:done:1']);
    });

    gate.open();
    await promise;
  });

  it('rolls the cache back when the move fails', async () => {
    mockError('patch', '/cards/:id/move', 400, 'order must be an integer');

    await store.dispatch(
      cardsApi.endpoints.moveCard.initiate({
        id: 'card-a',
        boardId: BOARD_ID,
        status: 'done',
        order: 0,
      }),
    );

    expect(cachedCards()).toEqual(['a:todo:0', 'b:todo:1', 'c:todo:2', 'x:done:0']);
  });

  it('keeps the rollback without refetching the board', async () => {
    mockError('patch', '/cards/:id/move', 500, 'Internal Server Error');

    await store.dispatch(
      cardsApi.endpoints.moveCard.initiate({
        id: 'card-a',
        boardId: BOARD_ID,
        status: 'done',
        order: 0,
      }),
    );

    // A failed move invalidates nothing, so the initial GET stays the only one.
    expect(boardRequests.calls).toHaveLength(1);
  });

  it('refetches the board after a successful move', async () => {
    mockJson('patch', '/cards/:id/move', makeCard({ _id: 'card-a' }));

    await store.dispatch(
      cardsApi.endpoints.moveCard.initiate({
        id: 'card-a',
        boardId: BOARD_ID,
        status: 'done',
        order: 0,
      }),
    );

    await waitFor(() => {
      expect(boardRequests.calls).toHaveLength(2);
    });
  });
});

describe('deleteCard', () => {
  it('removes the card from the cache while the request is in flight', async () => {
    const gate = createGate();
    mockNoContent('delete', '/cards/:id', { gate });

    const promise = store.dispatch(
      cardsApi.endpoints.deleteCard.initiate({ id: 'card-b', boardId: BOARD_ID }),
    );

    await waitFor(() => {
      expect(cachedCards()).toEqual(['a:todo:0', 'c:todo:1', 'x:done:0']);
    });

    gate.open();
    await promise;
  });

  it('restores the card when the request fails', async () => {
    mockError('delete', '/cards/:id', 404, 'Card not found');

    await store.dispatch(
      cardsApi.endpoints.deleteCard.initiate({ id: 'card-b', boardId: BOARD_ID }),
    );

    expect(cachedCards()).toEqual(['a:todo:0', 'b:todo:1', 'c:todo:2', 'x:done:0']);
    expect(boardRequests.calls).toHaveLength(1);
  });

  it('targets the card route', async () => {
    const log = mockNoContent('delete', '/cards/:id');

    await store.dispatch(
      cardsApi.endpoints.deleteCard.initiate({ id: 'card-c', boardId: BOARD_ID }),
    );

    expect(log.calls[0].params.id).toBe('card-c');
  });
});

describe('updateCard', () => {
  it('shows the new title and description before the response', async () => {
    const gate = createGate();
    mockJson('patch', '/cards/:id', makeCard({ _id: 'card-a' }), { gate });

    const promise = store.dispatch(
      cardsApi.endpoints.updateCard.initiate({
        id: 'card-a',
        boardId: BOARD_ID,
        title: 'renamed',
        description: 'details',
      }),
    );

    await waitFor(() => {
      const { data } = boardsApi.endpoints.getBoard.select(BOARD_ID)(store.getState());
      const card = data?.cards.find((item: Card) => item._id === 'card-a');
      expect(card?.title).toBe('renamed');
      expect(card?.description).toBe('details');
    });

    gate.open();
    await promise;
  });

  it('sends only the editable fields', async () => {
    const log = mockJson('patch', '/cards/:id', makeCard({ _id: 'card-a' }));

    await store.dispatch(
      cardsApi.endpoints.updateCard.initiate({
        id: 'card-a',
        boardId: BOARD_ID,
        title: 'renamed',
        description: 'details',
      }),
    );

    expect(log.calls[0].body).toEqual({ title: 'renamed', description: 'details' });
  });

  it('reverts the edit when the request fails', async () => {
    mockError('patch', '/cards/:id', 400, 'Title is required');

    await store.dispatch(
      cardsApi.endpoints.updateCard.initiate({
        id: 'card-a',
        boardId: BOARD_ID,
        title: 'renamed',
        description: 'details',
      }),
    );

    const { data } = boardsApi.endpoints.getBoard.select(BOARD_ID)(store.getState());
    expect(data?.cards.find((item: Card) => item._id === 'card-a')?.title).toBe('a');
  });

  it('leaves the cache alone when the card is not in it', async () => {
    mockJson('patch', '/cards/:id', makeCard({ _id: 'ghost' }));

    await store.dispatch(
      cardsApi.endpoints.updateCard.initiate({
        id: 'ghost',
        boardId: BOARD_ID,
        title: 'renamed',
        description: '',
      }),
    );

    await waitFor(() => {
      expect(boardRequests.calls).toHaveLength(2);
    });
  });
});

describe('createCard', () => {
  it('posts the card with its board and column', async () => {
    const log = mockJson('post', '/cards', makeCard({ title: 'new' }), { status: 201 });

    await store.dispatch(
      cardsApi.endpoints.createCard.initiate({
        boardId: BOARD_ID,
        title: 'new',
        description: 'details',
        status: 'in-progress',
      }),
    );

    expect(log.calls[0].body).toEqual({
      boardId: BOARD_ID,
      title: 'new',
      description: 'details',
      status: 'in-progress',
    });
  });

  it('refetches the board so the new card appears', async () => {
    mockJson('post', '/cards', makeCard({ title: 'new' }), { status: 201 });

    await store.dispatch(
      cardsApi.endpoints.createCard.initiate({
        boardId: BOARD_ID,
        title: 'new',
        description: '',
        status: 'todo',
      }),
    );

    await waitFor(() => {
      expect(boardRequests.calls).toHaveLength(2);
    });
  });

  it('surfaces the API error instead of touching the cache', async () => {
    mockError('post', '/cards', 400, 'Title is required');

    const result = await store.dispatch(
      cardsApi.endpoints.createCard.initiate({
        boardId: BOARD_ID,
        title: '',
        description: '',
        status: 'todo',
      }),
    );

    expect('error' in result && result.error).toEqual({
      status: 400,
      data: { error: 'Title is required' },
    });
    expect(cachedCards()).toEqual(['a:todo:0', 'b:todo:1', 'c:todo:2', 'x:done:0']);
  });
});
