"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  fallback?: ReactNode;
};

type State = {
  hasError: boolean;
  error: Error | null;
};

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("ErrorBoundary caught:", error, info.componentStack);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="panel p-8 text-center">
          <p className="mb-1 font-medium">表示中にエラーが発生しました</p>
          <p className="mb-6 text-sm text-muted">
            {this.state.error?.message ?? "不明なエラー"}
          </p>
          <button
            onClick={this.handleRetry}
            className="control"
          >
            再試行
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
