import type { RequestHandler } from 'express';
import { Board } from '../models/Board.js';
import { Card } from '../models/Card.js';
import { HttpError } from '../middleware/errorHandler.js';
import { compactColumn, moveCard, nextOrder } from '../services/cardOrder.js';
import { parseOrThrow } from '../validation/parse.js';
import {
  createCardSchema,
  idParamSchema,
  listCardsQuerySchema,
  moveCardSchema,
  updateCardSchema,
} from '../validation/schemas.js';

const ensureBoardExists = async (boardId: string): Promise<void> => {
  const board = await Board.findById(boardId).select('_id').lean();
  if (!board) {
    throw new HttpError(404, 'Board not found');
  }
};

export const listCards: RequestHandler = async (req, res) => {
  const { boardId } = parseOrThrow(listCardsQuerySchema, req.query);
  await ensureBoardExists(boardId);
  const cards = await Card.find({ boardId }).sort({ status: 1, order: 1, _id: 1 }).lean();
  res.json(cards);
};

export const getCard: RequestHandler = async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const card = await Card.findById(id).lean();
  if (!card) {
    throw new HttpError(404, 'Card not found');
  }
  res.json(card);
};

export const createCard: RequestHandler = async (req, res) => {
  const { title, description, boardId, status } = parseOrThrow(createCardSchema, req.body);
  await ensureBoardExists(boardId);

  const order = await nextOrder(boardId, status);
  const card = await Card.create({
    title,
    description,
    boardId,
    status,
    order,
  });

  res.status(201).json(card);
};

export const updateCard: RequestHandler = async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const updates = parseOrThrow(updateCardSchema, req.body);

  const $set: { title?: string; description?: string } = {};
  if (updates.title !== undefined) {
    $set.title = updates.title;
  }
  if (updates.description !== undefined) {
    $set.description = updates.description;
  }

  const card = await Card.findByIdAndUpdate(
    id,
    { $set },
    {
      returnDocument: 'after',
      runValidators: true,
    },
  ).lean();

  if (!card) {
    throw new HttpError(404, 'Card not found');
  }

  res.json(card);
};

export const moveCardHandler: RequestHandler = async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const { status, order } = parseOrThrow(moveCardSchema, req.body);
  const card = await moveCard(id, status, order);
  res.json(card);
};

export const deleteCard: RequestHandler = async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const card = await Card.findByIdAndDelete(id).lean();
  if (!card) {
    throw new HttpError(404, 'Card not found');
  }

  await compactColumn(card.boardId, card.status);
  res.status(204).send();
};
