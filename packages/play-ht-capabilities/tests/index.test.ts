import { describe, it, expect, beforeEach } from 'vitest';
import { registry } from '@anyai/core';

describe('Index - Auto-registration', () => {
  beforeEach(() => {
    // Clear any existing registrations
    if (registry.has('tts', 'Play.ht')) {
      registry.unregister('tts', 'Play.ht');
    }
  });

  it('should auto-register PlayHTCapabilities on module import', async () => {
    // Import the module to trigger auto-registration
    await import('../src/index.js');

    // Verify registration
    expect(registry.has('tts', 'Play.ht')).toBe(true);

    const capabilities = registry.get('tts', 'Play.ht');
    expect(capabilities).toBeDefined();
    expect(capabilities?.providerName).toBe('Play.ht');
  });

  it('should not re-register if already registered', async () => {
    // Import once
    await import('../src/index.js');
    const firstCapabilities = registry.get('tts', 'Play.ht');

    // Import again (in real code this would be a no-op)
    await import('../src/index.js');
    const secondCapabilities = registry.get('tts', 'Play.ht');

    // Should be the same instance
    expect(firstCapabilities).toBe(secondCapabilities);
  });

  it('should export PlayHTCapabilities class', async () => {
    const module = await import('../src/index.js');

    expect(module.PlayHTCapabilities).toBeDefined();
    expect(typeof module.PlayHTCapabilities).toBe('function');
  });
});
