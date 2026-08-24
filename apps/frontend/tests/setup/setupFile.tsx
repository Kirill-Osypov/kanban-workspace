import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';
import { server } from '../helpers/api';
import { resetFixtures } from '../helpers/fixtures';
import { resetRouterMock } from '../helpers/router';

// The App Router hooks need a mounted router that jsdom cannot provide. The
// stub keeps navigation observable through spies instead.
vi.mock('next/navigation', async () => {
  const { routerMock, NOT_FOUND_MESSAGE } = await import('../helpers/router');

  return {
    useRouter: () => routerMock,
    usePathname: () => '/',
    useSearchParams: () => new URLSearchParams(),
    useParams: () => ({}),
    notFound: (): never => {
      throw new Error(NOT_FOUND_MESSAGE);
    },
  };
});

// `next/link` reaches for router context that only exists inside a Next runtime;
// a plain anchor keeps the rendered `href` assertable.
vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: { href: string; children: ReactNode } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

// jsdom ships neither of these, and both dnd-kit and Base UI measure with them.
class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

beforeAll(() => {
  globalThis.ResizeObserver ??= ResizeObserverStub;
  Element.prototype.scrollIntoView ??= () => {};

  window.matchMedia ??= (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;

  // An unstubbed request means the test forgot a handler: fail instead of
  // silently letting the request reach a real server.
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetRouterMock();
  resetFixtures();
});

afterAll(() => {
  server.close();
});
