/**
 * Fallback Handler
 *
 * Manages fallback strategies, retry logic, and circuit breaker patterns.
 */

import type { FallbackStrategy } from '../types/config.js';

/**
 * Circuit breaker state for a provider
 */
interface CircuitBreakerState {
  failures: number;
  lastFailureTime: Date | null;
  isOpen: boolean;
}

/**
 * Generic provider function type
 */
type ProviderFunction<T> = () => Promise<T>;

export class FallbackHandler {
  private readonly circuitBreakers: Map<string, CircuitBreakerState> = new Map();
  private readonly failureThreshold = 5;
  private readonly resetTimeout = 60000; // 60 seconds

  /**
   * Executes a request with fallback strategy
   *
   * @param providers - Array of provider functions to try
   * @param strategy - Fallback strategy to use
   * @returns Promise with result from successful provider
   * @throws Error if all providers fail
   */
  public async executeWithFallback<T>(
    providers: ProviderFunction<T>[],
    strategy: FallbackStrategy
  ): Promise<T> {
    if (providers.length === 0) {
      throw new Error('No providers available');
    }

    switch (strategy) {
      case 'sequential':
        return await this.executeSequential(providers);
      case 'parallel-race':
        return await this.executeParallelRace(providers);
      case 'none':
        return await this.executeNone(providers);
      default:
        throw new Error(`Unknown fallback strategy: ${strategy as string}`);
    }
  }

  /**
   * Executes providers sequentially until one succeeds
   */
  private async executeSequential<T>(providers: ProviderFunction<T>[]): Promise<T> {
    const errors: Error[] = [];

    for (const provider of providers) {
      try {
        return await provider();
      } catch (error) {
        errors.push(error as Error);
      }
    }

    throw new Error(`All providers failed: ${errors.map((e) => e.message).join(', ')}`);
  }

  /**
   * Executes all providers in parallel, returns first success
   */
  private async executeParallelRace<T>(providers: ProviderFunction<T>[]): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      let settledCount = 0;
      const errors: Error[] = [];
      let resolved = false;

      providers.forEach((provider) => {
        provider()
          .then((result) => {
            if (!resolved) {
              resolved = true;
              resolve(result);
            }
          })
          .catch((error) => {
            errors.push(error as Error);
            settledCount++;

            // If all providers have failed, reject
            if (settledCount === providers.length && !resolved) {
              reject(new Error(`All providers failed: ${errors.map((e) => e.message).join(', ')}`));
            }
          });
      });
    });
  }

  /**
   * Executes only the first provider (no fallback)
   */
  private async executeNone<T>(providers: ProviderFunction<T>[]): Promise<T> {
    const firstProvider = providers[0];
    if (!firstProvider) {
      throw new Error('No providers available');
    }
    return await firstProvider();
  }

  /**
   * Executes a provider with retry and exponential backoff
   *
   * @param provider - Provider function to execute
   * @param maxRetries - Maximum number of retry attempts
   * @param initialDelay - Initial delay in milliseconds
   * @returns Promise with result
   * @throws Error if all retries exhausted
   */
  public async executeWithRetry<T>(
    provider: ProviderFunction<T>,
    maxRetries: number,
    initialDelay: number
  ): Promise<T> {
    let lastError: Error | null = null;
    let delay = initialDelay;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await provider();
      } catch (error) {
        lastError = error as Error;

        // Don't delay after last attempt
        if (attempt < maxRetries) {
          await this.sleep(delay);
          delay *= 2; // Exponential backoff
        }
      }
    }

    throw lastError;
  }

  /**
   * Executes a provider with circuit breaker pattern
   *
   * @param providerName - Name of the provider (for tracking)
   * @param provider - Provider function to execute
   * @returns Promise with result
   * @throws Error if circuit is open or provider fails
   */
  public async executeWithCircuitBreaker<T>(
    providerName: string,
    provider: ProviderFunction<T>
  ): Promise<T> {
    const state = this.getOrCreateCircuitState(providerName);

    // Check if circuit is open
    if (state.isOpen) {
      // Check if reset timeout has passed
      if (
        state.lastFailureTime &&
        Date.now() - state.lastFailureTime.getTime() > this.resetTimeout
      ) {
        // Try to close the circuit (half-open state)
        state.isOpen = false;
        state.failures = 0;
      } else {
        throw new Error(`Circuit breaker is open for provider: ${providerName}`);
      }
    }

    try {
      const result = await provider();
      // Success - reset failures
      state.failures = 0;
      state.lastFailureTime = null;
      state.isOpen = false;
      return result;
    } catch (error) {
      // Failure - increment counter
      state.failures++;
      state.lastFailureTime = new Date();

      // Check if threshold exceeded
      if (state.failures >= this.failureThreshold) {
        state.isOpen = true;
      }

      throw error;
    }
  }

  /**
   * Checks if circuit breaker is open for a provider
   *
   * @param providerName - Name of the provider
   * @returns True if circuit is open
   */
  public isCircuitOpen(providerName: string): boolean {
    const state = this.circuitBreakers.get(providerName);
    return state?.isOpen ?? false;
  }

  /**
   * Gets or creates circuit breaker state for a provider
   */
  private getOrCreateCircuitState(providerName: string): CircuitBreakerState {
    let state = this.circuitBreakers.get(providerName);

    if (!state) {
      state = {
        failures: 0,
        lastFailureTime: null,
        isOpen: false,
      };
      this.circuitBreakers.set(providerName, state);
    }

    return state;
  }

  /**
   * Sleep utility for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
