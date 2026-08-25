import { configureStore } from '@reduxjs/toolkit';
import { baseApi } from './api/baseApi';

import './api/boardsApi';
import './api/cardsApi';

export const makeStore = () =>
  configureStore({
    reducer: {
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
  });
