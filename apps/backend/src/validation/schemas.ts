import { z } from 'zod';
import { CARD_STATUSES } from '../models/Card.js';
import { BOARDS_LIST_MAX_LIMIT, DESCRIPTION_MAX_LENGTH, TITLE_MAX_LENGTH } from './limits.js';

const titleSchema = z
  .string()
  .trim()
  .min(1, 'Title is required')
  .max(TITLE_MAX_LENGTH, `Title must be at most ${TITLE_MAX_LENGTH} characters`);

const descriptionSchema = z
  .string()
  .trim()
  .max(DESCRIPTION_MAX_LENGTH, `Description must be at most ${DESCRIPTION_MAX_LENGTH} characters`);

export const mongoIdSchema = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid id');

export const idParamSchema = z.object({
  id: mongoIdSchema,
});

export const listBoardsQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int('limit must be an integer')
    .min(1, 'limit must be at least 1')
    .max(BOARDS_LIST_MAX_LIMIT, `limit must be at most ${BOARDS_LIST_MAX_LIMIT}`)
    .optional(),
});

export const createBoardSchema = z.object({
  title: titleSchema,
});

export const updateBoardSchema = z.object({
  title: titleSchema,
});

export const listCardsQuerySchema = z.object({
  boardId: mongoIdSchema,
});

export const createCardSchema = z.object({
  title: titleSchema,
  description: descriptionSchema.optional().default(''),
  boardId: mongoIdSchema,
  status: z.enum(CARD_STATUSES).optional().default('todo'),
});

export const updateCardSchema = z
  .object({
    title: titleSchema.optional(),
    description: descriptionSchema.optional(),
  })
  .refine((value) => value.title !== undefined || value.description !== undefined, {
    message: 'At least one of title or description is required',
  });

export const moveCardSchema = z.object({
  status: z.enum(CARD_STATUSES),
  order: z.number().int().min(0, 'order must be a non-negative integer'),
});
