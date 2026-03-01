# AnyAI Rate Limits Documentation

This document lists the rate limits for all supported AI providers. Rate limits vary by provider, plan, and model.

## LLM Providers

### Anthropic Claude

| Model             | RPM (Requests/min) | TPM (Tokens/min) | Notes      |
| ----------------- | ------------------ | ---------------- | ---------- |
| claude-3.5-sonnet | 50                 | 40,000           | Free tier  |
| claude-3.5-sonnet | 4,000              | 400,000          | Scale tier |
| claude-3-opus     | 50                 | 20,000           | Free tier  |
| claude-3-haiku    | 50                 | 50,000           | Free tier  |

### OpenAI

| Model         | RPM    | TPM       | Notes  |
| ------------- | ------ | --------- | ------ |
| gpt-4o        | 500    | 30,000    | Tier 1 |
| gpt-4o        | 10,000 | 2,000,000 | Tier 5 |
| gpt-4         | 500    | 10,000    | Tier 1 |
| gpt-3.5-turbo | 3,500  | 200,000   | Tier 1 |

### Google Gemini

| Model            | RPM   | TPM       | Notes         |
| ---------------- | ----- | --------- | ------------- |
| gemini-2.0-flash | 15    | 1,000,000 | Free tier     |
| gemini-2.0-flash | 2,000 | 4,000,000 | Pay-as-you-go |
| gemini-1.5-pro   | 2     | 32,000    | Free tier     |

### xAI Grok

| Model  | RPM | Notes     |
| ------ | --- | --------- |
| grok-2 | 60  | Free tier |
| grok-2 | 600 | Paid tier |

### DeepSeek

| Model             | RPM | TPM     | Notes    |
| ----------------- | --- | ------- | -------- |
| deepseek-chat     | 60  | 500,000 | Standard |
| deepseek-reasoner | 60  | 500,000 | Standard |

### Azure OpenAI

| Model      | RPM    | TPM    | Notes                     |
| ---------- | ------ | ------ | ------------------------- |
| All models | Varies | Varies | Based on deployment quota |

### AWS Bedrock

| Model      | RPM    | Notes                                   |
| ---------- | ------ | --------------------------------------- |
| All models | Varies | Based on account provisioned throughput |

### Cohere

| Model          | RPM    | Notes      |
| -------------- | ------ | ---------- |
| command-r-plus | 20     | Trial      |
| command-r-plus | 10,000 | Production |

### Mistral AI

| Model         | RPM | Notes     |
| ------------- | --- | --------- |
| mistral-large | 1   | Free tier |
| mistral-large | 120 | Standard  |

### Ollama

| Model      | RPM       | Notes                     |
| ---------- | --------- | ------------------------- |
| All models | Unlimited | Local, hardware-dependent |

## Image Generation Providers

### DALL-E (OpenAI)

| Model    | Images/min | Notes  |
| -------- | ---------- | ------ |
| dall-e-3 | 7          | Tier 1 |
| dall-e-3 | 50         | Tier 5 |
| dall-e-2 | 10         | Tier 1 |

### Stability AI

| Endpoint      | RPM | Notes         |
| ------------- | --- | ------------- |
| All endpoints | 150 | Standard plan |

### Amazon Nova Canvas

| Endpoint      | RPM    | Notes                       |
| ------------- | ------ | --------------------------- |
| All endpoints | Varies | Based on AWS account limits |

## Video Generation Providers

### Runway

| Endpoint    | RPM | Notes         |
| ----------- | --- | ------------- |
| Gen-3 Alpha | 10  | Standard plan |

### Google Veo

| Endpoint | RPM    | Notes                  |
| -------- | ------ | ---------------------- |
| veo-001  | Varies | Based on project quota |

## TTS/Audio Providers

### ElevenLabs

| Plan    | Characters/month | Notes            |
| ------- | ---------------- | ---------------- |
| Free    | 10,000           | 3 custom voices  |
| Starter | 30,000           | 10 custom voices |
| Creator | 100,000          | 30 custom voices |

### OpenAI TTS

| Model    | RPM | Notes  |
| -------- | --- | ------ |
| tts-1    | 50  | Tier 1 |
| tts-1-hd | 7   | Tier 1 |

### Azure Speech

| Tier     | Transactions/sec | Notes         |
| -------- | ---------------- | ------------- |
| Free     | 20               | 5 hours/month |
| Standard | 200              | Pay-as-you-go |

### Google Cloud TTS

| Tier | Characters/month | Notes           |
| ---- | ---------------- | --------------- |
| Free | 4,000,000        | Standard voices |
| Free | 1,000,000        | WaveNet voices  |

### AWS Polly

| Tier      | Characters/month | Notes           |
| --------- | ---------------- | --------------- |
| Free tier | 5,000,000        | First 12 months |
| Standard  | Unlimited        | Pay-as-you-go   |

## Translation Providers

### DeepL

| Plan | Characters/month | RPM | Notes            |
| ---- | ---------------- | --- | ---------------- |
| Free | 500,000          | 20  | Limited features |
| Pro  | Unlimited        | 100 | Full features    |

### Google Translate

| Tier     | Characters/month | Notes                  |
| -------- | ---------------- | ---------------------- |
| Free     | 500,000          | Basic translation only |
| Standard | Unlimited        | Pay-as-you-go          |

### Microsoft Translator

| Tier | Characters/month | Notes             |
| ---- | ---------------- | ----------------- |
| Free | 2,000,000        | Standard features |
| S1   | Unlimited        | Pay-as-you-go     |

### AWS Translate

| Tier     | Characters/month | Notes           |
| -------- | ---------------- | --------------- |
| Free     | 2,000,000        | First 12 months |
| Standard | Unlimited        | Pay-as-you-go   |

## Code Generation Providers

### DeepSeek Coder

| Model             | RPM | Notes                           |
| ----------------- | --- | ------------------------------- |
| deepseek-chat     | 60  | Shared with DeepSeek LLM limits |
| deepseek-reasoner | 60  | Shared with DeepSeek LLM limits |

### HuggingFace Inference API (Code Llama, StarCoder, etc.)

| Tier | RPM   | Notes                    |
| ---- | ----- | ------------------------ |
| Free | 100   | Shared across all models |
| Pro  | 1,000 | Dedicated inference      |

## Embeddings Providers

### OpenAI Embeddings

| Model                  | RPM   | TPM       | Notes  |
| ---------------------- | ----- | --------- | ------ |
| text-embedding-3-small | 3,000 | 1,000,000 | Tier 1 |
| text-embedding-3-large | 3,000 | 1,000,000 | Tier 1 |

### Cohere Embeddings

| Model              | RPM    | Notes      |
| ------------------ | ------ | ---------- |
| embed-english-v4.0 | 100    | Trial      |
| embed-english-v4.0 | 10,000 | Production |

## Handling Rate Limits in AnyAI

When a rate limit is hit, providers throw `AIProviderError` with code `RATE_LIMIT_EXCEEDED` and HTTP status 429.

### Recommended Retry Strategy

```typescript
import { AIProviderError } from '@anyai/core';

async function withRetry<T>(fn: () => Promise<T>, maxRetries: number): Promise<T> {
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      return await fn();
    } catch (error) {
      if (
        error instanceof AIProviderError &&
        error.code === 'RATE_LIMIT_EXCEEDED' &&
        attempt < maxRetries - 1
      ) {
        const delay = Math.min(1000 * Math.pow(2, attempt), 30000);
        await new Promise(function (resolve: (value: void) => void): void {
          setTimeout(resolve, delay);
        });
        attempt++;
      } else {
        throw error;
      }
    }
  }
  throw new Error('Max retries exceeded');
}
```

### Using the Orchestrator

The `@anyai/orchestrator` package handles rate limits automatically with built-in fallback:

```typescript
import { ProviderSelector } from '@anyai/orchestrator';

const selector = new ProviderSelector();
// Orchestrator automatically falls back to alternative providers on rate limit errors
```

## Notes

- Rate limits are subject to change by providers at any time
- Enterprise plans typically have higher or custom limits
- Some providers support requesting rate limit increases
- Always implement exponential backoff for production applications
- Last updated: March 2026
