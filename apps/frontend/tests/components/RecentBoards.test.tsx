import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RecentBoards } from '@/components/home/RecentBoards';
import { createGate, mockError, mockJson } from '../helpers/api';
import { makeBoard } from '../helpers/fixtures';
import { renderWithStore } from '../helpers/render';

describe('RecentBoards', () => {
  it('shows a loading placeholder while the list is in flight', () => {
    const gate = createGate();
    mockJson('get', '/boards', [], { gate });

    renderWithStore(<RecentBoards />);

    expect(screen.getByRole('heading', { name: 'Recent boards' })).toBeInTheDocument();
    expect(screen.queryByTestId('recent-boards-list')).not.toBeInTheDocument();
    expect(screen.queryByTestId('recent-boards-empty')).not.toBeInTheDocument();

    gate.open();
  });

  it('shows an empty state when there are no boards', async () => {
    mockJson('get', '/boards', []);

    renderWithStore(<RecentBoards />);

    expect(await screen.findByTestId('recent-boards-empty')).toHaveTextContent(
      'No boards yet. Create the first one to get started.',
    );
  });

  it('lists recent boards with their ids and formatted dates', async () => {
    const board = makeBoard({
      _id: 'a'.repeat(24),
      title: 'Sprint 1',
      createdAt: '2026-01-15T10:30:00.000Z',
    });
    const log = mockJson('get', '/boards', [board]);

    renderWithStore(<RecentBoards />);

    const link = await screen.findByTestId('recent-board-link');
    expect(link).toHaveAttribute('href', `/board/${board._id}`);
    expect(link).toHaveTextContent('Sprint 1');
    expect(link).toHaveTextContent(board._id);
    expect(link).toHaveTextContent('15 Jan 2026, 10:30');
    expect(log.calls[0].search.get('limit')).toBe('10');
  });

  it('surfaces an API error', async () => {
    mockError('get', '/boards', 500, 'Internal Server Error');

    renderWithStore(<RecentBoards />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal Server Error');
  });
});
