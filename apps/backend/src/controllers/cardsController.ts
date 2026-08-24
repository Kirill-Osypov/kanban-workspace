import type { RequestHandler } from 'express';
import { Types } from 'mongoose';
import { Board } from '../models/Board.js';
import { Card } from '../models/Card.js';
import { HttpError } from '../middleware/errorHandler.js';

const ensureBoardExists = async (boardId: string): Promise<void> => {
  if (!Types.ObjectId.isValid(boardId)) {
    throw new HttpError(400, 'Invalid board id');
  }

  const board = await Board.findById(boardId).select('_id').lean();
  if (!board) {
    throw new HttpError(404, 'Board not found');
  }
};

export const listCards: RequestHandler = async (req, res, next) => {
  try {
    const { boardId } = req.query;
    if (typeof boardId !== 'string' || !boardId) {
      throw new HttpError(400, 'Query parameter boardId is required');
    }

    await ensureBoardExists(boardId);
    const cards = await Card.find({ boardId }).sort({ order: 1 }).lean();
    res.json(cards);
  } catch (error) {
    next(error);
  }
};

export const getCard: RequestHandler = async (req, res, next) => {
  try {
    const card = await Card.findById(req.params.id).lean();
    if (!card) {
      throw new HttpError(404, 'Card not found');
    }
    res.json(card);
  } catch (error) {
    next(error);
  }
};

export const createCard: RequestHandler = async (req, res, next) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const boardId = typeof req.body.boardId === 'string' ? req.body.boardId : '';
    const columnId = typeof req.body.columnId === 'string' ? req.body.columnId : '';
    const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const order = typeof req.body.order === 'number' ? req.body.order : 0;

    if (!title) {
      throw new HttpError(400, 'Title is required');
    }
    if (!columnId) {
      throw new HttpError(400, 'columnId is required');
    }

    await ensureBoardExists(boardId);

    const card = await Card.create({
      title,
      description,
      boardId,
      columnId,
      order,
    });

    res.status(201).json(card);
  } catch (error) {
    next(error);
  }
};

export const updateCard: RequestHandler = async (req, res, next) => {
  try {
    const updates: {
      title?: string;
      description?: string;
      columnId?: string;
      order?: number;
    } = {};

    if (typeof req.body.title === 'string') {
      const title = req.body.title.trim();
      if (!title) {
        throw new HttpError(400, 'Title cannot be empty');
      }
      updates.title = title;
    }

    if (typeof req.body.description === 'string') {
      updates.description = req.body.description.trim();
    }

    if (typeof req.body.columnId === 'string') {
      updates.columnId = req.body.columnId;
    }

    if (typeof req.body.order === 'number') {
      updates.order = req.body.order;
    }

    const card = await Card.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).lean();

    if (!card) {
      throw new HttpError(404, 'Card not found');
    }

    res.json(card);
  } catch (error) {
    next(error);
  }
};

export const deleteCard: RequestHandler = async (req, res, next) => {
  try {
    const card = await Card.findByIdAndDelete(req.params.id).lean();
    if (!card) {
      throw new HttpError(404, 'Card not found');
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
