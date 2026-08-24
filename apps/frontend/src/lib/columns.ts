import type { Card, CardStatus } from '@/types/board';

export interface ColumnDefinition {
  status: CardStatus;
  title: string;
}

export const COLUMNS: readonly ColumnDefinition[] = [
  { status: 'todo', title: 'To Do' },
  { status: 'in-progress', title: 'In Progress' },
  { status: 'done', title: 'Done' },
];

export const CARD_STATUSES: readonly CardStatus[] = COLUMNS.map((column) => column.status);

export function isCardStatus(value: string): value is CardStatus {
  return CARD_STATUSES.includes(value as CardStatus);
}

export type CardsByStatus = Record<CardStatus, Card[]>;

/**
 * Splits a flat card list into columns sorted by `order`. The backend keeps
 * `order` compact per column, but `_id` breaks ties so the render stays stable
 * while an optimistic update is in flight.
 */
export function groupCardsByStatus(cards: readonly Card[]): CardsByStatus {
  const grouped: CardsByStatus = { todo: [], 'in-progress': [], done: [] };

  for (const card of cards) {
    grouped[card.status].push(card);
  }

  for (const status of CARD_STATUSES) {
    grouped[status].sort((a, b) => a.order - b.order || a._id.localeCompare(b._id));
  }

  return grouped;
}

function renumber(grouped: CardsByStatus): Card[] {
  return CARD_STATUSES.flatMap((status) =>
    grouped[status].map((card, index) => (card.order === index ? card : { ...card, order: index })),
  );
}

/**
 * Mirrors the backend `moveCard` service: the card is pulled out of its column,
 * inserted at the clamped target index, and both affected columns are renumbered
 * to a compact `0..n-1` range. Keeping the two in sync is what lets the
 * optimistic update survive without a refetch flicker.
 */
export function applyCardMove(
  cards: readonly Card[],
  cardId: string,
  status: CardStatus,
  order: number,
): Card[] {
  const moved = cards.find((card) => card._id === cardId);
  if (!moved) {
    return [...cards];
  }

  const grouped = groupCardsByStatus(cards);
  grouped[moved.status] = grouped[moved.status].filter((card) => card._id !== cardId);

  const target = grouped[status];
  const index = Math.min(Math.max(order, 0), target.length);
  target.splice(index, 0, moved.status === status ? moved : { ...moved, status });

  return renumber(grouped);
}

/** Removes a card and closes the resulting gap in its column. */
export function applyCardRemoval(cards: readonly Card[], cardId: string): Card[] {
  const grouped = groupCardsByStatus(cards.filter((card) => card._id !== cardId));
  return renumber(grouped);
}
