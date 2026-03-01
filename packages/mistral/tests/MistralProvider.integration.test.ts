import { describe, it, expect, beforeAll } from 'vitest';
import { MistralProvider } from '../src/MistralProvider.js';
import type { MistralProviderConfig } from '../src/MistralProvider.js';
import type { LLMRequest } from '@anyai/core';

const apiKey = process.env.MISTRAL_API_KEY;
const skipTests = !apiKey;

describe('MistralProvider - Integration Tests', () => {
  let provider: MistralProvider;

  beforeAll(() => {
    if (skipTests) {
      console.warn('Skipping integration tests: MISTRAL_API_KEY not set');
      return;
    }

    provider = new MistralProvider();
    const config: MistralProviderConfig = {
      apiKey: apiKey!,
      model: 'mistral-small-latest',
      maxTokens: 100,
    };
    provider.configure(config);
  });

  describe('sendMessage', () => {
    it.skipIf(skipTests)('should send simple message and receive response', async () => {
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Say hello' }],
      };

      const response = await provider.sendMessage(request);

      expect(response.content).toBeTruthy();
      expect(response.model).toContain('mistral');
      expect(response.usage.totalTokens).toBeGreaterThan(0);
      expect(response.finishReason).toBeTruthy();
    });

    it.skipIf(skipTests)('should handle system messages', async () => {
      const request: LLMRequest = {
        messages: [
          { role: 'system', content: 'You are a helpful assistant' },
          { role: 'user', content: 'Hi' },
        ],
      };

      const response = await provider.sendMessage(request);
      expect(response.content).toBeTruthy();
    });

    it.skipIf(skipTests)('should handle tool calls', async () => {
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'What is the weather in Paris?' }],
        tools: [
          {
            name: 'get_weather',
            description: 'Get weather information',
            inputSchema: {
              type: 'object',
              properties: {
                location: { type: 'string' },
              },
              required: ['location'],
            },
          },
        ],
      };

      const response = await provider.sendMessage(request);
      expect(response).toBeTruthy();
    });
  });

  describe('sendMessageStream', () => {
    it.skipIf(skipTests)('should stream message chunks', async () => {
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Count to 3' }],
      };

      const chunks: string[] = [];
      let done = false;

      for await (const chunk of provider.sendMessageStream(request)) {
        if (chunk.type === 'content') {
          chunks.push(chunk.content || '');
        } else if (chunk.type === 'done') {
          done = true;
          expect(chunk.usage).toBeTruthy();
          expect(chunk.usage!.totalTokens).toBeGreaterThan(0);
        }
      }

      expect(chunks.length).toBeGreaterThan(0);
      expect(done).toBe(true);
    });
  });

  describe('listModels', () => {
    it.skipIf(skipTests)('should list available models', async () => {
      const models = await provider.listModels();

      expect(models).toBeInstanceOf(Array);
      expect(models.length).toBeGreaterThan(0);
      expect(models[0]).toHaveProperty('id');
      expect(models[0]).toHaveProperty('name');
      expect(models[0]).toHaveProperty('contextWindow');
    });
  });

  describe('healthCheck', () => {
    it.skipIf(skipTests)('should return true when configured', async () => {
      const isHealthy = await provider.healthCheck();
      expect(isHealthy).toBe(true);
    });

    it('should return false when not configured', async () => {
      const unconfiguredProvider = new MistralProvider();
      const isHealthy = await unconfiguredProvider.healthCheck();
      expect(isHealthy).toBe(false);
    });
  });
});
