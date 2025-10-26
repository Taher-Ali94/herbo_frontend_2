/**
 * Centralized Error Handling for Herbomark Frontend
 * Provides consistent error handling across the application
 */

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly context?: string;

  constructor(
    message: string,
    statusCode: number = 500,
    isOperational: boolean = true,
    context?: string
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.context = context;

    // Maintains proper stack trace for where our error was thrown
    Error.captureStackTrace(this, this.constructor);
  }
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  statusCode: number;
  timestamp: string;
  errorId?: string;
  details?: any;
}

export interface ApiSuccessResponse<T = any> {
  success: true;
  data: T;
  message?: string;
  timestamp: string;
}

export type ApiResponse<T = any> = ApiSuccessResponse<T> | ApiErrorResponse;

/**
 * Extract error message from various error types
 */
export const extractErrorMessage = (error: unknown): string => {
  if (error instanceof AppError) {
    return error.message;
  }

  if (error && typeof error === 'object') {
    // API error response
    if ('response' in error && error.response && typeof error.response === 'object') {
      const response = error.response as any;
      if (response.data?.message) {
        return response.data.message;
      }
    }

    // Standard Error object
    if ('message' in error && typeof error.message === 'string') {
      return error.message;
    }

    // Axios error
    if ('message' in error && typeof error.message === 'string') {
      return error.message;
    }
  }

  return 'An unexpected error occurred';
};

/**
 * Extract error status code from various error types
 */
export const extractErrorStatusCode = (error: unknown): number => {
  if (error instanceof AppError) {
    return error.statusCode;
  }

  if (error && typeof error === 'object') {
    // API error response
    if ('response' in error && error.response && typeof error.response === 'object') {
      const response = error.response as any;
      if (typeof response.status === 'number') {
        return response.status;
      }
    }

    // Axios error
    if ('code' in error && typeof error.code === 'string') {
      const code = error.code;
      if (code === 'NETWORK_ERROR') return 0;
      if (code === 'TIMEOUT') return 408;
    }
  }

  return 500;
};

/**
 * Check if error is operational (expected) or programming error
 */
export const isOperationalError = (error: unknown): boolean => {
  if (error instanceof AppError) {
    return error.isOperational;
  }

  // Network errors are operational
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as any).code;
    return ['NETWORK_ERROR', 'TIMEOUT', 'ECONNABORTED'].includes(code);
  }

  // API errors are operational
  if (error && typeof error === 'object' && 'response' in error) {
    return true;
  }

  return false;
};

/**
 * Create user-friendly error messages
 */
export const createUserFriendlyMessage = (error: unknown, context?: string): string => {
  const statusCode = extractErrorStatusCode(error);
  const message = extractErrorMessage(error);

  // Network errors
  if (statusCode === 0) {
    return 'Network connection failed. Please check your internet connection and try again.';
  }

  // Timeout errors
  if (statusCode === 408) {
    return 'Request timed out. Please try again.';
  }

  // Authentication errors
  if (statusCode === 401) {
    return 'Your session has expired. Please log in again.';
  }

  if (statusCode === 403) {
    return 'You do not have permission to perform this action.';
  }

  // Not found errors
  if (statusCode === 404) {
    return 'The requested resource was not found.';
  }

  // Validation errors
  if (statusCode === 400) {
    return message || 'Invalid input. Please check your data and try again.';
  }

  // Server errors
  if (statusCode >= 500) {
    return 'Server error occurred. Please try again later.';
  }

  // Use original message if it's user-friendly
  if (message && !message.includes('Error:') && !message.includes('TypeError:')) {
    return message;
  }

  // Fallback message
  return 'An unexpected error occurred. Please try again.';
};

/**
 * Log error for debugging (development) or monitoring (production)
 */
export const logError = (error: unknown, context?: string) => {
  const errorMessage = extractErrorMessage(error);
  const statusCode = extractErrorStatusCode(error);
  const isOperational = isOperationalError(error);

  const errorInfo = {
    message: errorMessage,
    statusCode,
    isOperational,
    context,
    timestamp: new Date().toISOString(),
    userAgent: navigator.userAgent,
    url: window.location.href,
  };

  // Development logging
  if (process.env.NODE_ENV === 'development') {
    console.error('Error occurred:', errorInfo, error);
  }

  // Production logging (send to monitoring service)
  if (process.env.NODE_ENV === 'production') {
    // Example: Send to error reporting service
    // errorReportingService.captureException(error, { extra: errorInfo });
    
    // For now, log to console in production
    console.error('Production error:', errorInfo);
  }
};

/**
 * Handle API errors with consistent response
 */
export const handleApiError = (error: unknown, context?: string): {
  message: string;
  statusCode: number;
  isOperational: boolean;
} => {
  const message = createUserFriendlyMessage(error, context);
  const statusCode = extractErrorStatusCode(error);
  const isOperational = isOperationalError(error);

  // Log the error
  logError(error, context);

  return {
    message,
    statusCode,
    isOperational,
  };
};

/**
 * Create standardized error responses
 */
export const createErrorResponse = (
  message: string,
  statusCode: number = 500,
  details?: any
): ApiErrorResponse => {
  return {
    success: false,
    message,
    statusCode,
    timestamp: new Date().toISOString(),
    ...(details && { details }),
  };
};

/**
 * Create standardized success responses
 */
export const createSuccessResponse = <T>(
  data: T,
  message?: string
): ApiSuccessResponse<T> => {
  return {
    success: true,
    data,
    message,
    timestamp: new Date().toISOString(),
  };
};

/**
 * Retry mechanism with exponential backoff
 */
export const retryWithBackoff = async <T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> => {
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Don't retry on client errors (4xx)
      const statusCode = extractErrorStatusCode(error);
      if (statusCode >= 400 && statusCode < 500) {
        throw error;
      }

      // Don't retry on last attempt
      if (attempt === maxRetries) {
        throw error;
      }

      // Wait before retry with exponential backoff
      const delay = baseDelay * Math.pow(2, attempt);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError;
};

/**
 * Error boundary error handler
 */
export const handleErrorBoundaryError = (error: Error, errorInfo: any) => {
  logError(error, 'ErrorBoundary');
  
  // In production, you might want to send this to an error reporting service
  if (process.env.NODE_ENV === 'production') {
    // Example: Send to error reporting service
    // errorReportingService.captureException(error, { extra: errorInfo });
  }
};

/**
 * Network error detection
 */
export const isNetworkError = (error: unknown): boolean => {
  if (error && typeof error === 'object') {
    const code = (error as any).code;
    return ['NETWORK_ERROR', 'ECONNABORTED', 'ERR_NETWORK'].includes(code);
  }
  return false;
};

/**
 * Timeout error detection
 */
export const isTimeoutError = (error: unknown): boolean => {
  if (error && typeof error === 'object') {
    const code = (error as any).code;
    return code === 'TIMEOUT' || code === 'ECONNABORTED';
  }
  return false;
};

/**
 * Authentication error detection
 */
export const isAuthError = (error: unknown): boolean => {
  const statusCode = extractErrorStatusCode(error);
  return statusCode === 401 || statusCode === 403;
};

/**
 * Validation error detection
 */
export const isValidationError = (error: unknown): boolean => {
  const statusCode = extractErrorStatusCode(error);
  return statusCode === 400;
};

/**
 * Server error detection
 */
export const isServerError = (error: unknown): boolean => {
  const statusCode = extractErrorStatusCode(error);
  return statusCode >= 500;
};
