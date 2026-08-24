import { vi } from 'vitest';

/**
 * Spies behind the mocked `next/navigation` router. Components only ever call
 * `push`, but the whole surface is stubbed so a stray call fails loudly instead
 * of throwing on `undefined`.
 */
export const routerMock = {
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  prefetch: vi.fn(),
};

/** Thrown by the mocked `notFound()` so tests can assert the 404 branch. */
export const NOT_FOUND_MESSAGE = 'NEXT_NOT_FOUND';

export function resetRouterMock(): void {
  for (const spy of Object.values(routerMock)) {
    spy.mockClear();
  }
}
