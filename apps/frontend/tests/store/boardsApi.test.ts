import { waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { boardsApi } from '@/store/api/boardsApi';
import { makeStore } from '@/store';
import { createGate, mockError, mockJson, mockNoContent, type RequestLog } from '../helpers/api';
import { makeBoard, makeBoardWithCards, makeCard } from '../helpers/fixtures';

const BOARD_ID = 'b'.repeat(24);

let store: ReturnType<typeof makeStore>;

beforeEach(() => {
  store = makeStore();
});

describe('listBoards', () => {
  it('returns the boards the API sends', async () => {
    const boards = [makeBoard({ title: 'First' }), makeBoard({ title: 'Second' })];
    mockJson('get', '/boards', boards);

    const result = await store.dispatch(boardsApi.endpoints.listBoards.initiate());

    expect(result.data).toEqual(boards);
  });

  it('passes the limit as a query parameter', async () => {
    const log = mockJson('get', '/boards', []);

    await store.dispatch(boardsApi.endpoints.listBoards.initiate({ limit: 10 }));

    expect(log.calls[0].search.get('limit')).toBe('10');
  });

  it('omits the parameter when no limit is given', async () => {
    const log = mockJson('get', '/boards', []);

    await store.dispatch(boardsApi.endpoints.listBoards.initiate());

    expect(log.calls[0].search.has('limit')).toBe(false);
  });

  it('reports a server failure', async () => {
    mockError('get', '/boards', 500, 'Internal Server Error');

    const result = await store.dispatch(boardsApi.endpoints.listBoards.initiate());

    expect(result.error).toEqual({ status: 500, data: { error: 'Internal Server Error' } });
  });
});

describe('getBoard', () => {
  it('returns the board together with its cards', async () => {
    const board = makeBoardWithCards([makeCard({ title: 'a' })], { _id: BOARD_ID });
    mockJson('get', '/boards/:id', board);

    const result = await store.dispatch(boardsApi.endpoints.getBoard.initiate(BOARD_ID));

    expect(result.data).toEqual(board);
  });

  it('requests the board by id', async () => {
    const log = mockJson('get', '/boards/:id', makeBoardWithCards([], { _id: BOARD_ID }));

    await store.dispatch(boardsApi.endpoints.getBoard.initiate(BOARD_ID));

    expect(log.calls[0].params.id).toBe(BOARD_ID);
  });

  it('surfaces a 404 for an unknown board', async () => {
    mockError('get', '/boards/:id', 404, 'Board not found');

    const result = await store.dispatch(boardsApi.endpoints.getBoard.initiate(BOARD_ID));

    expect(result.error).toEqual({ status: 404, data: { error: 'Board not found' } });
  });
});

describe('createBoard', () => {
  it('posts the title and returns the created board', async () => {
    const created = makeBoard({ _id: BOARD_ID, title: 'Sprint 1' });
    const log = mockJson('post', '/boards', created, { status: 201 });

    const result = await store.dispatch(
      boardsApi.endpoints.createBoard.initiate({ title: 'Sprint 1' }),
    );

    expect(log.calls[0].body).toEqual({ title: 'Sprint 1' });
    expect('data' in result && result.data).toEqual(created);
  });

  it('refetches the board list afterwards', async () => {
    const listLog = mockJson('get', '/boards', []);
    await store.dispatch(boardsApi.endpoints.listBoards.initiate({ limit: 10 }));

    mockJson('post', '/boards', makeBoard(), { status: 201 });
    await store.dispatch(boardsApi.endpoints.createBoard.initiate({ title: 'Another' }));

    await waitFor(() => {
      expect(listLog.calls).toHaveLength(2);
    });
  });

  it('reports a validation error from the API', async () => {
    mockError('post', '/boards', 400, 'Title is required');

    const result = await store.dispatch(boardsApi.endpoints.createBoard.initiate({ title: '' }));

    expect('error' in result && result.error).toEqual({
      status: 400,
      data: { error: 'Title is required' },
    });
  });
});

describe('renameBoard', () => {
  let boardRequests: RequestLog;

  function cachedTitle(): string | undefined {
    return boardsApi.endpoints.getBoard.select(BOARD_ID)(store.getState()).data?.title;
  }

  beforeEach(async () => {
    boardRequests = mockJson(
      'get',
      '/boards/:id',
      makeBoardWithCards([], { _id: BOARD_ID, title: 'Old name' }),
    );
    await store.dispatch(boardsApi.endpoints.getBoard.initiate(BOARD_ID));
  });

  it('sends the new title to the board route', async () => {
    const log = mockJson('patch', '/boards/:id', makeBoard({ _id: BOARD_ID, title: 'New name' }));

    await store.dispatch(
      boardsApi.endpoints.renameBoard.initiate({ id: BOARD_ID, title: 'New name' }),
    );

    expect(log.calls[0].params.id).toBe(BOARD_ID);
    expect(log.calls[0].body).toEqual({ title: 'New name' });
  });

  it('shows the new title before the response arrives', async () => {
    const gate = createGate();
    mockJson('patch', '/boards/:id', makeBoard({ _id: BOARD_ID, title: 'New name' }), { gate });

    const promise = store.dispatch(
      boardsApi.endpoints.renameBoard.initiate({ id: BOARD_ID, title: 'New name' }),
    );

    await waitFor(() => {
      expect(cachedTitle()).toBe('New name');
    });

    gate.open();
    await promise;
  });

  it('restores the old title when the rename fails', async () => {
    mockError('patch', '/boards/:id', 400, 'Title is required');

    await store.dispatch(boardsApi.endpoints.renameBoard.initiate({ id: BOARD_ID, title: 'x' }));

    expect(cachedTitle()).toBe('Old name');
  });

  it('refetches the board after a successful rename', async () => {
    mockJson('patch', '/boards/:id', makeBoard({ _id: BOARD_ID, title: 'New name' }));

    await store.dispatch(
      boardsApi.endpoints.renameBoard.initiate({ id: BOARD_ID, title: 'New name' }),
    );

    await waitFor(() => {
      expect(boardRequests.calls).toHaveLength(2);
    });
  });
});

describe('deleteBoard', () => {
  it('deletes by id', async () => {
    const log = mockNoContent('delete', '/boards/:id');

    await store.dispatch(boardsApi.endpoints.deleteBoard.initiate(BOARD_ID));

    expect(log.calls).toHaveLength(1);
    expect(log.calls[0].params.id).toBe(BOARD_ID);
  });

  it('refetches the board list afterwards', async () => {
    const listLog = mockJson('get', '/boards', [makeBoard()]);
    await store.dispatch(boardsApi.endpoints.listBoards.initiate({ limit: 10 }));

    mockNoContent('delete', '/boards/:id');
    await store.dispatch(boardsApi.endpoints.deleteBoard.initiate(BOARD_ID));

    await waitFor(() => {
      expect(listLog.calls).toHaveLength(2);
    });
  });

  it('reports a 404 for an unknown board', async () => {
    mockError('delete', '/boards/:id', 404, 'Board not found');

    const result = await store.dispatch(boardsApi.endpoints.deleteBoard.initiate(BOARD_ID));

    expect('error' in result && result.error).toEqual({
      status: 404,
      data: { error: 'Board not found' },
    });
  });
});
