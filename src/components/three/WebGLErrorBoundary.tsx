'use client';

import React from 'react';

interface WebGLErrorBoundaryProps {
  readonly fallback: React.ReactNode;
  readonly children: React.ReactNode;
}

interface WebGLErrorBoundaryState {
  readonly hasError: boolean;
}

export class WebGLErrorBoundary extends React.Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  state: WebGLErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Gracefully degrades to CSS backdrop when WebGL is unavailable
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
