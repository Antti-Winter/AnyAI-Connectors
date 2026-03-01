/**
 * Concurrency benchmark for testing concurrent request handling.
 * Measures success/failure rates, throughput, and error collection
 * under various concurrency levels.
 * @module ConcurrencyBenchmark
 */

import { performance } from 'perf_hooks';

/**
 * Result of a concurrency benchmark measurement.
 */
export interface ConcurrencyResult {
  /** Provider name */
  provider: string;
  /** Operation name */
  operation: string;
  /** Number of concurrent operations */
  concurrency: number;
  /** Total number of requests executed */
  totalRequests: number;
  /** Number of successful requests */
  successCount: number;
  /** Number of failed requests */
  failureCount: number;
  /** Total wall-clock time in milliseconds */
  totalTimeMs: number;
  /** Average time per request in milliseconds */
  avgTimePerRequestMs: number;
  /** Number of requests completed per second */
  requestsPerSecond: number;
  /** Unique error messages (max 5) */
  errors: string[];
}

/**
 * Configuration for concurrency benchmark runs.
 */
export interface ConcurrencyBenchmarkConfig {
  /** Concurrency levels to test (default: [1, 5, 10]) */
  concurrencyLevels: number[];
  /** Number of requests per concurrency level (default: 10) */
  requestsPerLevel: number;
}

/** Default concurrency benchmark configuration */
const DEFAULT_CONFIG: ConcurrencyBenchmarkConfig = {
  concurrencyLevels: [1, 5, 10],
  requestsPerLevel: 10,
};

/** Maximum number of unique error messages to collect */
const MAX_ERRORS = 5;

/**
 * Benchmark class for measuring concurrent operation handling.
 */
export class ConcurrencyBenchmark {
  private config: ConcurrencyBenchmarkConfig;

  /**
   * Creates a new ConcurrencyBenchmark instance.
   * @param config - Optional partial configuration to override defaults
   */
  constructor(config?: Partial<ConcurrencyBenchmarkConfig>) {
    this.config = {
      concurrencyLevels:
        config && config.concurrencyLevels !== undefined
          ? config.concurrencyLevels
          : DEFAULT_CONFIG.concurrencyLevels,
      requestsPerLevel:
        config && config.requestsPerLevel !== undefined
          ? config.requestsPerLevel
          : DEFAULT_CONFIG.requestsPerLevel,
    };
  }

  /**
   * Measures concurrent execution of an async operation at a specific concurrency level.
   * Uses a semaphore pattern to maintain exactly N concurrent operations at a time.
   * @param provider - The provider name being benchmarked
   * @param operation - The operation name being benchmarked
   * @param fn - The async function to execute concurrently
   * @param concurrency - The concurrency level (defaults to first configured level)
   * @returns A ConcurrencyResult with success/failure stats
   */
  async measure(
    provider: string,
    operation: string,
    fn: () => Promise<void>,
    concurrency?: number
  ): Promise<ConcurrencyResult> {
    const concurrencyLevel =
      concurrency !== undefined ? concurrency : (this.config.concurrencyLevels[0] as number);
    const totalRequests = this.config.requestsPerLevel;

    let successCount = 0;
    let failureCount = 0;
    const errors: string[] = [];
    let activeCount = 0;
    let completedCount = 0;

    const start = performance.now();

    await new Promise<void>(function (resolveAll) {
      let launched = 0;

      function launchNext(): void {
        while (activeCount < concurrencyLevel && launched < totalRequests) {
          activeCount++;
          launched++;
          fn()
            .then(function () {
              successCount++;
            })
            .catch(function (err: Error) {
              failureCount++;
              const msg = err.message || 'Unknown error';
              if (errors.indexOf(msg) === -1 && errors.length < MAX_ERRORS) {
                errors.push(msg);
              }
            })
            .finally(function () {
              activeCount--;
              completedCount++;
              if (completedCount >= totalRequests) {
                resolveAll();
              } else {
                launchNext();
              }
            });
        }
      }

      launchNext();
    });

    const end = performance.now();
    const totalTimeMs = end - start;
    const avgTimePerRequest = totalTimeMs / totalRequests;
    const requestsPerSecond = totalTimeMs > 0 ? totalRequests / (totalTimeMs / 1000) : 0;

    return {
      provider: provider,
      operation: operation,
      concurrency: concurrencyLevel,
      totalRequests: totalRequests,
      successCount: successCount,
      failureCount: failureCount,
      totalTimeMs: Math.round(totalTimeMs * 100) / 100,
      avgTimePerRequestMs: Math.round(avgTimePerRequest * 100) / 100,
      requestsPerSecond: Math.round(requestsPerSecond * 100) / 100,
      errors: errors,
    };
  }

  /**
   * Runs the benchmark across all configured concurrency levels.
   * @param provider - The provider name being benchmarked
   * @param operation - The operation name being benchmarked
   * @param fn - The async function to execute concurrently
   * @returns Array of ConcurrencyResult, one per concurrency level
   */
  async measureAll(
    provider: string,
    operation: string,
    fn: () => Promise<void>
  ): Promise<ConcurrencyResult[]> {
    const results: ConcurrencyResult[] = [];
    for (let i = 0; i < this.config.concurrencyLevels.length; i++) {
      const level = this.config.concurrencyLevels[i] as number;
      const result = await this.measure(provider, operation, fn, level);
      results.push(result);
    }
    return results;
  }

  /**
   * Formats an array of ConcurrencyResult into a readable ASCII table.
   * @param results - Array of ConcurrencyResult to format
   * @returns Formatted table string
   */
  formatResults(results: ConcurrencyResult[]): string {
    if (results.length === 0) {
      return 'No concurrency results to display.';
    }

    const header =
      'Provider'.padEnd(20) +
      'Operation'.padEnd(20) +
      'Conc'.padStart(6) +
      'Total'.padStart(8) +
      'Success'.padStart(8) +
      'Fail'.padStart(8) +
      'Time(ms)'.padStart(12) +
      'Avg(ms)'.padStart(10) +
      'Req/s'.padStart(10);

    const separator = '-'.repeat(header.length);

    const rows: string[] = [];
    for (let i = 0; i < results.length; i++) {
      const r = results[i] as ConcurrencyResult;
      const row =
        r.provider.padEnd(20) +
        r.operation.padEnd(20) +
        String(r.concurrency).padStart(6) +
        String(r.totalRequests).padStart(8) +
        String(r.successCount).padStart(8) +
        String(r.failureCount).padStart(8) +
        String(r.totalTimeMs).padStart(12) +
        String(r.avgTimePerRequestMs).padStart(10) +
        String(r.requestsPerSecond).padStart(10);
      rows.push(row);
    }

    return separator + '\n' + header + '\n' + separator + '\n' + rows.join('\n') + '\n' + separator;
  }
}
