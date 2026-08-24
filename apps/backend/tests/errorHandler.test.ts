import express, { type Express } from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpError, errorHandler } from '../src/middleware/errorHandler.js';
import type { ErrorResponse } from './helpers/api.js';

/**
 * Mongoose CastError and ValidationError are unreachable over HTTP because zod
 * rejects malformed input first. So the error mapping is verified on a minimal
 * app where the relevant exception is thrown directly.
 */
const appThrowing = (error: unknown): Express => {
  const app = express();
  app.get('/boom', () => {
    throw error;
  });
  app.use(errorHandler);
  return app;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('errorHandler', () => {
  it('uses the status and message from HttpError', async () => {
    const response = await request(appThrowing(new HttpError(409, 'Conflict'))).get('/boom');

    expect(response.status).toBe(409);
    expect(response.body as ErrorResponse).toEqual({ error: 'Conflict' });
  });

  it('maps a Mongoose CastError to 400', async () => {
    const castError = new mongoose.Error.CastError('ObjectId', 'abc', 'id');

    const response = await request(appThrowing(castError)).get('/boom');

    expect(response.status).toBe(400);
    expect(response.body as ErrorResponse).toEqual({ error: 'Invalid id' });
  });

  it('maps a ValidationError to 400 with the first message', async () => {
    const validationError = new mongoose.Error.ValidationError();
    validationError.addError(
      'title',
      new mongoose.Error.ValidatorError({ message: 'Title is required', path: 'title' }),
    );

    const response = await request(appThrowing(validationError)).get('/boom');

    expect(response.status).toBe(400);
    expect(response.body as ErrorResponse).toEqual({ error: 'Title is required' });
  });

  it('falls back to a generic message when ValidationError has no details', async () => {
    const response = await request(appThrowing(new mongoose.Error.ValidationError())).get('/boom');

    expect(response.status).toBe(400);
    expect(response.body as ErrorResponse).toEqual({ error: 'Validation error' });
  });

  it('logs and responds with 500 on an unknown error', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const unexpected = new Error('Something broke');

    const response = await request(appThrowing(unexpected)).get('/boom');

    expect(response.status).toBe(500);
    expect(response.body as ErrorResponse).toEqual({ error: 'Internal server error' });
    expect(logged).toHaveBeenCalledWith(unexpected);
  });

  it('responds with 500 on a thrown value that is not an error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const response = await request(appThrowing('a string instead of an error')).get('/boom');

    expect(response.status).toBe(500);
    expect(response.body as ErrorResponse).toEqual({ error: 'Internal server error' });
  });
});
