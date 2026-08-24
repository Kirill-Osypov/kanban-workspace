import { applyCardMove, applyCardRemoval } from '@/lib/columns';
import type { Card, CardStatus } from '@/types/board';
import { baseApi } from './baseApi';
import { boardsApi } from './boardsApi';

export interface CreateCardArgs {
  boardId: string;
  title: string;
  description: string;
  status: CardStatus;
}

export interface UpdateCardArgs {
  id: string;
  boardId: string;
  title: string;
  description: string;
}

export interface MoveCardArgs {
  id: string;
  boardId: string;
  status: CardStatus;
  order: number;
}

export interface DeleteCardArgs {
  id: string;
  boardId: string;
}

export const cardsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    createCard: build.mutation<Card, CreateCardArgs>({
      query: ({ boardId, title, description, status }) => ({
        url: '/cards',
        method: 'POST',
        body: { boardId, title, description, status },
      }),
      invalidatesTags: (_result, _error, { boardId }) => [{ type: 'Board', id: boardId }],
    }),

    updateCard: build.mutation<Card, UpdateCardArgs>({
      query: ({ id, title, description }) => ({
        url: `/cards/${id}`,
        method: 'PATCH',
        body: { title, description },
      }),
      invalidatesTags: (_result, error, { boardId }) =>
        error ? [] : [{ type: 'Board', id: boardId }],
      async onQueryStarted({ id, boardId, title, description }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          boardsApi.util.updateQueryData('getBoard', boardId, (draft) => {
            const card = draft.cards.find((item) => item._id === id);
            if (card) {
              card.title = title;
              card.description = description;
            }
          }),
        );

        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
    }),

    moveCard: build.mutation<Card, MoveCardArgs>({
      query: ({ id, status, order }) => ({
        url: `/cards/${id}/move`,
        method: 'PATCH',
        body: { status, order },
      }),
      invalidatesTags: (_result, error, { boardId }) =>
        error ? [] : [{ type: 'Board', id: boardId }],
      async onQueryStarted({ id, boardId, status, order }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          boardsApi.util.updateQueryData('getBoard', boardId, (draft) => {
            draft.cards = applyCardMove(draft.cards, id, status, order);
          }),
        );

        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
    }),

    deleteCard: build.mutation<void, DeleteCardArgs>({
      query: ({ id }) => ({ url: `/cards/${id}`, method: 'DELETE' }),
      invalidatesTags: (_result, error, { boardId }) =>
        error ? [] : [{ type: 'Board', id: boardId }],
      async onQueryStarted({ id, boardId }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          boardsApi.util.updateQueryData('getBoard', boardId, (draft) => {
            draft.cards = applyCardRemoval(draft.cards, id);
          }),
        );

        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
    }),
  }),
});

export const {
  useCreateCardMutation,
  useUpdateCardMutation,
  useMoveCardMutation,
  useDeleteCardMutation,
} = cardsApi;
