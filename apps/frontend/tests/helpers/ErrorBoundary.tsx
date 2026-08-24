import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Error boundaries have to be class components — React does not call
 * `getDerivedStateFromError` on functions. Tests use this to catch `notFound()`.
 */
export class TestErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render(): ReactNode {
    if (this.state.error) {
      return <div data-testid="caught-error">{this.state.error.message}</div>;
    }

    return this.props.children;
  }
}
