import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F3F6FA] dark:bg-[#06080D] text-[#0B1220] dark:text-[#EFF4FA] p-6">
          <div className="max-w-lg w-full border border-[#D8E2EE] dark:border-[#1D273B] bg-white dark:bg-[#0C111B] p-8 rounded-xl space-y-4">
            <h2 className="font-display text-2xl font-semibold">Something interrupted the experience</h2>
            <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8]">
              {this.state.errorMessage || 'An unexpected error occurred.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#111A2B] dark:bg-[#DCE8F5] text-white dark:text-[#06080D] text-sm font-medium rounded-lg"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
