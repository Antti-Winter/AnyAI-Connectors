/**
 * Retry utility for handling transient failures
 * @packageDocumentation
 */

/**
 * Options for retry behavior
 */
export interface RetryOptions {
  /**
   * Maximum number of retry attempts
   * @default 3
   */
  maxRetries?: number;

  /**
   * Initial delay in milliseconds before first retry
   * @default 1000
   */
  initialDelay?: number;

  /**
   * Maximum delay in milliseconds between retries
   */
  maxDelay?: number;

  /**
   * Multiplier for exponential backoff
   * @default 2
   */
  backoffMultiplier?: number;

  /**
   * Predicate to determine if an error should trigger a retry
   * @param error - The error that occurred
   * @returns true to retry, false to fail immediately
   */
  shouldRetry?: (error: Error) => boolean;

  /**
   * Callback invoked before each retry attempt
   * @param error - The error that triggered the retry
   * @param attempt - The retry attempt number (1-indexed)
   */
  onRetry?: (error: Error, attempt: number) => void;
}

/**
 * Default retry options
 */
const DEFAULT_OPTIONS: Required<Omit<RetryOptions, 'shouldRetry' | 'onRetry' | 'maxDelay'>> = {
  maxRetries: 3,
  initialDelay: 1000,
  backoffMultiplier: 2,
};

/**
 * Delays execution for the specified number of milliseconds
 * @param ms - Milliseconds to delay
 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Calculates the delay for a given retry attempt
 * @param attempt - The retry attempt number (1-indexed)
 * @param options - Retry options
 * @returns Delay in milliseconds
 */
function calculateDelay(
  attempt: number,
  options: {
    initialDelay: number;
    backoffMultiplier: number;
    maxDelay?: number;
  }
): number {
  const { initialDelay, backoffMultiplier, maxDelay } = options;

  // Calculate exponential backoff: initialDelay * (backoffMultiplier ^ (attempt - 1))
  const exponentialDelay = initialDelay * Math.pow(backoffMultiplier, attempt - 1);

  // Cap at maxDelay if specified
  if (maxDelay !== undefined) {
    return Math.min(exponentialDelay, maxDelay);
  }

  return exponentialDelay;
}

/**
 * Retries a function until it succeeds or max retries is reached
 * @param fn - The async function to retry
 * @param options - Retry options
 * @returns The result of the function
 * @throws The last error if all retries are exhausted
 */
export async function retry<T>(fn: () => Promise<T>, options: RetryOptions = {}): Promise<T> {
  // Merge with defaults
  const mergedOptions: Omit<RetryOptions, 'shouldRetry' | 'onRetry'> & {
    maxRetries: number;
    initialDelay: number;
    backoffMultiplier: number;
  } = {
    maxRetries: options.maxRetries ?? DEFAULT_OPTIONS.maxRetries,
    initialDelay: options.initialDelay ?? DEFAULT_OPTIONS.initialDelay,
    maxDelay: options.maxDelay,
    backoffMultiplier: options.backoffMultiplier ?? DEFAULT_OPTIONS.backoffMultiplier,
  };

  const { shouldRetry, onRetry } = options;

  let lastError: Error | undefined;
  let attempt = 0;

  while (attempt <= mergedOptions.maxRetries) {
    try {
      // Attempt to execute the function
      return await fn();
    } catch (error) {
      lastError = error as Error;
      attempt++;

      // Check if we should retry
      const isRetryable = shouldRetry ? shouldRetry(lastError) : true;
      const hasRetriesLeft = attempt <= mergedOptions.maxRetries;

      if (!isRetryable || !hasRetriesLeft) {
        // No more retries or error is not retryable
        throw lastError;
      }

      // Call onRetry callback if provided
      if (onRetry) {
        onRetry(lastError, attempt);
      }

      // Calculate and apply delay before next attempt
      const delayMs = calculateDelay(attempt, mergedOptions);
      await delay(delayMs);
    }
  }

  // This should never be reached, but TypeScript needs it
  throw lastError;
}
