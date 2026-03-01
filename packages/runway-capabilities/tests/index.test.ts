/**
 * Index and Auto-Registration Tests
 * Tests the auto-registration functionality of Runway capabilities
 *
 * @packageDocumentation
 */

import { describe, it, expect } from 'vitest';
import { registry } from '@anyai/core';
import { RunwayCapabilities } from '../src/index.js';

describe('Runway Capabilities Auto-Registration', () => {
  describe('Module Exports', () => {
    it('should export RunwayCapabilities class', () => {
      expect(RunwayCapabilities).toBeDefined();
    });

    it('should allow creating instances', () => {
      const capabilities = new RunwayCapabilities();

      expect(capabilities.providerName).toBe('Runway ML');
    });
  });

  describe('Registry Auto-Registration', () => {
    it('should auto-register on import', () => {
      expect(registry.has('videogen', 'Runway ML')).toBe(true);
    });

    it('should provide access through registry', () => {
      const capabilities = registry.get('videogen', 'Runway ML');

      expect(capabilities).toBeDefined();
      expect(capabilities?.providerName).toBe('Runway ML');
    });
  });
});
