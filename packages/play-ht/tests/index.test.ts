import { describe, it, expect } from 'vitest';

describe('Index - Exports', () => {
  it('should export PlayHTProvider class', async () => {
    const module = await import('../src/index.js');

    expect(module.PlayHTProvider).toBeDefined();
    expect(typeof module.PlayHTProvider).toBe('function');
  });

  it('should be able to instantiate PlayHTProvider', async () => {
    const { PlayHTProvider } = await import('../src/index.js');

    const provider = new PlayHTProvider();
    expect(provider).toBeDefined();
    expect(provider.name).toBe('Play.ht');
  });

  it('should export type definitions', async () => {
    // TypeScript types are exported, verify module structure
    const module = await import('../src/index.js');

    // PlayHTProvider should be the main export
    expect(module.PlayHTProvider).toBeDefined();
  });
});
