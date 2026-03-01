import { describe, it, expect } from 'vitest';
import { registry } from '@anyai/core';
import { PikaCapabilities } from '../src/index.js';

describe('Pika Auto-Registration', () => {
  it('should export class', () => {
    expect(PikaCapabilities).toBeDefined();
  });
  it('should auto-register', () => {
    expect(registry.has('videogen', 'Pika Labs')).toBe(true);
  });
  it('should access via registry', () => {
    const c = registry.get('videogen', 'Pika Labs');
    expect(c?.providerName).toBe('Pika Labs');
  });
});
