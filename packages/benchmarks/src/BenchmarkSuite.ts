/**
 * BenchmarkSuite orchestrates all benchmark types and generates
 * comprehensive reports with system information.
 * @module BenchmarkSuite
 */

import {
  LatencyBenchmark,
  type LatencyBenchmarkConfig,
  type LatencyResult,
} from './LatencyBenchmark.js';
import { MemoryBenchmark, type MemoryResult } from './MemoryBenchmark.js';
import {
  ConcurrencyBenchmark,
  type ConcurrencyBenchmarkConfig,
  type ConcurrencyResult,
} from './ConcurrencyBenchmark.js';
import { ThroughputBenchmark, type ThroughputResult } from './ThroughputBenchmark.js';

/**
 * Configuration for the BenchmarkSuite.
 */
export interface BenchmarkSuiteConfig {
  /** Latency benchmark configuration overrides */
  latency?: Partial<LatencyBenchmarkConfig>;
  /** Concurrency benchmark configuration overrides */
  concurrency?: Partial<ConcurrencyBenchmarkConfig>;
}

/**
 * Complete benchmark report with system information and all results.
 */
export interface BenchmarkReport {
  /** ISO timestamp when the report was generated */
  timestamp: string;
  /** Node.js version */
  nodeVersion: string;
  /** Operating system platform */
  platform: string;
  /** CPU architecture */
  arch: string;
  /** Latency benchmark results */
  latency: LatencyResult[];
  /** Memory benchmark results */
  memory: MemoryResult[];
  /** Concurrency benchmark results */
  concurrency: ConcurrencyResult[];
  /** Throughput benchmark results */
  throughput: ThroughputResult[];
}

/**
 * Orchestrates all benchmark types and generates comprehensive reports.
 */
export class BenchmarkSuite {
  /** Latency benchmark instance */
  public readonly latency: LatencyBenchmark;
  /** Memory benchmark instance */
  public readonly memory: MemoryBenchmark;
  /** Concurrency benchmark instance */
  public readonly concurrency: ConcurrencyBenchmark;
  /** Throughput benchmark instance */
  public readonly throughput: ThroughputBenchmark;

  /**
   * Creates a new BenchmarkSuite instance.
   * @param config - Optional configuration for latency and concurrency benchmarks
   */
  constructor(config?: BenchmarkSuiteConfig) {
    this.latency = new LatencyBenchmark(config && config.latency ? config.latency : undefined);
    this.memory = new MemoryBenchmark();
    this.concurrency = new ConcurrencyBenchmark(
      config && config.concurrency ? config.concurrency : undefined
    );
    this.throughput = new ThroughputBenchmark();
  }

  /**
   * Generates a full benchmark report from the provided results.
   * @param latencyResults - Latency benchmark results
   * @param memoryResults - Memory benchmark results
   * @param concurrencyResults - Concurrency benchmark results
   * @param throughputResults - Throughput benchmark results
   * @returns A complete BenchmarkReport
   */
  generateReport(
    latencyResults: LatencyResult[],
    memoryResults: MemoryResult[],
    concurrencyResults: ConcurrencyResult[],
    throughputResults: ThroughputResult[]
  ): BenchmarkReport {
    return {
      timestamp: new Date().toISOString(),
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      latency: latencyResults,
      memory: memoryResults,
      concurrency: concurrencyResults,
      throughput: throughputResults,
    };
  }

  /**
   * Formats a complete BenchmarkReport into a readable multi-section string.
   * @param report - The BenchmarkReport to format
   * @returns Formatted report string
   */
  formatReport(report: BenchmarkReport): string {
    const sections: string[] = [];

    sections.push('=== AnyAI Performance Benchmark Report ===');
    sections.push('');
    sections.push('Timestamp: ' + report.timestamp);
    sections.push('Node.js: ' + report.nodeVersion);
    sections.push('Platform: ' + report.platform);
    sections.push('Architecture: ' + report.arch);

    if (report.latency.length > 0) {
      sections.push('');
      sections.push('--- Latency Results ---');
      sections.push(this.latency.formatResults(report.latency));
    }

    if (report.memory.length > 0) {
      sections.push('');
      sections.push('--- Memory Results ---');
      sections.push(this.memory.formatResults(report.memory));
    }

    if (report.concurrency.length > 0) {
      sections.push('');
      sections.push('--- Concurrency Results ---');
      sections.push(this.concurrency.formatResults(report.concurrency));
    }

    if (report.throughput.length > 0) {
      sections.push('');
      sections.push('--- Throughput Results ---');
      sections.push(this.throughput.formatResults(report.throughput));
    }

    return sections.join('\n');
  }
}
