import { describe, it, expect } from 'vitest';
import { registry } from '@anyai/core';
import { GoogleVeoCapabilities } from '../src/index.js';
describe('GoogleVeo Auto-Registration', () => {
  it('exports', () => {
    expect(GoogleVeoCapabilities).toBeDefined();
  });
  it('registers', () => {
    expect(registry.has('videogen', 'Google Veo')).toBe(true);
  });
  it('access', () => {
    expect(registry.get('videogen', 'Google Veo')?.providerName).toBe('Google Veo');
  });
});
