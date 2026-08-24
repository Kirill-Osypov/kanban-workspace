import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Board, Card } from '@/types/board';

export interface BoardsState {
  boards: Board[];
  cards: Card[];
  activeBoardId: string | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: BoardsState = {
  boards: [],
  cards: [],
  activeBoardId: null,
  status: 'idle',
  error: null,
};

const boardsSlice = createSlice({
  name: 'boards',
  initialState,
  reducers: {
    setActiveBoard(state, action: PayloadAction<string | null>) {
      state.activeBoardId = action.payload;
    },
    setBoards(state, action: PayloadAction<Board[]>) {
      state.boards = action.payload;
      state.status = 'succeeded';
      state.error = null;
    },
    setCards(state, action: PayloadAction<Card[]>) {
      state.cards = action.payload;
    },
    setLoading(state) {
      state.status = 'loading';
      state.error = null;
    },
    setError(state, action: PayloadAction<string>) {
      state.status = 'failed';
      state.error = action.payload;
    },
  },
});

export const { setActiveBoard, setBoards, setCards, setLoading, setError } = boardsSlice.actions;
export default boardsSlice.reducer;
