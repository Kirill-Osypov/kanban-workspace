import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { DndContextProps, DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { BoardView } from '@/components/board/BoardView';
import { createGate, mockError, mockJson, mockNoContent } from '../helpers/api';
import { TestErrorBoundary } from '../helpers/ErrorBoundary';
import { makeBoardWithCards, makeCard } from '../helpers/fixtures';
import { renderWithStore } from '../helpers/render';
import { NOT_FOUND_MESSAGE } from '../helpers/router';

const BOARD_ID = 'b'.repeat(24);

const dnd = vi.hoisted(() => ({
  onDragStart: undefined as DndContextProps['onDragStart'],
  onDragEnd: undefined as DndContextProps['onDragEnd'],
  onDragCancel: undefined as DndContextProps['onDragCancel'],
}));

vi.mock('@dnd-kit/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@dnd-kit/core')>();

  function MockDndContext({ children, onDragStart, onDragEnd, onDragCancel }: DndContextProps) {
    dnd.onDragStart = onDragStart;
    dnd.onDragEnd = onDragEnd;
    dnd.onDragCancel = onDragCancel;
    return <div data-testid="dnd-context">{children}</div>;
  }

  function MockDragOverlay({ children }: { children: ReactNode }) {
    return <div data-testid="drag-overlay">{children}</div>;
  }

  return {
    ...actual,
    DndContext: MockDndContext,
    DragOverlay: MockDragOverlay,
    useDroppable: () => ({ setNodeRef: () => {}, isOver: false }),
  };
});

vi.mock('@dnd-kit/sortable', () => ({
  useSortable: () => ({
    attributes: {},
    listeners: {},
    setNodeRef: () => {},
    setActivatorNodeRef: () => {},
    transform: null,
    transition: undefined,
    isDragging: false,
  }),
  SortableContext: ({ children }: { children: ReactNode }) => children,
  sortableKeyboardCoordinates: () => ({ x: 0, y: 0 }),
  verticalListSortingStrategy: {},
}));

function sampleBoard() {
  return makeBoardWithCards(
    [
      makeCard({ _id: 'card-a', title: 'Alpha', status: 'todo', order: 0 }),
      makeCard({ _id: 'card-b', title: 'Beta', status: 'todo', order: 1 }),
      makeCard({ _id: 'card-c', title: 'Gamma', status: 'todo', order: 2 }),
      makeCard({ _id: 'card-x', title: 'Done one', status: 'done', order: 0 }),
    ],
    { _id: BOARD_ID, title: 'Sprint 1' },
  );
}

async function renderBoard(board = sampleBoard(), extra?: Parameters<typeof mockJson>[3]) {
  mockJson('get', '/boards/:id', board, extra);
  const result = renderWithStore(<BoardView boardId={BOARD_ID} />, {
    wrapper: TestErrorBoundary,
  });
  await screen.findByTestId('board-title');
  return result;
}

function fireDragStart(id: string) {
  act(() => {
    dnd.onDragStart?.({ active: { id } } as DragStartEvent);
  });
}

function fireDragEnd(overId: string | number | null, activeId = 'card-a') {
  act(() => {
    dnd.onDragEnd?.({
      active: { id: activeId },
      over: overId === null ? null : { id: overId },
    } as DragEndEvent);
  });
}

describe('BoardView', () => {
  it('shows a skeleton while the board is loading', () => {
    const gate = createGate();
    mockJson('get', '/boards/:id', sampleBoard(), { gate });

    renderWithStore(<BoardView boardId={BOARD_ID} />);

    expect(screen.getByTestId('board-skeleton')).toBeInTheDocument();
    gate.open();
  });

  it('calls notFound when the API returns 404', async () => {
    mockError('get', '/boards/:id', 404, 'Board not found');

    renderWithStore(<BoardView boardId={BOARD_ID} />, { wrapper: TestErrorBoundary });

    expect(await screen.findByTestId('caught-error')).toHaveTextContent(NOT_FOUND_MESSAGE);
  });

  it('shows the API error when the board cannot be loaded', async () => {
    mockError('get', '/boards/:id', 500, 'Internal Server Error');

    renderWithStore(<BoardView boardId={BOARD_ID} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal Server Error');
  });

  it('renders columns, counts and the empty in-progress column', async () => {
    await renderBoard();

    expect(screen.getByRole('heading', { name: 'To Do' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'In Progress' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Done' })).toBeInTheDocument();
    expect(screen.getByTestId('column-count-todo')).toHaveTextContent('3');
    expect(screen.getByTestId('column-count-in-progress')).toHaveTextContent('0');
    expect(screen.getByTestId('column-empty-in-progress')).toBeInTheDocument();
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('Done one')).toBeInTheDocument();
  });

  it('opens the create dialog from a column and posts the card', async () => {
    const user = userEvent.setup();
    await renderBoard();
    const log = mockJson('post', '/cards', makeCard({ title: 'New' }), { status: 201 });

    await user.click(screen.getByTestId('add-card-todo'));
    expect(screen.getByRole('heading', { name: 'New card' })).toBeInTheDocument();

    await user.type(screen.getByTestId('card-title-input'), 'New');
    await user.click(screen.getByTestId('card-submit'));

    await waitFor(() => {
      expect(log.calls[0].body).toMatchObject({
        boardId: BOARD_ID,
        status: 'todo',
        title: 'New',
      });
    });
    expect(screen.queryByTestId('card-dialog')).not.toBeInTheDocument();
  });

  it('opens the edit dialog from a card', async () => {
    const user = userEvent.setup();
    await renderBoard();

    await user.click(screen.getAllByTestId('edit-card-button')[0]);

    expect(screen.getByRole('heading', { name: 'Edit card' })).toBeInTheDocument();
    expect(screen.getByTestId('card-title-input')).toHaveValue('Alpha');
  });

  it('deletes a card after confirmation', async () => {
    const user = userEvent.setup();
    await renderBoard();
    const log = mockNoContent('delete', '/cards/:id');

    await user.click(screen.getAllByTestId('delete-card-button')[0]);
    expect(screen.getByTestId('delete-card-dialog')).toHaveTextContent(
      '"Alpha" will be removed for good.',
    );

    await user.click(screen.getByTestId('confirm-button'));

    await waitFor(() => {
      expect(log.calls[0].params.id).toBe('card-a');
      expect(screen.queryByTestId('delete-card-dialog')).not.toBeInTheDocument();
    });
  });

  it('keeps the delete dialog open when the API rejects', async () => {
    const user = userEvent.setup();
    await renderBoard();
    mockError('delete', '/cards/:id', 404, 'Card not found');

    await user.click(screen.getAllByTestId('delete-card-button')[0]);
    await user.click(screen.getByTestId('confirm-button'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Card not found');
    expect(screen.getByTestId('delete-card-dialog')).toBeInTheDocument();
  });

  it('closes the delete dialog without sending a request', async () => {
    const user = userEvent.setup();
    await renderBoard();
    const log = mockNoContent('delete', '/cards/:id');

    await user.click(screen.getAllByTestId('delete-card-button')[0]);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByTestId('delete-card-dialog')).not.toBeInTheDocument();
    expect(log.calls).toHaveLength(0);
  });
});

describe('BoardView drag and drop', () => {
  it('shows a preview of the dragged card and clears it on cancel', async () => {
    await renderBoard();

    fireDragStart('card-a');
    expect(screen.getByTestId('drag-overlay')).toHaveTextContent('Alpha');

    act(() => {
      dnd.onDragCancel?.({} as Parameters<NonNullable<DndContextProps['onDragCancel']>>[0]);
    });
    expect(screen.getByTestId('drag-overlay')).toBeEmptyDOMElement();
  });

  it('does not preview an unknown card id', async () => {
    await renderBoard();

    fireDragStart('missing');
    expect(screen.getByTestId('drag-overlay')).toBeEmptyDOMElement();
  });

  it('does nothing when the card is dropped on empty space', async () => {
    await renderBoard();
    const log = mockJson('patch', '/cards/:id/move', makeCard({ _id: 'card-a' }));

    fireDragEnd(null);

    expect(log.calls).toHaveLength(0);
  });

  it('does nothing when the dragged id is not on the board', async () => {
    await renderBoard();
    const log = mockJson('patch', '/cards/:id/move', makeCard());

    fireDragEnd('done', 'ghost');

    expect(log.calls).toHaveLength(0);
  });

  it('does nothing when the drop target is neither a column nor a card', async () => {
    await renderBoard();
    const log = mockJson('patch', '/cards/:id/move', makeCard({ _id: 'card-a' }));

    fireDragEnd('unknown-target');

    expect(log.calls).toHaveLength(0);
  });

  it('skips a no-op drop onto the same slot', async () => {
    await renderBoard();
    const log = mockJson('patch', '/cards/:id/move', makeCard({ _id: 'card-c' }));

    // Gamma is already last in To Do; dropping on the column appends to the
    // same index the card already occupies.
    fireDragEnd('todo', 'card-c');

    expect(log.calls).toHaveLength(0);
  });

  it('moves a card onto another card', async () => {
    await renderBoard();
    const log = mockJson('patch', '/cards/:id/move', makeCard({ _id: 'card-a' }));

    fireDragEnd('card-x', 'card-a');

    await waitFor(() => {
      expect(log.calls[0].body).toEqual({ status: 'done', order: 0 });
    });
  });

  it('appends when dropped on a different column', async () => {
    await renderBoard();
    const log = mockJson('patch', '/cards/:id/move', makeCard({ _id: 'card-a' }));

    fireDragEnd('in-progress', 'card-a');

    await waitFor(() => {
      expect(log.calls[0].body).toEqual({ status: 'in-progress', order: 0 });
    });
  });

  it('appends to the same column one index below the current length', async () => {
    await renderBoard();
    const log = mockJson('patch', '/cards/:id/move', makeCard({ _id: 'card-a' }));

    fireDragEnd('todo', 'card-a');

    await waitFor(() => {
      expect(log.calls[0].body).toEqual({ status: 'todo', order: 2 });
    });
  });

  it('surfaces a failed move above the board', async () => {
    await renderBoard();
    mockError('patch', '/cards/:id/move', 400, 'order must be an integer');

    fireDragEnd('done', 'card-a');

    expect(await screen.findByRole('alert')).toHaveTextContent('order must be an integer');
  });
});
