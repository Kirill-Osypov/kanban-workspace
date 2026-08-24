import type { RequestHandler } from 'express';
import { Board } from '../models/Board.js';
import { Card } from '../models/Card.js';
import { HttpError } from '../middleware/errorHandler.js';
import { parseOrThrow } from '../validation/parse.js';
import {
  createBoardSchema,
  idParamSchema,
  listBoardsQuerySchema,
  updateBoardSchema,
} from '../validation/schemas.js';

export const listBoards: RequestHandler = async (req, res) => {
  const { limit } = parseOrThrow(listBoardsQuerySchema, req.query);
  const query = Board.find().sort({ createdAt: -1, _id: -1 });
  if (limit !== undefined) {
    query.limit(limit);
  }

  const boards = await query.lean();
  res.json(boards);
};

export const getBoard: RequestHandler = async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const board = await Board.findById(id).lean();
  if (!board) {
    throw new HttpError(404, 'Board not found');
  }

  const cards = await Card.find({ boardId: board._id })
    .sort({ status: 1, order: 1, _id: 1 })
    .lean();
  res.json({ ...board, cards });
};

export const createBoard: RequestHandler = async (req, res) => {
  const { title } = parseOrThrow(createBoardSchema, req.body);
  const board = await Board.create({ title });
  res.status(201).json(board);
};

export const updateBoard: RequestHandler = async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const { title } = parseOrThrow(updateBoardSchema, req.body);

  const board = await Board.findByIdAndUpdate(
    id,
    { title },
    {
      returnDocument: 'after',
      runValidators: true,
    },
  ).lean();

  if (!board) {
    throw new HttpError(404, 'Board not found');
  }

  res.json(board);
};

export const deleteBoard: RequestHandler = async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);
  const board = await Board.findByIdAndDelete(id).lean();
  if (!board) {
    throw new HttpError(404, 'Board not found');
  }

  await Card.deleteMany({ boardId: board._id });
  res.status(204).send();
};
