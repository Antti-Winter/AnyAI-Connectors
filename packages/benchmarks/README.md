# @anyai/benchmarks

Performance benchmarks for AnyAI providers - measure latency, memory, concurrency, and throughput of any AI provider operation.

## Features

- **Latency benchmarks**: Statistical analysis with min, max, avg, median, p95, p99, and standard deviation
- **Memory benchmarks**: Heap and RSS measurements before and after operations
- **Concurrency benchmarks**: Test concurrent request handling with configurable parallelism levels
- **Throughput benchmarks**: Measure bytes/second and tokens/second processing rates
- **BenchmarkSuite**: Orchestrate all benchmark types and generate comprehensive reports
- **Formatted output**: ASCII table formatting for all result types
- **Configurable warmup**: Skip initial cold-start measurements for accurate results
- **Configurable cooldown**: Prevent measurement interference between samples
- **System information**: Reports include Node.js version, platform, and architecture
- **Provider-agnostic**: Benchmark any async operation, not just AnyAI providers

## Installation

```bash
pnpm add @anyai/benchmarks
# or
npm install @anyai/benchmarks
```

## Quick Start

```typescript
import { LatencyBenchmark } from '@anyai/benchmarks';

const benchmark = new LatencyBenchmark({
  warmupRuns: 2,
  samples: 10,
  cooldownMs: 100,
});

const result = await benchmark.measure('OpenAI', 'chat-completion', async function () {
  // Your async operation here
  await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + apiKey },
    body: JSON.stringify({ model: 'gpt-4o', messages: [{ role: 'user', content: 'Hello' }] }),
  });
});

console.log('Average latency: ' + result.avgMs + 'ms');
console.log('P95 latency: ' + result.p95Ms + 'ms');
console.log('Std deviation: ' + result.stdDevMs + 'ms');
```

## API Reference

### LatencyBenchmark

Measures operation latency with full statistical analysis.

#### `constructor(config?: Partial<LatencyBenchmarkConfig>)`

Create a new latency benchmark instance.

**Config options:**

- `warmupRuns` (optional): Number of warmup runs before measurement (default: 1)
- `samples` (optional): Number of samples to collect (default: 10)
- `cooldownMs` (optional): Cooldown period between samples in milliseconds (default: 100)

#### `measure(provider: string, operation: string, fn: () => Promise<void>): Promise<LatencyResult>`

Measure the latency of an async operation.

**Parameters:**

- `provider` (required): Provider name for labeling
- `operation` (required): Operation name for labeling
- `fn` (required): Async function to benchmark

**Returns (`LatencyResult`):**

- `provider`: Provider name
- `operation`: Operation name
- `samples`: Number of samples collected
- `minMs`: Minimum latency in milliseconds
- `maxMs`: Maximum latency in milliseconds
- `avgMs`: Average latency in milliseconds
- `medianMs`: Median latency in milliseconds
- `p95Ms`: 95th percentile latency in milliseconds
- `p99Ms`: 99th percentile latency in milliseconds
- `stdDevMs`: Standard deviation in milliseconds

#### `formatResults(results: LatencyResult[]): string`

Format an array of latency results into a readable ASCII table.

---

### MemoryBenchmark

Measures heap and RSS memory impact of operations.

#### `constructor()`

Create a new memory benchmark instance.

#### `measure(provider: string, operation: string, fn: () => Promise<void>): Promise<MemoryResult>`

Measure memory usage of an async operation.

**Parameters:**

- `provider` (required): Provider name for labeling
- `operation` (required): Operation name for labeling
- `fn` (required): Async function to benchmark

**Returns (`MemoryResult`):**

- `provider`: Provider name
- `operation`: Operation name
- `heapUsedBefore`: Heap used before operation in bytes
- `heapUsedAfter`: Heap used after operation in bytes
- `heapUsedDelta`: Change in heap usage in bytes
- `externalBefore`: External memory before operation in bytes
- `externalAfter`: External memory after operation in bytes
- `rss`: Resident set size after operation in bytes

#### `formatBytes(bytes: number): string`

Format a byte count to a human-readable string (KB or MB).

#### `formatResults(results: MemoryResult[]): string`

Format an array of memory results into a readable ASCII table.

---

### ConcurrencyBenchmark

Tests concurrent request handling at various parallelism levels.

#### `constructor(config?: Partial<ConcurrencyBenchmarkConfig>)`

Create a new concurrency benchmark instance.

**Config options:**

- `concurrencyLevels` (optional): Array of concurrency levels to test (default: `[1, 5, 10]`)
- `requestsPerLevel` (optional): Number of requests per level (default: 10)

#### `measure(provider: string, operation: string, fn: () => Promise<void>, concurrency?: number): Promise<ConcurrencyResult>`

Measure concurrent execution at a specific concurrency level.

**Parameters:**

- `provider` (required): Provider name for labeling
- `operation` (required): Operation name for labeling
- `fn` (required): Async function to execute concurrently
- `concurrency` (optional): Concurrency level (defaults to first configured level)

**Returns (`ConcurrencyResult`):**

- `provider`: Provider name
- `operation`: Operation name
- `concurrency`: Number of concurrent operations
- `totalRequests`: Total requests executed
- `successCount`: Successful requests
- `failureCount`: Failed requests
- `totalTimeMs`: Total wall-clock time in milliseconds
- `avgTimePerRequestMs`: Average time per request in milliseconds
- `requestsPerSecond`: Throughput in requests per second
- `errors`: Unique error messages (max 5)

#### `measureAll(provider: string, operation: string, fn: () => Promise<void>): Promise<ConcurrencyResult[]>`

Run benchmarks across all configured concurrency levels.

#### `formatResults(results: ConcurrencyResult[]): string`

Format an array of concurrency results into a readable ASCII table.

---

### ThroughputBenchmark

Measures data processing rates in bytes/second and tokens/second.

#### `constructor()`

Create a new throughput benchmark instance.

#### `measure(provider: string, operation: string, fn: () => Promise<ThroughputData>): Promise<ThroughputResult>`

Measure throughput of a data processing operation.

**Parameters:**

- `provider` (required): Provider name for labeling
- `operation` (required): Operation name for labeling
- `fn` (required): Async function that returns `{ bytes: number, tokens: number }`

**Returns (`ThroughputResult`):**

- `provider`: Provider name
- `operation`: Operation name
- `totalBytes`: Total bytes processed
- `totalTimeMs`: Total time in milliseconds
- `bytesPerSecond`: Throughput in bytes per second
- `tokensProcessed`: Total tokens processed
- `tokensPerSecond`: Token throughput per second

#### `formatThroughput(bytesPerSecond: number): string`

Format bytes per second to human-readable string (KB/s or MB/s).

#### `formatResults(results: ThroughputResult[]): string`

Format an array of throughput results into a readable ASCII table.

---

### BenchmarkSuite

Orchestrates all benchmark types and generates comprehensive reports.

#### `constructor(config?: BenchmarkSuiteConfig)`

Create a new benchmark suite instance.

**Config options:**

- `latency` (optional): Partial `LatencyBenchmarkConfig` overrides
- `concurrency` (optional): Partial `ConcurrencyBenchmarkConfig` overrides

**Properties:**

- `latency`: LatencyBenchmark instance
- `memory`: MemoryBenchmark instance
- `concurrency`: ConcurrencyBenchmark instance
- `throughput`: ThroughputBenchmark instance

#### `generateReport(latencyResults, memoryResults, concurrencyResults, throughputResults): BenchmarkReport`

Generate a complete benchmark report from results.

**Returns (`BenchmarkReport`):**

- `timestamp`: ISO timestamp
- `nodeVersion`: Node.js version
- `platform`: Operating system
- `arch`: CPU architecture
- `latency`: Array of LatencyResult
- `memory`: Array of MemoryResult
- `concurrency`: Array of ConcurrencyResult
- `throughput`: Array of ThroughputResult

#### `formatReport(report: BenchmarkReport): string`

Format a complete report into a multi-section readable string.

## Advanced Usage

### Full Provider Benchmark

```typescript
import { BenchmarkSuite } from '@anyai/benchmarks';

const suite = new BenchmarkSuite({
  latency: { warmupRuns: 3, samples: 20, cooldownMs: 200 },
  concurrency: { concurrencyLevels: [1, 5, 10, 20], requestsPerLevel: 20 },
});

// Measure latency
const latencyResult = await suite.latency.measure('OpenAI', 'embeddings', async function () {
  await createEmbedding('Hello world');
});

// Measure memory
const memoryResult = await suite.memory.measure('OpenAI', 'embeddings', async function () {
  await createEmbedding('Hello world');
});

// Measure concurrency across all levels
const concurrencyResults = await suite.concurrency.measureAll(
  'OpenAI',
  'embeddings',
  async function () {
    await createEmbedding('Hello world');
  }
);

// Measure throughput
const throughputResult = await suite.throughput.measure('OpenAI', 'embeddings', async function () {
  const result = await createEmbedding('Hello world');
  return { bytes: 1024, tokens: 256 };
});

// Generate and print report
const report = suite.generateReport([latencyResult], [memoryResult], concurrencyResults, [
  throughputResult,
]);

console.log(suite.formatReport(report));
```

### Comparing Multiple Providers

```typescript
import { LatencyBenchmark } from '@anyai/benchmarks';

const benchmark = new LatencyBenchmark({ samples: 15 });

const openaiResult = await benchmark.measure('OpenAI', 'chat', async function () {
  await openaiChat('Hello');
});

const claudeResult = await benchmark.measure('Claude', 'chat', async function () {
  await claudeChat('Hello');
});

const geminiResult = await benchmark.measure('Gemini', 'chat', async function () {
  await geminiChat('Hello');
});

console.log(benchmark.formatResults([openaiResult, claudeResult, geminiResult]));
```

### Concurrency Stress Testing

```typescript
import { ConcurrencyBenchmark } from '@anyai/benchmarks';

const benchmark = new ConcurrencyBenchmark({
  concurrencyLevels: [1, 5, 10, 25, 50],
  requestsPerLevel: 50,
});

const results = await benchmark.measureAll('MyAPI', 'process-request', async function () {
  await processRequest();
});

console.log(benchmark.formatResults(results));

// Check for failures at high concurrency
for (const result of results) {
  if (result.failureCount > 0) {
    console.log('Failures at concurrency ' + result.concurrency + ': ' + result.failureCount);
    console.log('Errors: ' + result.errors.join(', '));
  }
}
```

### Throughput Measurement

```typescript
import { ThroughputBenchmark } from '@anyai/benchmarks';

const benchmark = new ThroughputBenchmark();

const result = await benchmark.measure('Bedrock', 'batch-embeddings', async function () {
  const texts = ['text1', 'text2', 'text3', 'text4', 'text5'];
  const totalBytes = texts.reduce(function (sum, t) {
    return sum + t.length;
  }, 0);
  await processBatch(texts);
  return { bytes: totalBytes, tokens: totalBytes / 4 };
});

console.log('Throughput: ' + benchmark.formatThroughput(result.bytesPerSecond));
console.log('Tokens/s: ' + result.tokensPerSecond);
```

## Error Handling

Benchmark operations catch and report errors without throwing:

```typescript
import { ConcurrencyBenchmark } from '@anyai/benchmarks';

const benchmark = new ConcurrencyBenchmark({
  concurrencyLevels: [10],
  requestsPerLevel: 20,
});

const result = await benchmark.measure('UnstableAPI', 'request', async function () {
  const response = await fetch('https://api.example.com/endpoint');
  if (!response.ok) {
    throw new Error('API error: ' + response.status);
  }
});

console.log('Success: ' + result.successCount + '/' + result.totalRequests);
console.log('Failures: ' + result.failureCount);
console.log('Error messages: ' + result.errors.join('; '));
```

For latency and memory benchmarks, exceptions from the measured function will propagate to the caller:

```typescript
import { LatencyBenchmark } from '@anyai/benchmarks';

const benchmark = new LatencyBenchmark();

try {
  await benchmark.measure('Provider', 'op', async function () {
    throw new Error('Connection refused');
  });
} catch (error) {
  const err = error as Error;
  console.error('Benchmark failed: ' + err.message);
}
```

## License

MIT

## Links

- [Node.js Performance Hooks](https://nodejs.org/api/perf_hooks.html)
- [AnyAI Core](https://github.com/anyai/anyai/tree/main/packages/core)
- [Report Issues](https://github.com/anyai/anyai/issues)

## Related Packages

- `@anyai/core` - Core interfaces and types
- `@anyai/openai` - OpenAI provider (benchmark target)
- `@anyai/claude` - Claude provider (benchmark target)
- `@anyai/gemini` - Gemini provider (benchmark target)
