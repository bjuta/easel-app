import { Component, ErrorInfo, ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, info: ErrorInfo) => void;
  resetKey?: string | number;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[ErrorBoundary]", error, errorInfo.componentStack);
    this.props.onError?.(error, errorInfo);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (
      prevProps.resetKey !== undefined &&
      prevProps.resetKey !== this.props.resetKey
    ) {
      this.setState({ hasError: false, error: null });
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] p-8 text-center">
          <div className="w-16 h-16 mb-6 rounded-full bg-amber-50 flex items-center justify-center">
            <i className="ri-error-warning-line text-3xl text-amber-600"></i>
          </div>
          <h2 className="text-lg font-semibold text-slate-800 mb-2">
            Something went wrong
          </h2>
          <p className="text-sm text-slate-500 mb-6 max-w-md">
            An unexpected error occurred in this section. Our team has been
            notified.
          </p>
          <div className="flex gap-3">
            <button
              onClick={this.handleReset}
              className="px-4 py-2 text-sm font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              Try Again
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              Reload Page
            </button>
          </div>
          {this.state.error && (
            <details className="mt-6 text-left max-w-md">
              <summary className="text-xs text-slate-400 cursor-pointer hover:text-slate-500">
                Error Details
              </summary>
              <pre className="mt-2 p-3 bg-slate-50 rounded-md text-xs text-slate-600 overflow-auto max-h-[200px]">
                {this.state.error.message}
                {"\n\n"}
                {this.state.error.stack?.slice(0, 500)}
              </pre>
            </details>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

// === Inline Error Fallback (lighter weight for small sections) ===

interface InlineErrorFallbackProps {
  message?: string;
  onRetry?: () => void;
}

export function InlineErrorFallback({
  message = "This section failed to load.",
  onRetry,
}: InlineErrorFallbackProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="w-10 h-10 mb-3 rounded-full bg-amber-50 flex items-center justify-center">
        <i className="ri-error-warning-line text-xl text-amber-600"></i>
      </div>
      <p className="text-sm text-slate-500 mb-3">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="text-sm font-medium text-slate-700 hover:text-slate-900 underline underline-offset-2 whitespace-nowrap cursor-pointer"
        >
          Retry
        </button>
      )}
    </div>
  );
}

// === Full-Page Error Screen ===

interface FullPageErrorScreenProps {
  title?: string;
  message?: string;
  error?: Error | null;
  onRetry?: () => void;
}

export function FullPageErrorScreen({
  title = "Page Unavailable",
  message = "We couldn't load this page. It might be temporarily down or you may not have access.",
  error,
  onRetry,
}: FullPageErrorScreenProps) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-white">
      <div className="w-20 h-20 mb-8 rounded-full bg-rose-50 flex items-center justify-center">
        <i className="ri-close-circle-line text-4xl text-rose-500"></i>
      </div>
      <h1 className="text-2xl font-semibold text-slate-800 mb-3">{title}</h1>
      <p className="text-base text-slate-500 mb-8 max-w-md text-center">
        {message}
      </p>
      <div className="flex gap-3">
        {onRetry && (
          <button
            onClick={onRetry}
            className="px-5 py-2.5 text-sm font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            Try Again
          </button>
        )}
        <a
          href="/"
          className="px-5 py-2.5 text-sm font-medium rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
        >
          Go Home
        </a>
      </div>
      {error && (
        <details className="mt-8 max-w-md text-left">
          <summary className="text-xs text-slate-400 cursor-pointer hover:text-slate-500">
            Error Details
          </summary>
          <pre className="mt-2 p-3 bg-slate-50 rounded-md text-xs text-slate-600 overflow-auto max-h-[200px]">
            {error.message}
          </pre>
        </details>
      )}
    </div>
  );
}

// === Not-Found Screen ===

interface NotFoundScreenProps {
  title?: string;
  message?: string;
}

export function NotFoundScreen({
  title = "Page Not Found",
  message = "The page you're looking for doesn't exist or has been moved.",
}: NotFoundScreenProps) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-white">
      <div className="w-20 h-20 mb-8 rounded-full bg-slate-100 flex items-center justify-center">
        <i className="ri-question-line text-4xl text-slate-400"></i>
      </div>
      <h1 className="text-2xl font-semibold text-slate-800 mb-3">{title}</h1>
      <p className="text-base text-slate-500 mb-8 max-w-md text-center">
        {message}
      </p>
      <a
        href="/"
        className="px-5 py-2.5 text-sm font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
      >
        Go Home
      </a>
    </div>
  );
}

// === Empty State Screen ===

interface EmptyStateScreenProps {
  icon?: string;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyStateScreen({
  icon = "ri-inbox-line",
  title,
  message,
  actionLabel,
  onAction,
}: EmptyStateScreenProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-16 h-16 mb-5 rounded-full bg-slate-50 flex items-center justify-center">
        <i className={`${icon} text-2xl text-slate-400`}></i>
      </div>
      <h3 className="text-base font-medium text-slate-700 mb-2">{title}</h3>
      {message && (
        <p className="text-sm text-slate-500 mb-5 max-w-sm">{message}</p>
      )}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="px-4 py-2 text-sm font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

// === Loading Screen ===

interface LoadingScreenProps {
  message?: string;
}

export function LoadingScreen({ message = "Loading..." }: LoadingScreenProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
      <div className="w-10 h-10 mb-4 rounded-full border-2 border-slate-200 border-t-slate-400 animate-spin"></div>
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}