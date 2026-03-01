import { describe, it, expect } from 'vitest';
import { ConcurrencyBenchmark, type ConcurrencyResult } from '../src/ConcurrencyBenchmark.js';

describe('ConcurrencyBenchmark', function () {
  describe('constructor', function () {
    it('should create instance with default config', function () {
      const benchmark = new ConcurrencyBenchmark();
      expect(benchmark).toBeInstanceOf(ConcurrencyBenchmark);
    });

    it('should create instance with custom config', function () {
      const benchmark = new ConcurrencyBenchmark({
        concurrencyLevels: [2, 4, 8],
        requestsPerLevel: 20,
      });
      expect(benchmark).toBeInstanceOf(ConcurrencyBenchmark);
    });

    it('should create instance with partial config', function () {
      const benchmark = new ConcurrencyBenchmark({ requestsPerLevel: 5 });
      expect(benchmark).toBeInstanceOf(ConcurrencyBenchmark);
    });
  });

  describe('measure', function () {
    it('should return correct result structure', async function () {
      const benchmark = new ConcurrencyBenchmark({ concurrencyLevels: [1], requestsPerLevel: 3 });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'fast-op', fastOp);

      expect(result.provider).toBe('test-provider');
      expect(result.operation).toBe('fast-op');
      expect(result.concurrency).toBe(1);
      expect(result.totalRequests).toBe(3);
      expect(typeof result.successCount).toBe('number');
      expect(typeof result.failureCount).toBe('number');
      expect(typeof result.totalTimeMs).toBe('number');
      expect(typeof result.avgTimePerRequestMs).toBe('number');
      expect(typeof result.requestsPerSecond).toBe('number');
      expect(Array.isArray(result.errors)).toBe(true);
    });

    it('should count all requests as success for non-failing operations', async function () {
      const benchmark = new ConcurrencyBenchmark({ concurrencyLevels: [2], requestsPerLevel: 5 });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'success-op', fastOp);

      expect(result.successCount).toBe(5);
      expect(result.failureCount).toBe(0);
      expect(result.errors.length).toBe(0);
    });

    it('should ensure success + failure = total', async function () {
      const benchmark = new ConcurrencyBenchmark({ concurrencyLevels: [2], requestsPerLevel: 6 });
      let callCount = 0;
      const mixedOp = async function (): Promise<void> {
        callCount++;
        if (callCount % 3 === 0) {
          throw new Error('test error');
        }
      };

      const result = await benchmark.measure('test-provider', 'mixed-op', mixedOp);

      expect(result.successCount + result.failureCount).toBe(result.totalRequests);
    });

    it('should count failures for failing operations', async function () {
      const benchmark = new ConcurrencyBenchmark({ concurrencyLevels: [1], requestsPerLevel: 3 });
      const failingOp = async function (): Promise<void> {
        throw new Error('test error');
      };

      const result = await benchmark.measure('test-provider', 'fail-op', failingOp);

      expect(result.failureCount).toBe(3);
      expect(result.successCount).toBe(0);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toBe('test error');
    });

    it('should have positive requests per second', async function () {
      const benchmark = new ConcurrencyBenchmark({ concurrencyLevels: [2], requestsPerLevel: 4 });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'rps-op', fastOp);

      expect(result.requestsPerSecond).toBeGreaterThan(0);
    });

    it('should have positive total time', async function () {
      const benchmark = new ConcurrencyBenchmark({ concurrencyLevels: [1], requestsPerLevel: 3 });
      const delayedOp = async function (): Promise<void> {
        await new Promise<void>(function (resolve) {
          setTimeout(resolve, 5);
        });
      };

      const result = await benchmark.measure('test-provider', 'time-op', delayedOp);

      expect(result.totalTimeMs).toBeGreaterThan(0);
    });

    it('should use provided concurrency parameter over config', async function () {
      const benchmark = new ConcurrencyBenchmark({ concurrencyLevels: [1], requestsPerLevel: 3 });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'custom-conc', fastOp, 5);

      expect(result.concurrency).toBe(5);
    });

    it('should collect unique error messages up to 5', async function () {
      const benchmark = new ConcurrencyBenchmark({ concurrencyLevels: [1], requestsPerLevel: 10 });
      let callCount = 0;
      const multiErrorOp = async function (): Promise<void> {
        callCount++;
        throw new Error('error-' + String(callCount));
      };

      const result = await benchmark.measure('test-provider', 'multi-error', multiErrorOp);

      expect(result.errors.length).toBeLessThanOrEqual(5);
      expect(result.failureCount).toBe(10);
    });

    it('should handle concurrent execution correctly', async function () {
      const benchmark = new ConcurrencyBenchmark({ concurrencyLevels: [5], requestsPerLevel: 10 });
      const delayedOp = async function (): Promise<void> {
        await new Promise<void>(function (resolve) {
          setTimeout(resolve, 10);
        });
      };

      const result = await benchmark.measure('test-provider', 'concurrent', delayedOp);

      expect(result.totalRequests).toBe(10);
      expect(result.successCount).toBe(10);
      // With concurrency 5, 10 requests of 10ms each should take ~20ms not ~100ms
      expect(result.totalTimeMs).toBeLessThan(200);
    });

    it('should not collect duplicate error messages', async function () {
      const benchmark = new ConcurrencyBenchmark({ concurrencyLevels: [1], requestsPerLevel: 5 });
      const sameErrorOp = async function (): Promise<void> {
        throw new Error('same error');
      };

      const result = await benchmark.measure('test-provider', 'dup-error', sameErrorOp);

      expect(result.errors.length).toBe(1);
      expect(result.errors[0]).toBe('same error');
    });

    it('should calculate average time per request', async function () {
      const benchmark = new ConcurrencyBenchmark({ concurrencyLevels: [1], requestsPerLevel: 3 });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'avg-time', fastOp);

      const expectedAvg = Math.round((result.totalTimeMs / result.totalRequests) * 100) / 100;
      expect(result.avgTimePerRequestMs).toBe(expectedAvg);
    });
  });

  describe('measureAll', function () {
    it('should run benchmark at all configured concurrency levels', async function () {
      const benchmark = new ConcurrencyBenchmark({
        concurrencyLevels: [1, 2, 3],
        requestsPerLevel: 3,
      });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const results = await benchmark.measureAll('test-provider', 'all-levels', fastOp);

      expect(results.length).toBe(3);
      expect(results[0]!.concurrency).toBe(1);
      expect(results[1]!.concurrency).toBe(2);
      expect(results[2]!.concurrency).toBe(3);
    });

    it('should return empty array for empty concurrency levels', async function () {
      const benchmark = new ConcurrencyBenchmark({
        concurrencyLevels: [],
        requestsPerLevel: 3,
      });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const results = await benchmark.measureAll('test-provider', 'empty-levels', fastOp);

      expect(results.length).toBe(0);
    });
  });

  describe('formatResults', function () {
    it('should return non-empty string for valid results', function () {
      const benchmark = new ConcurrencyBenchmark();
      const results: ConcurrencyResult[] = [
        {
          provider: 'openai',
          operation: 'chat',
          concurrency: 5,
          totalRequests: 10,
          successCount: 9,
          failureCount: 1,
          totalTimeMs: 500,
          avgTimePerRequestMs: 50,
          requestsPerSecond: 20,
          errors: ['timeout'],
        },
      ];

      const formatted = benchmark.formatResults(results);

      expect(formatted.length).toBeGreaterThan(0);
      expect(formatted).toContain('openai');
      expect(formatted).toContain('chat');
    });

    it('should return message for empty results', function () {
      const benchmark = new ConcurrencyBenchmark();
      const formatted = benchmark.formatResults([]);

      expect(formatted).toBe('No concurrency results to display.');
    });
  });
});
