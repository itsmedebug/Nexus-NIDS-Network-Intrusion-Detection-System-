// NEXUS NIDS - Error Boundary
// Catches render-time exceptions in a page so the sidebar/header layout is never lost.
// It surfaces the actual error message (no masking) instead of a blank screen.

import * as React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Keep the underlying error visible in the console for debugging.
    console.error('Page render error:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      return (
        <div className="p-6">
          <Card className="border-nexus-critical/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-nexus-critical">
                <AlertTriangle className="w-5 h-5" />
                This page failed to render
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-nexus-textSecondary">
                An error occurred while rendering this page. The rest of the application is unaffected
                and navigation still works. Error details:
              </p>
              <pre className="p-3 rounded-lg bg-nexus-elevated/40 border border-nexus-border/50 text-xs text-nexus-critical overflow-x-auto whitespace-pre-wrap">
                {this.state.error.message}
              </pre>
              <Button variant="outline" size="sm" onClick={this.handleReset}>
                <RefreshCw className="w-4 h-4" />
                Try Again
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
