import type { RequestHandler } from 'express';
import { Board } from '../models/Board.js';
import { Card } from '../models/Card.js';
import { HttpError } from '../middleware/errorHandler.js';

export const listBoards: RequestHandler = async (_req, res, next) => {
  try {
    const boards = await Board.find().sort({ createdAt: -1 }).lean();
    res.json(boards);
  } catch (error) {
    next(error);
  }
};

export const getBoard: RequestHandler = async (req, res, next) => {
  try {
    const board = await Board.findById(req.params.id).lean();
    if (!board) {
      throw new HttpError(404, 'Board not found');
    }
    res.json(board);
  } catch (error) {
    next(error);
  }
};

export const createBoard: RequestHandler = async (req, res, next) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    if (!title) {
      throw new HttpError(400, 'Title is required');
    }

    const board = await Board.create({ title });
    res.status(201).json(board);
  } catch (error) {
    next(error);
  }
};

export const updateBoard: RequestHandler = async (req, res, next) => {
  try {
    const updates: { title?: string; columns?: unknown } = {};

    if (typeof req.body.title === 'string') {
      const title = req.body.title.trim();
      if (!title) {
        throw new HttpError(400, 'Title cannot be empty');
      }
      updates.title = title;
    }

    if (Array.isArray(req.body.columns)) {
      updates.columns = req.body.columns;
    }

    const board = await Board.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).lean();

    if (!board) {
      throw new HttpError(404, 'Board not found');
    }

    res.json(board);
  } catch (error) {
    next(error);
  }
};

export const deleteBoard: RequestHandler = async (req, res, next) => {
  try {
    const board = await Board.findByIdAndDelete(req.params.id).lean();
    if (!board) {
      throw new HttpError(404, 'Board not found');
    }

    await Card.deleteMany({ boardId: board._id as typeof board._id });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
