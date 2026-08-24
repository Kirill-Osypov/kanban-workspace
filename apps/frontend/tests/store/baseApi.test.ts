import { describe, expect, it } from 'vitest';
import { getApiErrorMessage, isNotFoundError } from '@/store/api/baseApi';

describe('getApiErrorMessage', () => {
  it('returns null when there is no error', () => {
    expect(getApiErrorMessage(undefined)).toBeNull();
  });

  it('unwraps the backend { error } body', () => {
    expect(getApiErrorMessage({ status: 400, data: { error: 'Title is required' } })).toBe(
      'Title is required',
    );
  });

  it('prefers the API message over the status', () => {
    expect(getApiErrorMessage({ status: 404, data: { error: 'Board not found' } })).toBe(
      'Board not found',
    );
  });

  it('explains an unreachable API', () => {
    expect(getApiErrorMessage({ status: 'FETCH_ERROR', error: 'failed' })).toBe(
      'Cannot reach the server. Check that the API is running.',
    );
  });

  it.each([
    ['a plain string body', { status: 500, data: 'boom' }],
    ['a null body', { status: 500, data: null }],
    ['an object without error', { status: 500, data: { message: 'boom' } }],
    ['a non-string error field', { status: 500, data: { error: 42 } }],
  ])('falls back to a generic message for %s', (_name, error) => {
    expect(getApiErrorMessage(error as Parameters<typeof getApiErrorMessage>[0])).toBe(
      'Unexpected server response.',
    );
  });

  it('passes through a serialized error message', () => {
    expect(getApiErrorMessage({ name: 'Error', message: 'Something odd' })).toBe('Something odd');
  });

  it('falls back when a serialized error carries no message', () => {
    expect(getApiErrorMessage({ name: 'Error' })).toBe('Something went wrong.');
  });
});

describe('isNotFoundError', () => {
  it('detects a 404', () => {
    expect(isNotFoundError({ status: 404, data: { error: 'Board not found' } })).toBe(true);
  });

  it.each([
    ['no error', undefined],
    ['a 400', { status: 400, data: {} }],
    ['a 500', { status: 500, data: {} }],
    ['a fetch failure', { status: 'FETCH_ERROR' as const, error: 'failed' }],
    ['a serialized error', { name: 'Error', message: 'boom' }],
  ])('returns false for %s', (_name, error) => {
    expect(isNotFoundError(error as Parameters<typeof isNotFoundError>[0])).toBe(false);
  });
});
