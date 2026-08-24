import { Schema, model, type HydratedDocument, type Model, Types } from 'mongoose';

export interface CardAttrs {
  title: string;
  description: string;
  boardId: Types.ObjectId;
  columnId: string;
  order: number;
}

export type CardDocument = HydratedDocument<CardAttrs>;

const cardSchema = new Schema<CardAttrs>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    columnId: { type: String, required: true },
    order: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

export const Card: Model<CardAttrs> = model<CardAttrs>('Card', cardSchema);
