import { configureStore } from '@reduxjs/toolkit';
import boardsReducer from './boardsSlice';

export const makeStore = () =>
  configureStore({
    reducer: {
      boards: boardsReducer,
    },
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
