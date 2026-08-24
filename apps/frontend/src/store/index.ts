import { configureStore } from '@reduxjs/toolkit';
import { baseApi } from './api/baseApi';

// Endpoint modules inject themselves into baseApi, so importing them here
// guarantees the endpoints exist before any component renders.
import './api/boardsApi';
import './api/cardsApi';

export const makeStore = () =>
  configureStore({
    reducer: {
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
  });
