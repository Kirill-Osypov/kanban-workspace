import { z } from 'zod';

// Mirrors apps/backend/src/validation/limits.ts so the client rejects the same
// input the API would reject.
export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_MAX_LENGTH = 2000;

export const boardIdSchema = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, 'A board ID is 24 hexadecimal characters');

export const titleSchema = z
  .string()
  .trim()
  .min(1, 'Title is required')
  .max(TITLE_MAX_LENGTH, `Title must be at most ${TITLE_MAX_LENGTH} characters`);

export const descriptionSchema = z
  .string()
  .trim()
  .max(DESCRIPTION_MAX_LENGTH, `Description must be at most ${DESCRIPTION_MAX_LENGTH} characters`);

export const loadBoardSchema = z.object({ boardId: boardIdSchema });
export type LoadBoardValues = z.infer<typeof loadBoardSchema>;

export const boardTitleSchema = z.object({ title: titleSchema });
export type BoardTitleValues = z.infer<typeof boardTitleSchema>;

export const cardSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
});
export type CardValues = z.infer<typeof cardSchema>;
