import mongoose from 'mongoose';
import { Card, type CardStatus } from '../models/Card.js';
import { HttpError } from '../middleware/errorHandler.js';

const isTransactionUnsupported = (error: unknown): boolean => {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const code = 'code' in error ? error.code : undefined;
  const message = 'message' in error && typeof error.message === 'string' ? error.message : '';

  return (
    code === 20 ||
    code === 263 ||
    message.includes('Transaction numbers are only allowed') ||
    message.includes('replica set')
  );
};

async function runAtomically<T>(
  operation: (session?: mongoose.ClientSession) => Promise<T>,
): Promise<T> {
  const session = await mongoose.startSession();

  try {
    let result: T | undefined;
    await session.withTransaction(async () => {
      result = await operation(session);
    });
    return result as T;
  } catch (error) {
    if (isTransactionUnsupported(error)) {
      return operation();
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

export async function nextOrder(
  boardId: string | mongoose.Types.ObjectId,
  status: CardStatus,
  session?: mongoose.ClientSession,
): Promise<number> {
  const last = await Card.findOne({ boardId, status })
    .sort({ order: -1 })
    .select('order')
    .session(session ?? null)
    .lean();

  return last ? last.order + 1 : 0;
}

export async function compactColumn(
  boardId: string | mongoose.Types.ObjectId,
  status: CardStatus,
  session?: mongoose.ClientSession,
): Promise<void> {
  const siblings = await Card.find({ boardId, status })
    .sort({ order: 1, _id: 1 })
    .select('_id')
    .session(session ?? null)
    .lean();

  if (siblings.length === 0) {
    return;
  }

  await Card.bulkWrite(
    siblings.map((card, index) => ({
      updateOne: {
        filter: { _id: card._id },
        update: { $set: { order: index } },
      },
    })),
    { ordered: true, session },
  );
}

export async function moveCard(cardId: string, status: CardStatus, order: number) {
  return runAtomically(async (session) => {
    const card = await Card.findById(cardId).session(session ?? null);
    if (!card) {
      throw new HttpError(404, 'Card not found');
    }

    const fromStatus = card.status;
    const fromOrder = card.order;
    const boardId = card.boardId;

    const destCount = await Card.countDocuments({
      boardId,
      status,
      ...(fromStatus === status ? { _id: { $ne: card._id } } : {}),
    }).session(session ?? null);

    const toOrder = Math.min(order, destCount);

    if (fromStatus === status && fromOrder === toOrder) {
      return card.toObject();
    }

    if (fromStatus === status) {
      if (toOrder > fromOrder) {
        await Card.updateMany(
          {
            boardId,
            status,
            _id: { $ne: card._id },
            order: { $gt: fromOrder, $lte: toOrder },
          },
          { $inc: { order: -1 } },
          { session },
        );
      } else {
        await Card.updateMany(
          {
            boardId,
            status,
            _id: { $ne: card._id },
            order: { $gte: toOrder, $lt: fromOrder },
          },
          { $inc: { order: 1 } },
          { session },
        );
      }
    } else {
      await Card.updateMany(
        { boardId, status: fromStatus, order: { $gt: fromOrder } },
        { $inc: { order: -1 } },
        { session },
      );
      await Card.updateMany(
        { boardId, status, order: { $gte: toOrder } },
        { $inc: { order: 1 } },
        { session },
      );
    }

    card.status = status;
    card.order = toOrder;
    await card.save({ session });

    await compactColumn(boardId, status, session);
    if (fromStatus !== status) {
      await compactColumn(boardId, fromStatus, session);
    }

    const updated = await Card.findById(card._id)
      .session(session ?? null)
      .lean();
    if (!updated) {
      throw new HttpError(404, 'Card not found');
    }

    return updated;
  });
}
