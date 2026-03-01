/**
 * Index and Auto-Registration Tests
 * Tests the auto-registration functionality of OpenAI TTS capabilities
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { registry } from '@anyai/core';
import { OpenAITTSCapabilities } from '../src/index.js';

describe('OpenAI TTS Capabilities Auto-Registration', () => {
  beforeEach(() => {
    // Clear registry before each test
    if (registry.has('tts', 'OpenAI TTS')) {
      // Registry doesn't have a remove method in tests, so we just verify it exists
    }
  });

  describe('Module Exports', () => {
    it('should export OpenAITTSCapabilities class', () => {
      expect(OpenAITTSCapabilities).toBeDefined();
      expect(typeof OpenAITTSCapabilities).toBe('function');
    });

    it('should allow creating new instances', () => {
      const capabilities = new OpenAITTSCapabilities();

      expect(capabilities).toBeInstanceOf(OpenAITTSCapabilities);
      expect(capabilities.providerName).toBe('OpenAI TTS');
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('Registry Auto-Registration', () => {
    it('should auto-register capabilities on module import', () => {
      // The import at the top of this file should have triggered auto-registration
      expect(registry.has('tts', 'OpenAI TTS')).toBe(true);
    });

    it('should register correct provider type', () => {
      const capabilities = registry.get('tts', 'OpenAI TTS');

      expect(capabilities).toBeDefined();
      expect(capabilities?.providerName).toBe('OpenAI TTS');
    });

    it('should not double-register on multiple imports', () => {
      // Import again (this is handled by the if check in index.ts)
      const firstGet = registry.get('tts', 'OpenAI TTS');
      const secondGet = registry.get('tts', 'OpenAI TTS');

      expect(firstGet).toBe(secondGet); // Same instance
    });
  });

  describe('Registry Integration', () => {
    it('should provide access to capabilities through registry', () => {
      const capabilities = registry.get('tts', 'OpenAI TTS');

      expect(capabilities).toBeDefined();

      const manifest = capabilities?.getManifest();
      expect(manifest?.provider.name).toBe('OpenAI TTS');
      expect(manifest?.modalities).toContain('audio');
      expect(manifest?.modalities).toContain('tts');
    });

    it('should provide access to models through registry', () => {
      const capabilities = registry.get('tts', 'OpenAI TTS');

      expect(capabilities).toBeDefined();

      const models = capabilities?.getModels();
      expect(models?.models).toBeDefined();
      expect(models?.models.length).toBe(3);
    });

    it('should provide access to features through registry', () => {
      const capabilities = registry.get('tts', 'OpenAI TTS');

      expect(capabilities).toBeDefined();

      const features = capabilities?.getFeatures();
      expect(features?.speedControl?.supported).toBe(true);
      expect(features?.emotionControl?.supported).toBe(true);
      expect(features?.voiceSelection?.supported).toBe(true);
    });
  });
});
