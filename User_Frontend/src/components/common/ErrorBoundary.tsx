import { Component, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface Props { children: ReactNode; fallback?: ReactNode; }
interface State { hasError: boolean; error: Error | null; }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  reset = () => this.setState({ hasError: false, error: null });

  render() {
    if (!this.state.hasError) return this.props.children;

    if (this.props.fallback) return this.props.fallback;

    return (
      <div className="error-boundary">
        <div className="error-boundary__icon">!</div>
        <h2 className="error-boundary__title">Something went wrong</h2>
        <p className="error-boundary__msg">
          {this.state.error?.message ?? 'An unexpected error occurred.'}
        </p>
        <button className="btn btn--primary" onClick={this.reset}>
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }
}
