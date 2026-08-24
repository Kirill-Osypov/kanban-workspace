import { render, type RenderOptions, type RenderResult } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { Provider } from 'react-redux';
import { makeStore } from '@/store';

export type TestStore = ReturnType<typeof makeStore>;

export interface RenderWithStoreOptions extends Omit<RenderOptions, 'wrapper'> {
  store?: TestStore;
  /** Nested inside the Redux provider, e.g. an error boundary. */
  wrapper?: RenderOptions['wrapper'];
}

export interface RenderWithStoreResult extends RenderResult {
  store: TestStore;
}

/**
 * Every render gets a fresh store. RTK Query caches by endpoint arguments, so a
 * shared store would leak one test's board into the next one's assertions.
 */
export function renderWithStore(
  ui: ReactElement,
  options: RenderWithStoreOptions = {},
): RenderWithStoreResult {
  const { store = makeStore(), wrapper: ExtraWrapper, ...rest } = options;

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>
      {ExtraWrapper ? <ExtraWrapper>{children}</ExtraWrapper> : children}
    </Provider>
  );

  return { store, ...render(ui, { wrapper: Wrapper, ...rest }) };
}
