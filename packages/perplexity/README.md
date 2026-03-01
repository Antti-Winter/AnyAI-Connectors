# @anyai/perplexity

Perplexity AI provider for the AnyAI platform. Provides real-time web search capabilities with automatic citations, domain filtering, and recency controls powered by Perplexity Sonar models.

## Features

- ✅ **Real-Time Web Search**: Up-to-date information with web grounding
- ✅ **Automatic Citations**: Sources automatically cited for all search results
- ✅ **Domain Filtering**: Filter by specific domains (academic sources, SEC filings, trusted sites)
- ✅ **Recency Filtering**: Control search result freshness (hour, day, week, month, year)
- ✅ **Related Questions**: Generate follow-up questions for deeper exploration
- ✅ **Image Results**: Optionally include images from search results
- ✅ **Streaming**: Real-time response streaming
- ✅ **Two Models**: Sonar (standard) and Sonar Pro (enhanced citations)

## Installation

```bash
pnpm add @anyai/perplexity @anyai/core
```

## Basic Usage

```typescript
import { PerplexityProvider } from '@anyai/perplexity';

// Initialize provider
const provider = new PerplexityProvider();

// Configure with API key
provider.configure({
  apiKey: process.env.PERPLEXITY_API_KEY,
  model: 'sonar-pro',
  maxTokens: 4096,
  temperature: 0.2, // Lower temperature for factual responses
});

// Ask a question with web search
const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: 'What are the latest developments in quantum computing?',
    },
  ],
});

console.log(response.content);
// Response includes answer with automatic citations
```

## Advanced Features

### Domain Filtering (Academic Research)

```typescript
provider.configure({
  apiKey: process.env.PERPLEXITY_API_KEY,
  model: 'sonar-pro',
  searchDomainFilter: ['arxiv.org', 'nature.com', 'science.org'],
  returnCitations: true,
});

const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: 'Latest research on CRISPR gene editing',
    },
  ],
});

// Response will only include results from specified academic sources
```

### Domain Filtering (SEC Filings)

```typescript
provider.configure({
  apiKey: process.env.PERPLEXITY_API_KEY,
  model: 'sonar',
  searchDomainFilter: ['sec.gov'],
});

const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: 'Latest 10-K filing for Tesla',
    },
  ],
});
```

### Recency Filtering

```typescript
provider.configure({
  apiKey: process.env.PERPLEXITY_API_KEY,
  model: 'sonar',
  searchRecencyFilter: 'day', // Only results from last 24 hours
});

const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: 'Latest news about artificial intelligence',
    },
  ],
});
```

### Related Questions

```typescript
provider.configure({
  apiKey: process.env.PERPLEXITY_API_KEY,
  model: 'sonar-pro',
  returnRelatedQuestions: true,
});

const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: 'How does blockchain technology work?',
    },
  ],
});

// Response includes related questions at the end:
// Related Questions:
// 1. What are the main benefits of blockchain?
// 2. How is blockchain used in cryptocurrencies?
// ...
```

### Image Results

```typescript
provider.configure({
  apiKey: process.env.PERPLEXITY_API_KEY,
  model: 'sonar',
  returnImages: true,
});

const response = await provider.sendMessage({
  messages: [
    {
      role: 'user',
      content: 'Show me pictures of the Northern Lights',
    },
  ],
});
```

### Streaming

```typescript
for await (const chunk of provider.sendMessageStream({
  messages: [
    {
      role: 'user',
      content: 'Explain the history of the internet',
    },
  ],
})) {
  if (chunk.type === 'content' && chunk.content) {
    process.stdout.write(chunk.content);
  }

  if (chunk.type === 'done') {
    console.log('\n\nTokens used:', chunk.usage);
  }
}
```

### Sonar vs Sonar Pro

```typescript
// Sonar: Standard citations, faster, more cost-effective
provider.configure({
  apiKey: process.env.PERPLEXITY_API_KEY,
  model: 'sonar',
});

// Sonar Pro: 2x more citations, larger context (200K vs 127K)
provider.configure({
  apiKey: process.env.PERPLEXITY_API_KEY,
  model: 'sonar-pro',
});
```

## Configuration Options

```typescript
interface PerplexityProviderConfig {
  apiKey: string; // Required: Perplexity API key
  model?: string; // Default: 'sonar', Options: 'sonar', 'sonar-pro'
  maxTokens?: number; // Default: 4096
  temperature?: number; // Range: 0.0-2.0, Default: 0.2 (lower for facts)
  topP?: number; // Range: 0.0-1.0
  topK?: number; // Range: 0+
  stopSequences?: string[]; // Custom stop sequences
  baseURL?: string; // Custom API endpoint (default: https://api.perplexity.ai)
  timeout?: number; // Request timeout in ms

  // Perplexity-specific options
  searchDomainFilter?: string[]; // Filter by domains (e.g., ["arxiv.org"])
  searchRecencyFilter?: 'hour' | 'day' | 'week' | 'month' | 'year';
  returnCitations?: boolean; // Default: true
  returnImages?: boolean; // Default: false
  returnRelatedQuestions?: boolean; // Default: false
}
```

## Available Models

- **sonar**: Lightweight, cost-effective search model
  - Context: 127K tokens
  - Citations: Standard
  - Pricing: $1.33/$1.33 per 1M tokens + $5 per 1000 searches
  - Best for: Quick factual queries, topic summaries, current events

- **sonar-pro**: Advanced search with enhanced citations
  - Context: 200K tokens
  - Citations: Enhanced (2x more citations than sonar)
  - Pricing: $4/$20 per 1M tokens + $5 per 1000 searches
  - Best for: In-depth research, complex queries, academic research, professional analysis

## API Reference

### Methods

#### `configure(config: PerplexityProviderConfig): void`

Configure the provider with API credentials and settings.

#### `sendMessage(request: LLMRequest): Promise<LLMResponse>`

Send a message and receive a complete response with citations.

#### `sendMessageStream(request: LLMRequest): AsyncIterableIterator<LLMStreamChunk>`

Send a message and receive a streaming response.

#### `listModels(): Promise<ModelInfo[]>`

List available models (sonar, sonar-pro).

#### `healthCheck(): Promise<boolean>`

Check if the provider is configured and accessible.

#### `validateConfig(config: LLMProviderConfig): boolean`

Validate provider configuration.

#### `countTokens(text: string, model?: string): number`

Estimate token count for text (approximate, ~4 characters per token).

## Use Cases

### Academic Research

```typescript
provider.configure({
  apiKey: process.env.PERPLEXITY_API_KEY,
  model: 'sonar-pro', // Enhanced citations
  searchDomainFilter: ['arxiv.org', 'scholar.google.com', 'nature.com'],
  returnCitations: true,
});
```

### Financial Analysis

```typescript
provider.configure({
  apiKey: process.env.PERPLEXITY_API_KEY,
  model: 'sonar',
  searchDomainFilter: ['sec.gov', 'bloomberg.com', 'reuters.com'],
  searchRecencyFilter: 'week',
});
```

### News and Current Events

```typescript
provider.configure({
  apiKey: process.env.PERPLEXITY_API_KEY,
  model: 'sonar',
  searchRecencyFilter: 'day',
  returnRelatedQuestions: true,
});
```

## Error Handling

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.sendMessage({
    messages: [{ role: 'user', content: 'Search query' }],
  });
} catch (error) {
  if (error instanceof AIProviderError) {
    console.error('Provider error:', error.message);
    console.error('Error code:', error.code);
    console.error('Provider:', error.provider);
  }
}
```

## Pricing

**Note**: Perplexity pricing includes both token costs and search costs.

- **Token costs**: Varies by model (see Available Models)
- **Search cost**: $5 per 1000 searches (applies to both models)

Use `response.usage` to track token consumption. Search cost is separate.

## Testing

```bash
# Run tests (requires PERPLEXITY_API_KEY environment variable)
pnpm test

# Run tests in watch mode
pnpm test:watch

# Check code coverage
pnpm test:coverage
```

## API Key

Get your Perplexity API key from [Perplexity API](https://www.perplexity.ai/settings/api).

Set it as an environment variable:

```bash
export PERPLEXITY_API_KEY=your-api-key
```

Or pass it directly in configuration:

```typescript
provider.configure({
  apiKey: process.env.PERPLEXITY_API_KEY,
});
```

## License

MIT

## Related Packages

- [@anyai/core](../core) - Core interfaces and types
- [@anyai/perplexity-capabilities](../perplexity-capabilities) - Perplexity capabilities metadata

## Documentation

For more information about Perplexity capabilities:

- [Perplexity API Documentation](https://docs.perplexity.ai/)
- [Sonar Models](https://docs.perplexity.ai/docs/model-cards)
- [Search Parameters](https://docs.perplexity.ai/docs/search-parameters)
