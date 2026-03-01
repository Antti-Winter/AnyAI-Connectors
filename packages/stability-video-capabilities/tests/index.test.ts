import { describe, it, expect } from 'vitest';
import { registry } from '@anyai/core';
import { StabilityVideoCapabilities } from '../src/index.js';

describe('StabilityVideo Auto-Registration', () => {
  it('exports class', () => {
    expect(StabilityVideoCapabilities).toBeDefined();
  });
  it('auto-registers', () => {
    expect(registry.has('videogen', 'Stability AI Video')).toBe(true);
  });
  it('accesses via registry', () => {
    expect(registry.get('videogen', 'Stability AI Video')?.providerName).toBe('Stability AI Video');
  });
});
