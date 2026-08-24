'use client';

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { notFound } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { COLUMNS, groupCardsByStatus, isCardStatus } from '@/lib/columns';
import { getApiErrorMessage, isNotFoundError } from '@/store/api/baseApi';
import { useGetBoardQuery } from '@/store/api/boardsApi';
import { useDeleteCardMutation, useMoveCardMutation } from '@/store/api/cardsApi';
import type { Card, CardStatus } from '@/types/board';
import { BoardHeader } from './BoardHeader';
import { BoardSkeleton } from './BoardSkeleton';
import { CardDialog, type CardDialogTarget } from './CardDialog';
import { CardPreview } from './CardItem';
import { Column } from './Column';
import styles from './BoardView.module.scss';

export interface BoardViewProps {
  boardId: string;
}

export function BoardView({ boardId }: BoardViewProps) {
  const { data: board, isLoading, error } = useGetBoardQuery(boardId);
  const [moveCard, moveState] = useMoveCardMutation();
  const [deleteCard, deleteState] = useDeleteCardMutation();

  const [dialogTarget, setDialogTarget] = useState<CardDialogTarget | null>(null);
  const [cardToDelete, setCardToDelete] = useState<Card | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const sensors = useSensors(
    // A small threshold keeps a click on the drag handle from starting a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const cards = useMemo(() => board?.cards ?? [], [board?.cards]);
  const columns = useMemo(() => groupCardsByStatus(cards), [cards]);
  const draggedCard = draggedId ? cards.find((card) => card._id === draggedId) : undefined;

  if (isNotFoundError(error)) {
    notFound();
  }

  if (isLoading) {
    return <BoardSkeleton />;
  }

  if (!board) {
    return (
      <main className={styles.board}>
        <ErrorMessage message={getApiErrorMessage(error) ?? 'The board could not be loaded.'} />
      </main>
    );
  }

  const handleDragStart = (event: DragStartEvent) => {
    setDraggedId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setDraggedId(null);

    if (!over) {
      return;
    }

    const activeId = String(active.id);
    const activeCard = cards.find((card) => card._id === activeId);
    if (!activeCard) {
      return;
    }

    const target = resolveDropTarget(over.id, columns, activeCard);
    if (!target) {
      return;
    }

    const isSamePosition = target.status === activeCard.status && target.order === activeCard.order;
    if (isSamePosition) {
      return;
    }

    void moveCard({ id: activeId, boardId, status: target.status, order: target.order });
  };

  const confirmDeleteCard = async () => {
    if (!cardToDelete) {
      return;
    }

    try {
      await deleteCard({ id: cardToDelete._id, boardId }).unwrap();
      setCardToDelete(null);
    } catch {
      // Surfaced inside the confirmation dialog.
    }
  };

  return (
    <main className={styles.board}>
      <BoardHeader boardId={board._id} title={board.title} />

      <ErrorMessage message={getApiErrorMessage(moveState.error)} />

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setDraggedId(null)}
      >
        <div className={styles.board__columns}>
          {COLUMNS.map((column) => (
            <Column
              key={column.status}
              status={column.status}
              title={column.title}
              cards={columns[column.status]}
              onAddCard={(status) => setDialogTarget({ mode: 'create', status })}
              onEditCard={(card) => setDialogTarget({ mode: 'edit', card })}
              onDeleteCard={setCardToDelete}
            />
          ))}
        </div>

        <DragOverlay>{draggedCard ? <CardPreview card={draggedCard} /> : null}</DragOverlay>
      </DndContext>

      <CardDialog boardId={boardId} target={dialogTarget} onClose={() => setDialogTarget(null)} />

      <ConfirmDialog
        open={cardToDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCardToDelete(null);
          }
        }}
        title="Delete this card?"
        description={
          cardToDelete ? `"${cardToDelete.title}" will be removed for good.` : 'Removing the card.'
        }
        confirmLabel="Delete card"
        pending={deleteState.isLoading}
        error={getApiErrorMessage(deleteState.error)}
        onConfirm={confirmDeleteCard}
        testId="delete-card-dialog"
      />
    </main>
  );
}

interface DropTarget {
  status: CardStatus;
  order: number;
}

/**
 * Translates a dnd-kit drop target into the `{ status, order }` pair the API
 * expects. Dropping onto a column appends to it; dropping onto a card takes
 * that card's slot, which matches `arrayMove` semantics because the backend
 * also removes the card before re-inserting it.
 */
function resolveDropTarget(
  overId: string | number,
  columns: Record<CardStatus, Card[]>,
  activeCard: Card,
): DropTarget | null {
  const id = String(overId);

  if (isCardStatus(id)) {
    const length = columns[id].length;
    // Within the same column the card first leaves its slot, so the last free
    // index is one lower than the current column length.
    return { status: id, order: id === activeCard.status ? length - 1 : length };
  }

  const overCard = Object.values(columns)
    .flat()
    .find((card) => card._id === id);

  return overCard ? { status: overCard.status, order: overCard.order } : null;
}
