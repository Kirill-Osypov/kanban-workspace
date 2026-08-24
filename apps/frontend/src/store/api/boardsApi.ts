import type { Board, BoardWithCards } from '@/types/board';
import { BOARD_LIST_ID, baseApi } from './baseApi';

export interface ListBoardsArgs {
  limit?: number;
}

export interface RenameBoardArgs {
  id: string;
  title: string;
}

export const boardsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listBoards: build.query<Board[], ListBoardsArgs | void>({
      query: (args) => ({
        url: '/boards',
        params: args?.limit === undefined ? undefined : { limit: args.limit },
      }),
      providesTags: [{ type: 'Board', id: BOARD_LIST_ID }],
    }),

    getBoard: build.query<BoardWithCards, string>({
      query: (id) => `/boards/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Board', id }],
    }),

    createBoard: build.mutation<Board, { title: string }>({
      query: (body) => ({ url: '/boards', method: 'POST', body }),
      invalidatesTags: [{ type: 'Board', id: BOARD_LIST_ID }],
    }),

    renameBoard: build.mutation<Board, RenameBoardArgs>({
      query: ({ id, title }) => ({ url: `/boards/${id}`, method: 'PATCH', body: { title } }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Board', id },
        { type: 'Board', id: BOARD_LIST_ID },
      ],
      async onQueryStarted({ id, title }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          boardsApi.util.updateQueryData('getBoard', id, (draft) => {
            draft.title = title;
          }),
        );

        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
    }),

    deleteBoard: build.mutation<void, string>({
      query: (id) => ({ url: `/boards/${id}`, method: 'DELETE' }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Board', id },
        { type: 'Board', id: BOARD_LIST_ID },
      ],
    }),
  }),
});

export const {
  useListBoardsQuery,
  useGetBoardQuery,
  useCreateBoardMutation,
  useRenameBoardMutation,
  useDeleteBoardMutation,
} = boardsApi;
