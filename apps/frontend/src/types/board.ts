export type CardStatus = 'todo' | 'in-progress' | 'done';

export interface Card {
  _id: string;
  title: string;
  description: string;
  boardId: string;
  status: CardStatus;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface Board {
  _id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface BoardWithCards extends Board {
  cards: Card[];
}

export interface ApiErrorBody {
  error: string;
}
