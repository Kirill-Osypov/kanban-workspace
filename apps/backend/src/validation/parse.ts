import type { z } from 'zod';
import { HttpError } from '../middleware/errorHandler.js';

export function parseOrThrow<T>(schema: z.ZodType<T>, data: unknown): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const path = first?.path.length ? `${first.path.join('.')}: ` : '';
    throw new HttpError(400, `${path}${first?.message ?? 'Invalid input'}`);
  }
  return parsed.data;
}
