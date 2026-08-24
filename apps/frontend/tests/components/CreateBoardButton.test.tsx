import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CreateBoardButton } from '@/components/home/CreateBoardButton';
import { createGate, mockError, mockJson } from '../helpers/api';
import { makeBoard } from '../helpers/fixtures';
import { renderWithStore } from '../helpers/render';
import { routerMock } from '../helpers/router';

const BOARD_ID = 'c'.repeat(24);

describe('CreateBoardButton', () => {
  it('keeps the dialog closed until the button is pressed', () => {
    renderWithStore(<CreateBoardButton />);

    expect(screen.getByTestId('create-board-button')).toBeInTheDocument();
    expect(screen.queryByTestId('create-board-dialog')).not.toBeInTheDocument();
  });

  it('opens the dialog and creates a board, then navigates to it', async () => {
    const user = userEvent.setup();
    const created = makeBoard({ _id: BOARD_ID, title: 'Sprint 1' });
    const log = mockJson('post', '/boards', created, { status: 201 });

    renderWithStore(<CreateBoardButton />);

    await user.click(screen.getByTestId('create-board-button'));
    expect(screen.getByTestId('create-board-dialog')).toBeInTheDocument();

    await user.type(screen.getByTestId('new-board-title-input'), 'Sprint 1');
    await user.click(screen.getByTestId('create-board-submit'));

    await waitFor(() => {
      expect(log.calls[0].body).toEqual({ title: 'Sprint 1' });
      expect(routerMock.push).toHaveBeenCalledWith(`/board/${BOARD_ID}`);
    });
    expect(screen.queryByTestId('create-board-dialog')).not.toBeInTheDocument();
  });

  it('rejects an empty title without calling the API', async () => {
    const user = userEvent.setup();
    const log = mockJson('post', '/boards', makeBoard(), { status: 201 });

    renderWithStore(<CreateBoardButton />);

    await user.click(screen.getByTestId('create-board-button'));
    await user.click(screen.getByTestId('create-board-submit'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Title is required');
    expect(log.calls).toHaveLength(0);
    expect(routerMock.push).not.toHaveBeenCalled();
  });

  it('keeps the dialog open and shows the API error', async () => {
    const user = userEvent.setup();
    mockError('post', '/boards', 400, 'Title is required');

    renderWithStore(<CreateBoardButton />);

    await user.click(screen.getByTestId('create-board-button'));
    await user.type(screen.getByTestId('new-board-title-input'), 'Sprint 1');
    await user.click(screen.getByTestId('create-board-submit'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Title is required');
    expect(screen.getByTestId('create-board-dialog')).toBeInTheDocument();
    expect(routerMock.push).not.toHaveBeenCalled();
  });

  it('shows a pending label while the request is in flight', async () => {
    const user = userEvent.setup();
    const gate = createGate();
    mockJson('post', '/boards', makeBoard({ _id: BOARD_ID }), { status: 201, gate });

    renderWithStore(<CreateBoardButton />);

    await user.click(screen.getByTestId('create-board-button'));
    await user.type(screen.getByTestId('new-board-title-input'), 'Sprint 1');
    await user.click(screen.getByTestId('create-board-submit'));

    expect(await screen.findByTestId('create-board-submit')).toHaveTextContent('Creating…');
    expect(screen.getByTestId('create-board-submit')).toBeDisabled();

    gate.open();
    await waitFor(() => {
      expect(routerMock.push).toHaveBeenCalled();
    });
  });

  it('closes on Cancel and resets the form', async () => {
    const user = userEvent.setup();
    renderWithStore(<CreateBoardButton />);

    await user.click(screen.getByTestId('create-board-button'));
    await user.type(screen.getByTestId('new-board-title-input'), 'Draft');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByTestId('create-board-dialog')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('create-board-button'));
    expect(screen.getByTestId('new-board-title-input')).toHaveValue('');
  });
});
