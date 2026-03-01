import { describe, it, expect } from 'vitest';
import {
  ThroughputBenchmark,
  type ThroughputResult,
  type ThroughputData,
} from '../src/ThroughputBenchmark.js';

describe('ThroughputBenchmark', function () {
  describe('constructor', function () {
    it('should create instance', function () {
      const benchmark = new ThroughputBenchmark();
      expect(benchmark).toBeInstanceOf(ThroughputBenchmark);
    });
  });

  describe('measure', function () {
    it('should return correct result structure', async function () {
      const benchmark = new ThroughputBenchmark();
      const dataOp = async function (): Promise<ThroughputData> {
        return { bytes: 1024, tokens: 100 };
      };

      const result = await benchmark.measure('test-provider', 'data-op', dataOp);

      expect(result.provider).toBe('test-provider');
      expect(result.operation).toBe('data-op');
      expect(result.totalBytes).toBe(1024);
      expect(result.tokensProcessed).toBe(100);
      expect(typeof result.totalTimeMs).toBe('number');
      expect(typeof result.bytesPerSecond).toBe('number');
      expect(typeof result.tokensPerSecond).toBe('number');
    });

    it('should have positive bytes per second', async function () {
      const benchmark = new ThroughputBenchmark();
      const dataOp = async function (): Promise<ThroughputData> {
        await new Promise<void>(function (resolve) {
          setTimeout(resolve, 5);
        });
        return { bytes: 10240, tokens: 500 };
      };

      const result = await benchmark.measure('test-provider', 'bps-op', dataOp);

      expect(result.bytesPerSecond).toBeGreaterThan(0);
    });

    it('should have positive tokens per second', async function () {
      const benchmark = new ThroughputBenchmark();
      const dataOp = async function (): Promise<ThroughputData> {
        await new Promise<void>(function (resolve) {
          setTimeout(resolve, 5);
        });
        return { bytes: 5000, tokens: 250 };
      };

      const result = await benchmark.measure('test-provider', 'tps-op', dataOp);

      expect(result.tokensPerSecond).toBeGreaterThan(0);
    });

    it('should have positive total time', async function () {
      const benchmark = new ThroughputBenchmark();
      const dataOp = async function (): Promise<ThroughputData> {
        await new Promise<void>(function (resolve) {
          setTimeout(resolve, 5);
        });
        return { bytes: 1024, tokens: 50 };
      };

      const result = await benchmark.measure('test-provider', 'time-op', dataOp);

      expect(result.totalTimeMs).toBeGreaterThan(0);
    });

    it('should handle zero bytes', async function () {
      const benchmark = new ThroughputBenchmark();
      const dataOp = async function (): Promise<ThroughputData> {
        return { bytes: 0, tokens: 0 };
      };

      const result = await benchmark.measure('test-provider', 'zero-op', dataOp);

      expect(result.totalBytes).toBe(0);
      expect(result.tokensProcessed).toBe(0);
    });

    it('should handle large data volumes', async function () {
      const benchmark = new ThroughputBenchmark();
      const largeDataOp = async function (): Promise<ThroughputData> {
        return { bytes: 1024 * 1024 * 10, tokens: 50000 };
      };

      const result = await benchmark.measure('test-provider', 'large-op', largeDataOp);

      expect(result.totalBytes).toBe(1024 * 1024 * 10);
      expect(result.tokensProcessed).toBe(50000);
      expect(result.bytesPerSecond).toBeGreaterThan(0);
    });

    it('should round values to 2 decimal places', async function () {
      const benchmark = new ThroughputBenchmark();
      const dataOp = async function (): Promise<ThroughputData> {
        await new Promise<void>(function (resolve) {
          setTimeout(resolve, 3);
        });
        return { bytes: 1234, tokens: 567 };
      };

      const result = await benchmark.measure('test-provider', 'round-op', dataOp);

      const decimalPlaces = function (num: number): number {
        const str = String(num);
        const dotIndex = str.indexOf('.');
        if (dotIndex === -1) return 0;
        return str.length - dotIndex - 1;
      };

      expect(decimalPlaces(result.totalTimeMs)).toBeLessThanOrEqual(2);
      expect(decimalPlaces(result.bytesPerSecond)).toBeLessThanOrEqual(2);
      expect(decimalPlaces(result.tokensPerSecond)).toBeLessThanOrEqual(2);
    });
  });

  describe('formatThroughput', function () {
    it('should format as KB/s when under 1MB/s', function () {
      const benchmark = new ThroughputBenchmark();
      const formatted = benchmark.formatThroughput(512 * 1024);

      expect(formatted).toBe('512.00 KB/s');
    });

    it('should format as MB/s when 1MB/s or more', function () {
      const benchmark = new ThroughputBenchmark();
      const formatted = benchmark.formatThroughput(2.5 * 1024 * 1024);

      expect(formatted).toBe('2.50 MB/s');
    });

    it('should handle zero throughput', function () {
      const benchmark = new ThroughputBenchmark();
      const formatted = benchmark.formatThroughput(0);

      expect(formatted).toBe('0.00 KB/s');
    });
  });

  describe('formatResults', function () {
    it('should return non-empty string for valid results', function () {
      const benchmark = new ThroughputBenchmark();
      const results: ThroughputResult[] = [
        {
          provider: 'openai',
          operation: 'stream',
          totalBytes: 102400,
          totalTimeMs: 500,
          bytesPerSecond: 204800,
          tokensProcessed: 5000,
          tokensPerSecond: 10000,
        },
      ];

      const formatted = benchmark.formatResults(results);

      expect(formatted.length).toBeGreaterThan(0);
      expect(formatted).toContain('openai');
      expect(formatted).toContain('stream');
    });

    it('should return message for empty results', function () {
      const benchmark = new ThroughputBenchmark();
      const formatted = benchmark.formatResults([]);

      expect(formatted).toBe('No throughput results to display.');
    });
  });
});
