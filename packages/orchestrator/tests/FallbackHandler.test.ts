/**
 * FallbackHandler tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { FallbackHandler } from '../src/fallback/FallbackHandler.js';

type ProviderFunction<T> = () => Promise<T>;

describe('FallbackHandler', () => {
  let handler: FallbackHandler;

  beforeEach(() => {
    handler = new FallbackHandler();
  });

  describe('Sequential Fallback', () => {
    it('should return result from first successful provider', async () => {
      const providers: ProviderFunction<string>[] = [
        vi.fn().mockResolvedValue('success1'),
        vi.fn().mockResolvedValue('success2'),
        vi.fn().mockResolvedValue('success3'),
      ];

      const result = await handler.executeWithFallback(providers, 'sequential');

      expect(result).toBe('success1');
      expect(providers[0]).toHaveBeenCalledTimes(1);
      expect(providers[1]).not.toHaveBeenCalled();
      expect(providers[2]).not.toHaveBeenCalled();
    });

    it('should try next provider if first fails', async () => {
      const providers: ProviderFunction<string>[] = [
        vi.fn().mockRejectedValue(new Error('provider1 failed')),
        vi.fn().mockResolvedValue('success2'),
        vi.fn().mockResolvedValue('success3'),
      ];

      const result = await handler.executeWithFallback(providers, 'sequential');

      expect(result).toBe('success2');
      expect(providers[0]).toHaveBeenCalledTimes(1);
      expect(providers[1]).toHaveBeenCalledTimes(1);
      expect(providers[2]).not.toHaveBeenCalled();
    });

    it('should try all providers sequentially until one succeeds', async () => {
      const providers: ProviderFunction<string>[] = [
        vi.fn().mockRejectedValue(new Error('provider1 failed')),
        vi.fn().mockRejectedValue(new Error('provider2 failed')),
        vi.fn().mockResolvedValue('success3'),
      ];

      const result = await handler.executeWithFallback(providers, 'sequential');

      expect(result).toBe('success3');
      expect(providers[0]).toHaveBeenCalledTimes(1);
      expect(providers[1]).toHaveBeenCalledTimes(1);
      expect(providers[2]).toHaveBeenCalledTimes(1);
    });

    it('should throw if all providers fail', async () => {
      const providers: ProviderFunction<string>[] = [
        vi.fn().mockRejectedValue(new Error('provider1 failed')),
        vi.fn().mockRejectedValue(new Error('provider2 failed')),
        vi.fn().mockRejectedValue(new Error('provider3 failed')),
      ];

      await expect(handler.executeWithFallback(providers, 'sequential')).rejects.toThrow(
        'All providers failed'
      );
    });
  });

  describe('Parallel-Race Fallback', () => {
    it('should return result from first provider to succeed', async () => {
      const providers: ProviderFunction<string>[] = [
        vi
          .fn()
          .mockImplementation(
            () => new Promise((resolve) => setTimeout(() => resolve('slow1'), 100))
          ),
        vi
          .fn()
          .mockImplementation(
            () => new Promise((resolve) => setTimeout(() => resolve('fast'), 10))
          ),
        vi
          .fn()
          .mockImplementation(
            () => new Promise((resolve) => setTimeout(() => resolve('slow2'), 100))
          ),
      ];

      const result = await handler.executeWithFallback(providers, 'parallel-race');

      expect(result).toBe('fast');
    });

    it('should succeed if at least one provider succeeds', async () => {
      const providers: ProviderFunction<string>[] = [
        vi.fn().mockRejectedValue(new Error('provider1 failed')),
        vi.fn().mockResolvedValue('success2'),
        vi.fn().mockRejectedValue(new Error('provider3 failed')),
      ];

      const result = await handler.executeWithFallback(providers, 'parallel-race');

      expect(result).toBe('success2');
    });

    it('should throw if all providers fail', async () => {
      const providers: ProviderFunction<string>[] = [
        vi.fn().mockRejectedValue(new Error('provider1 failed')),
        vi.fn().mockRejectedValue(new Error('provider2 failed')),
        vi.fn().mockRejectedValue(new Error('provider3 failed')),
      ];

      await expect(handler.executeWithFallback(providers, 'parallel-race')).rejects.toThrow(
        'All providers failed'
      );
    });
  });

  describe('None Strategy', () => {
    it('should try only first provider with none strategy', async () => {
      const providers: ProviderFunction<string>[] = [
        vi.fn().mockResolvedValue('success1'),
        vi.fn().mockResolvedValue('success2'),
      ];

      const result = await handler.executeWithFallback(providers, 'none');

      expect(result).toBe('success1');
      expect(providers[0]).toHaveBeenCalledTimes(1);
      expect(providers[1]).not.toHaveBeenCalled();
    });

    it('should throw immediately if first provider fails with none strategy', async () => {
      const providers: ProviderFunction<string>[] = [
        vi.fn().mockRejectedValue(new Error('provider1 failed')),
        vi.fn().mockResolvedValue('success2'),
      ];

      await expect(handler.executeWithFallback(providers, 'none')).rejects.toThrow(
        'provider1 failed'
      );

      expect(providers[1]).not.toHaveBeenCalled();
    });
  });

  describe('Retry with Exponential Backoff', () => {
    it('should retry failed provider with exponential backoff', async () => {
      let attempts = 0;
      const provider = vi.fn().mockImplementation(() => {
        attempts++;
        if (attempts < 3) {
          return Promise.reject(new Error('temporary failure'));
        }
        return Promise.resolve('success after retries');
      });

      const result = await handler.executeWithRetry(
        provider,
        3, // maxRetries
        100 // initialDelay
      );

      expect(result).toBe('success after retries');
      expect(provider).toHaveBeenCalledTimes(3);
    });

    it('should throw after max retries exhausted', async () => {
      const provider = vi.fn().mockRejectedValue(new Error('persistent failure'));

      await expect(handler.executeWithRetry(provider, 2, 10)).rejects.toThrow('persistent failure');

      expect(provider).toHaveBeenCalledTimes(3); // Initial + 2 retries
    });

    it('should succeed on first try if no error', async () => {
      const provider = vi.fn().mockResolvedValue('immediate success');

      const result = await handler.executeWithRetry(provider, 3, 100);

      expect(result).toBe('immediate success');
      expect(provider).toHaveBeenCalledTimes(1);
    });
  });

  describe('Circuit Breaker', () => {
    it('should open circuit after failure threshold', async () => {
      const providerName = 'unstable-provider';
      const provider = vi.fn().mockRejectedValue(new Error('provider error'));

      // Fail 5 times to trip circuit breaker (threshold = 5)
      for (let i = 0; i < 5; i++) {
        try {
          await handler.executeWithCircuitBreaker(providerName, provider);
        } catch {
          // Expected
        }
      }

      // Circuit should now be open
      const isOpen = handler.isCircuitOpen(providerName);
      expect(isOpen).toBe(true);
    });

    it('should reject immediately when circuit is open', async () => {
      const providerName = 'broken-provider';
      const provider = vi.fn().mockRejectedValue(new Error('provider error'));

      // Trip the circuit breaker
      for (let i = 0; i < 5; i++) {
        try {
          await handler.executeWithCircuitBreaker(providerName, provider);
        } catch {
          // Expected
        }
      }

      // Reset call count
      provider.mockClear();

      // Try again - should reject immediately without calling provider
      await expect(handler.executeWithCircuitBreaker(providerName, provider)).rejects.toThrow(
        'Circuit breaker is open'
      );

      expect(provider).not.toHaveBeenCalled();
    });

    it('should close circuit after successful request', async () => {
      const providerName = 'recovering-provider';
      let attempts = 0;
      const provider = vi.fn().mockImplementation(() => {
        attempts++;
        if (attempts <= 3) {
          return Promise.reject(new Error('temporary error'));
        }
        return Promise.resolve('recovered');
      });

      // Make 3 failed attempts
      for (let i = 0; i < 3; i++) {
        try {
          await handler.executeWithCircuitBreaker(providerName, provider);
        } catch {
          // Expected
        }
      }

      // Circuit should not be open yet (threshold is 5)
      expect(handler.isCircuitOpen(providerName)).toBe(false);

      // Next attempt succeeds
      const result = await handler.executeWithCircuitBreaker(providerName, provider);
      expect(result).toBe('recovered');

      // Circuit should remain closed
      expect(handler.isCircuitOpen(providerName)).toBe(false);
    });

    it('should allow different circuits for different providers', async () => {
      const provider1 = vi.fn().mockRejectedValue(new Error('error1'));
      const provider2 = vi.fn().mockResolvedValue('success2');

      // Trip circuit for provider1
      for (let i = 0; i < 5; i++) {
        try {
          await handler.executeWithCircuitBreaker('provider1', provider1);
        } catch {
          // Expected
        }
      }

      // provider1 circuit should be open
      expect(handler.isCircuitOpen('provider1')).toBe(true);

      // provider2 circuit should still work
      const result = await handler.executeWithCircuitBreaker('provider2', provider2);
      expect(result).toBe('success2');
      expect(handler.isCircuitOpen('provider2')).toBe(false);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty provider list', async () => {
      await expect(handler.executeWithFallback([], 'sequential')).rejects.toThrow(
        'No providers available'
      );
    });

    it('should handle single provider', async () => {
      const providers: ProviderFunction<string>[] = [vi.fn().mockResolvedValue('only-one')];

      const result = await handler.executeWithFallback(providers, 'sequential');

      expect(result).toBe('only-one');
    });
  });
});
