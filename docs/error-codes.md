# AnyAI Error Codes

All AnyAI providers throw `AIProviderError` from `@anyai/core` when errors occur. This document lists all error codes used across the project.

## Error Class

```typescript
import { AIProviderError } from '@anyai/core';

try {
  const response = await provider.sendMessage(request);
} catch (error) {
  if (error instanceof AIProviderError) {
    console.log('Code: ' + error.code);
    console.log('Message: ' + error.message);
    console.log('HTTP Status: ' + error.statusCode);
    console.log('Provider: ' + error.provider);
  }
}
```

## Error Codes Reference

### Configuration Errors

| Code              | Description                      | When                                   |
| ----------------- | -------------------------------- | -------------------------------------- |
| `NOT_CONFIGURED`  | Provider has not been configured | Calling methods before `configure()`   |
| `INVALID_CONFIG`  | Configuration is invalid         | Missing required fields (e.g., apiKey) |
| `INVALID_API_KEY` | API key is invalid or expired    | Authentication failure with provider   |

### Request Errors

| Code               | Description                    | When                                                      |
| ------------------ | ------------------------------ | --------------------------------------------------------- |
| `INVALID_REQUEST`  | Request parameters are invalid | Empty prompt, invalid dimensions, missing required fields |
| `INVALID_INPUT`    | Input data is invalid          | Malformed input (e.g., invalid language code)             |
| `INVALID_RESPONSE` | Response from API is malformed | API returned unexpected format                            |

### API Errors

| Code                  | Description                 | When                                                |
| --------------------- | --------------------------- | --------------------------------------------------- |
| `API_ERROR`           | General API error           | HTTP errors, network failures, unexpected responses |
| `RATE_LIMIT_EXCEEDED` | Too many requests           | HTTP 429 from provider API                          |
| `QUOTA_EXCEEDED`      | API quota/credits exhausted | DeepL: HTTP 456, others: account limits reached     |
| `NOT_FOUND`           | Resource not found          | Lexicon, voice, task, or model not found            |
| `TIMEOUT`             | Request timed out           | AbortSignal.timeout() triggered                     |

### Provider-Specific Errors

| Code               | Description                 | When                                            |
| ------------------ | --------------------------- | ----------------------------------------------- |
| `UNKNOWN_ERROR`    | Unclassifiable error        | Catch-all for unexpected errors                 |
| `DETECTION_FAILED` | Language detection failed   | AWS Translate: could not detect source language |
| `MODEL_NOT_FOUND`  | Requested model unavailable | Model ID not recognized by provider             |

## Error Codes by Provider

### LLM Providers

| Provider     | Common Error Codes                               |
| ------------ | ------------------------------------------------ |
| Claude       | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |
| OpenAI       | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |
| Gemini       | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |
| Grok         | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |
| DeepSeek     | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |
| Azure OpenAI | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |
| AWS Bedrock  | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |
| Cohere       | `API_ERROR`, `NOT_CONFIGURED`                    |
| Mistral      | `API_ERROR`, `NOT_CONFIGURED`                    |
| Ollama       | `API_ERROR`, `NOT_CONFIGURED`                    |
| HuggingFace  | `API_ERROR`, `NOT_CONFIGURED`                    |
| Replicate    | `API_ERROR`, `NOT_CONFIGURED`                    |

### Image Providers

| Provider     | Common Error Codes                               |
| ------------ | ------------------------------------------------ |
| DALL-E       | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |
| Stability AI | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |
| Nova Canvas  | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |

### TTS Providers

| Provider     | Common Error Codes                                                |
| ------------ | ----------------------------------------------------------------- |
| ElevenLabs   | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED`                  |
| Azure Speech | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED`                  |
| Google TTS   | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED`, `UNKNOWN_ERROR` |
| AWS Polly    | `API_ERROR`, `INVALID_REQUEST`, `NOT_FOUND`, `UNKNOWN_ERROR`      |

### Translation Providers

| Provider             | Common Error Codes                                                    |
| -------------------- | --------------------------------------------------------------------- |
| DeepL                | `API_ERROR`, `RATE_LIMIT_EXCEEDED`, `QUOTA_EXCEEDED`, `UNKNOWN_ERROR` |
| Google Translate     | `API_ERROR`, `RATE_LIMIT_EXCEEDED`, `INVALID_INPUT`, `UNKNOWN_ERROR`  |
| Microsoft Translator | `API_ERROR`, `RATE_LIMIT_EXCEEDED`, `INVALID_INPUT`, `UNKNOWN_ERROR`  |
| AWS Translate        | `API_ERROR`, `INVALID_REQUEST`, `DETECTION_FAILED`                    |

### Code Generation Providers

| Provider       | Common Error Codes                                                |
| -------------- | ----------------------------------------------------------------- |
| DeepSeek Coder | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED`, `UNKNOWN_ERROR` |
| Code Llama     | `API_ERROR`, `NOT_CONFIGURED`, `UNKNOWN_ERROR`                    |
| StarCoder      | `API_ERROR`, `NOT_CONFIGURED`, `UNKNOWN_ERROR`                    |
| WizardCoder    | `API_ERROR`, `NOT_CONFIGURED`, `UNKNOWN_ERROR`                    |
| CodeGeeX       | `API_ERROR`, `NOT_CONFIGURED`, `UNKNOWN_ERROR`                    |

### Embeddings Providers

| Provider           | Common Error Codes                               |
| ------------------ | ------------------------------------------------ |
| OpenAI Embeddings  | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |
| Cohere Embeddings  | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |
| Gemini Embeddings  | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |
| Bedrock Embeddings | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |

### Transcription Providers

| Provider                   | Common Error Codes                               |
| -------------------------- | ------------------------------------------------ |
| Whisper                    | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |
| Gemini Transcription       | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |
| Azure Speech Transcription | `API_ERROR`, `INVALID_REQUEST`, `NOT_CONFIGURED` |

## HTTP Status Code Mapping

| HTTP Status | Typical Error Code                   | Description           |
| ----------- | ------------------------------------ | --------------------- |
| 400         | `INVALID_REQUEST` or `INVALID_INPUT` | Bad request           |
| 401         | `INVALID_API_KEY`                    | Unauthorized          |
| 403         | `API_ERROR`                          | Forbidden             |
| 404         | `NOT_FOUND`                          | Resource not found    |
| 429         | `RATE_LIMIT_EXCEEDED`                | Too many requests     |
| 456         | `QUOTA_EXCEEDED`                     | DeepL quota exceeded  |
| 500         | `API_ERROR`                          | Internal server error |
| 502         | `API_ERROR`                          | Bad gateway           |
| 503         | `API_ERROR`                          | Service unavailable   |

## Best Practices

1. **Always catch `AIProviderError`** - use instanceof to distinguish provider errors from other errors
2. **Check the error code** - use switch/case on `error.code` for specific handling
3. **Retry on transient errors** - `RATE_LIMIT_EXCEEDED` and `API_ERROR` with 5xx status codes are often transient
4. **Log provider name** - `error.provider` helps identify which provider failed in multi-provider setups
5. **Respect rate limits** - implement exponential backoff when receiving `RATE_LIMIT_EXCEEDED`
