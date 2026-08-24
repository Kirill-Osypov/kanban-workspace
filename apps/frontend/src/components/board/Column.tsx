'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { clsx } from 'clsx';
import { Button } from '@/components/ui/Button';
import { PlusIcon } from '@/components/ui/icons';
import type { Card, CardStatus } from '@/types/board';
import { CardItem } from './CardItem';
import styles from './Column.module.scss';

export interface ColumnProps {
  status: CardStatus;
  title: string;
  cards: Card[];
  onAddCard: (status: CardStatus) => void;
  onEditCard: (card: Card) => void;
  onDeleteCard: (card: Card) => void;
}

export function Column({ status, title, cards, onAddCard, onEditCard, onDeleteCard }: ColumnProps) {
  // The column itself is a drop target so that empty columns still accept cards.
  const { setNodeRef, isOver } = useDroppable({ id: status, data: { type: 'column', status } });

  const cardIds = cards.map((card) => card._id);

  return (
    <section className={styles.column} aria-labelledby={`column-${status}`}>
      <header className={styles.column__header}>
        <h2 className={styles.column__title} id={`column-${status}`}>
          {title}
        </h2>
        <span className={styles.column__count} data-testid={`column-count-${status}`}>
          {cards.length}
        </span>
      </header>

      <div
        ref={setNodeRef}
        className={clsx(styles.column__body, { [styles['column__body--over']]: isOver })}
        data-testid={`column-${status}`}
      >
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {cards.map((card) => (
            <CardItem key={card._id} card={card} onEdit={onEditCard} onDelete={onDeleteCard} />
          ))}
        </SortableContext>

        {cards.length === 0 ? (
          <p className={styles.column__empty} data-testid={`column-empty-${status}`}>
            No cards yet
          </p>
        ) : null}

        <Button
          className={styles.column__add}
          variant="ghost"
          fullWidth
          onClick={() => onAddCard(status)}
          aria-label={`Add a card to ${title}`}
          data-testid={`add-card-${status}`}
        >
          <PlusIcon />
          Add card
        </Button>
      </div>
    </section>
  );
}
