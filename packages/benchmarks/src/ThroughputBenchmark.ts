/**
 * Throughput benchmark for measuring data processing rates.
 * Measures bytes per second and tokens per second for
 * data-intensive operations.
 * @module ThroughputBenchmark
 */

import { performance } from 'perf_hooks';

/**
 * Data returned by throughput measurement functions.
 */
export interface ThroughputData {
  /** Number of bytes processed */
  bytes: number;
  /** Number of tokens processed */
  tokens: number;
}

/**
 * Result of a throughput benchmark measurement.
 */
export interface ThroughputResult {
  /** Provider name */
  provider: string;
  /** Operation name */
  operation: string;
  /** Total bytes processed */
  totalBytes: number;
  /** Total time taken in milliseconds */
  totalTimeMs: number;
  /** Bytes processed per second */
  bytesPerSecond: number;
  /** Tokens processed */
  tokensProcessed: number;
  /** Tokens processed per second */
  tokensPerSecond: number;
}

/** Size thresholds for formatting */
const BYTES_PER_KB = 1024;
const BYTES_PER_MB = 1024 * 1024;

/**
 * Benchmark class for measuring data throughput rates.
 */
export class ThroughputBenchmark {
  /**
   * Measures the throughput of a data processing operation.
   * @param provider - The provider name being benchmarked
   * @param operation - The operation name being benchmarked
   * @param fn - The async function that returns bytes and tokens processed
   * @returns A ThroughputResult with rate calculations
   */
  async measure(
    provider: string,
    operation: string,
    fn: () => Promise<ThroughputData>
  ): Promise<ThroughputResult> {
    const start = performance.now();
    const data = await fn();
    const end = performance.now();

    const totalTimeMs = end - start;
    const totalTimeSec = totalTimeMs / 1000;
    const bytesPerSecond = totalTimeSec > 0 ? data.bytes / totalTimeSec : 0;
    const tokensPerSecond = totalTimeSec > 0 ? data.tokens / totalTimeSec : 0;

    return {
      provider: provider,
      operation: operation,
      totalBytes: data.bytes,
      totalTimeMs: Math.round(totalTimeMs * 100) / 100,
      bytesPerSecond: Math.round(bytesPerSecond * 100) / 100,
      tokensProcessed: data.tokens,
      tokensPerSecond: Math.round(tokensPerSecond * 100) / 100,
    };
  }

  /**
   * Formats bytes per second to a human-readable throughput string.
   * @param bytesPerSecond - Throughput rate in bytes per second
   * @returns Formatted string (e.g., "512.00 KB/s" or "2.50 MB/s")
   */
  formatThroughput(bytesPerSecond: number): string {
    const absBytes = Math.abs(bytesPerSecond);
    const sign = bytesPerSecond < 0 ? '-' : '';
    if (absBytes < BYTES_PER_MB) {
      return sign + (absBytes / BYTES_PER_KB).toFixed(2) + ' KB/s';
    }
    return sign + (absBytes / BYTES_PER_MB).toFixed(2) + ' MB/s';
  }

  /**
   * Formats an array of ThroughputResult into a readable ASCII table.
   * @param results - Array of ThroughputResult to format
   * @returns Formatted table string
   */
  formatResults(results: ThroughputResult[]): string {
    if (results.length === 0) {
      return 'No throughput results to display.';
    }

    const header =
      'Provider'.padEnd(20) +
      'Operation'.padEnd(20) +
      'Bytes'.padStart(12) +
      'Time(ms)'.padStart(12) +
      'Bytes/s'.padStart(14) +
      'Tokens'.padStart(10) +
      'Tokens/s'.padStart(12);

    const separator = '-'.repeat(header.length);

    const rows: string[] = [];
    for (let i = 0; i < results.length; i++) {
      const r = results[i] as ThroughputResult;
      const row =
        r.provider.padEnd(20) +
        r.operation.padEnd(20) +
        String(r.totalBytes).padStart(12) +
        String(r.totalTimeMs).padStart(12) +
        this.formatThroughput(r.bytesPerSecond).padStart(14) +
        String(r.tokensProcessed).padStart(10) +
        String(r.tokensPerSecond).padStart(12);
      rows.push(row);
    }

    return separator + '\n' + header + '\n' + separator + '\n' + rows.join('\n') + '\n' + separator;
  }
}
