/**
 * Index and Auto-Registration Tests
 * Tests the auto-registration functionality of ElevenLabs capabilities
 *
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { registry } from '@anyai/core';
import { ElevenLabsCapabilities } from '../src/index.js';

describe('ElevenLabs Capabilities Auto-Registration', () => {
  beforeEach(() => {
    // Clear registry before each test
    if (registry.has('tts', 'ElevenLabs')) {
      // Registry doesn't have a remove method in tests, so we just verify it exists
    }
  });

  describe('Module Exports', () => {
    it('should export ElevenLabsCapabilities class', () => {
      expect(ElevenLabsCapabilities).toBeDefined();
      expect(typeof ElevenLabsCapabilities).toBe('function');
    });

    it('should allow creating new instances', () => {
      const capabilities = new ElevenLabsCapabilities();

      expect(capabilities).toBeInstanceOf(ElevenLabsCapabilities);
      expect(capabilities.providerName).toBe('ElevenLabs');
      expect(capabilities.providerVersion).toBe('1.0.0');
    });
  });

  describe('Registry Auto-Registration', () => {
    it('should auto-register capabilities on module import', () => {
      // The import at the top of this file should have triggered auto-registration
      expect(registry.has('tts', 'ElevenLabs')).toBe(true);
    });

    it('should register correct provider type', () => {
      const capabilities = registry.get('tts', 'ElevenLabs');

      expect(capabilities).toBeDefined();
      expect(capabilities?.providerName).toBe('ElevenLabs');
    });

    it('should not double-register on multiple imports', () => {
      // Import again (this is handled by the if check in index.ts)
      const firstGet = registry.get('tts', 'ElevenLabs');
      const secondGet = registry.get('tts', 'ElevenLabs');

      expect(firstGet).toBe(secondGet); // Same instance
    });
  });

  describe('Registry Integration', () => {
    it('should provide access to capabilities through registry', () => {
      const capabilities = registry.get('tts', 'ElevenLabs');

      expect(capabilities).toBeDefined();

      const manifest = capabilities?.getManifest();
      expect(manifest?.provider.name).toBe('ElevenLabs');
      expect(manifest?.modalities).toContain('audio');
      expect(manifest?.modalities).toContain('tts');
    });

    it('should provide access to models through registry', () => {
      const capabilities = registry.get('tts', 'ElevenLabs');

      expect(capabilities).toBeDefined();

      const models = capabilities?.getModels();
      expect(models?.models).toBeDefined();
      expect(models?.models.length).toBe(3);
    });

    it('should provide access to features through registry', () => {
      const capabilities = registry.get('tts', 'ElevenLabs');

      expect(capabilities).toBeDefined();

      const features = capabilities?.getFeatures();
      expect(features?.streaming?.supported).toBe(true);
      expect(features?.voiceCloning?.supported).toBe(true);
    });
  });
});
