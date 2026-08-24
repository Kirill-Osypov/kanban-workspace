import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import type { SerializedError } from '@reduxjs/toolkit';
import type { ApiErrorBody } from '@/types/board';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export const BOARD_LIST_ID = 'LIST' as const;

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: `${API_URL}/api` }),
  tagTypes: ['Board'],
  endpoints: () => ({}),
});

export type ApiError = FetchBaseQueryError | SerializedError;

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof (value as ApiErrorBody).error === 'string'
  );
}

/** Unwraps the backend's `{ error: string }` body into a message for the UI. */
export function getApiErrorMessage(error: ApiError | undefined): string | null {
  if (!error) {
    return null;
  }

  if ('status' in error) {
    if (isApiErrorBody(error.data)) {
      return error.data.error;
    }

    if (error.status === 'FETCH_ERROR') {
      return 'Cannot reach the server. Check that the API is running.';
    }

    return 'Unexpected server response.';
  }

  return error.message ?? 'Something went wrong.';
}

export function isNotFoundError(error: ApiError | undefined): boolean {
  return Boolean(error && 'status' in error && error.status === 404);
}
