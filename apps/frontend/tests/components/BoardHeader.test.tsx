import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BoardHeader } from '@/components/board/BoardHeader';
import { mockError, mockJson, mockNoContent } from '../helpers/api';
import { makeBoardWithCards } from '../helpers/fixtures';
import { renderWithStore } from '../helpers/render';
import { routerMock } from '../helpers/router';
import { makeStore } from '@/store';
import { boardsApi } from '@/store/api/boardsApi';

const BOARD_ID = 'b'.repeat(24);

async function renderHeader(title = 'Sprint 1') {
  const store = makeStore();
  mockJson('get', '/boards/:id', makeBoardWithCards([], { _id: BOARD_ID, title }));
  await store.dispatch(boardsApi.endpoints.getBoard.initiate(BOARD_ID));
  return renderWithStore(<BoardHeader boardId={BOARD_ID} title={title} />, { store });
}

describe('BoardHeader', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders the title, id and a link back home', async () => {
    await renderHeader();

    expect(screen.getByTestId('board-title')).toHaveTextContent('Sprint 1');
    expect(screen.getByTestId('board-id')).toHaveTextContent(BOARD_ID);
    expect(screen.getByRole('link', { name: '← All boards' })).toHaveAttribute('href', '/');
  });

  it('copies the board id and briefly shows Copied', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });

    const deferred: Array<() => void> = [];
    const nativeSetTimeout = window.setTimeout.bind(window);
    vi.spyOn(window, 'setTimeout').mockImplementation(((
      handler: TimerHandler,
      delay?: number,
      ...args: unknown[]
    ) => {
      if (delay === 2000 && typeof handler === 'function') {
        deferred.push(() => handler(...args));
        return 0;
      }
      return nativeSetTimeout(handler, delay, ...args);
    }) as typeof setTimeout);

    await renderHeader();
    await user.click(screen.getByTestId('copy-board-id-button'));

    expect(writeText).toHaveBeenCalledWith(BOARD_ID);
    expect(screen.getByTestId('copy-board-id-button')).toHaveTextContent('Copied');

    act(() => {
      deferred.forEach((run) => run());
    });

    expect(screen.getByTestId('copy-board-id-button')).toHaveTextContent('Copy ID');
  });

  it('leaves the label alone when the clipboard is denied', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('navigator', {
      ...navigator,
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });

    await renderHeader();
    await user.click(screen.getByTestId('copy-board-id-button'));

    await waitFor(() => {
      expect(screen.getByTestId('copy-board-id-button')).toHaveTextContent('Copy ID');
    });
  });

  it('deletes the board and returns home', async () => {
    const user = userEvent.setup();
    await renderHeader();
    const log = mockNoContent('delete', '/boards/:id');

    await user.click(screen.getByTestId('delete-board-button'));
    expect(screen.getByTestId('delete-board-dialog')).toBeInTheDocument();

    await user.click(screen.getByTestId('confirm-button'));

    await waitFor(() => {
      expect(log.calls[0].params.id).toBe(BOARD_ID);
      expect(routerMock.push).toHaveBeenCalledWith('/');
    });
  });

  it('keeps the dialog open when deletion fails', async () => {
    const user = userEvent.setup();
    await renderHeader();
    mockError('delete', '/boards/:id', 404, 'Board not found');

    await user.click(screen.getByTestId('delete-board-button'));
    await user.click(screen.getByTestId('confirm-button'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Board not found');
    expect(screen.getByTestId('delete-board-dialog')).toBeInTheDocument();
    expect(routerMock.push).not.toHaveBeenCalled();
  });

  it('closes the confirm dialog without deleting', async () => {
    const user = userEvent.setup();
    await renderHeader();
    const log = mockNoContent('delete', '/boards/:id');

    await user.click(screen.getByTestId('delete-board-button'));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByTestId('delete-board-dialog')).not.toBeInTheDocument();
    expect(log.calls).toHaveLength(0);
  });
});
