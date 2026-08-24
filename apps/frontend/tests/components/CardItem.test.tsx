import { DndContext } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CardItem, CardPreview } from '@/components/board/CardItem';
import { makeCard } from '../helpers/fixtures';

function renderCard(card = makeCard({ title: 'Alpha', description: 'Details' })) {
  const onEdit = vi.fn();
  const onDelete = vi.fn();

  render(
    <DndContext>
      <SortableContext items={[card._id]} strategy={verticalListSortingStrategy}>
        <CardItem card={card} onEdit={onEdit} onDelete={onDelete} />
      </SortableContext>
    </DndContext>,
  );

  return { card, onEdit, onDelete };
}

describe('CardItem', () => {
  it('renders the title, description and a drag handle', () => {
    const { card } = renderCard();

    expect(screen.getByTestId('card')).toHaveAttribute('data-card-id', card._id);
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('Details')).toBeInTheDocument();
    expect(screen.getByTestId('card-drag-handle')).toHaveAccessibleName('Move card "Alpha"');
  });

  it('omits the description when it is empty', () => {
    renderCard(makeCard({ title: 'Alpha', description: '' }));

    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.queryByText('Details')).not.toBeInTheDocument();
  });

  it('notifies the parent when edit or delete is pressed', async () => {
    const user = userEvent.setup();
    const { card, onEdit, onDelete } = renderCard();

    await user.click(screen.getByTestId('edit-card-button'));
    await user.click(screen.getByTestId('delete-card-button'));

    expect(onEdit).toHaveBeenCalledWith(card);
    expect(onDelete).toHaveBeenCalledWith(card);
  });
});

describe('CardPreview', () => {
  it('renders a static copy of the card for the drag overlay', () => {
    render(<CardPreview card={makeCard({ title: 'Dragging', description: 'Body' })} />);

    expect(screen.getByText('Dragging')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
    expect(screen.queryByTestId('edit-card-button')).not.toBeInTheDocument();
  });
});
