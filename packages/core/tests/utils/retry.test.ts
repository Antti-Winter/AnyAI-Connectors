/**
 * Tests for retry utility
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { retry, RetryOptions } from '../../src/utils/retry.js';

interface ErrorWithStatusCode extends Error {
  statusCode?: number;
}

interface ErrorWithCode extends Error {
  code?: string;
}

describe('retry', () => {
  let attemptCount: number;

  beforeEach(() => {
    attemptCount = 0;
    vi.clearAllMocks();
  });

  describe('Basic retry functionality', () => {
    it('should return result on first success', async (): Promise<void> => {
      const fn = async (): Promise<string> => {
        attemptCount++;
        return 'success';
      };

      const result = await retry(fn);
      expect(result).toBe('success');
      expect(attemptCount).toBe(1);
    });

    it('should retry on failure and eventually succeed', async (): Promise<void> => {
      const fn = async (): Promise<string> => {
        attemptCount++;
        if (attemptCount < 3) {
          throw new Error('Temporary failure');
        }
        return 'success';
      };

      const options: RetryOptions = {
        maxRetries: 3,
        initialDelay: 10,
      };

      const result = await retry(fn, options);
      expect(result).toBe('success');
      expect(attemptCount).toBe(3);
    });

    it('should throw after max retries exceeded', async (): Promise<void> => {
      const fn = async (): Promise<string> => {
        attemptCount++;
        throw new Error('Persistent failure');
      };

      const options: RetryOptions = {
        maxRetries: 3,
        initialDelay: 10,
      };

      await expect(retry(fn, options)).rejects.toThrow('Persistent failure');
      expect(attemptCount).toBe(4); // Initial attempt + 3 retries
    });

    it('should work with no retries (maxRetries = 0)', async (): Promise<void> => {
      const fn = async (): Promise<string> => {
        attemptCount++;
        throw new Error('Failure');
      };

      const options: RetryOptions = {
        maxRetries: 0,
        initialDelay: 10,
      };

      await expect(retry(fn, options)).rejects.toThrow('Failure');
      expect(attemptCount).toBe(1);
    });
  });

  describe('Delay and backoff', () => {
    it('should use exponential backoff by default', async (): Promise<void> => {
      const delays: number[] = [];
      const startTime = Date.now();

      const fn = async (): Promise<string> => {
        if (attemptCount > 0) {
          delays.push(Date.now() - startTime - delays.reduce((a, b) => a + b, 0));
        }
        attemptCount++;
        if (attemptCount < 4) {
          throw new Error('Retry');
        }
        return 'success';
      };

      const options: RetryOptions = {
        maxRetries: 3,
        initialDelay: 100,
        backoffMultiplier: 2,
      };

      await retry(fn, options);

      // Delays should roughly double each time (allowing for timing variance)
      expect(delays[0]).toBeGreaterThanOrEqual(80);
      expect(delays[1]).toBeGreaterThanOrEqual(170);
      expect(delays[2]).toBeGreaterThanOrEqual(340);
    });

    it('should respect maxDelay', async (): Promise<void> => {
      const delays: number[] = [];
      const startTime = Date.now();

      const fn = async (): Promise<string> => {
        if (attemptCount > 0) {
          delays.push(Date.now() - startTime - delays.reduce((a, b) => a + b, 0));
        }
        attemptCount++;
        if (attemptCount < 4) {
          throw new Error('Retry');
        }
        return 'success';
      };

      const options: RetryOptions = {
        maxRetries: 3,
        initialDelay: 100,
        maxDelay: 150,
        backoffMultiplier: 2,
      };

      await retry(fn, options);

      // All delays should be capped at maxDelay
      delays.forEach((delay) => {
        expect(delay).toBeLessThanOrEqual(170); // Allow more variance for timing
      });
    });

    it('should support linear backoff (multiplier = 1)', async (): Promise<void> => {
      const delays: number[] = [];
      const startTime = Date.now();

      const fn = async (): Promise<string> => {
        if (attemptCount > 0) {
          delays.push(Date.now() - startTime - delays.reduce((a, b) => a + b, 0));
        }
        attemptCount++;
        if (attemptCount < 3) {
          throw new Error('Retry');
        }
        return 'success';
      };

      const options: RetryOptions = {
        maxRetries: 2,
        initialDelay: 50,
        backoffMultiplier: 1,
      };

      await retry(fn, options);

      // All delays should be approximately equal
      delays.forEach((delay) => {
        expect(delay).toBeGreaterThanOrEqual(40);
        expect(delay).toBeLessThanOrEqual(70);
      });
    });
  });

  describe('Retry condition', () => {
    it('should use custom shouldRetry predicate', async (): Promise<void> => {
      const fn = async (): Promise<string> => {
        attemptCount++;
        if (attemptCount === 1) {
          throw new Error('RETRYABLE_ERROR');
        }
        if (attemptCount === 2) {
          throw new Error('FATAL_ERROR');
        }
        return 'success';
      };

      const options: RetryOptions = {
        maxRetries: 3,
        initialDelay: 10,
        shouldRetry: (error: Error): boolean => error.message.includes('RETRYABLE'),
      };

      // Should fail on second attempt (FATAL_ERROR)
      await expect(retry(fn, options)).rejects.toThrow('FATAL_ERROR');
      expect(attemptCount).toBe(2); // First attempt + 1 retry
    });

    it('should not retry when shouldRetry returns false', async (): Promise<void> => {
      const fn = async (): Promise<string> => {
        attemptCount++;
        throw new Error('Do not retry');
      };

      const options: RetryOptions = {
        maxRetries: 3,
        initialDelay: 10,
        shouldRetry: (): boolean => false,
      };

      await expect(retry(fn, options)).rejects.toThrow('Do not retry');
      expect(attemptCount).toBe(1); // Only initial attempt
    });

    it('should retry when shouldRetry returns true', async (): Promise<void> => {
      const fn = async (): Promise<string> => {
        attemptCount++;
        if (attemptCount < 3) {
          throw new Error('Retry this');
        }
        return 'success';
      };

      const options: RetryOptions = {
        maxRetries: 3,
        initialDelay: 10,
        shouldRetry: (): boolean => true,
      };

      const result = await retry(fn, options);
      expect(result).toBe('success');
      expect(attemptCount).toBe(3);
    });
  });

  describe('onRetry callback', () => {
    it('should call onRetry before each retry', async (): Promise<void> => {
      const onRetryCalls: Array<{ attempt: number; error: Error }> = [];

      const fn = async (): Promise<string> => {
        attemptCount++;
        if (attemptCount < 3) {
          throw new Error(`Attempt ${attemptCount}`);
        }
        return 'success';
      };

      const options: RetryOptions = {
        maxRetries: 3,
        initialDelay: 10,
        onRetry: (error, attempt): void => {
          onRetryCalls.push({ attempt, error });
        },
      };

      await retry(fn, options);

      expect(onRetryCalls).toHaveLength(2); // 2 retries
      expect(onRetryCalls[0].attempt).toBe(1);
      expect(onRetryCalls[0].error.message).toBe('Attempt 1');
      expect(onRetryCalls[1].attempt).toBe(2);
      expect(onRetryCalls[1].error.message).toBe('Attempt 2');
    });

    it('should provide attempt number and error to onRetry', async (): Promise<void> => {
      const fn = async (): Promise<string> => {
        attemptCount++;
        if (attemptCount < 2) {
          throw new Error('Test error');
        }
        return 'success';
      };

      let capturedAttempt = 0;
      let capturedError: Error | null = null;

      const options: RetryOptions = {
        maxRetries: 2,
        initialDelay: 10,
        onRetry: (error, attempt): void => {
          capturedAttempt = attempt;
          capturedError = error;
        },
      };

      await retry(fn, options);

      expect(capturedAttempt).toBe(1);
      expect(capturedError).toBeInstanceOf(Error);
      expect(capturedError?.message).toBe('Test error');
    });
  });

  describe('Default options', () => {
    it(
      'should use default maxRetries (3)',
      async (): Promise<void> => {
        const fn = async (): Promise<string> => {
          attemptCount++;
          throw new Error('Always fail');
        };

        await expect(retry(fn, { initialDelay: 10 })).rejects.toThrow('Always fail');
        expect(attemptCount).toBe(4); // Initial + 3 retries
      },
      { timeout: 1000 }
    );

    it('should use default initialDelay (1000ms)', async (): Promise<void> => {
      const startTime = Date.now();
      let firstRetryDelay = 0;

      const fn = async (): Promise<string> => {
        if (attemptCount === 1) {
          firstRetryDelay = Date.now() - startTime;
        }
        attemptCount++;
        if (attemptCount < 2) {
          throw new Error('Retry');
        }
        return 'success';
      };

      await retry(fn);

      expect(firstRetryDelay).toBeGreaterThanOrEqual(950); // Allow small variance
    });

    it('should use default backoffMultiplier (2)', async (): Promise<void> => {
      const delays: number[] = [];
      const startTime = Date.now();

      const fn = async (): Promise<string> => {
        if (attemptCount > 0) {
          delays.push(Date.now() - startTime - delays.reduce((a, b) => a + b, 0));
        }
        attemptCount++;
        if (attemptCount < 3) {
          throw new Error('Retry');
        }
        return 'success';
      };

      const options: RetryOptions = {
        initialDelay: 100, // Override only initial delay for faster test
      };

      await retry(fn, options);

      // Should roughly double each time (allow 10% variance)
      expect(delays[1]).toBeGreaterThanOrEqual(delays[0] * 1.7);
    });
  });

  describe('Real-world scenarios', () => {
    it('should handle API rate limit errors', async (): Promise<void> => {
      const fn = async (): Promise<{ data: string }> => {
        attemptCount++;
        if (attemptCount < 3) {
          const error: ErrorWithStatusCode = new Error('Rate limit exceeded');
          error.statusCode = 429;
          throw error;
        }
        return { data: 'success' };
      };

      const options: RetryOptions = {
        maxRetries: 3,
        initialDelay: 10,
        shouldRetry: (error: Error): boolean => {
          const statusCodeError = error as ErrorWithStatusCode;
          return statusCodeError.statusCode === 429;
        },
        onRetry: (error: Error, attempt: number): void => {
          // Silently log for test purposes
          void error;
          void attempt;
        },
      };

      const result = await retry(fn, options);
      expect(result).toEqual({ data: 'success' });
      expect(attemptCount).toBe(3);
    });

    it('should handle network timeouts', async (): Promise<void> => {
      const fn = async (): Promise<string> => {
        attemptCount++;
        if (attemptCount < 2) {
          const error: ErrorWithCode = new Error('ETIMEDOUT');
          error.code = 'ETIMEDOUT';
          throw error;
        }
        return 'success';
      };

      const options: RetryOptions = {
        maxRetries: 3,
        initialDelay: 10,
        shouldRetry: (error: Error): boolean => {
          const codeError = error as ErrorWithCode;
          return codeError.code === 'ETIMEDOUT' || codeError.code === 'ECONNRESET';
        },
      };

      const result = await retry(fn, options);
      expect(result).toBe('success');
    });

    it('should not retry on authentication errors', async (): Promise<void> => {
      const fn = async (): Promise<string> => {
        attemptCount++;
        const error: ErrorWithStatusCode = new Error('Unauthorized');
        error.statusCode = 401;
        throw error;
      };

      const options: RetryOptions = {
        maxRetries: 3,
        initialDelay: 10,
        shouldRetry: (error: Error): boolean => {
          const statusCodeError = error as ErrorWithStatusCode;
          // Don't retry 4xx errors except 429
          return statusCodeError.statusCode === 429;
        },
      };

      await expect(retry(fn, options)).rejects.toThrow('Unauthorized');
      expect(attemptCount).toBe(1); // No retries
    });
  });

  describe('Edge cases', () => {
    it('should handle synchronous errors', async (): Promise<void> => {
      const fn = async (): Promise<string> => {
        attemptCount++;
        throw new Error('Sync error');
      };

      await expect(retry(fn, { maxRetries: 1, initialDelay: 10 })).rejects.toThrow('Sync error');
      expect(attemptCount).toBe(2);
    });

    it('should handle functions that return undefined', async (): Promise<void> => {
      const fn = async (): Promise<undefined> => {
        attemptCount++;
        return undefined;
      };

      const result = await retry(fn);
      expect(result).toBeUndefined();
      expect(attemptCount).toBe(1);
    });

    it('should handle functions that return null', async (): Promise<void> => {
      const fn = async (): Promise<null> => {
        attemptCount++;
        return null;
      };

      const result = await retry(fn);
      expect(result).toBeNull();
      expect(attemptCount).toBe(1);
    });

    it('should handle very short delays', async (): Promise<void> => {
      const fn = async (): Promise<string> => {
        attemptCount++;
        if (attemptCount < 2) {
          throw new Error('Retry');
        }
        return 'success';
      };

      const options: RetryOptions = {
        maxRetries: 1,
        initialDelay: 1, // 1ms
      };

      const result = await retry(fn, options);
      expect(result).toBe('success');
    });

    it('should handle zero initial delay', async (): Promise<void> => {
      const fn = async (): Promise<string> => {
        attemptCount++;
        if (attemptCount < 2) {
          throw new Error('Retry');
        }
        return 'success';
      };

      const options: RetryOptions = {
        maxRetries: 1,
        initialDelay: 0,
      };

      const result = await retry(fn, options);
      expect(result).toBe('success');
    });
  });

  describe('Type safety', () => {
    it('should preserve return type', async (): Promise<void> => {
      interface User {
        id: number;
        name: string;
      }

      const fn = async (): Promise<User> => {
        return { id: 1, name: 'Test' };
      };

      const result = await retry(fn);

      // TypeScript should infer result as User
      expect(result.id).toBe(1);
      expect(result.name).toBe('Test');
    });

    it('should work with generic types', async (): Promise<void> => {
      const fn = async <T>(value: T): Promise<T> => {
        return value;
      };

      const result = await retry((): Promise<string> => fn('test'));
      expect(result).toBe('test');
    });
  });
});
