/**
 * Tests for CapabilitiesRegistry
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  CapabilitiesRegistry,
  type ProviderCapabilities,
  type ProviderType,
} from '../../src/registry/CapabilitiesRegistry.js';

describe('CapabilitiesRegistry', () => {
  let registry: CapabilitiesRegistry;

  beforeEach(() => {
    registry = new CapabilitiesRegistry();
  });

  describe('register', () => {
    it('should register a provider', () => {
      const caps: ProviderCapabilities = {
        providerName: 'Test Provider',
        providerVersion: '1.0.0',
      };

      registry.register('llm', caps);

      expect(registry.has('llm', 'Test Provider')).toBe(true);
    });

    it('should throw error when registering duplicate provider', () => {
      const caps: ProviderCapabilities = {
        providerName: 'Test Provider',
        providerVersion: '1.0.0',
      };

      registry.register('llm', caps);

      expect(() => registry.register('llm', caps)).toThrow();
    });
  });

  describe('get', () => {
    it('should retrieve registered provider', () => {
      const caps: ProviderCapabilities = {
        providerName: 'Test Provider',
        providerVersion: '1.0.0',
      };

      registry.register('llm', caps);

      const retrieved = registry.get('llm', 'Test Provider');
      expect(retrieved).toEqual(caps);
    });

    it('should return undefined for non-existent provider', () => {
      const retrieved = registry.get('llm', 'Non Existent');
      expect(retrieved).toBeUndefined();
    });
  });

  describe('has', () => {
    it('should return true for registered provider', () => {
      const caps: ProviderCapabilities = {
        providerName: 'Test Provider',
        providerVersion: '1.0.0',
      };

      registry.register('llm', caps);

      expect(registry.has('llm', 'Test Provider')).toBe(true);
    });

    it('should return false for non-existent provider', () => {
      expect(registry.has('llm', 'Non Existent')).toBe(false);
    });
  });

  describe('list', () => {
    it('should list all providers of a type', () => {
      const caps1: ProviderCapabilities = {
        providerName: 'Provider 1',
        providerVersion: '1.0.0',
      };
      const caps2: ProviderCapabilities = {
        providerName: 'Provider 2',
        providerVersion: '2.0.0',
      };

      registry.register('llm', caps1);
      registry.register('llm', caps2);

      const list = registry.list('llm');
      expect(list).toHaveLength(2);
      expect(list).toContainEqual(caps1);
      expect(list).toContainEqual(caps2);
    });

    it('should return empty array for type with no providers', () => {
      const list = registry.list('imagegen');
      expect(list).toEqual([]);
    });
  });

  describe('listAll', () => {
    it('should list all registered providers', () => {
      const llmCaps: ProviderCapabilities = {
        providerName: 'LLM Provider',
        providerVersion: '1.0.0',
      };
      const imageCaps: ProviderCapabilities = {
        providerName: 'Image Provider',
        providerVersion: '1.0.0',
      };

      registry.register('llm', llmCaps);
      registry.register('imagegen', imageCaps);

      const all = registry.listAll();
      expect(all['llm']).toContainEqual(llmCaps);
      expect(all['imagegen']).toContainEqual(imageCaps);
    });

    it('should return empty object when no providers registered', () => {
      const all = registry.listAll();
      expect(all).toEqual({});
    });
  });

  describe('unregister', () => {
    it('should remove registered provider', () => {
      const caps: ProviderCapabilities = {
        providerName: 'Test Provider',
        providerVersion: '1.0.0',
      };

      registry.register('llm', caps);
      expect(registry.has('llm', 'Test Provider')).toBe(true);

      registry.unregister('llm', 'Test Provider');
      expect(registry.has('llm', 'Test Provider')).toBe(false);
    });

    it('should not throw when unregistering non-existent provider', () => {
      expect(() => registry.unregister('llm', 'Non Existent')).not.toThrow();
    });
  });

  describe('clear', () => {
    it('should remove all providers of a type', () => {
      const caps1: ProviderCapabilities = {
        providerName: 'Provider 1',
        providerVersion: '1.0.0',
      };
      const caps2: ProviderCapabilities = {
        providerName: 'Provider 2',
        providerVersion: '2.0.0',
      };

      registry.register('llm', caps1);
      registry.register('llm', caps2);

      registry.clear('llm');

      expect(registry.list('llm')).toEqual([]);
    });
  });

  describe('clearAll', () => {
    it('should remove all providers', () => {
      const llmCaps: ProviderCapabilities = {
        providerName: 'LLM Provider',
        providerVersion: '1.0.0',
      };
      const imageCaps: ProviderCapabilities = {
        providerName: 'Image Provider',
        providerVersion: '1.0.0',
      };

      registry.register('llm', llmCaps);
      registry.register('imagegen', imageCaps);

      registry.clearAll();

      expect(registry.listAll()).toEqual({});
    });
  });

  describe('findByCapability', () => {
    it('should find providers matching predicate', () => {
      const caps1: ProviderCapabilities = {
        providerName: 'Provider 1',
        providerVersion: '1.0.0',
      };
      const caps2: ProviderCapabilities = {
        providerName: 'Provider 2',
        providerVersion: '2.0.0',
      };

      registry.register('llm', caps1);
      registry.register('llm', caps2);

      const found = registry.findByCapability('llm', (c) => c.providerVersion === '2.0.0');

      expect(found).toHaveLength(1);
      expect(found[0]).toEqual(caps2);
    });

    it('should return empty array when no matches', () => {
      const caps: ProviderCapabilities = {
        providerName: 'Provider',
        providerVersion: '1.0.0',
      };

      registry.register('llm', caps);

      const found = registry.findByCapability('llm', (c) => c.providerVersion === '9.9.9');

      expect(found).toEqual([]);
    });
  });

  describe('ProviderType', () => {
    it('should accept all valid provider types', () => {
      const types: ProviderType[] = [
        'llm',
        'imagegen',
        'videogen',
        'tts',
        'stt',
        'musicgen',
        'translation',
        'vision',
        'embedding',
        'moderation',
        'documentintelligence',
        'semanticsearch',
        'codegen',
      ];

      types.forEach((type) => {
        const caps: ProviderCapabilities = {
          providerName: `${type} Provider`,
          providerVersion: '1.0.0',
        };

        expect(() => registry.register(type, caps)).not.toThrow();
      });
    });
  });
});
