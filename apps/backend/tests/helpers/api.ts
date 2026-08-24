import mongoose from 'mongoose';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../../src/app.js';
import type { CardStatus } from '../../src/models/Card.js';

export const app: Express = createApp();

export interface BoardResponse {
  _id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface CardResponse {
  _id: string;
  title: string;
  description: string;
  boardId: string;
  status: CardStatus;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface BoardWithCardsResponse extends BoardResponse {
  cards: CardResponse[];
}

export interface ErrorResponse {
  error: string;
}

export interface CardOverrides {
  title?: string;
  description?: string;
  status?: CardStatus;
}

/** A valid ObjectId guaranteed to be absent from the database — for 404 checks. */
export const missingId = (): string => new mongoose.Types.ObjectId().toString();

export async function createBoard(title = 'Board'): Promise<BoardResponse> {
  const response = await request(app).post('/api/boards').send({ title }).expect(201);
  return response.body as BoardResponse;
}

export async function createCard(
  boardId: string,
  overrides: CardOverrides = {},
): Promise<CardResponse> {
  const response = await request(app)
    .post('/api/cards')
    .send({ title: 'Card', boardId, ...overrides })
    .expect(201);
  return response.body as CardResponse;
}

/** Fills a column sequentially — creation order determines order 0..n-1. */
export async function seedColumn(
  boardId: string,
  status: CardStatus,
  titles: string[],
): Promise<CardResponse[]> {
  const cards: CardResponse[] = [];
  for (const title of titles) {
    cards.push(await createCard(boardId, { title, status }));
  }
  return cards;
}

export async function listCards(boardId: string): Promise<CardResponse[]> {
  const response = await request(app).get('/api/cards').query({ boardId }).expect(200);
  return response.body as CardResponse[];
}

/**
 * Column state as `['Title:order', ...]` so that a failing test shows both the
 * position and the actual order value of every card at once.
 */
export async function columnState(boardId: string, status: CardStatus): Promise<string[]> {
  const cards = await listCards(boardId);
  return cards
    .filter((card) => card.status === status)
    .sort((left, right) => left.order - right.order)
    .map((card) => `${card.title}:${card.order}`);
}
