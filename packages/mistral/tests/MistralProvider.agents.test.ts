import { describe, it, expect, beforeAll } from 'vitest';
import { MistralProvider } from '../src/MistralProvider.js';
import type { MistralProviderConfig } from '../src/MistralProvider.js';

const apiKey = process.env.MISTRAL_API_KEY;
const skipTests = !apiKey;

describe('Mistral-Specific Features', () => {
  let provider: MistralProvider;

  beforeAll(() => {
    if (skipTests) {
      console.warn('Skipping Mistral-specific tests: MISTRAL_API_KEY not set');
      return;
    }

    provider = new MistralProvider();
    const config: MistralProviderConfig = {
      apiKey: apiKey!,
      model: 'mistral-large-latest',
      maxTokens: 1000,
    };
    provider.configure(config);
  });

  describe('Web Search (Agents API)', () => {
    it.skipIf(skipTests)('should search web with basic connector', async () => {
      const results = await provider.searchWeb('Latest AI developments 2025', {
        connector: 'web_search',
        maxResults: 5,
      });

      expect(results).toBeInstanceOf(Array);
      expect(results.length).toBeGreaterThan(0);
      expect(results.length).toBeLessThanOrEqual(5);
      expect(results[0]).toHaveProperty('title');
      expect(results[0]).toHaveProperty('url');
      expect(results[0].title).toBeTruthy();
      expect(results[0].url).toBeTruthy();
    });

    it.skipIf(skipTests)('should search web with premium connector', async () => {
      const results = await provider.searchWeb('Machine learning research papers', {
        connector: 'web_search_premium',
        maxResults: 3,
      });

      expect(results).toBeInstanceOf(Array);
      expect(results.length).toBeGreaterThan(0);
      expect(results.length).toBeLessThanOrEqual(3);
      expect(results[0]).toHaveProperty('title');
      expect(results[0]).toHaveProperty('url');
    });

    it.skipIf(skipTests)('should search web without options (default connector)', async () => {
      const results = await provider.searchWeb('TypeScript best practices');

      expect(results).toBeInstanceOf(Array);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0]).toHaveProperty('title');
      expect(results[0]).toHaveProperty('url');
    });

    it.skipIf(skipTests)('should handle empty search results', async () => {
      const results = await provider.searchWeb('xyzabc123nonexistentquery999', {
        maxResults: 2,
      });

      expect(results).toBeInstanceOf(Array);
    });
  });

  describe('Image Generation (FLUX via Agents API)', () => {
    it.skipIf(skipTests)('should generate image with FLUX', async () => {
      const result = await provider.generateImage('A serene mountain landscape at sunset', {
        width: 512,
        height: 512,
      });

      expect(result).toHaveProperty('fileId');
      expect(result).toHaveProperty('fileName');
      expect(result).toHaveProperty('mimeType');
      expect(result.fileId).toBeTruthy();
      expect(result.fileName).toBeTruthy();
      expect(result.mimeType).toContain('image');
    });

    it.skipIf(skipTests)('should generate image without size options (default size)', async () => {
      const result = await provider.generateImage('A cute robot assistant');

      expect(result).toHaveProperty('fileId');
      expect(result).toHaveProperty('fileName');
      expect(result.fileId).toBeTruthy();
    });

    it.skipIf(skipTests)('should generate image with custom dimensions', async () => {
      const result = await provider.generateImage('Abstract geometric patterns', {
        width: 1024,
        height: 768,
      });

      expect(result).toHaveProperty('fileId');
      expect(result.fileId).toBeTruthy();
    });
  });

  describe('Code Execution (MCP via Agents API)', () => {
    it.skipIf(skipTests)('should execute Python code', async () => {
      const code = `
print("Hello from Python")
result = 2 + 2
print(f"2 + 2 = {result}")
`;
      const result = await provider.executeCode(code, 'python');

      expect(result).toHaveProperty('output');
      expect(result.output).toBeTruthy();
      expect(result.output).toContain('Hello from Python');
      expect(result.output).toContain('2 + 2 = 4');
    });

    it.skipIf(skipTests)('should execute JavaScript code', async () => {
      const code = `
console.log("Hello from JavaScript");
const result = 10 * 5;
console.log(\`10 * 5 = \${result}\`);
`;
      const result = await provider.executeCode(code, 'javascript');

      expect(result).toHaveProperty('output');
      expect(result.output).toBeTruthy();
    });

    it.skipIf(skipTests)('should handle code execution errors', async () => {
      const code = `
print(undefined_variable)
`;
      const result = await provider.executeCode(code, 'python');

      expect(result).toHaveProperty('error');
      expect(result.error).toBeTruthy();
    });

    it.skipIf(skipTests)('should execute code with complex logic', async () => {
      const code = `
def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n-1) + fibonacci(n-2)

for i in range(5):
    print(f"fib({i}) = {fibonacci(i)}")
`;
      const result = await provider.executeCode(code, 'python');

      expect(result).toHaveProperty('output');
      expect(result.output).toContain('fib(0)');
      expect(result.output).toContain('fib(4)');
    });
  });

  describe('Mistral OCR', () => {
    it.skipIf(skipTests)('should extract text from base64 image', async () => {
      // Simple test image with text (1x1 pixel as placeholder - real test would use actual image)
      const testImageBase64 =
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

      const result = await provider.extractText({
        content: testImageBase64,
        mimeType: 'image/png',
      });

      expect(result).toHaveProperty('text');
      expect(typeof result.text).toBe('string');
    });

    it.skipIf(skipTests)('should extract text from Buffer', async () => {
      const buffer = Buffer.from('Test content');

      const result = await provider.extractText({
        content: buffer,
        mimeType: 'image/jpeg',
      });

      expect(result).toHaveProperty('text');
      expect(typeof result.text).toBe('string');
    });

    it.skipIf(skipTests)('should extract text from PDF', async () => {
      // Simple PDF header (placeholder - real test would use actual PDF)
      const pdfHeader = '%PDF-1.4';
      const result = await provider.extractText({
        content: pdfHeader,
        mimeType: 'application/pdf',
      });

      expect(result).toHaveProperty('text');
      expect(typeof result.text).toBe('string');
    });

    it.skipIf(skipTests)('should include page information when available', async () => {
      const testImageBase64 = 'R0lGODlhAQABAAAAACw=';

      const result = await provider.extractText({
        content: testImageBase64,
        mimeType: 'image/gif',
      });

      expect(result).toHaveProperty('text');
      if (result.pages) {
        expect(result.pages).toBeInstanceOf(Array);
        expect(result.pages[0]).toHaveProperty('pageNumber');
        expect(result.pages[0]).toHaveProperty('text');
      }
    });
  });

  describe('Voxtral Audio Transcription', () => {
    it.skipIf(skipTests)('should transcribe audio from base64', async () => {
      // Minimal WAV header (placeholder - real test would use actual audio)
      const wavHeader = 'UklGRiQAAABXQVZFZm10IBAAAAABAAEA';

      const result = await provider.transcribeAudio({
        content: wavHeader,
        mimeType: 'audio/wav',
      });

      expect(result).toHaveProperty('text');
      expect(typeof result.text).toBe('string');
    });

    it.skipIf(skipTests)('should transcribe audio with language option', async () => {
      const wavHeader = 'UklGRiQAAABXQVZFZm10IBAAAAABAAEA';

      const result = await provider.transcribeAudio(
        {
          content: wavHeader,
          mimeType: 'audio/wav',
        },
        {
          language: 'en',
        }
      );

      expect(result).toHaveProperty('text');
      expect(typeof result.text).toBe('string');
      if (result.language) {
        expect(result.language).toBe('en');
      }
    });

    it.skipIf(skipTests)('should transcribe audio with timestamp granularities', async () => {
      const wavHeader = 'UklGRiQAAABXQVZFZm10IBAAAAABAAEA';

      const result = await provider.transcribeAudio(
        {
          content: wavHeader,
          mimeType: 'audio/wav',
        },
        {
          timestampGranularities: ['segment'],
        }
      );

      expect(result).toHaveProperty('text');
      if (result.segments) {
        expect(result.segments).toBeInstanceOf(Array);
        if (result.segments.length > 0) {
          expect(result.segments[0]).toHaveProperty('start');
          expect(result.segments[0]).toHaveProperty('end');
          expect(result.segments[0]).toHaveProperty('text');
        }
      }
    });

    it.skipIf(skipTests)('should transcribe audio from Buffer', async () => {
      const buffer = Buffer.from('audio data');

      const result = await provider.transcribeAudio({
        content: buffer,
        mimeType: 'audio/mp3',
      });

      expect(result).toHaveProperty('text');
      expect(typeof result.text).toBe('string');
    });
  });

  describe('Codestral Fill-in-the-Middle', () => {
    it.skipIf(skipTests)('should complete code with prompt only', async () => {
      const request = {
        prompt: 'function fibonacci(n) {',
        language: 'javascript',
        maxTokens: 200,
      };

      const result = await provider.completeCode(request);

      expect(result).toHaveProperty('completion');
      expect(result).toHaveProperty('model');
      expect(result.completion).toBeTruthy();
      expect(typeof result.completion).toBe('string');
      expect(result.model).toContain('codestral');
    });

    it.skipIf(skipTests)('should complete code with prompt and suffix (FIM)', async () => {
      const request = {
        prompt: 'def calculate_area(radius):',
        suffix: '\n    return area',
        language: 'python',
        maxTokens: 100,
      };

      const result = await provider.completeCode(request);

      expect(result).toHaveProperty('completion');
      expect(result.completion).toBeTruthy();
      expect(typeof result.completion).toBe('string');
    });

    it.skipIf(skipTests)('should complete code with temperature control', async () => {
      const request = {
        prompt: 'class Calculator {',
        language: 'typescript',
        temperature: 0.2,
        maxTokens: 150,
      };

      const result = await provider.completeCode(request);

      expect(result).toHaveProperty('completion');
      expect(result.completion).toBeTruthy();
    });

    it.skipIf(skipTests)('should complete Python code', async () => {
      const request = {
        prompt: 'import numpy as np\n\ndef normalize_array(arr):',
        language: 'python',
        maxTokens: 100,
      };

      const result = await provider.completeCode(request);

      expect(result).toHaveProperty('completion');
      expect(result.completion).toBeTruthy();
    });

    it.skipIf(skipTests)('should complete TypeScript code', async () => {
      const request = {
        prompt: 'interface User {\n  id: string;\n  name: string;',
        suffix: '\n}',
        language: 'typescript',
        maxTokens: 100,
      };

      const result = await provider.completeCode(request);

      expect(result).toHaveProperty('completion');
      expect(result.completion).toBeTruthy();
    });
  });
});
