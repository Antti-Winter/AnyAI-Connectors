/**
 * Tests for common types
 * @packageDocumentation
 */

import { describe, it, expect } from 'vitest';
import {
  AIProviderError,
  type AIProviderConfig,
  type RetryConfig,
  type AIFile,
  type SupportedLanguage,
  type LanguagePreference,
} from '../../src/types/common.js';

describe('AIProviderError', () => {
  it('should create error with all parameters', () => {
    const error = new AIProviderError('Test error', 'TEST_CODE', 500, 'TestProvider');

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('AIProviderError');
    expect(error.message).toBe('Test error');
    expect(error.code).toBe('TEST_CODE');
    expect(error.statusCode).toBe(500);
    expect(error.provider).toBe('TestProvider');
  });

  it('should create error without optional parameters', () => {
    const error = new AIProviderError('Test error', 'TEST_CODE');

    expect(error.message).toBe('Test error');
    expect(error.code).toBe('TEST_CODE');
    expect(error.statusCode).toBeUndefined();
    expect(error.provider).toBeUndefined();
  });

  it('should have correct error stack', () => {
    const error = new AIProviderError('Test error', 'TEST_CODE');

    expect(error.stack).toBeDefined();
    expect(error.stack).toContain('AIProviderError');
  });
});

describe('AIProviderConfig', () => {
  it('should accept valid configuration', () => {
    const config: AIProviderConfig = {
      apiKey: 'test-key',
      baseURL: 'https://api.example.com',
      timeout: 30000,
      headers: {
        'X-Custom-Header': 'value',
      },
    };

    expect(config.apiKey).toBe('test-key');
    expect(config.baseURL).toBe('https://api.example.com');
    expect(config.timeout).toBe(30000);
    expect(config.headers).toEqual({ 'X-Custom-Header': 'value' });
  });

  it('should accept configuration with retry config', () => {
    const retryConfig: RetryConfig = {
      maxRetries: 3,
      initialDelay: 1000,
      maxDelay: 10000,
      backoffMultiplier: 2,
    };

    const config: AIProviderConfig = {
      retryConfig,
    };

    expect(config.retryConfig).toEqual(retryConfig);
  });

  it('should accept minimal configuration', () => {
    const config: AIProviderConfig = {};

    expect(config).toBeDefined();
  });
});

describe('AIFile', () => {
  it('should create file with string content', () => {
    const file: AIFile = {
      name: 'test.txt',
      content: 'Hello, World!',
      mimeType: 'text/plain',
    };

    expect(file.name).toBe('test.txt');
    expect(file.content).toBe('Hello, World!');
    expect(file.mimeType).toBe('text/plain');
  });

  it('should create file with Buffer content', () => {
    const buffer = Buffer.from('test data');
    const file: AIFile = {
      name: 'test.bin',
      content: buffer,
      mimeType: 'application/octet-stream',
    };

    expect(file.content).toBeInstanceOf(Buffer);
    expect(file.mimeType).toBe('application/octet-stream');
  });

  it('should create file with URL', () => {
    const file: AIFile = {
      name: 'test.jpg',
      content: '',
      mimeType: 'image/jpeg',
      url: 'https://example.com/test.jpg',
    };

    expect(file.url).toBe('https://example.com/test.jpg');
  });
});

describe('SupportedLanguage', () => {
  it('should accept all supported languages', () => {
    const languages: SupportedLanguage[] = [
      'en',
      'fi',
      'sv',
      'de',
      'fr',
      'es',
      'it',
      'pt',
      'nl',
      'pl',
      'ru',
      'ja',
      'ko',
      'zh',
      'ar',
      'auto',
    ];

    languages.forEach((lang) => {
      const language: SupportedLanguage = lang;
      expect(language).toBe(lang);
    });
  });
});

describe('LanguagePreference', () => {
  it('should create language preference with primary language only', () => {
    const pref: LanguagePreference = {
      primary: 'fi',
    };

    expect(pref.primary).toBe('fi');
    expect(pref.fallback).toBeUndefined();
    expect(pref.autoDetect).toBeUndefined();
  });

  it('should create language preference with fallback languages', () => {
    const pref: LanguagePreference = {
      primary: 'fi',
      fallback: ['en', 'sv'],
    };

    expect(pref.primary).toBe('fi');
    expect(pref.fallback).toEqual(['en', 'sv']);
  });

  it('should create language preference with autoDetect', () => {
    const pref: LanguagePreference = {
      primary: 'en',
      autoDetect: true,
    };

    expect(pref.primary).toBe('en');
    expect(pref.autoDetect).toBe(true);
  });

  it('should create full language preference', () => {
    const pref: LanguagePreference = {
      primary: 'fi',
      fallback: ['en', 'sv'],
      autoDetect: true,
    };

    expect(pref.primary).toBe('fi');
    expect(pref.fallback).toEqual(['en', 'sv']);
    expect(pref.autoDetect).toBe(true);
  });
});
