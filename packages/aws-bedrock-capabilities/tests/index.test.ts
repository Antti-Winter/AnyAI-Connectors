/**
 * Index Tests - Auto-registration
 * Tests that capabilities are automatically registered
 * @packageDocumentation
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { registry } from '@anyai/core';

describe('AWS Bedrock Capabilities Auto-Registration', () => {
  beforeEach(() => {
    // Clear registry before each test
    registry.clear('llm');
  });

  afterEach(() => {
    // Clean up after tests
    registry.clear('llm');
  });

  it('should auto-register capabilities on import', async () => {
    // Import the module
    await import('../src/index.js');

    // Check that capabilities were registered
    const capabilities = registry.get('llm', 'AWS Bedrock');
    expect(capabilities).toBeDefined();
    expect(capabilities?.providerName).toBe('AWS Bedrock');
    expect(capabilities?.providerVersion).toBe('1.0.0');
  });

  it('should not register twice', async () => {
    // Import twice
    await import('../src/index.js');
    const firstImport = registry.get('llm', 'AWS Bedrock');

    // Import again (should use the existing registration)
    await import('../src/index.js');
    const secondImport = registry.get('llm', 'AWS Bedrock');

    // Should be the same instance
    expect(firstImport).toBe(secondImport);
  });

  it('should export BedrockCapabilities class', async () => {
    const module = await import('../src/index.js');
    expect(module.BedrockCapabilities).toBeDefined();
    expect(typeof module.BedrockCapabilities).toBe('function');
  });
});
