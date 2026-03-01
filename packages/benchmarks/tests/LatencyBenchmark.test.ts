import { describe, it, expect } from 'vitest';
import { LatencyBenchmark, type LatencyResult } from '../src/LatencyBenchmark.js';

describe('LatencyBenchmark', function () {
  describe('constructor', function () {
    it('should create instance with default config', function () {
      const benchmark = new LatencyBenchmark();
      expect(benchmark).toBeInstanceOf(LatencyBenchmark);
    });

    it('should create instance with custom config', function () {
      const benchmark = new LatencyBenchmark({
        warmupRuns: 3,
        samples: 5,
        cooldownMs: 50,
      });
      expect(benchmark).toBeInstanceOf(LatencyBenchmark);
    });

    it('should create instance with partial config', function () {
      const benchmark = new LatencyBenchmark({ samples: 3 });
      expect(benchmark).toBeInstanceOf(LatencyBenchmark);
    });
  });

  describe('measure', function () {
    it('should return correct result structure', async function () {
      const benchmark = new LatencyBenchmark({ warmupRuns: 0, samples: 3, cooldownMs: 0 });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'fast-op', fastOp);

      expect(result.provider).toBe('test-provider');
      expect(result.operation).toBe('fast-op');
      expect(result.samples).toBe(3);
      expect(typeof result.minMs).toBe('number');
      expect(typeof result.maxMs).toBe('number');
      expect(typeof result.avgMs).toBe('number');
      expect(typeof result.medianMs).toBe('number');
      expect(typeof result.p95Ms).toBe('number');
      expect(typeof result.p99Ms).toBe('number');
      expect(typeof result.stdDevMs).toBe('number');
    });

    it('should ensure min <= avg <= max', async function () {
      const benchmark = new LatencyBenchmark({ warmupRuns: 0, samples: 5, cooldownMs: 0 });
      const variableOp = async function (): Promise<void> {
        const delay = Math.random() * 5;
        await new Promise<void>(function (resolve) {
          setTimeout(resolve, delay);
        });
      };

      const result = await benchmark.measure('test-provider', 'variable-op', variableOp);

      expect(result.minMs).toBeLessThanOrEqual(result.avgMs);
      expect(result.avgMs).toBeLessThanOrEqual(result.maxMs);
    });

    it('should calculate correct median for odd number of samples', async function () {
      const benchmark = new LatencyBenchmark({ warmupRuns: 0, samples: 3, cooldownMs: 0 });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'median-odd', fastOp);

      expect(result.medianMs).toBeGreaterThanOrEqual(result.minMs);
      expect(result.medianMs).toBeLessThanOrEqual(result.maxMs);
    });

    it('should calculate correct median for even number of samples', async function () {
      const benchmark = new LatencyBenchmark({ warmupRuns: 0, samples: 4, cooldownMs: 0 });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'median-even', fastOp);

      expect(result.medianMs).toBeGreaterThanOrEqual(result.minMs);
      expect(result.medianMs).toBeLessThanOrEqual(result.maxMs);
    });

    it('should calculate p95 and p99 percentiles', async function () {
      const benchmark = new LatencyBenchmark({ warmupRuns: 0, samples: 10, cooldownMs: 0 });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'percentiles', fastOp);

      expect(result.p95Ms).toBeGreaterThanOrEqual(result.medianMs);
      expect(result.p99Ms).toBeGreaterThanOrEqual(result.p95Ms);
      expect(result.p99Ms).toBeLessThanOrEqual(result.maxMs);
    });

    it('should handle warmup runs correctly', async function () {
      let callCount = 0;
      const benchmark = new LatencyBenchmark({ warmupRuns: 2, samples: 3, cooldownMs: 0 });
      const countOp = async function (): Promise<void> {
        callCount++;
      };

      await benchmark.measure('test-provider', 'warmup', countOp);

      expect(callCount).toBe(5); // 2 warmup + 3 samples
    });

    it('should measure delayed operations with non-zero latency', async function () {
      const benchmark = new LatencyBenchmark({ warmupRuns: 0, samples: 3, cooldownMs: 0 });
      const slowOp = async function (): Promise<void> {
        await new Promise<void>(function (resolve) {
          setTimeout(resolve, 10);
        });
      };

      const result = await benchmark.measure('test-provider', 'slow-op', slowOp);

      expect(result.minMs).toBeGreaterThan(0);
      expect(result.avgMs).toBeGreaterThan(0);
    });

    it('should calculate standard deviation', async function () {
      const benchmark = new LatencyBenchmark({ warmupRuns: 0, samples: 5, cooldownMs: 0 });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'stddev', fastOp);

      expect(result.stdDevMs).toBeGreaterThanOrEqual(0);
    });

    it('should handle a single sample', async function () {
      const benchmark = new LatencyBenchmark({ warmupRuns: 0, samples: 1, cooldownMs: 0 });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'single', fastOp);

      expect(result.samples).toBe(1);
      expect(result.minMs).toBe(result.maxMs);
      expect(result.minMs).toBe(result.avgMs);
      expect(result.minMs).toBe(result.medianMs);
      expect(result.stdDevMs).toBe(0);
    });

    it('should round values to 2 decimal places', async function () {
      const benchmark = new LatencyBenchmark({ warmupRuns: 0, samples: 3, cooldownMs: 0 });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'rounding', fastOp);

      const decimalPlaces = function (num: number): number {
        const str = String(num);
        const dotIndex = str.indexOf('.');
        if (dotIndex === -1) return 0;
        return str.length - dotIndex - 1;
      };

      expect(decimalPlaces(result.minMs)).toBeLessThanOrEqual(2);
      expect(decimalPlaces(result.maxMs)).toBeLessThanOrEqual(2);
      expect(decimalPlaces(result.avgMs)).toBeLessThanOrEqual(2);
    });

    it('should handle all values being identical', async function () {
      const benchmark = new LatencyBenchmark({ warmupRuns: 0, samples: 3, cooldownMs: 0 });
      const fastOp = async function (): Promise<void> {
        /* instant - near zero */
      };

      const result = await benchmark.measure('test-provider', 'identical', fastOp);

      expect(result.minMs).toBeLessThanOrEqual(result.maxMs);
      expect(result.stdDevMs).toBeGreaterThanOrEqual(0);
    });

    it('should measure with cooldown between samples', async function () {
      const benchmark = new LatencyBenchmark({ warmupRuns: 0, samples: 2, cooldownMs: 10 });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const start = Date.now();
      await benchmark.measure('test-provider', 'cooldown', fastOp);
      const elapsed = Date.now() - start;

      // At least 1 cooldown period (between 2 samples) minus some tolerance
      expect(elapsed).toBeGreaterThanOrEqual(5);
    });

    it('should have p95 between median and max', async function () {
      const benchmark = new LatencyBenchmark({ warmupRuns: 0, samples: 20, cooldownMs: 0 });
      let counter = 0;
      const variableOp = async function (): Promise<void> {
        counter++;
        if (counter % 5 === 0) {
          await new Promise<void>(function (resolve) {
            setTimeout(resolve, 5);
          });
        }
      };

      const result = await benchmark.measure('test-provider', 'p95-check', variableOp);

      expect(result.p95Ms).toBeGreaterThanOrEqual(result.minMs);
      expect(result.p95Ms).toBeLessThanOrEqual(result.maxMs);
    });

    it('should return positive sample count', async function () {
      const benchmark = new LatencyBenchmark({ warmupRuns: 0, samples: 7, cooldownMs: 0 });
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'count', fastOp);

      expect(result.samples).toBe(7);
    });
  });

  describe('formatResults', function () {
    it('should return non-empty string for valid results', function () {
      const benchmark = new LatencyBenchmark();
      const results: LatencyResult[] = [
        {
          provider: 'openai',
          operation: 'chat',
          samples: 10,
          minMs: 100,
          maxMs: 500,
          avgMs: 250,
          medianMs: 240,
          p95Ms: 450,
          p99Ms: 490,
          stdDevMs: 120,
        },
      ];

      const formatted = benchmark.formatResults(results);

      expect(formatted.length).toBeGreaterThan(0);
      expect(formatted).toContain('openai');
      expect(formatted).toContain('chat');
    });

    it('should return message for empty results', function () {
      const benchmark = new LatencyBenchmark();
      const formatted = benchmark.formatResults([]);

      expect(formatted).toBe('No latency results to display.');
    });

    it('should format multiple results', function () {
      const benchmark = new LatencyBenchmark();
      const results: LatencyResult[] = [
        {
          provider: 'openai',
          operation: 'chat',
          samples: 10,
          minMs: 100,
          maxMs: 500,
          avgMs: 250,
          medianMs: 240,
          p95Ms: 450,
          p99Ms: 490,
          stdDevMs: 120,
        },
        {
          provider: 'claude',
          operation: 'complete',
          samples: 5,
          minMs: 200,
          maxMs: 600,
          avgMs: 350,
          medianMs: 340,
          p95Ms: 550,
          p99Ms: 590,
          stdDevMs: 140,
        },
      ];

      const formatted = benchmark.formatResults(results);

      expect(formatted).toContain('openai');
      expect(formatted).toContain('claude');
      expect(formatted).toContain('chat');
      expect(formatted).toContain('complete');
    });
  });
});
