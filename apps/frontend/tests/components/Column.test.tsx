import { DndContext } from '@dnd-kit/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Column } from '@/components/board/Column';
import { makeCard } from '../helpers/fixtures';

function renderColumn(props: Partial<React.ComponentProps<typeof Column>> = {}) {
  const onAddCard = vi.fn();
  const onEditCard = vi.fn();
  const onDeleteCard = vi.fn();

  render(
    <DndContext>
      <Column
        status="todo"
        title="To Do"
        cards={[]}
        onAddCard={onAddCard}
        onEditCard={onEditCard}
        onDeleteCard={onDeleteCard}
        {...props}
      />
    </DndContext>,
  );

  return { onAddCard, onEditCard, onDeleteCard };
}

describe('Column', () => {
  it('shows the title, a zero count and an empty state', () => {
    renderColumn();

    expect(screen.getByRole('heading', { name: 'To Do' })).toBeInTheDocument();
    expect(screen.getByTestId('column-count-todo')).toHaveTextContent('0');
    expect(screen.getByTestId('column-empty-todo')).toHaveTextContent('No cards yet');
  });

  it('renders cards and hides the empty state', () => {
    const cards = [
      makeCard({ _id: 'card-a', title: 'Alpha' }),
      makeCard({ _id: 'card-b', title: 'Beta' }),
    ];

    renderColumn({ cards });

    expect(screen.getByTestId('column-count-todo')).toHaveTextContent('2');
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('Beta')).toBeInTheDocument();
    expect(screen.queryByTestId('column-empty-todo')).not.toBeInTheDocument();
  });

  it('asks to add a card in this column', async () => {
    const user = userEvent.setup();
    const { onAddCard } = renderColumn();

    await user.click(screen.getByTestId('add-card-todo'));

    expect(onAddCard).toHaveBeenCalledWith('todo');
  });

  it('forwards edit and delete from a card', async () => {
    const user = userEvent.setup();
    const card = makeCard({ _id: 'card-a', title: 'Alpha' });
    const { onEditCard, onDeleteCard } = renderColumn({ cards: [card] });

    await user.click(screen.getByTestId('edit-card-button'));
    await user.click(screen.getByTestId('delete-card-button'));

    expect(onEditCard).toHaveBeenCalledWith(card);
    expect(onDeleteCard).toHaveBeenCalledWith(card);
  });
});
