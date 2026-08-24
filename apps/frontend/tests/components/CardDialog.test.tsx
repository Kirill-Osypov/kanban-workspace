import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CardDialog } from '@/components/board/CardDialog';
import { createGate, mockError, mockJson } from '../helpers/api';
import { makeCard } from '../helpers/fixtures';
import { renderWithStore } from '../helpers/render';

const BOARD_ID = 'b'.repeat(24);
const CARD_ID = 'c'.repeat(24);

describe('CardDialog', () => {
  it('renders nothing while closed', () => {
    renderWithStore(<CardDialog boardId={BOARD_ID} target={null} onClose={vi.fn()} />);

    expect(screen.queryByTestId('card-dialog')).not.toBeInTheDocument();
  });

  it('creates a card in the chosen column', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const log = mockJson('post', '/cards', makeCard({ title: 'New task' }), { status: 201 });

    renderWithStore(
      <CardDialog
        boardId={BOARD_ID}
        target={{ mode: 'create', status: 'in-progress' }}
        onClose={onClose}
      />,
    );

    expect(screen.getByRole('heading', { name: 'New card' })).toBeInTheDocument();
    expect(screen.getByTestId('card-submit')).toHaveTextContent('Create');

    await user.type(screen.getByTestId('card-title-input'), 'New task');
    await user.type(screen.getByTestId('card-description-input'), 'Details');
    await user.click(screen.getByTestId('card-submit'));

    await waitFor(() => {
      expect(log.calls[0].body).toEqual({
        boardId: BOARD_ID,
        status: 'in-progress',
        title: 'New task',
        description: 'Details',
      });
      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  it('saves edits to an existing card', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const card = makeCard({
      _id: CARD_ID,
      title: 'Old',
      description: 'Before',
    });
    const log = mockJson('patch', '/cards/:id', { ...card, title: 'New' });

    renderWithStore(
      <CardDialog boardId={BOARD_ID} target={{ mode: 'edit', card }} onClose={onClose} />,
    );

    expect(screen.getByRole('heading', { name: 'Edit card' })).toBeInTheDocument();
    expect(screen.getByTestId('card-title-input')).toHaveValue('Old');
    expect(screen.getByTestId('card-description-input')).toHaveValue('Before');

    await user.clear(screen.getByTestId('card-title-input'));
    await user.type(screen.getByTestId('card-title-input'), 'New');
    await user.click(screen.getByTestId('card-submit'));

    await waitFor(() => {
      expect(log.calls[0].params.id).toBe(CARD_ID);
      expect(log.calls[0].body).toEqual({ title: 'New', description: 'Before' });
      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  it('blocks submit when the title is empty', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const log = mockJson('post', '/cards', makeCard(), { status: 201 });

    renderWithStore(
      <CardDialog
        boardId={BOARD_ID}
        target={{ mode: 'create', status: 'todo' }}
        onClose={onClose}
      />,
    );

    await user.click(screen.getByTestId('card-submit'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Title is required');
    expect(log.calls).toHaveLength(0);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps the dialog open when the API rejects the save', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    mockError('post', '/cards', 400, 'Title is required');

    renderWithStore(
      <CardDialog
        boardId={BOARD_ID}
        target={{ mode: 'create', status: 'todo' }}
        onClose={onClose}
      />,
    );

    await user.type(screen.getByTestId('card-title-input'), 'Task');
    await user.click(screen.getByTestId('card-submit'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Title is required');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('shows a pending label while creating', async () => {
    const user = userEvent.setup();
    const gate = createGate();
    mockJson('post', '/cards', makeCard(), { status: 201, gate });

    renderWithStore(
      <CardDialog
        boardId={BOARD_ID}
        target={{ mode: 'create', status: 'todo' }}
        onClose={vi.fn()}
      />,
    );

    await user.type(screen.getByTestId('card-title-input'), 'Task');
    await user.click(screen.getByTestId('card-submit'));

    expect(await screen.findByTestId('card-submit')).toHaveTextContent('Saving…');
    expect(screen.getByTestId('card-submit')).toBeDisabled();

    gate.open();
  });

  it('calls onClose from Cancel', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    renderWithStore(
      <CardDialog
        boardId={BOARD_ID}
        target={{ mode: 'create', status: 'todo' }}
        onClose={onClose}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('calls onClose when the dialog is dismissed with Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    renderWithStore(
      <CardDialog
        boardId={BOARD_ID}
        target={{ mode: 'create', status: 'todo' }}
        onClose={onClose}
      />,
    );

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalled();
  });
});
