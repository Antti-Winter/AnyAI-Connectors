/**
 * @file index.test.ts
 * @description Tests for package exports
 */

import { describe, it, expect } from 'vitest';
import { ElevenLabsProvider } from '../src/index.js';
import type { ElevenLabsProviderConfig } from '../src/index.js';

describe('Package Exports', () => {
  it('should export ElevenLabsProvider class', () => {
    expect(ElevenLabsProvider).toBeDefined();
    expect(typeof ElevenLabsProvider).toBe('function');
  });

  it('should be able to instantiate ElevenLabsProvider', () => {
    const provider = new ElevenLabsProvider();
    expect(provider).toBeInstanceOf(ElevenLabsProvider);
  });

  it('should export ElevenLabsProviderConfig type', () => {
    const config: ElevenLabsProviderConfig = {
      apiKey: 'test-key',
    };
    expect(config.apiKey).toBe('test-key');
  });
});
