import { describe, it, expect } from 'vitest';
import { BenchmarkSuite, type BenchmarkReport } from '../src/BenchmarkSuite.js';
import { LatencyBenchmark, type LatencyResult } from '../src/LatencyBenchmark.js';
import { MemoryBenchmark, type MemoryResult } from '../src/MemoryBenchmark.js';
import { ConcurrencyBenchmark, type ConcurrencyResult } from '../src/ConcurrencyBenchmark.js';
import { ThroughputBenchmark, type ThroughputResult } from '../src/ThroughputBenchmark.js';
import type { ThroughputData } from '../src/ThroughputBenchmark.js';

describe('BenchmarkSuite', function () {
  describe('constructor', function () {
    it('should create instance with default config', function () {
      const suite = new BenchmarkSuite();
      expect(suite).toBeInstanceOf(BenchmarkSuite);
    });

    it('should create instance with custom config', function () {
      const suite = new BenchmarkSuite({
        latency: { warmupRuns: 2, samples: 5 },
        concurrency: { concurrencyLevels: [2, 4], requestsPerLevel: 5 },
      });
      expect(suite).toBeInstanceOf(BenchmarkSuite);
    });

    it('should expose latency benchmark instance', function () {
      const suite = new BenchmarkSuite();
      expect(suite.latency).toBeInstanceOf(LatencyBenchmark);
    });

    it('should expose memory benchmark instance', function () {
      const suite = new BenchmarkSuite();
      expect(suite.memory).toBeInstanceOf(MemoryBenchmark);
    });

    it('should expose concurrency benchmark instance', function () {
      const suite = new BenchmarkSuite();
      expect(suite.concurrency).toBeInstanceOf(ConcurrencyBenchmark);
    });

    it('should expose throughput benchmark instance', function () {
      const suite = new BenchmarkSuite();
      expect(suite.throughput).toBeInstanceOf(ThroughputBenchmark);
    });
  });

  describe('generateReport', function () {
    it('should generate report with correct structure', function () {
      const suite = new BenchmarkSuite();
      const latencyResults: LatencyResult[] = [];
      const memoryResults: MemoryResult[] = [];
      const concurrencyResults: ConcurrencyResult[] = [];
      const throughputResults: ThroughputResult[] = [];

      const report = suite.generateReport(
        latencyResults,
        memoryResults,
        concurrencyResults,
        throughputResults
      );

      expect(typeof report.timestamp).toBe('string');
      expect(typeof report.nodeVersion).toBe('string');
      expect(typeof report.platform).toBe('string');
      expect(typeof report.arch).toBe('string');
      expect(Array.isArray(report.latency)).toBe(true);
      expect(Array.isArray(report.memory)).toBe(true);
      expect(Array.isArray(report.concurrency)).toBe(true);
      expect(Array.isArray(report.throughput)).toBe(true);
    });

    it('should include provided results in report', function () {
      const suite = new BenchmarkSuite();
      const latencyResults: LatencyResult[] = [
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

      const report = suite.generateReport(latencyResults, [], [], []);

      expect(report.latency.length).toBe(1);
      expect(report.latency[0]!.provider).toBe('openai');
    });

    it('should have valid ISO timestamp', function () {
      const suite = new BenchmarkSuite();
      const report = suite.generateReport([], [], [], []);

      const parsed = new Date(report.timestamp);
      expect(parsed.getTime()).not.toBeNaN();
    });

    it('should include node version', function () {
      const suite = new BenchmarkSuite();
      const report = suite.generateReport([], [], [], []);

      expect(report.nodeVersion).toBe(process.version);
    });
  });

  describe('formatReport', function () {
    it('should format report with header information', function () {
      const suite = new BenchmarkSuite();
      const report: BenchmarkReport = {
        timestamp: '2026-03-01T12:00:00.000Z',
        nodeVersion: 'v20.0.0',
        platform: 'win32',
        arch: 'x64',
        latency: [],
        memory: [],
        concurrency: [],
        throughput: [],
      };

      const formatted = suite.formatReport(report);

      expect(formatted).toContain('AnyAI Performance Benchmark Report');
      expect(formatted).toContain('2026-03-01T12:00:00.000Z');
      expect(formatted).toContain('v20.0.0');
      expect(formatted).toContain('win32');
      expect(formatted).toContain('x64');
    });

    it('should include latency section when results present', function () {
      const suite = new BenchmarkSuite();
      const report: BenchmarkReport = {
        timestamp: '2026-03-01T12:00:00.000Z',
        nodeVersion: 'v20.0.0',
        platform: 'win32',
        arch: 'x64',
        latency: [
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
        ],
        memory: [],
        concurrency: [],
        throughput: [],
      };

      const formatted = suite.formatReport(report);

      expect(formatted).toContain('Latency Results');
      expect(formatted).toContain('openai');
    });

    it('should include memory section when results present', function () {
      const suite = new BenchmarkSuite();
      const report: BenchmarkReport = {
        timestamp: '2026-03-01T12:00:00.000Z',
        nodeVersion: 'v20.0.0',
        platform: 'win32',
        arch: 'x64',
        latency: [],
        memory: [
          {
            provider: 'claude',
            operation: 'complete',
            heapUsedBefore: 1024 * 1024,
            heapUsedAfter: 2 * 1024 * 1024,
            heapUsedDelta: 1024 * 1024,
            externalBefore: 0,
            externalAfter: 0,
            rss: 50 * 1024 * 1024,
          },
        ],
        concurrency: [],
        throughput: [],
      };

      const formatted = suite.formatReport(report);

      expect(formatted).toContain('Memory Results');
      expect(formatted).toContain('claude');
    });

    it('should not include empty sections', function () {
      const suite = new BenchmarkSuite();
      const report: BenchmarkReport = {
        timestamp: '2026-03-01T12:00:00.000Z',
        nodeVersion: 'v20.0.0',
        platform: 'win32',
        arch: 'x64',
        latency: [],
        memory: [],
        concurrency: [],
        throughput: [],
      };

      const formatted = suite.formatReport(report);

      expect(formatted).not.toContain('Latency Results');
      expect(formatted).not.toContain('Memory Results');
      expect(formatted).not.toContain('Concurrency Results');
      expect(formatted).not.toContain('Throughput Results');
    });
  });

  describe('integration', function () {
    it('should run a full benchmark cycle with all types', async function () {
      const suite = new BenchmarkSuite({
        latency: { warmupRuns: 0, samples: 3, cooldownMs: 0 },
        concurrency: { concurrencyLevels: [1, 2], requestsPerLevel: 3 },
      });

      const fastOp = async function (): Promise<void> {
        /* instant */
      };
      const dataOp = async function (): Promise<ThroughputData> {
        return { bytes: 1024, tokens: 100 };
      };

      const latencyResult = await suite.latency.measure('test', 'op', fastOp);
      const memoryResult = await suite.memory.measure('test', 'op', fastOp);
      const concurrencyResults = await suite.concurrency.measureAll('test', 'op', fastOp);
      const throughputResult = await suite.throughput.measure('test', 'op', dataOp);

      const report = suite.generateReport([latencyResult], [memoryResult], concurrencyResults, [
        throughputResult,
      ]);

      expect(report.latency.length).toBe(1);
      expect(report.memory.length).toBe(1);
      expect(report.concurrency.length).toBe(2);
      expect(report.throughput.length).toBe(1);

      const formatted = suite.formatReport(report);
      expect(formatted).toContain('Latency Results');
      expect(formatted).toContain('Memory Results');
      expect(formatted).toContain('Concurrency Results');
      expect(formatted).toContain('Throughput Results');
    });
  });
});
