import type { Board, BoardWithCards, Card, CardStatus } from '@/types/board';

let sequence = 0;

export function resetFixtures(): void {
  sequence = 0;
}

/** Deterministic 24-character hex id, matching what MongoDB hands back. */
export function objectId(seed?: number): string {
  const value = seed ?? ++sequence;
  return value.toString(16).padStart(24, '0');
}

const TIMESTAMP = '2026-01-15T10:30:00.000Z';

export function makeCard(overrides: Partial<Card> = {}): Card {
  return {
    _id: objectId(),
    title: 'Card',
    description: '',
    boardId: objectId(1),
    status: 'todo',
    order: 0,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...overrides,
  };
}

export function makeBoard(overrides: Partial<Board> = {}): Board {
  return {
    _id: objectId(),
    title: 'Board',
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...overrides,
  };
}

export function makeBoardWithCards(
  cards: Card[] = [],
  overrides: Partial<Board> = {},
): BoardWithCards {
  return { ...makeBoard(overrides), cards };
}

/**
 * Builds a compactly ordered column, mirroring the `order` invariant the
 * backend maintains (0..n-1 with no gaps).
 */
export function makeColumn(status: CardStatus, titles: string[]): Card[] {
  return titles.map((title, index) => makeCard({ title, status, order: index }));
}
