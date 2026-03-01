/**
 * Memory benchmark for measuring heap and external memory usage.
 * Captures memory snapshots before and after operations
 * to measure memory impact.
 * @module MemoryBenchmark
 */

/**
 * Result of a memory benchmark measurement.
 */
export interface MemoryResult {
  /** Provider name */
  provider: string;
  /** Operation name */
  operation: string;
  /** Heap used before operation in bytes */
  heapUsedBefore: number;
  /** Heap used after operation in bytes */
  heapUsedAfter: number;
  /** Change in heap usage in bytes */
  heapUsedDelta: number;
  /** External memory before operation in bytes */
  externalBefore: number;
  /** External memory after operation in bytes */
  externalAfter: number;
  /** Resident set size in bytes */
  rss: number;
}

/** Size thresholds for formatting */
const BYTES_PER_KB = 1024;
const BYTES_PER_MB = 1024 * 1024;

/**
 * Benchmark class for measuring memory usage of operations.
 */
export class MemoryBenchmark {
  /**
   * Attempts to force garbage collection if the --expose-gc flag is enabled.
   */
  private forceGC(): void {
    if ('gc' in globalThis) {
      const gcFn = (globalThis as typeof globalThis & { gc: () => void }).gc;
      gcFn();
    }
  }

  /**
   * Measures the memory impact of an async operation.
   * @param provider - The provider name being benchmarked
   * @param operation - The operation name being benchmarked
   * @param fn - The async function to measure
   * @returns A MemoryResult with before/after memory usage
   */
  async measure(
    provider: string,
    operation: string,
    fn: () => Promise<void>
  ): Promise<MemoryResult> {
    this.forceGC();

    const memBefore = process.memoryUsage();

    await fn();

    const memAfter = process.memoryUsage();

    return {
      provider: provider,
      operation: operation,
      heapUsedBefore: memBefore.heapUsed,
      heapUsedAfter: memAfter.heapUsed,
      heapUsedDelta: memAfter.heapUsed - memBefore.heapUsed,
      externalBefore: memBefore.external,
      externalAfter: memAfter.external,
      rss: memAfter.rss,
    };
  }

  /**
   * Formats a byte count to a human-readable string.
   * Values under 1MB are shown in KB, otherwise in MB.
   * @param bytes - Number of bytes to format
   * @returns Formatted string (e.g., "512.00 KB" or "2.50 MB")
   */
  formatBytes(bytes: number): string {
    const absBytes = Math.abs(bytes);
    const sign = bytes < 0 ? '-' : '';
    if (absBytes < BYTES_PER_MB) {
      return sign + (absBytes / BYTES_PER_KB).toFixed(2) + ' KB';
    }
    return sign + (absBytes / BYTES_PER_MB).toFixed(2) + ' MB';
  }

  /**
   * Formats an array of MemoryResult into a readable ASCII table.
   * @param results - Array of MemoryResult to format
   * @returns Formatted table string
   */
  formatResults(results: MemoryResult[]): string {
    if (results.length === 0) {
      return 'No memory results to display.';
    }

    const header =
      'Provider'.padEnd(20) +
      'Operation'.padEnd(20) +
      'Heap Before'.padStart(14) +
      'Heap After'.padStart(14) +
      'Heap Delta'.padStart(14) +
      'RSS'.padStart(14);

    const separator = '-'.repeat(header.length);

    const rows: string[] = [];
    for (let i = 0; i < results.length; i++) {
      const r = results[i] as MemoryResult;
      const row =
        r.provider.padEnd(20) +
        r.operation.padEnd(20) +
        this.formatBytes(r.heapUsedBefore).padStart(14) +
        this.formatBytes(r.heapUsedAfter).padStart(14) +
        this.formatBytes(r.heapUsedDelta).padStart(14) +
        this.formatBytes(r.rss).padStart(14);
      rows.push(row);
    }

    return separator + '\n' + header + '\n' + separator + '\n' + rows.join('\n') + '\n' + separator;
  }
}
