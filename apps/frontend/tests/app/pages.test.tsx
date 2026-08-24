import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import HomePage from '@/app/page';
import BoardError from '@/app/board/[id]/error';
import BoardLoading from '@/app/board/[id]/loading';
import BoardNotFound from '@/app/board/[id]/not-found';
import BoardPage from '@/app/board/[id]/page';
import { mockJson } from '../helpers/api';
import { makeBoard, makeBoardWithCards } from '../helpers/fixtures';
import { renderWithStore } from '../helpers/render';
import { NOT_FOUND_MESSAGE } from '../helpers/router';

const BOARD_ID = 'b'.repeat(24);

describe('HomePage', () => {
  it('renders the load form, create button and recent boards', async () => {
    mockJson('get', '/boards', [makeBoard({ title: 'Alpha' })]);

    renderWithStore(<HomePage />);

    expect(screen.getByRole('heading', { name: 'Kanban Workspace' })).toBeInTheDocument();
    expect(screen.getByTestId('load-board-form')).toBeInTheDocument();
    expect(screen.getByTestId('create-board-button')).toBeInTheDocument();
    expect(await screen.findByText('Alpha')).toBeInTheDocument();
  });
});

describe('BoardPage', () => {
  it('rejects a malformed id without fetching', async () => {
    await expect(
      BoardPage({ params: Promise.resolve({ id: 'not-an-id' }) } as PageProps<'/board/[id]'>),
    ).rejects.toThrow(NOT_FOUND_MESSAGE);
  });

  it('renders the board view for a valid id', async () => {
    mockJson('get', '/boards/:id', makeBoardWithCards([], { _id: BOARD_ID, title: 'Sprint 1' }));

    const ui = await BoardPage({
      params: Promise.resolve({ id: BOARD_ID }),
    } as PageProps<'/board/[id]'>);

    renderWithStore(ui);

    expect(await screen.findByTestId('board-title')).toHaveTextContent('Sprint 1');
  });
});

describe('board route states', () => {
  it('renders the skeleton from loading.tsx', () => {
    renderWithStore(<BoardLoading />);

    expect(screen.getByTestId('board-skeleton')).toBeInTheDocument();
  });

  it('explains that the board is missing', () => {
    renderWithStore(<BoardNotFound />);

    expect(screen.getByTestId('board-not-found')).toHaveTextContent('Board not found');
    expect(screen.getByRole('link', { name: 'Back to boards' })).toHaveAttribute('href', '/');
  });

  it('lets the user retry after an error', async () => {
    const user = userEvent.setup();
    const reset = vi.fn();

    renderWithStore(<BoardError reset={reset} />);

    expect(screen.getByTestId('board-error')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(reset).toHaveBeenCalledOnce();
    expect(screen.getByRole('link', { name: 'Back to boards' })).toHaveAttribute('href', '/');
  });
});
