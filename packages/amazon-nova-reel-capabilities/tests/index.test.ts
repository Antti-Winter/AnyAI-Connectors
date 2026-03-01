import { describe, it, expect } from 'vitest';
import { registry } from '@anyai/core';
import { AmazonNovaReelCapabilities } from '../src/index.js';
describe('AmazonNovaReel Auto-Reg', () => {
  it('exp', () => {
    expect(AmazonNovaReelCapabilities).toBeDefined();
  });
  it('reg', () => {
    expect(registry.has('videogen', 'Amazon Nova Reel')).toBe(true);
  });
});
