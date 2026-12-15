import { Component } from 'react';
import { WebGLFallback } from './ScenePerformanceHelper';
import GameDebugStore from '../debug/GameDebugStore';

/**
 * Production-Safe 3D Engine & Asset Error Boundary
 * - Logs rich diagnostics to GameDebugStore in development builds
 * - Presents calm recovery UI (`Retry 3D Engine` / `Return Home`) to normal players
 */
export default class GameErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) {
      GameDebugStore.log('error', this.props.scope || '3DEngine', error?.message || 'Scene runtime failure');
    }
    if (typeof this.props.onError === 'function') {
      this.props.onError(error);
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false });
    if (typeof this.props.onRecover === 'function') {
      this.props.onRecover();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <WebGLFallback
          title={this.props.fallbackTitle || '3D World Recovery'}
          reason={
            this.props.fallbackReason ||
            'A temporary 3D rendering interruption occurred. Your saved progress is safe — retry to restore the world.'
          }
          onRetry={this.handleRetry}
        />
      );
    }
    return this.props.children;
  }
}
