import { describe, expect, it } from 'vitest';
import {
  CARD_STATUSES,
  COLUMNS,
  applyCardMove,
  applyCardRemoval,
  groupCardsByStatus,
  isCardStatus,
} from '@/lib/columns';
import type { Card, CardStatus } from '@/types/board';
import { makeCard, makeColumn } from '../helpers/fixtures';

/** Compact view of a column: titles in render order. */
function titles(cards: Card[], status: CardStatus): string[] {
  return groupCardsByStatus(cards)[status].map((card) => card.title);
}

/** Asserts the backend invariant: every column numbered 0..n-1 with no gaps. */
function expectCompactOrder(cards: Card[]): void {
  const grouped = groupCardsByStatus(cards);
  for (const status of CARD_STATUSES) {
    expect(grouped[status].map((card) => card.order)).toEqual(
      grouped[status].map((_card, index) => index),
    );
  }
}

describe('COLUMNS', () => {
  it('describes the three statuses the backend accepts', () => {
    expect(COLUMNS.map((column) => column.status)).toEqual(['todo', 'in-progress', 'done']);
  });

  it('derives CARD_STATUSES from the column definitions', () => {
    expect(CARD_STATUSES).toEqual(['todo', 'in-progress', 'done']);
  });
});

describe('isCardStatus', () => {
  it.each(['todo', 'in-progress', 'done'])('accepts %s', (value) => {
    expect(isCardStatus(value)).toBe(true);
  });

  it.each(['', 'TODO', 'in progress', 'archived', 'todo '])('rejects %o', (value) => {
    expect(isCardStatus(value)).toBe(false);
  });
});

describe('groupCardsByStatus', () => {
  it('returns an empty column for every status when there are no cards', () => {
    expect(groupCardsByStatus([])).toEqual({ todo: [], 'in-progress': [], done: [] });
  });

  it('splits cards into the column named by their status', () => {
    const cards = [
      makeCard({ title: 'a', status: 'todo' }),
      makeCard({ title: 'b', status: 'in-progress' }),
      makeCard({ title: 'c', status: 'done' }),
    ];

    const grouped = groupCardsByStatus(cards);

    expect(grouped.todo.map((card) => card.title)).toEqual(['a']);
    expect(grouped['in-progress'].map((card) => card.title)).toEqual(['b']);
    expect(grouped.done.map((card) => card.title)).toEqual(['c']);
  });

  it('sorts each column by order regardless of input order', () => {
    const cards = [
      makeCard({ title: 'third', status: 'todo', order: 2 }),
      makeCard({ title: 'first', status: 'todo', order: 0 }),
      makeCard({ title: 'second', status: 'todo', order: 1 }),
    ];

    expect(titles(cards, 'todo')).toEqual(['first', 'second', 'third']);
  });

  it('breaks order ties by _id so the render stays stable mid-update', () => {
    const cards = [
      makeCard({ _id: 'bbb', title: 'b', order: 0 }),
      makeCard({ _id: 'aaa', title: 'a', order: 0 }),
    ];

    expect(titles(cards, 'todo')).toEqual(['a', 'b']);
  });

  it('does not mutate the input array', () => {
    const cards = [makeCard({ title: 'second', order: 1 }), makeCard({ title: 'first', order: 0 })];
    const snapshot = cards.map((card) => card.title);

    groupCardsByStatus(cards);

    expect(cards.map((card) => card.title)).toEqual(snapshot);
  });
});

describe('applyCardMove within a column', () => {
  it('moves a card down to the requested index', () => {
    const cards = makeColumn('todo', ['a', 'b', 'c', 'd']);
    const target = cards[0];

    const result = applyCardMove(cards, target._id, 'todo', 2);

    expect(titles(result, 'todo')).toEqual(['b', 'c', 'a', 'd']);
    expectCompactOrder(result);
  });

  it('moves a card up to the requested index', () => {
    const cards = makeColumn('todo', ['a', 'b', 'c', 'd']);
    const target = cards[3];

    const result = applyCardMove(cards, target._id, 'todo', 1);

    expect(titles(result, 'todo')).toEqual(['a', 'd', 'b', 'c']);
    expectCompactOrder(result);
  });

  it('is a no-op when the card is already at the target index', () => {
    const cards = makeColumn('todo', ['a', 'b', 'c']);

    const result = applyCardMove(cards, cards[1]._id, 'todo', 1);

    expect(titles(result, 'todo')).toEqual(['a', 'b', 'c']);
  });

  it('clamps an order beyond the end to the last slot', () => {
    const cards = makeColumn('todo', ['a', 'b', 'c']);

    const result = applyCardMove(cards, cards[0]._id, 'todo', 99);

    expect(titles(result, 'todo')).toEqual(['b', 'c', 'a']);
    expectCompactOrder(result);
  });

  it('clamps a negative order to the first slot', () => {
    const cards = makeColumn('todo', ['a', 'b', 'c']);

    const result = applyCardMove(cards, cards[2]._id, 'todo', -5);

    expect(titles(result, 'todo')).toEqual(['c', 'a', 'b']);
    expectCompactOrder(result);
  });
});

describe('applyCardMove across columns', () => {
  it('inserts at the requested index and closes the gap left behind', () => {
    const cards = [...makeColumn('todo', ['a', 'b', 'c']), ...makeColumn('done', ['x', 'y'])];
    const moved = cards[1];

    const result = applyCardMove(cards, moved._id, 'done', 1);

    expect(titles(result, 'todo')).toEqual(['a', 'c']);
    expect(titles(result, 'done')).toEqual(['x', 'b', 'y']);
    expectCompactOrder(result);
  });

  it('changes the status of the moved card', () => {
    const cards = makeColumn('todo', ['a']);

    const result = applyCardMove(cards, cards[0]._id, 'in-progress', 0);

    expect(result[0].status).toBe('in-progress');
    expect(titles(result, 'todo')).toEqual([]);
    expect(titles(result, 'in-progress')).toEqual(['a']);
  });

  it('appends when the order equals the target column length', () => {
    const cards = [...makeColumn('todo', ['a']), ...makeColumn('done', ['x', 'y'])];

    const result = applyCardMove(cards, cards[0]._id, 'done', 2);

    expect(titles(result, 'done')).toEqual(['x', 'y', 'a']);
    expectCompactOrder(result);
  });

  it('clamps an out-of-range order into the target column', () => {
    const cards = [...makeColumn('todo', ['a']), ...makeColumn('done', ['x'])];

    const result = applyCardMove(cards, cards[0]._id, 'done', 42);

    expect(titles(result, 'done')).toEqual(['x', 'a']);
    expectCompactOrder(result);
  });

  it('moves into an empty column', () => {
    const cards = makeColumn('todo', ['a', 'b']);

    const result = applyCardMove(cards, cards[1]._id, 'done', 0);

    expect(titles(result, 'todo')).toEqual(['a']);
    expect(titles(result, 'done')).toEqual(['b']);
    expectCompactOrder(result);
  });
});

describe('applyCardMove edge cases', () => {
  it('returns an untouched copy when the card id is unknown', () => {
    const cards = makeColumn('todo', ['a', 'b']);

    const result = applyCardMove(cards, 'missing', 'done', 0);

    expect(result).toEqual(cards);
    expect(result).not.toBe(cards);
  });

  it('does not mutate the cards it was given', () => {
    const cards = makeColumn('todo', ['a', 'b', 'c']);
    const before = cards.map((card) => ({ ...card }));

    applyCardMove(cards, cards[0]._id, 'done', 0);

    expect(cards).toEqual(before);
  });

  it('reuses card objects whose order did not change', () => {
    const cards = makeColumn('todo', ['a', 'b', 'c']);

    const result = applyCardMove(cards, cards[2]._id, 'done', 0);

    // 'a' and 'b' keep their indices, so no new object is allocated for them.
    expect(result.find((card) => card.title === 'a')).toBe(cards[0]);
    expect(result.find((card) => card.title === 'b')).toBe(cards[1]);
  });

  it('renumbers a column that arrived with sparse order values', () => {
    const cards = [
      makeCard({ title: 'a', status: 'todo', order: 5 }),
      makeCard({ title: 'b', status: 'todo', order: 9 }),
    ];

    const result = applyCardMove(cards, cards[1]._id, 'todo', 0);

    expect(titles(result, 'todo')).toEqual(['b', 'a']);
    expectCompactOrder(result);
  });
});

describe('applyCardRemoval', () => {
  it('drops the card and compacts the rest of its column', () => {
    const cards = makeColumn('todo', ['a', 'b', 'c']);

    const result = applyCardRemoval(cards, cards[1]._id);

    expect(titles(result, 'todo')).toEqual(['a', 'c']);
    expectCompactOrder(result);
  });

  it('leaves other columns untouched', () => {
    const cards = [...makeColumn('todo', ['a', 'b']), ...makeColumn('done', ['x', 'y'])];

    const result = applyCardRemoval(cards, cards[0]._id);

    expect(titles(result, 'done')).toEqual(['x', 'y']);
  });

  it('returns the same set when the id is unknown', () => {
    const cards = makeColumn('todo', ['a', 'b']);

    const result = applyCardRemoval(cards, 'missing');

    expect(titles(result, 'todo')).toEqual(['a', 'b']);
  });

  it('handles removing the only card', () => {
    const cards = makeColumn('todo', ['only']);

    expect(applyCardRemoval(cards, cards[0]._id)).toEqual([]);
  });

  it('does not mutate the input', () => {
    const cards = makeColumn('todo', ['a', 'b']);
    const before = cards.map((card) => ({ ...card }));

    applyCardRemoval(cards, cards[0]._id);

    expect(cards).toEqual(before);
  });
});
