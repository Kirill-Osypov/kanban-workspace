import { Schema, model, type HydratedDocument, type Model, Types } from 'mongoose';
import { TITLE_MAX_LENGTH } from '../validation/limits.js';

export interface BoardAttrs {
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

export type BoardDocument = HydratedDocument<BoardAttrs>;

const boardSchema = new Schema<BoardAttrs>(
  {
    title: { type: String, required: true, trim: true, maxlength: TITLE_MAX_LENGTH },
  },
  { versionKey: false, timestamps: true },
);

export const Board: Model<BoardAttrs> = model<BoardAttrs>('Board', boardSchema);

export type BoardId = Types.ObjectId;
