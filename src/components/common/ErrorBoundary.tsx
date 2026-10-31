import {
  Component,
  type ErrorInfo,
  type PropsWithChildren,
  type ReactNode,
} from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends Component<
  PropsWithChildren,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  public static getDerivedStateFromError(
    error: unknown,
  ): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage:
        error instanceof Error
          ? error.message
          : 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(
    error: Error,
    errorInfo: ErrorInfo,
  ) {
    console.error(
      '[PREGAME] Application error:',
      error,
      errorInfo,
    );
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="error-screen">
        <div className="error-screen__content">
          <span className="eyebrow">PREGAME SYSTEM</span>

          <h1 className="error-screen__title">
            SOMETHING
            <br />
            BROKE.
          </h1>

          <p className="error-screen__message">
            The experience hit an unexpected problem.
          </p>

          <button
            className="premium-button"
            type="button"
            onClick={this.handleReload}
          >
            RESTART EXPERIENCE
          </button>

          {import.meta.env.DEV && this.state.errorMessage ? (
            <pre className="error-screen__debug">
              {this.state.errorMessage}
            </pre>
          ) : null}
        </div>
      </main>
    );
  }
}