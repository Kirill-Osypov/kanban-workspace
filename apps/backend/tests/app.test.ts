import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from './helpers/api.js';
import type { ErrorResponse } from './helpers/api.js';

describe('app', () => {
  it('GET /health responds with an ok status', async () => {
    const response = await request(app).get('/health').expect(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('responds with 404 on an unknown route', async () => {
    const response = await request(app).get('/api/unknown').expect(404);
    expect(response.body as ErrorResponse).toEqual({ error: 'Not found' });
  });
});
