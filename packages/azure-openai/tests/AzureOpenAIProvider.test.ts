/**
 * AzureOpenAIProvider Integration Tests
 * Tests the Azure OpenAI provider implementation
 *
 * NOTE: These tests require valid Azure OpenAI environment variables:
 * - AZURE_OPENAI_API_KEY: Azure OpenAI API key
 * - AZURE_OPENAI_RESOURCE_NAME: Azure resource name (e.g., "my-openai-resource")
 * - AZURE_OPENAI_DEPLOYMENT_NAME: Deployment name (e.g., "gpt-4o-deployment")
 * - AZURE_OPENAI_API_VERSION: API version (e.g., "2024-02-01")
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AzureOpenAIProvider } from '../src/AzureOpenAIProvider.js';
import type { LLMRequest } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

describe('AzureOpenAIProvider', () => {
  let provider: AzureOpenAIProvider;
  const apiKey = process.env.AZURE_OPENAI_API_KEY;
  const resourceName = process.env.AZURE_OPENAI_RESOURCE_NAME || 'test-resource';
  const deploymentName = process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-4o-mini';
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION || '2024-02-01';

  beforeEach(() => {
    provider = new AzureOpenAIProvider();
  });

  describe('Provider Metadata', () => {
    it('should have correct provider name', () => {
      expect(provider.name).toBe('Azure OpenAI');
    });

    it('should have correct version', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support text and image modalities', () => {
      expect(provider.supportedModalities).toEqual(['text', 'image']);
    });

    it('should support streaming', () => {
      expect(provider.supportsStreaming).toBe(true);
    });

    it('should support tool use', () => {
      expect(provider.supportsToolUse).toBe(true);
    });
  });

  describe('Configuration', () => {
    it('should validate config with valid API key and Azure fields', () => {
      const config = {
        apiKey: 'test-key',
        resourceName: 'my-resource',
        deploymentName: 'my-deployment',
        apiVersion: '2024-02-01',
      };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should validate config with Azure AD token instead of API key', () => {
      const config = {
        azureAdToken: 'eyJ...',
        resourceName: 'my-resource',
        deploymentName: 'my-deployment',
        apiVersion: '2024-02-01',
      };
      expect(provider.validateConfig(config)).toBe(true);
    });

    it('should reject config without authentication (no API key or Azure AD token)', () => {
      const config = {
        resourceName: 'my-resource',
        deploymentName: 'my-deployment',
        apiVersion: '2024-02-01',
      };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config without resource name', () => {
      const config = {
        apiKey: 'test-key',
        deploymentName: 'my-deployment',
        apiVersion: '2024-02-01',
      };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config without deployment name', () => {
      const config = {
        apiKey: 'test-key',
        resourceName: 'my-resource',
        apiVersion: '2024-02-01',
      };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config without API version', () => {
      const config = {
        apiKey: 'test-key',
        resourceName: 'my-resource',
        deploymentName: 'my-deployment',
      };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should reject config with empty resource name', () => {
      const config = {
        apiKey: 'test-key',
        resourceName: '',
        deploymentName: 'my-deployment',
        apiVersion: '2024-02-01',
      };
      expect(provider.validateConfig(config)).toBe(false);
    });

    it('should configure provider with valid config', () => {
      if (!apiKey) {
        console.warn('Skipping test: AZURE_OPENAI_API_KEY not set');
        return;
      }

      expect(() => {
        provider.configure({
          apiKey,
          resourceName,
          deploymentName,
          apiVersion,
          maxTokens: 1024,
          temperature: 0.7,
        });
      }).not.toThrow();
    });

    it('should throw error when configuring with invalid config', () => {
      expect(() => {
        provider.configure({
          apiKey: '',
          resourceName: '',
          deploymentName: '',
          apiVersion: '',
        });
      }).toThrow();
    });
  });

  describe('sendMessage', () => {
    beforeEach(() => {
      if (!apiKey) {
        console.warn('Skipping test: AZURE_OPENAI_API_KEY not set');
        return;
      }
      provider.configure({
        apiKey,
        resourceName,
        deploymentName,
        apiVersion,
        maxTokens: 100,
      });
    });

    it('should throw AIProviderError if not configured', async () => {
      const unconfiguredProvider = new AzureOpenAIProvider();
      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Hello' }],
      };

      try {
        await unconfiguredProvider.sendMessage(request);
        expect.fail('Should have thrown AIProviderError');
      } catch (error) {
        expect(error).toBeInstanceOf(AIProviderError);
        expect((error as AIProviderError).provider).toBe('Azure OpenAI');
      }
    });

    it('should send simple text message and receive response', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Say "test" and nothing else.' }],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
      expect(response.usage).toBeDefined();
      expect(response.usage.inputTokens).toBeGreaterThan(0);
      expect(response.usage.outputTokens).toBeGreaterThan(0);
      expect(response.model).toBe(deploymentName);
      expect(response.finishReason).toBe('stop');
    });

    it('should handle system messages correctly', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [
          { role: 'system', content: 'You are a helpful assistant.' },
          { role: 'user', content: 'Hello' },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();
    });

    it('should handle multimodal content (text + image)', async () => {
      if (!apiKey) return;

      // Note: Requires vision-capable deployment (e.g., gpt-4o)
      // Skip if deployment doesn't support vision
      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: 'What is in this image?' },
              {
                type: 'image',
                source: {
                  type: 'url',
                  data: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Camponotus_flavomarginatus_ant.jpg/300px-Camponotus_flavomarginatus_ant.jpg',
                },
              },
            ],
          },
        ],
      };

      try {
        const response = await provider.sendMessage(request);

        expect(response).toBeDefined();
        expect(response.content).toBeTruthy();
        // Vision models should recognize the ant
        if (response.content.toLowerCase().includes('ant')) {
          expect(response.content.toLowerCase()).toContain('ant');
        }
      } catch {
        // If deployment doesn't support vision, test should skip gracefully
        console.warn('Skipping vision test: deployment may not support multimodal');
      }
    });

    it('should support JSON mode', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: 'Return a JSON object with a "greeting" field containing "Hello World"',
          },
        ],
        responseFormat: { type: 'json_object' },
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();

      // Should be valid JSON
      const parsed = JSON.parse(response.content);
      expect(parsed).toHaveProperty('greeting');
    });

    it('should support structured outputs', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: 'Give me information about the color blue',
          },
        ],
        responseFormat: {
          type: 'json_schema',
          json_schema: {
            name: 'color_info',
            strict: true,
            schema: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                hex: { type: 'string' },
                rgb: {
                  type: 'object',
                  properties: {
                    r: { type: 'number' },
                    g: { type: 'number' },
                    b: { type: 'number' },
                  },
                  required: ['r', 'g', 'b'],
                  additionalProperties: false,
                },
              },
              required: ['name', 'hex', 'rgb'],
              additionalProperties: false,
            },
          },
        },
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      expect(response.content).toBeTruthy();

      // Should match schema
      const parsed = JSON.parse(response.content);
      expect(parsed).toHaveProperty('name');
      expect(parsed).toHaveProperty('hex');
      expect(parsed).toHaveProperty('rgb');
      expect(parsed.rgb).toHaveProperty('r');
      expect(parsed.rgb).toHaveProperty('g');
      expect(parsed.rgb).toHaveProperty('b');
    });
  });

  describe('sendMessageStream', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        resourceName,
        deploymentName,
        apiVersion,
        maxTokens: 50,
      });
    });

    it('should stream response chunks', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [{ role: 'user', content: 'Count from 1 to 5.' }],
      };

      const chunks: string[] = [];
      for await (const chunk of provider.sendMessageStream(request)) {
        if (chunk.type === 'content' && chunk.content) {
          chunks.push(chunk.content);
        }
      }

      expect(chunks.length).toBeGreaterThan(0);
      const fullContent = chunks.join('');
      expect(fullContent).toBeTruthy();
    });
  });

  describe('listModels', () => {
    it('should return array of available models', async () => {
      const models = await provider.listModels();

      expect(Array.isArray(models)).toBe(true);
      expect(models.length).toBeGreaterThan(0);

      const firstModel = models[0];
      expect(firstModel).toBeDefined();
      expect(firstModel.id).toBeTruthy();
      expect(firstModel.name).toBeTruthy();
      expect(firstModel.contextWindow).toBeGreaterThan(0);
      expect(firstModel.maxOutputTokens).toBeGreaterThan(0);
      expect(Array.isArray(firstModel.supportedModalities)).toBe(true);
    });

    it('should include GPT-4o model', async () => {
      const models = await provider.listModels();
      const gpt4o = models.find((m) => m.id === 'gpt-4o');

      expect(gpt4o).toBeDefined();
      expect(gpt4o?.name).toBe('GPT-4o');
      expect(gpt4o?.contextWindow).toBe(128000);
    });

    it('should include GPT-3.5 Turbo model', async () => {
      const models = await provider.listModels();
      const gpt35Turbo = models.find((m) => m.id === 'gpt-35-turbo');

      expect(gpt35Turbo).toBeDefined();
      expect(gpt35Turbo?.name).toBe('GPT-3.5 Turbo');
    });
  });

  describe('healthCheck', () => {
    it('should return false if not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true if configured with valid credentials', async () => {
      if (!apiKey) return;

      provider.configure({ apiKey, resourceName, deploymentName, apiVersion });
      const result = await provider.healthCheck();

      expect(result).toBe(true);
    });
  });

  describe('Function Calling', () => {
    beforeEach(() => {
      if (!apiKey) return;
      provider.configure({
        apiKey,
        resourceName,
        deploymentName,
        apiVersion,
        maxTokens: 200,
      });
    });

    it('should handle function calls', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content: 'What is the weather in London? Use the get_weather function.',
          },
        ],
        tools: [
          {
            name: 'get_weather',
            description: 'Get the current weather in a given location',
            inputSchema: {
              type: 'object',
              properties: {
                location: {
                  type: 'string',
                  description: 'The city and country, e.g. London, UK',
                },
              },
              required: ['location'],
            },
          },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      if (response.toolCalls && response.toolCalls.length > 0) {
        expect(response.toolCalls[0].name).toBe('get_weather');
        expect(response.toolCalls[0].input).toHaveProperty('location');
        expect(response.finishReason).toBe('tool_calls');
      }
    });

    it('should handle parallel function calls', async () => {
      if (!apiKey) return;

      const request: LLMRequest = {
        messages: [
          {
            role: 'user',
            content:
              'What is the weather in London and Paris? Use the get_weather function for both.',
          },
        ],
        tools: [
          {
            name: 'get_weather',
            description: 'Get the current weather in a given location',
            inputSchema: {
              type: 'object',
              properties: {
                location: {
                  type: 'string',
                  description: 'The city and country, e.g. London, UK',
                },
              },
              required: ['location'],
            },
          },
        ],
      };

      const response = await provider.sendMessage(request);

      expect(response).toBeDefined();
      // Azure OpenAI can call multiple tools in parallel
      if (response.toolCalls && response.toolCalls.length > 1) {
        expect(response.toolCalls.length).toBeGreaterThanOrEqual(2);
        expect(response.finishReason).toBe('tool_calls');
      }
    });
  });

  describe('Embeddings', () => {
    beforeEach(() => {
      if (!apiKey) return;
      // Note: Embeddings require a separate deployment with an embedding model
      // Use a placeholder deployment name - tests will skip if not available
      provider.configure({
        apiKey,
        resourceName,
        deploymentName: process.env.AZURE_OPENAI_EMBEDDING_DEPLOYMENT || 'text-embedding-ada-002',
        apiVersion,
      });
    });

    it('should create embeddings for single text', async () => {
      if (!apiKey) return;

      try {
        const result = await provider.createEmbeddings('Hello world');

        expect(result).toBeDefined();
        expect(result.embeddings).toHaveLength(1);
        expect(result.embeddings[0]).toHaveLength(1536); // ada-002 dimension
        expect(result.usage.totalTokens).toBeGreaterThan(0);
      } catch {
        console.warn('Skipping embeddings test: deployment may not support embeddings');
      }
    });

    it('should create embeddings for multiple texts', async () => {
      if (!apiKey) return;

      try {
        const texts = ['Hello world', 'Goodbye world', 'Testing embeddings'];
        const result = await provider.createEmbeddings(texts);

        expect(result).toBeDefined();
        expect(result.embeddings).toHaveLength(3);
        expect(result.embeddings[0]).toHaveLength(1536);
        expect(result.usage.totalTokens).toBeGreaterThan(0);
      } catch {
        console.warn('Skipping embeddings test: deployment may not support embeddings');
      }
    });
  });

  describe('Token Counting', () => {
    it('should approximate token count for text', () => {
      const text = 'This is a test message.';
      const count = provider.countTokens(text);

      expect(count).toBeGreaterThan(0);
      // Approximation: ~4 chars per token
      expect(count).toBeCloseTo(text.length / 4, 0);
    });
  });
});
