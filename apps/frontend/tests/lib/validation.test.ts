import { describe, expect, it } from 'vitest';
import {
  DESCRIPTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  boardIdSchema,
  boardTitleSchema,
  cardSchema,
  loadBoardSchema,
} from '@/lib/validation';

const VALID_ID = 'a'.repeat(24);

describe('boardIdSchema', () => {
  it('accepts 24 lowercase hex characters', () => {
    expect(boardIdSchema.parse(VALID_ID)).toBe(VALID_ID);
  });

  it('accepts uppercase hex', () => {
    expect(boardIdSchema.parse('ABCDEF123456789012345678')).toBe('ABCDEF123456789012345678');
  });

  it('trims surrounding whitespace before validating', () => {
    expect(boardIdSchema.parse(`  ${VALID_ID}  `)).toBe(VALID_ID);
  });

  it.each([
    ['too short', 'a'.repeat(23)],
    ['too long', 'a'.repeat(25)],
    ['non-hex characters', 'z'.repeat(24)],
    ['empty', ''],
    ['inner whitespace', `${'a'.repeat(12)} ${'a'.repeat(11)}`],
  ])('rejects an id that is %s', (_name, value) => {
    expect(boardIdSchema.safeParse(value).success).toBe(false);
  });

  it('explains the expected format', () => {
    const result = boardIdSchema.safeParse('nope');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('A board ID is 24 hexadecimal characters');
    }
  });
});

describe('titleSchema through boardTitleSchema', () => {
  it('accepts a normal title', () => {
    expect(boardTitleSchema.parse({ title: 'Sprint 1' })).toEqual({ title: 'Sprint 1' });
  });

  it('trims the title', () => {
    expect(boardTitleSchema.parse({ title: '  Sprint 1  ' })).toEqual({ title: 'Sprint 1' });
  });

  it('accepts a title at the maximum length', () => {
    const title = 'a'.repeat(TITLE_MAX_LENGTH);
    expect(boardTitleSchema.parse({ title })).toEqual({ title });
  });

  it('rejects a title one character too long', () => {
    const result = boardTitleSchema.safeParse({ title: 'a'.repeat(TITLE_MAX_LENGTH + 1) });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe(
        `Title must be at most ${TITLE_MAX_LENGTH} characters`,
      );
    }
  });

  it.each([
    ['empty', ''],
    ['whitespace only', '   '],
  ])('rejects a title that is %s', (_name, title) => {
    const result = boardTitleSchema.safeParse({ title });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('Title is required');
    }
  });

  it('rejects a missing title', () => {
    expect(boardTitleSchema.safeParse({}).success).toBe(false);
  });
});

describe('cardSchema', () => {
  it('accepts a title with an empty description', () => {
    expect(cardSchema.parse({ title: 'Task', description: '' })).toEqual({
      title: 'Task',
      description: '',
    });
  });

  it('trims both fields', () => {
    expect(cardSchema.parse({ title: '  Task  ', description: '  Details  ' })).toEqual({
      title: 'Task',
      description: 'Details',
    });
  });

  it('accepts a description at the maximum length', () => {
    const description = 'a'.repeat(DESCRIPTION_MAX_LENGTH);
    expect(cardSchema.parse({ title: 'Task', description }).description).toBe(description);
  });

  it('rejects a description one character too long', () => {
    const result = cardSchema.safeParse({
      title: 'Task',
      description: 'a'.repeat(DESCRIPTION_MAX_LENGTH + 1),
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe(
        `Description must be at most ${DESCRIPTION_MAX_LENGTH} characters`,
      );
    }
  });

  it('requires a non-empty title', () => {
    expect(cardSchema.safeParse({ title: '', description: 'x' }).success).toBe(false);
  });

  it('requires the description key to be present', () => {
    expect(cardSchema.safeParse({ title: 'Task' }).success).toBe(false);
  });
});

describe('loadBoardSchema', () => {
  it('wraps boardIdSchema under the boardId key', () => {
    expect(loadBoardSchema.parse({ boardId: VALID_ID })).toEqual({ boardId: VALID_ID });
  });

  it('rejects a malformed id', () => {
    expect(loadBoardSchema.safeParse({ boardId: 'nope' }).success).toBe(false);
  });
});

describe('limits', () => {
  it('mirrors the backend limits', () => {
    expect(TITLE_MAX_LENGTH).toBe(120);
    expect(DESCRIPTION_MAX_LENGTH).toBe(2000);
  });
});
