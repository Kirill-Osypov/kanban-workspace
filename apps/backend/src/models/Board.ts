import { Schema, model, type HydratedDocument, type Model, Types } from 'mongoose';
import { TITLE_MAX_LENGTH } from '../validation/limits.js';

export interface BoardAttrs {
  title: string;
  createdAt: Date;
  updatedAt?: Date;
}

export type BoardDocument = HydratedDocument<BoardAttrs>;

const boardSchema = new Schema<BoardAttrs>(
  {
    title: { type: String, required: true, trim: true, maxlength: TITLE_MAX_LENGTH },
    createdAt: { type: Date, default: Date.now, immutable: true },
    updatedAt: { type: Date },
  },
  { versionKey: false },
);

boardSchema.pre('save', function setUpdatedAtOnSave() {
  if (!this.isNew) {
    this.updatedAt = new Date();
  }
});

boardSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate'], function setUpdatedAtOnUpdate() {
  this.set({ updatedAt: new Date() });
});

export const Board: Model<BoardAttrs> = model<BoardAttrs>('Board', boardSchema);

export type BoardId = Types.ObjectId;
