/**
 * User-friendly error messages for common Supabase/API errors
 */

interface AppError {
  message: string;
  code?: string;
  isRetryable: boolean;
}

// Map of known error codes/messages to user-friendly messages
const ERROR_MAP: Record<string, AppError> = {
  // Supabase specific
  'PGRST116': {
    message: 'No results found',
    isRetryable: false,
  },
  'PGRST204': {
    message: 'Unable to save your changes. Please try again.',
    isRetryable: true,
  },
  '23505': {
    message: 'This already exists. Please try something different.',
    isRetryable: false,
  },
  '23503': {
    message: 'Referenced item not found.',
    isRetryable: false,
  },
  '42P01': {
    message: 'Service temporarily unavailable. Please try again later.',
    isRetryable: true,
  },
  
  // Network errors
  'NETWORK_ERROR': {
    message: 'No internet connection. Please check your network.',
    isRetryable: true,
  },
  'TIMEOUT': {
    message: 'Request timed out. Please try again.',
    isRetryable: true,
  },
  
  // Auth errors
  'auth/invalid-email': {
    message: 'Please enter a valid email address.',
    isRetryable: false,
  },
  'auth/user-not-found': {
    message: 'Account not found. Please sign up first.',
    isRetryable: false,
  },
};

// Patterns to match in error messages
const ERROR_PATTERNS: Array<{ pattern: RegExp; error: AppError }> = [
  {
    pattern: /table.*not.*found|relation.*does not exist|schema cache/i,
    error: {
      message: 'Service temporarily unavailable. Please try again later.',
      code: 'TABLE_NOT_FOUND',
      isRetryable: true,
    },
  },
  {
    pattern: /network|fetch|connection/i,
    error: {
      message: 'Connection error. Please check your internet.',
      code: 'NETWORK_ERROR',
      isRetryable: true,
    },
  },
  {
    pattern: /timeout/i,
    error: {
      message: 'Request timed out. Please try again.',
      code: 'TIMEOUT',
      isRetryable: true,
    },
  },
  {
    pattern: /permission|unauthorized|forbidden/i,
    error: {
      message: 'You don\'t have permission to do this.',
      code: 'UNAUTHORIZED',
      isRetryable: false,
    },
  },
  {
    pattern: /duplicate|already exists|unique/i,
    error: {
      message: 'This already exists.',
      code: 'DUPLICATE',
      isRetryable: false,
    },
  },
];

/**
 * Converts any error into a user-friendly error object
 */
export function parseError(error: unknown): AppError {
  // Default error
  const defaultError: AppError = {
    message: 'Something went wrong. Please try again.',
    isRetryable: true,
  };

  if (!error) return defaultError;

  // Handle Error objects
  if (error instanceof Error) {
    const errorMessage = error.message;
    const errorCode = (error as any).code;

    // Check for known error codes
    if (errorCode && ERROR_MAP[errorCode]) {
      return { ...ERROR_MAP[errorCode], code: errorCode };
    }

    // Check for pattern matches in message
    for (const { pattern, error: mappedError } of ERROR_PATTERNS) {
      if (pattern.test(errorMessage)) {
        return mappedError;
      }
    }

    // If it's a short, clean message, use it directly
    if (errorMessage.length < 100 && !errorMessage.includes('PGRST') && !errorMessage.includes('SQL')) {
      return {
        message: errorMessage,
        isRetryable: true,
      };
    }

    return defaultError;
  }

  // Handle Supabase error objects
  if (typeof error === 'object' && error !== null) {
    const err = error as Record<string, any>;
    
    // Check for Supabase error structure
    if (err.code && ERROR_MAP[err.code]) {
      return { ...ERROR_MAP[err.code], code: err.code };
    }

    // Check message field
    if (err.message) {
      return parseError(new Error(err.message));
    }

    // Check error field
    if (err.error) {
      return parseError(err.error);
    }
  }

  // Handle string errors
  if (typeof error === 'string') {
    for (const { pattern, error: mappedError } of ERROR_PATTERNS) {
      if (pattern.test(error)) {
        return mappedError;
      }
    }
    
    if (error.length < 100) {
      return { message: error, isRetryable: true };
    }
  }

  return defaultError;
}

/**
 * Get just the user-friendly message from any error
 */
export function getErrorMessage(error: unknown): string {
  return parseError(error).message;
}

/**
 * Check if an error is retryable
 */
export function isRetryableError(error: unknown): boolean {
  return parseError(error).isRetryable;
}

/**
 * Log error for debugging while returning user-friendly message
 */
export function handleError(error: unknown, context?: string): string {
  const parsed = parseError(error);
  
  // Log the full error for debugging
  if (__DEV__) {
    console.error(`[${context || 'Error'}]`, error);
  }
  
  return parsed.message;
}
