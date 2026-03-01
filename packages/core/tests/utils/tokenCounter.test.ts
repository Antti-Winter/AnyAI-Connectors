/**
 * Tests for tokenCounter utility
 */

import { describe, it, expect } from 'vitest';
import {
  estimateTokenCount,
  countTokensInMessage,
  countTokensInMessages,
} from '../../src/utils/tokenCounter.js';
import type { LLMMessage } from '../../src/types/llm.js';

describe('tokenCounter', () => {
  describe('estimateTokenCount', () => {
    it('should estimate tokens for simple text', () => {
      const text = 'Hello, world!';
      const count = estimateTokenCount(text);

      // "Hello, world!" ~= 3-4 tokens
      expect(count).toBeGreaterThan(0);
      expect(count).toBeLessThan(10);
    });

    it('should return 0 for empty string', () => {
      const count = estimateTokenCount('');
      expect(count).toBe(0);
    });

    it('should estimate tokens for longer text', () => {
      const text =
        'This is a longer text that contains multiple words and sentences. It should have more tokens than a short text.';
      const count = estimateTokenCount(text);

      // Should be roughly 20-30 tokens
      expect(count).toBeGreaterThan(15);
      expect(count).toBeLessThan(40);
    });

    it('should handle special characters', () => {
      const text = 'Special chars: @#$%^&*()_+-={}[]|\\:";\'<>?,./';
      const count = estimateTokenCount(text);

      expect(count).toBeGreaterThan(0);
    });

    it('should handle multi-line text', () => {
      const text = 'Line one\nLine two\nLine three';
      const count = estimateTokenCount(text);

      expect(count).toBeGreaterThan(0);
    });

    it('should handle Unicode characters', () => {
      const text = 'Hello 世界 мир 🌍';
      const count = estimateTokenCount(text);

      expect(count).toBeGreaterThan(0);
    });

    it('should estimate code snippets reasonably', () => {
      const code = 'function hello() { return "world"; }';
      const count = estimateTokenCount(code);

      // Code typically has more tokens due to symbols
      expect(count).toBeGreaterThan(5);
      expect(count).toBeLessThan(20);
    });
  });

  describe('countTokensInMessage', () => {
    it('should count tokens in simple text message', () => {
      const message: LLMMessage = {
        role: 'user',
        content: 'Hello, how are you?',
      };

      const count = countTokensInMessage(message);

      expect(count).toBeGreaterThan(0);
      expect(count).toBeLessThan(15);
    });

    it('should count tokens in message with role overhead', () => {
      const message: LLMMessage = {
        role: 'assistant',
        content: 'I am doing well, thank you!',
      };

      const count = countTokensInMessage(message);

      // Should include role overhead (~4 tokens for role metadata)
      expect(count).toBeGreaterThan(5);
    });

    it('should count tokens in system message', () => {
      const message: LLMMessage = {
        role: 'system',
        content: 'You are a helpful assistant.',
      };

      const count = countTokensInMessage(message);

      expect(count).toBeGreaterThan(0);
    });

    it('should handle empty message content', () => {
      const message: LLMMessage = {
        role: 'user',
        content: '',
      };

      const count = countTokensInMessage(message);

      // Should still have role overhead
      expect(count).toBeGreaterThanOrEqual(4);
    });

    it('should handle multi-part content with text', () => {
      const message: LLMMessage = {
        role: 'user',
        content: [
          { type: 'text', text: 'What is in this image?' },
          { type: 'image', source: 'base64-data', mimeType: 'image/jpeg' },
        ],
      };

      const count = countTokensInMessage(message);

      // Should count text part and image overhead
      expect(count).toBeGreaterThan(5);
    });

    it('should add tokens for image content', () => {
      const message: LLMMessage = {
        role: 'user',
        content: [
          { type: 'text', text: 'Analyze this' },
          { type: 'image', source: 'base64-data', mimeType: 'image/png' },
        ],
      };

      const count = countTokensInMessage(message);

      // Images add significant token overhead (~85 tokens for low detail)
      expect(count).toBeGreaterThan(80);
    });

    it('should handle message with only image content', () => {
      const message: LLMMessage = {
        role: 'user',
        content: [{ type: 'image', source: 'base64-image-data', mimeType: 'image/jpeg' }],
      };

      const count = countTokensInMessage(message);

      // Should have image tokens + role overhead
      expect(count).toBeGreaterThan(85);
    });

    it('should handle message with multiple images', () => {
      const message: LLMMessage = {
        role: 'user',
        content: [
          { type: 'image', source: 'image1', mimeType: 'image/jpeg' },
          { type: 'image', source: 'image2', mimeType: 'image/png' },
        ],
      };

      const count = countTokensInMessage(message);

      // Two images should roughly double the count
      expect(count).toBeGreaterThan(170);
    });
  });

  describe('countTokensInMessages', () => {
    it('should count tokens across multiple messages', () => {
      const messages: LLMMessage[] = [
        { role: 'system', content: 'You are helpful.' },
        { role: 'user', content: 'Hello!' },
        { role: 'assistant', content: 'Hi there!' },
      ];

      const count = countTokensInMessages(messages);

      expect(count).toBeGreaterThan(10);
    });

    it('should return 0 for empty messages array', () => {
      const count = countTokensInMessages([]);
      expect(count).toBe(0);
    });

    it('should handle conversation with multiple turns', () => {
      const messages: LLMMessage[] = [
        { role: 'user', content: 'What is TypeScript?' },
        {
          role: 'assistant',
          content: 'TypeScript is a typed superset of JavaScript.',
        },
        { role: 'user', content: 'Can you explain more?' },
        {
          role: 'assistant',
          content: 'Sure! TypeScript adds static type checking to JavaScript...',
        },
      ];

      const count = countTokensInMessages(messages);

      expect(count).toBeGreaterThan(30);
    });

    it('should handle messages with mixed content types', () => {
      const messages: LLMMessage[] = [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Analyze this image' },
            { type: 'image', source: 'base64', mimeType: 'image/jpeg' },
          ],
        },
        {
          role: 'assistant',
          content: 'I can see a cat in the image.',
        },
      ];

      const count = countTokensInMessages(messages);

      // Should include image tokens
      expect(count).toBeGreaterThan(90);
    });

    it('should add base overhead for message sequence', () => {
      const messages: LLMMessage[] = [{ role: 'user', content: 'Hi' }];

      const singleCount = countTokensInMessages(messages);

      messages.push({ role: 'assistant', content: 'Hello' });

      const doubleCount = countTokensInMessages(messages);

      // Additional message should add more than just content tokens
      expect(doubleCount).toBeGreaterThan(singleCount + 1);
    });
  });

  describe('Real-world scenarios', () => {
    it('should estimate tokens for code review prompt', () => {
      const text = `Please review the following TypeScript code:

function calculateSum(numbers: number[]): number {
  return numbers.reduce((acc, num) => acc + num, 0);
}

What improvements can be made?`;

      const count = estimateTokenCount(text);

      expect(count).toBeGreaterThan(30);
      expect(count).toBeLessThan(80);
    });

    it('should estimate tokens for documentation', () => {
      const text = `# API Documentation

## Introduction
This API provides access to our services.

## Endpoints
- GET /api/users
- POST /api/users
- DELETE /api/users/:id

## Authentication
Use Bearer token in the Authorization header.`;

      const count = estimateTokenCount(text);

      expect(count).toBeGreaterThan(40);
    });

    it('should handle long conversation history', () => {
      const messages: LLMMessage[] = [];

      // Simulate 10-turn conversation
      for (let i = 0; i < 10; i++) {
        messages.push({
          role: 'user',
          content: `This is user message ${i + 1} with some content.`,
        });
        messages.push({
          role: 'assistant',
          content: `This is assistant response ${i + 1} with helpful information.`,
        });
      }

      const count = countTokensInMessages(messages);

      // 20 messages with ~15 tokens each + overhead
      expect(count).toBeGreaterThan(250);
    });

    it('should estimate multimodal conversation', () => {
      const messages: LLMMessage[] = [
        {
          role: 'system',
          content: 'You are a vision assistant.',
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'What do you see in this image?' },
            { type: 'image', source: 'base64-data', mimeType: 'image/jpeg' },
          ],
        },
        {
          role: 'assistant',
          content: 'I can see several objects in the image...',
        },
      ];

      const count = countTokensInMessages(messages);

      // System message + text + image + response
      expect(count).toBeGreaterThan(100);
    });
  });

  describe('Edge cases', () => {
    it('should handle very long text', () => {
      const text = 'word '.repeat(1000); // 1000 words
      const count = estimateTokenCount(text);

      // Should be roughly 1000-1500 tokens
      expect(count).toBeGreaterThan(900);
      expect(count).toBeLessThan(1600);
    });

    it('should handle text with many special characters', () => {
      const text = '!@#$%^&*()_+-={}[]|\\:";\'<>?,./'.repeat(10);
      const count = estimateTokenCount(text);

      expect(count).toBeGreaterThan(0);
    });

    it('should handle text with only whitespace', () => {
      const text = '     \n\n\t\t\t     ';
      const count = estimateTokenCount(text);

      // Whitespace-only text should have minimal tokens
      expect(count).toBeGreaterThanOrEqual(0);
      expect(count).toBeLessThan(5);
    });

    it('should handle message with very long content', () => {
      const message: LLMMessage = {
        role: 'user',
        content: 'This is a very long message. '.repeat(200),
      };

      const count = countTokensInMessage(message);

      expect(count).toBeGreaterThan(1000);
    });
  });
});
