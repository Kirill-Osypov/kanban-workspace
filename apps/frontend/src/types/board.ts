export interface Card {
  _id: string;
  title: string;
  description: string;
  boardId: string;
  columnId: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface BoardColumn {
  id: string;
  title: string;
  order: number;
}

export interface Board {
  _id: string;
  title: string;
  columns: BoardColumn[];
  createdAt: string;
  updatedAt: string;
}
