'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { clsx } from 'clsx';
import { Button } from '@/components/ui/Button';
import { EditIcon, GripIcon, TrashIcon } from '@/components/ui/icons';
import type { Card } from '@/types/board';
import styles from './CardItem.module.scss';

interface CardBodyProps {
  card: Card;
}

function CardBody({ card }: CardBodyProps) {
  return (
    <>
      <h3 className={styles.card__title}>{card.title}</h3>
      {card.description ? <p className={styles.card__description}>{card.description}</p> : null}
    </>
  );
}

export interface CardItemProps {
  card: Card;
  onEdit: (card: Card) => void;
  onDelete: (card: Card) => void;
}

export function CardItem({ card, onEdit, onDelete }: CardItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card._id, data: { type: 'card', status: card.status } });

  return (
    <article
      ref={setNodeRef}
      className={clsx(styles.card, { [styles['card--dragging']]: isDragging })}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      data-testid="card"
      data-card-id={card._id}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        className={styles.card__handle}
        aria-label={`Move card "${card.title}"`}
        data-testid="card-drag-handle"
        {...attributes}
        {...listeners}
      >
        <GripIcon />
      </button>

      <div className={styles.card__content}>
        <CardBody card={card} />
      </div>

      <div className={styles.card__actions}>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => onEdit(card)}
          aria-label={`Edit card "${card.title}"`}
          data-testid="edit-card-button"
        >
          <EditIcon />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => onDelete(card)}
          aria-label={`Delete card "${card.title}"`}
          data-testid="delete-card-button"
        >
          <TrashIcon />
        </Button>
      </div>
    </article>
  );
}

/** Static copy rendered inside the dnd-kit DragOverlay. */
export function CardPreview({ card }: CardBodyProps) {
  return (
    <article className={clsx(styles.card, styles['card--overlay'])}>
      <span className={styles.card__handle} aria-hidden>
        <GripIcon />
      </span>
      <div className={styles.card__content}>
        <CardBody card={card} />
      </div>
    </article>
  );
}
