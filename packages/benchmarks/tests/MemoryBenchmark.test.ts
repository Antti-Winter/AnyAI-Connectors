import { describe, it, expect } from 'vitest';
import { MemoryBenchmark, type MemoryResult } from '../src/MemoryBenchmark.js';

describe('MemoryBenchmark', function () {
  describe('constructor', function () {
    it('should create instance', function () {
      const benchmark = new MemoryBenchmark();
      expect(benchmark).toBeInstanceOf(MemoryBenchmark);
    });
  });

  describe('measure', function () {
    it('should return correct result structure', async function () {
      const benchmark = new MemoryBenchmark();
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'fast-op', fastOp);

      expect(result.provider).toBe('test-provider');
      expect(result.operation).toBe('fast-op');
      expect(typeof result.heapUsedBefore).toBe('number');
      expect(typeof result.heapUsedAfter).toBe('number');
      expect(typeof result.heapUsedDelta).toBe('number');
      expect(typeof result.externalBefore).toBe('number');
      expect(typeof result.externalAfter).toBe('number');
      expect(typeof result.rss).toBe('number');
    });

    it('should have positive heapUsedBefore and heapUsedAfter', async function () {
      const benchmark = new MemoryBenchmark();
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'heap-check', fastOp);

      expect(result.heapUsedBefore).toBeGreaterThan(0);
      expect(result.heapUsedAfter).toBeGreaterThan(0);
    });

    it('should have positive rss', async function () {
      const benchmark = new MemoryBenchmark();
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'rss-check', fastOp);

      expect(result.rss).toBeGreaterThan(0);
    });

    it('should calculate heap delta correctly', async function () {
      const benchmark = new MemoryBenchmark();
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'delta', fastOp);

      expect(result.heapUsedDelta).toBe(result.heapUsedAfter - result.heapUsedBefore);
    });

    it('should detect memory usage for allocation operation', async function () {
      const benchmark = new MemoryBenchmark();
      const allocOp = async function (): Promise<void> {
        const data: number[] = [];
        for (let i = 0; i < 100000; i++) {
          data.push(i);
        }
        // Keep reference alive
        if (data.length === 0) {
          throw new Error('should not happen');
        }
      };

      const result = await benchmark.measure('test-provider', 'alloc-op', allocOp);

      expect(typeof result.heapUsedDelta).toBe('number');
    });

    it('should have non-negative external values', async function () {
      const benchmark = new MemoryBenchmark();
      const fastOp = async function (): Promise<void> {
        /* instant */
      };

      const result = await benchmark.measure('test-provider', 'external', fastOp);

      expect(result.externalBefore).toBeGreaterThanOrEqual(0);
      expect(result.externalAfter).toBeGreaterThanOrEqual(0);
    });
  });

  describe('formatBytes', function () {
    it('should format bytes as KB when under 1MB', function () {
      const benchmark = new MemoryBenchmark();
      const formatted = benchmark.formatBytes(512 * 1024);

      expect(formatted).toBe('512.00 KB');
    });

    it('should format bytes as MB when 1MB or more', function () {
      const benchmark = new MemoryBenchmark();
      const formatted = benchmark.formatBytes(2.5 * 1024 * 1024);

      expect(formatted).toBe('2.50 MB');
    });

    it('should handle negative bytes', function () {
      const benchmark = new MemoryBenchmark();
      const formatted = benchmark.formatBytes(-512 * 1024);

      expect(formatted).toBe('-512.00 KB');
    });

    it('should handle zero bytes', function () {
      const benchmark = new MemoryBenchmark();
      const formatted = benchmark.formatBytes(0);

      expect(formatted).toBe('0.00 KB');
    });
  });

  describe('formatResults', function () {
    it('should return non-empty string for valid results', function () {
      const benchmark = new MemoryBenchmark();
      const results: MemoryResult[] = [
        {
          provider: 'openai',
          operation: 'chat',
          heapUsedBefore: 10 * 1024 * 1024,
          heapUsedAfter: 12 * 1024 * 1024,
          heapUsedDelta: 2 * 1024 * 1024,
          externalBefore: 1024,
          externalAfter: 2048,
          rss: 50 * 1024 * 1024,
        },
      ];

      const formatted = benchmark.formatResults(results);

      expect(formatted.length).toBeGreaterThan(0);
      expect(formatted).toContain('openai');
      expect(formatted).toContain('chat');
    });

    it('should return message for empty results', function () {
      const benchmark = new MemoryBenchmark();
      const formatted = benchmark.formatResults([]);

      expect(formatted).toBe('No memory results to display.');
    });
  });
});
