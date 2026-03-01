import { describe, it, expect } from 'vitest';
import { registry } from '@anyai/core';
import { ReplicateVideoCapabilities } from '../src/index.js';
describe('Replicate Auto-Reg', () => {
  it('exp', () => {
    expect(ReplicateVideoCapabilities).toBeDefined();
  });
  it('reg', () => {
    expect(registry.has('videogen', 'Replicate Video')).toBe(true);
  });
});
