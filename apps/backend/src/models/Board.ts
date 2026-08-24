import { Schema, model, type HydratedDocument, type Model, Types } from 'mongoose';

export interface BoardColumn {
  id: string;
  title: string;
  order: number;
}

export interface BoardAttrs {
  title: string;
  columns: BoardColumn[];
}

export type BoardDocument = HydratedDocument<BoardAttrs>;

const boardColumnSchema = new Schema<BoardColumn>(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    order: { type: Number, required: true, default: 0 },
  },
  { _id: false },
);

const boardSchema = new Schema<BoardAttrs>(
  {
    title: { type: String, required: true, trim: true },
    columns: {
      type: [boardColumnSchema],
      default: [
        { id: 'todo', title: 'To Do', order: 0 },
        { id: 'in-progress', title: 'In Progress', order: 1 },
        { id: 'done', title: 'Done', order: 2 },
      ],
    },
  },
  { timestamps: true },
);

export const Board: Model<BoardAttrs> = model<BoardAttrs>('Board', boardSchema);

export type BoardId = Types.ObjectId;
