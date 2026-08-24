import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { BoardTitleForm } from '@/components/board/BoardTitleForm';
import { createGate, mockError, mockJson } from '../helpers/api';
import { makeBoard, makeBoardWithCards } from '../helpers/fixtures';
import { renderWithStore } from '../helpers/render';
import { makeStore } from '@/store';
import { boardsApi } from '@/store/api/boardsApi';

const BOARD_ID = 'b'.repeat(24);

async function renderForm(title = 'Sprint 1') {
  const store = makeStore();
  mockJson('get', '/boards/:id', makeBoardWithCards([], { _id: BOARD_ID, title }));
  await store.dispatch(boardsApi.endpoints.getBoard.initiate(BOARD_ID));
  return renderWithStore(<BoardTitleForm boardId={BOARD_ID} title={title} />, { store });
}

describe('BoardTitleForm', () => {
  it('shows the current title until Rename is pressed', async () => {
    await renderForm();

    expect(screen.getByTestId('board-title')).toHaveTextContent('Sprint 1');
    expect(screen.queryByTestId('board-title-form')).not.toBeInTheDocument();
  });

  it('renames the board and leaves edit mode', async () => {
    const user = userEvent.setup();
    await renderForm();
    const log = mockJson('patch', '/boards/:id', makeBoard({ _id: BOARD_ID, title: 'Sprint 2' }));

    await user.click(screen.getByTestId('rename-board-button'));
    const input = screen.getByTestId('board-title-input');
    await user.clear(input);
    await user.type(input, 'Sprint 2');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(log.calls[0].body).toEqual({ title: 'Sprint 2' });
      expect(screen.getByTestId('board-title')).toHaveTextContent('Sprint 1');
    });
    expect(screen.queryByTestId('board-title-form')).not.toBeInTheDocument();
  });

  it('does not call the API when the title is unchanged', async () => {
    const user = userEvent.setup();
    await renderForm();
    const log = mockJson('patch', '/boards/:id', makeBoard({ _id: BOARD_ID }));

    await user.click(screen.getByTestId('rename-board-button'));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(log.calls).toHaveLength(0);
    expect(screen.queryByTestId('board-title-form')).not.toBeInTheDocument();
  });

  it('cancels on Escape and restores the original title', async () => {
    const user = userEvent.setup();
    await renderForm();

    await user.click(screen.getByTestId('rename-board-button'));
    await user.type(screen.getByTestId('board-title-input'), ' extra');
    await user.keyboard('{Escape}');

    expect(screen.queryByTestId('board-title-form')).not.toBeInTheDocument();
    expect(screen.getByTestId('board-title')).toHaveTextContent('Sprint 1');
  });

  it('cancels from the Cancel button', async () => {
    const user = userEvent.setup();
    await renderForm();

    await user.click(screen.getByTestId('rename-board-button'));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByTestId('board-title-form')).not.toBeInTheDocument();
  });

  it('shows a validation error for an empty title', async () => {
    const user = userEvent.setup();
    await renderForm();

    await user.click(screen.getByTestId('rename-board-button'));
    await user.clear(screen.getByTestId('board-title-input'));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Title is required');
  });

  it('keeps editing and shows the API error', async () => {
    const user = userEvent.setup();
    await renderForm();
    mockError('patch', '/boards/:id', 400, 'Title is required');

    await user.click(screen.getByTestId('rename-board-button'));
    const input = screen.getByTestId('board-title-input');
    await user.clear(input);
    await user.type(input, 'Nope');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Title is required');
    expect(screen.getByTestId('board-title-form')).toBeInTheDocument();
  });

  it('shows a pending label while saving', async () => {
    const user = userEvent.setup();
    await renderForm();
    const gate = createGate();
    mockJson('patch', '/boards/:id', makeBoard({ _id: BOARD_ID, title: 'Later' }), {
      gate,
    });

    await user.click(screen.getByTestId('rename-board-button'));
    const input = screen.getByTestId('board-title-input');
    await user.clear(input);
    await user.type(input, 'Later');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('button', { name: 'Saving…' })).toBeDisabled();

    gate.open();
    await waitFor(() => {
      expect(screen.queryByTestId('board-title-form')).not.toBeInTheDocument();
    });
  });
});
