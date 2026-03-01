/**
 * Latency benchmark for measuring API call response times.
 * Provides statistical analysis including min, max, avg, median,
 * percentiles (p95, p99), and standard deviation.
 * @module LatencyBenchmark
 */

import { performance } from 'perf_hooks';

/**
 * Result of a latency benchmark measurement.
 */
export interface LatencyResult {
  /** Provider name */
  provider: string;
  /** Operation name */
  operation: string;
  /** Number of samples taken */
  samples: number;
  /** Minimum latency in milliseconds */
  minMs: number;
  /** Maximum latency in milliseconds */
  maxMs: number;
  /** Average latency in milliseconds */
  avgMs: number;
  /** Median latency in milliseconds */
  medianMs: number;
  /** 95th percentile latency in milliseconds */
  p95Ms: number;
  /** 99th percentile latency in milliseconds */
  p99Ms: number;
  /** Standard deviation in milliseconds */
  stdDevMs: number;
}

/**
 * Configuration for latency benchmark runs.
 */
export interface LatencyBenchmarkConfig {
  /** Number of warmup runs before measurement (default: 1) */
  warmupRuns: number;
  /** Number of samples to collect (default: 10) */
  samples: number;
  /** Cooldown period between samples in milliseconds (default: 100) */
  cooldownMs: number;
}

/** Default latency benchmark configuration */
const DEFAULT_CONFIG: LatencyBenchmarkConfig = {
  warmupRuns: 1,
  samples: 10,
  cooldownMs: 100,
};

/**
 * Benchmark class for measuring operation latency with statistical analysis.
 */
export class LatencyBenchmark {
  private config: LatencyBenchmarkConfig;

  /**
   * Creates a new LatencyBenchmark instance.
   * @param config - Optional partial configuration to override defaults
   */
  constructor(config?: Partial<LatencyBenchmarkConfig>) {
    this.config = {
      warmupRuns:
        config && config.warmupRuns !== undefined ? config.warmupRuns : DEFAULT_CONFIG.warmupRuns,
      samples: config && config.samples !== undefined ? config.samples : DEFAULT_CONFIG.samples,
      cooldownMs:
        config && config.cooldownMs !== undefined ? config.cooldownMs : DEFAULT_CONFIG.cooldownMs,
    };
  }

  /**
   * Measures the latency of an async operation over multiple samples.
   * @param provider - The provider name being benchmarked
   * @param operation - The operation name being benchmarked
   * @param fn - The async function to measure
   * @returns A LatencyResult with statistical analysis
   */
  async measure(
    provider: string,
    operation: string,
    fn: () => Promise<void>
  ): Promise<LatencyResult> {
    // Warmup runs
    for (let i = 0; i < this.config.warmupRuns; i++) {
      await fn();
    }

    // Collect samples
    const timings: number[] = [];
    for (let i = 0; i < this.config.samples; i++) {
      const start = performance.now();
      await fn();
      const end = performance.now();
      timings.push(end - start);

      if (i < this.config.samples - 1 && this.config.cooldownMs > 0) {
        await new Promise<void>(function (resolve) {
          setTimeout(resolve, DEFAULT_CONFIG.cooldownMs);
        });
      }
    }

    if (timings.length === 0) {
      return {
        provider: provider,
        operation: operation,
        samples: 0,
        minMs: 0,
        maxMs: 0,
        avgMs: 0,
        medianMs: 0,
        p95Ms: 0,
        p99Ms: 0,
        stdDevMs: 0,
      };
    }

    const sorted = timings.slice().sort(function (a, b) {
      return a - b;
    });
    const min = sorted[0] as number;
    const max = sorted[sorted.length - 1] as number;
    const sum = sorted.reduce(function (acc, val) {
      return acc + val;
    }, 0);
    const avg = sum / sorted.length;
    const median = this.calculateMedian(sorted);
    const p95 = this.calculatePercentile(sorted, 95);
    const p99 = this.calculatePercentile(sorted, 99);
    const stdDev = this.calculateStdDev(sorted, avg);

    return {
      provider: provider,
      operation: operation,
      samples: timings.length,
      minMs: Math.round(min * 100) / 100,
      maxMs: Math.round(max * 100) / 100,
      avgMs: Math.round(avg * 100) / 100,
      medianMs: Math.round(median * 100) / 100,
      p95Ms: Math.round(p95 * 100) / 100,
      p99Ms: Math.round(p99 * 100) / 100,
      stdDevMs: Math.round(stdDev * 100) / 100,
    };
  }

  /**
   * Formats an array of LatencyResult into a readable ASCII table.
   * @param results - Array of LatencyResult to format
   * @returns Formatted table string
   */
  formatResults(results: LatencyResult[]): string {
    if (results.length === 0) {
      return 'No latency results to display.';
    }

    const header =
      'Provider'.padEnd(20) +
      'Operation'.padEnd(20) +
      'Samples'.padStart(8) +
      'Min(ms)'.padStart(10) +
      'Max(ms)'.padStart(10) +
      'Avg(ms)'.padStart(10) +
      'Median'.padStart(10) +
      'P95'.padStart(10) +
      'P99'.padStart(10) +
      'StdDev'.padStart(10);

    const separator = '-'.repeat(header.length);

    const rows: string[] = [];
    for (let i = 0; i < results.length; i++) {
      const r = results[i] as LatencyResult;
      const row =
        r.provider.padEnd(20) +
        r.operation.padEnd(20) +
        String(r.samples).padStart(8) +
        String(r.minMs).padStart(10) +
        String(r.maxMs).padStart(10) +
        String(r.avgMs).padStart(10) +
        String(r.medianMs).padStart(10) +
        String(r.p95Ms).padStart(10) +
        String(r.p99Ms).padStart(10) +
        String(r.stdDevMs).padStart(10);
      rows.push(row);
    }

    return separator + '\n' + header + '\n' + separator + '\n' + rows.join('\n') + '\n' + separator;
  }

  /**
   * Calculates the median value from a sorted array of numbers.
   * @param sorted - Pre-sorted array of numbers
   * @returns The median value
   */
  private calculateMedian(sorted: number[]): number {
    const mid = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 0) {
      return ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
    }
    return sorted[mid] as number;
  }

  /**
   * Calculates the given percentile value from a sorted array.
   * @param sorted - Pre-sorted array of numbers
   * @param percentile - The percentile to calculate (0-100)
   * @returns The percentile value
   */
  private calculatePercentile(sorted: number[], percentile: number): number {
    if (sorted.length === 1) {
      return sorted[0] as number;
    }
    const index = (percentile / 100) * (sorted.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    if (lower === upper) {
      return sorted[lower] as number;
    }
    const fraction = index - lower;
    return (
      (sorted[lower] as number) + fraction * ((sorted[upper] as number) - (sorted[lower] as number))
    );
  }

  /**
   * Calculates the standard deviation.
   * @param values - Array of numbers
   * @param mean - The mean of the values
   * @returns The standard deviation
   */
  private calculateStdDev(values: number[], mean: number): number {
    if (values.length <= 1) {
      return 0;
    }
    const squaredDiffs = values.map(function (val) {
      return (val - mean) * (val - mean);
    });
    const avgSquaredDiff =
      squaredDiffs.reduce(function (acc, val) {
        return acc + val;
      }, 0) / values.length;
    return Math.sqrt(avgSquaredDiff);
  }
}
