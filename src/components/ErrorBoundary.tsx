import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, Bug, Wifi, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { handleErrorBoundaryError, isNetworkError, isTimeoutError } from '@/lib/errorHandler';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
  errorId?: string;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { 
      hasError: true, 
      error,
      errorId: `ERR_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({
      error,
      errorInfo,
    });

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // Use centralized error handling
    handleErrorBoundaryError(error, errorInfo);
  }

  handleReset = () => {
    this.setState({ 
      hasError: false, 
      error: undefined, 
      errorInfo: undefined,
      errorId: undefined 
    });
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  handleReload = () => {
    window.location.reload();
  };

  getErrorType = () => {
    if (!this.state.error) return 'unknown';
    
    if (isNetworkError(this.state.error)) return 'network';
    if (isTimeoutError(this.state.error)) return 'timeout';
    if (this.state.error.name === 'ChunkLoadError') return 'chunk';
    
    return 'application';
  };

  getErrorMessage = () => {
    const errorType = this.getErrorType();
    
    switch (errorType) {
      case 'network':
        return {
          title: 'Connection Problem',
          message: 'Unable to connect to the server. Please check your internet connection and try again.',
          icon: <WifiOff className="h-8 w-8 text-orange-600 dark:text-orange-400" />
        };
      case 'timeout':
        return {
          title: 'Request Timeout',
          message: 'The request took too long to complete. Please try again.',
          icon: <AlertTriangle className="h-8 w-8 text-yellow-600 dark:text-yellow-400" />
        };
      case 'chunk':
        return {
          title: 'Update Available',
          message: 'A new version of the app is available. Please refresh to get the latest features.',
          icon: <RefreshCw className="h-8 w-8 text-blue-600 dark:text-blue-400" />
        };
      default:
        return {
          title: 'Oops! Something went wrong',
          message: 'We\'re sorry, but something unexpected happened. Our team has been notified and is working to fix this issue.',
          icon: <AlertTriangle className="h-8 w-8 text-red-600 dark:text-red-400" />
        };
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const errorInfo = this.getErrorMessage();
      const errorType = this.getErrorType();

      return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
          <Card className="w-full max-w-lg">
            <CardHeader className="text-center">
              <div className={`mx-auto mb-4 h-16 w-16 rounded-full flex items-center justify-center ${
                errorType === 'network' ? 'bg-orange-100 dark:bg-orange-900/20' :
                errorType === 'timeout' ? 'bg-yellow-100 dark:bg-yellow-900/20' :
                errorType === 'chunk' ? 'bg-blue-100 dark:bg-blue-900/20' :
                'bg-red-100 dark:bg-red-900/20'
              }`}>
                {errorInfo.icon}
              </div>
              <CardTitle className="text-2xl font-semibold text-foreground">
                {errorInfo.title}
              </CardTitle>
              {this.state.errorId && (
                <Badge variant="outline" className="mt-2">
                  Error ID: {this.state.errorId}
                </Badge>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground text-center">
                {errorInfo.message}
              </p>
              
              {process.env.NODE_ENV === 'development' && this.state.error && (
                <details className="mt-4 p-3 bg-muted rounded-md">
                  <summary className="cursor-pointer text-sm font-medium flex items-center gap-2">
                    <Bug className="h-4 w-4" />
                    Error Details (Development)
                  </summary>
                  <div className="mt-3 space-y-2">
                    <div>
                      <strong className="text-sm">Error:</strong>
                      <pre className="text-xs text-muted-foreground overflow-auto bg-background p-2 rounded mt-1">
                        {this.state.error.toString()}
                      </pre>
                    </div>
                    {this.state.errorInfo?.componentStack && (
                      <div>
                        <strong className="text-sm">Component Stack:</strong>
                        <pre className="text-xs text-muted-foreground overflow-auto bg-background p-2 rounded mt-1">
                          {this.state.errorInfo.componentStack}
                        </pre>
                      </div>
                    )}
                  </div>
                </details>
              )}

              <div className="grid grid-cols-1 gap-2">
                <Button
                  onClick={this.handleReset}
                  variant="outline"
                  className="w-full"
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Try Again
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    onClick={this.handleGoHome}
                    variant="default"
                    size="sm"
                  >
                    <Home className="mr-2 h-4 w-4" />
                    Go Home
                  </Button>
                  <Button
                    onClick={this.handleReload}
                    variant="secondary"
                    size="sm"
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Reload Page
                  </Button>
                </div>
              </div>

              <div className="text-center text-xs text-muted-foreground pt-2 border-t">
                If this problem persists, please contact support with Error ID: {this.state.errorId}
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
