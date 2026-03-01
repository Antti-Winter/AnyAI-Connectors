# @anyai/orchestrator

Intelligent AI Provider Orchestrator with load balancing, fallback handling, budget tracking, and caching capabilities.

## Features

- **Multi-Provider Support**: Register and manage multiple AI providers across different modalities (text, image, video, audio, music)
- **Load Balancing**: Multiple load balancing strategies (round-robin, least-loaded, cost-optimized, latency-optimized)
- **Provider Selection**: Intelligent provider selection based on priorities, capabilities, cost, and latency
- **Usage Analytics**: Track requests, costs, latencies, and health status per provider
- **Statistics**: Detailed statistics per provider and modality
- **Type-Safe**: Full TypeScript support with comprehensive type definitions

## Installation

```bash
npm install @anyai/orchestrator @anyai/core
```

## Quick Start

```typescript
import { AIOrchestrator } from '@anyai/orchestrator';
import { ClaudeProvider } from '@anyai/claude';
import { OpenAIProvider } from '@anyai/openai';

// Create orchestrator with configuration
const orchestrator = new AIOrchestrator({
  textProviders: [
    { name: 'claude', priority: 1 },
    { name: 'openai', priority: 2 },
  ],
  loadBalancing: 'round-robin',
});

// Register providers
const claude = new ClaudeProvider();
claude.configure({ apiKey: process.env.ANTHROPIC_API_KEY });
orchestrator.registerTextProvider('claude', claude);

const openai = new OpenAIProvider();
openai.configure({ apiKey: process.env.OPENAI_API_KEY });
orchestrator.registerTextProvider('openai', openai);

// Send request (automatic provider selection)
const response = await orchestrator.sendTextRequest({
  messages: [{ role: 'user', content: 'Hello!' }],
});

console.log(response.content);

// Or specify a provider
const claudeResponse = await orchestrator.sendTextRequest(
  { messages: [{ role: 'user', content: 'Hello!' }] },
  'claude'
);
```

## Usage

### Configuration

```typescript
interface OrchestratorConfig {
  // Provider priorities per modality
  textProviders?: ProviderPriority[];
  imageProviders?: ProviderPriority[];
  videoProviders?: ProviderPriority[];
  audioProviders?: ProviderPriority[];
  musicProviders?: ProviderPriority[];

  // Load balancing strategy
  loadBalancing?: 'round-robin' | 'least-loaded' | 'cost-optimized' | 'latency-optimized';

  // Fallback strategy
  fallbackStrategy?: 'sequential' | 'parallel-race' | 'none';

  // Budget configuration
  budgetLimits?: BudgetConfig;

  // Cache configuration
  cacheConfig?: CacheConfig;

  // Circuit breaker configuration
  circuitBreaker?: CircuitBreakerConfig;

  // Default timeout (ms)
  defaultTimeout?: number;

  // Max concurrent requests per provider
  maxConcurrentRequests?: number;

  // Enable usage analytics
  enableAnalytics?: boolean;
}
```

### Provider Registration

```typescript
// Register LLM provider
orchestrator.registerTextProvider('claude', claudeProvider);

// Register image generation provider
orchestrator.registerImageProvider('dall-e', dallEProvider);

// Register video generation provider
orchestrator.registerVideoProvider('runway', runwayProvider);

// Register TTS provider
orchestrator.registerTTSProvider('elevenlabs', elevenLabsProvider);

// Register music generation provider
orchestrator.registerMusicProvider('suno', sunoProvider);
```

### Request Routing

```typescript
// Text request
const textResponse = await orchestrator.sendTextRequest({
  messages: [{ role: 'user', content: 'Generate a story' }],
});

// Image generation
const imageResponse = await orchestrator.generateImage({
  prompt: 'A beautiful landscape',
});

// Video generation
const videoResponse = await orchestrator.generateVideo({
  prompt: 'A bird flying',
  duration: 5,
});

// Text-to-speech
const audioResponse = await orchestrator.synthesizeSpeech({
  text: 'Hello, world!',
  voice: 'alloy',
});

// Music generation
const musicResponse = await orchestrator.generateMusic({
  prompt: 'Happy birthday song',
  genre: 'pop',
});
```

### Provider Selection

```typescript
// Manual provider selection
const response = await orchestrator.sendTextRequest(request, 'claude');

// Automatic selection with criteria
const selected = orchestrator.selectProvider('text', {
  modality: 'text',
  maxCost: 0.01, // Max cost per request
  maxLatency: 5000, // Max latency in ms
  priority: 'speed', // Optimize for speed
  excludeProviders: ['slow-provider'], // Exclude specific providers
});
```

### Usage Statistics

```typescript
const stats = orchestrator.getUsageStats();

console.log('Total requests:', stats.totalRequests);
console.log('Total cost:', stats.totalCost);
console.log('Average latency:', stats.averageLatency);

// Provider-specific stats
const providerStats = stats.providers['claude'];
console.log('Claude requests:', providerStats.totalRequests);
console.log('Claude health:', providerStats.health);
console.log('Claude error rate:', providerStats.errorRate);

// Modality-specific stats
const textStats = stats.modalities.text;
console.log('Text requests:', textStats.totalRequests);
console.log('Text providers:', textStats.providerBreakdown);
```

### Load Balancing

The orchestrator supports multiple load balancing strategies:

```typescript
import {
  RoundRobinBalancer,
  LeastLoadedBalancer,
  RandomBalancer,
  CostOptimizedBalancer,
  LatencyOptimizedBalancer,
} from '@anyai/orchestrator';

// Round-robin: Distributes requests evenly across providers
const roundRobin = new RoundRobinBalancer();
const provider1 = roundRobin.selectProvider(['provider1', 'provider2'], statsMap);

// Least-loaded: Selects provider with fewest concurrent requests
const leastLoaded = new LeastLoadedBalancer();
const provider2 = leastLoaded.selectProvider(['provider1', 'provider2'], statsMap);

// Random: Randomly selects a provider
const random = new RandomBalancer();
const provider3 = random.selectProvider(['provider1', 'provider2'], statsMap);

// Cost-optimized: Selects provider with lowest total cost
const costOptimized = new CostOptimizedBalancer();
const provider4 = costOptimized.selectProvider(['provider1', 'provider2'], statsMap);

// Latency-optimized: Selects provider with lowest average latency
const latencyOptimized = new LatencyOptimizedBalancer();
const provider5 = latencyOptimized.selectProvider(['provider1', 'provider2'], statsMap);
```

### Fallback Handling

Handle provider failures gracefully with multiple fallback strategies:

```typescript
import { FallbackHandler } from '@anyai/orchestrator';

const fallback = new FallbackHandler();

// Sequential fallback: Try providers one by one until success
const result = await fallback.executeWithFallback(
  [provider1Fn, provider2Fn, provider3Fn],
  'sequential'
);

// Parallel-race: Try all providers simultaneously, use first success
const result = await fallback.executeWithFallback([provider1Fn, provider2Fn], 'parallel-race');

// Retry with exponential backoff
const result = await fallback.executeWithRetry(
  providerFn,
  3, // max retries
  1000 // initial delay (ms)
);

// Circuit breaker pattern
const result = await fallback.executeWithCircuitBreaker('provider-name', providerFn);

// Check circuit breaker status
if (fallback.isCircuitOpen('provider-name')) {
  console.log('Circuit is open, provider temporarily disabled');
}
```

### Budget Management

Track costs and enforce budget limits:

```typescript
import { BudgetManager } from '@anyai/orchestrator';

const budget = new BudgetManager({
  totalLimit: 1000, // $1000 total limit
  dailyLimit: 100, // $100 daily limit
  monthlyLimit: 500, // $500 monthly limit
  perProviderLimits: {
    claude: 300,
    openai: 400,
  },
  alertThresholds: [50, 75, 90], // Alert at 50%, 75%, 90%
  onBudgetAlert: (alert) => {
    console.log(`Budget alert: ${alert.type} - ${alert.threshold}%`);
    console.log(`Current spending: $${alert.currentSpending} / $${alert.limit}`);
  },
});

// Record costs
budget.recordCost('claude', 10.5);
budget.recordCost('openai', 8.25);

// Check if can afford
if (budget.canAfford(15)) {
  console.log('Within budget');
}

if (budget.canAffordProvider('claude', 20)) {
  console.log('Within provider budget');
}

// Get statistics
const stats = budget.getBudgetStats();
console.log('Total spending:', stats.totalSpending);
console.log('Remaining:', stats.remaining);
console.log('Per provider:', stats.perProviderSpending);

// Reset periods
budget.resetDailyCost(); // Call at midnight
budget.resetMonthlyCost(); // Call at month start
```

### Caching

Reduce costs and latency with intelligent caching:

```typescript
import { CacheManager } from '@anyai/orchestrator';

const cache = new CacheManager({
  enabled: true,
  type: 'memory', // or 'redis'
  maxSize: 1000, // Max number of entries
  ttl: 3600, // Time-to-live in seconds
  keyPrefix: 'ai:', // Optional key prefix
});

// Store and retrieve
await cache.set('request-123', response);
const cached = await cache.get('request-123');

// Invalidation
await cache.delete('request-123'); // Delete specific key
await cache.clear(); // Clear all entries
await cache.invalidatePattern('user:*'); // Pattern-based invalidation

// Metrics
const metrics = cache.getMetrics();
console.log('Hit rate:', metrics.hitRate);
console.log('Hits:', metrics.hits);
console.log('Misses:', metrics.misses);
console.log('Size:', metrics.size);
console.log('Evictions:', metrics.evictions);

// Reset metrics
cache.resetMetrics();
```

## API Reference

### AIOrchestrator

Main orchestrator class for managing multiple AI providers.

#### Methods

- `registerTextProvider(name: string, provider: ILLMProvider): void` - Register LLM provider
- `registerImageProvider(name: string, provider: IImageGenProvider): void` - Register image generation provider
- `registerVideoProvider(name: string, provider: IVideoGenProvider): void` - Register video generation provider
- `registerTTSProvider(name: string, provider: ITTSProvider): void` - Register TTS provider
- `registerMusicProvider(name: string, provider: IMusicGenProvider): void` - Register music generation provider
- `sendTextRequest(request: LLMRequest, providerName?: string): Promise<LLMResponse>` - Send text request
- `generateImage(request: ImageGenRequest, providerName?: string): Promise<ImageGenResponse>` - Generate image
- `generateVideo(request: VideoGenRequest, providerName?: string): Promise<VideoGenResponse>` - Generate video
- `synthesizeSpeech(request: TTSRequest, providerName?: string): Promise<TTSResponse>` - Synthesize speech
- `generateMusic(request: MusicGenRequest, providerName?: string): Promise<MusicGenResponse>` - Generate music
- `selectProvider(modality: Modality, criteria: SelectionCriteria): string` - Select provider
- `getUsageStats(): UsageStats` - Get usage statistics

### LoadBalancer

Base class for load balancing strategies.

#### Implementations

- `RoundRobinBalancer` - Distributes requests evenly across providers
- `LeastLoadedBalancer` - Selects provider with fewest concurrent requests
- `RandomBalancer` - Randomly selects a provider for simple load distribution
- `CostOptimizedBalancer` - Selects provider with lowest total cost
- `LatencyOptimizedBalancer` - Selects provider with lowest average latency

### FallbackHandler

Manages fallback strategies, retry logic, and circuit breaker patterns.

#### Methods

- `executeWithFallback<T>(providers: ProviderFunction<T>[], strategy: FallbackStrategy): Promise<T>` - Execute with fallback strategy
- `executeWithRetry<T>(provider: ProviderFunction<T>, maxRetries: number, initialDelay: number): Promise<T>` - Retry with exponential backoff
- `executeWithCircuitBreaker<T>(providerName: string, provider: ProviderFunction<T>): Promise<T>` - Execute with circuit breaker protection
- `isCircuitOpen(providerName: string): boolean` - Check if circuit breaker is open

### BudgetManager

Tracks costs, enforces budget limits, and triggers alerts.

#### Methods

- `recordCost(providerName: string, cost: number): void` - Record cost for a provider
- `getTotalCost(): number` - Get total cost across all providers
- `getDailyCost(): number` - Get daily cost
- `getMonthlyCost(): number` - Get monthly cost
- `getProviderCost(providerName: string): number` - Get cost for specific provider
- `canAfford(cost: number): boolean` - Check if cost is within total budget
- `canAffordProvider(providerName: string, cost: number): boolean` - Check if cost is within provider budget
- `getBudgetStats(): BudgetStats` - Get comprehensive budget statistics
- `resetDailyCost(): void` - Reset daily cost counter
- `resetMonthlyCost(): void` - Reset monthly cost counter

### CacheManager

Manages in-memory LRU cache with TTL support, metrics, and pattern-based invalidation.

#### Methods

- `set<T>(key: string, value: T): Promise<void>` - Store value in cache
- `get<T>(key: string): Promise<T | undefined>` - Retrieve value from cache
- `delete(key: string): Promise<void>` - Delete specific key
- `clear(): Promise<void>` - Clear all entries
- `invalidatePattern(pattern: string): Promise<void>` - Invalidate entries matching pattern (supports wildcards)
- `getMetrics(): CacheStats` - Get cache metrics (hits, misses, hit rate, size, evictions)
- `resetMetrics(): void` - Reset cache metrics

## Examples

### Multi-Provider Setup

```typescript
const orchestrator = new AIOrchestrator({
  textProviders: [
    { name: 'claude', priority: 1 },
    { name: 'openai', priority: 2 },
    { name: 'gemini', priority: 3 },
  ],
  loadBalancing: 'round-robin',
  fallbackStrategy: 'sequential',
});

// Register all providers
orchestrator.registerTextProvider('claude', claudeProvider);
orchestrator.registerTextProvider('openai', openaiProvider);
orchestrator.registerTextProvider('gemini', geminiProvider);

// Requests will be distributed round-robin
const response1 = await orchestrator.sendTextRequest(request); // -> claude
const response2 = await orchestrator.sendTextRequest(request); // -> openai
const response3 = await orchestrator.sendTextRequest(request); // -> gemini
const response4 = await orchestrator.sendTextRequest(request); // -> claude (wraps around)
```

### Error Handling

```typescript
try {
  const response = await orchestrator.sendTextRequest(request);
} catch (error) {
  console.error('Request failed:', error);

  // Check stats to see which provider failed
  const stats = orchestrator.getUsageStats();
  for (const [name, providerStats] of Object.entries(stats.providers)) {
    if (providerStats.health === 'unhealthy') {
      console.log(`Provider ${name} is unhealthy`);
    }
  }
}
```

## License

MIT

## Contributing

Contributions are welcome! Please see CONTRIBUTING.md for guidelines.
