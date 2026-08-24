import { Schema, model, type HydratedDocument, type Model, Types } from 'mongoose';
import { DESCRIPTION_MAX_LENGTH, TITLE_MAX_LENGTH } from '../validation/limits.js';

export const CARD_STATUSES = ['todo', 'in-progress', 'done'] as const;

export type CardStatus = (typeof CARD_STATUSES)[number];

export interface CardAttrs {
  title: string;
  description: string;
  boardId: Types.ObjectId;
  status: CardStatus;
  order: number;
  createdAt: Date;
  updatedAt?: Date;
}

export type CardDocument = HydratedDocument<CardAttrs>;

const cardSchema = new Schema<CardAttrs>(
  {
    title: { type: String, required: true, trim: true, maxlength: TITLE_MAX_LENGTH },
    description: { type: String, default: '', trim: true, maxlength: DESCRIPTION_MAX_LENGTH },
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true },
    status: {
      type: String,
      enum: CARD_STATUSES,
      required: true,
      default: 'todo',
    },
    order: { type: Number, required: true, default: 0, min: 0 },
    createdAt: { type: Date, default: Date.now, immutable: true },
    updatedAt: { type: Date },
  },
  { versionKey: false },
);

cardSchema.pre('save', function setUpdatedAtOnSave() {
  if (!this.isNew) {
    this.updatedAt = new Date();
  }
});

cardSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate'], function setUpdatedAtOnUpdate() {
  this.set({ updatedAt: new Date() });
});

cardSchema.index({ boardId: 1, status: 1, order: 1 });

export const Card: Model<CardAttrs> = model<CardAttrs>('Card', cardSchema);
