/**
 * CacheManager tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CacheManager } from '../src/cache/CacheManager.js';
import type { CacheConfig } from '../src/types/config.js';

describe('CacheManager', () => {
  let manager: CacheManager;

  describe('Basic Operations', () => {
    beforeEach(() => {
      const config: CacheConfig = {
        enabled: true,
        type: 'memory',
        maxSize: 100,
        ttl: 3600,
      };
      manager = new CacheManager(config);
    });

    it('should store and retrieve values', async () => {
      await manager.set('key1', 'value1');
      const result = await manager.get('key1');
      expect(result).toBe('value1');
    });

    it('should return undefined for non-existent keys', async () => {
      const result = await manager.get('nonexistent');
      expect(result).toBeUndefined();
    });

    it('should handle different value types', async () => {
      await manager.set('string', 'hello');
      await manager.set('number', 42);
      await manager.set('object', { foo: 'bar' });
      await manager.set('array', [1, 2, 3]);

      expect(await manager.get('string')).toBe('hello');
      expect(await manager.get('number')).toBe(42);
      expect(await manager.get('object')).toEqual({ foo: 'bar' });
      expect(await manager.get('array')).toEqual([1, 2, 3]);
    });

    it('should overwrite existing keys', async () => {
      await manager.set('key1', 'value1');
      await manager.set('key1', 'value2');
      expect(await manager.get('key1')).toBe('value2');
    });
  });

  describe('LRU Eviction', () => {
    beforeEach(() => {
      const config: CacheConfig = {
        enabled: true,
        type: 'memory',
        maxSize: 3,
      };
      manager = new CacheManager(config);
    });

    it('should evict least recently used item when max size reached', async () => {
      await manager.set('key1', 'value1');
      await manager.set('key2', 'value2');
      await manager.set('key3', 'value3');
      await manager.set('key4', 'value4'); // Should evict key1

      expect(await manager.get('key1')).toBeUndefined();
      expect(await manager.get('key2')).toBe('value2');
      expect(await manager.get('key3')).toBe('value3');
      expect(await manager.get('key4')).toBe('value4');
    });

    it('should update LRU order on access', async () => {
      await manager.set('key1', 'value1');
      await manager.set('key2', 'value2');
      await manager.set('key3', 'value3');

      // Access key1, making it recently used
      await manager.get('key1');

      // Add key4, should evict key2 (least recently used)
      await manager.set('key4', 'value4');

      expect(await manager.get('key1')).toBe('value1');
      expect(await manager.get('key2')).toBeUndefined();
      expect(await manager.get('key3')).toBe('value3');
      expect(await manager.get('key4')).toBe('value4');
    });

    it('should update LRU order on set', async () => {
      await manager.set('key1', 'value1');
      await manager.set('key2', 'value2');
      await manager.set('key3', 'value3');

      // Update key1, making it recently used
      await manager.set('key1', 'updated');

      // Add key4, should evict key2
      await manager.set('key4', 'value4');

      expect(await manager.get('key1')).toBe('updated');
      expect(await manager.get('key2')).toBeUndefined();
    });
  });

  describe('TTL Expiration', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should expire entries after TTL', async () => {
      const config: CacheConfig = {
        enabled: true,
        type: 'memory',
        ttl: 60, // 60 seconds
      };
      manager = new CacheManager(config);

      await manager.set('key1', 'value1');
      expect(await manager.get('key1')).toBe('value1');

      // Fast forward 61 seconds
      vi.advanceTimersByTime(61000);

      expect(await manager.get('key1')).toBeUndefined();
    });

    it('should not expire entries when no TTL configured', async () => {
      const config: CacheConfig = {
        enabled: true,
        type: 'memory',
      };
      manager = new CacheManager(config);

      await manager.set('key1', 'value1');

      // Fast forward 24 hours
      vi.advanceTimersByTime(24 * 60 * 60 * 1000);

      expect(await manager.get('key1')).toBe('value1');
    });

    it('should refresh TTL on access', async () => {
      const config: CacheConfig = {
        enabled: true,
        type: 'memory',
        ttl: 60,
      };
      manager = new CacheManager(config);

      await manager.set('key1', 'value1');

      // After 40 seconds, access the key
      vi.advanceTimersByTime(40000);
      expect(await manager.get('key1')).toBe('value1');

      // After another 40 seconds (80 total), should still be valid
      vi.advanceTimersByTime(40000);
      expect(await manager.get('key1')).toBe('value1');
    });
  });

  describe('Cache Invalidation', () => {
    beforeEach(() => {
      const config: CacheConfig = {
        enabled: true,
        type: 'memory',
      };
      manager = new CacheManager(config);
    });

    it('should delete specific key', async () => {
      await manager.set('key1', 'value1');
      await manager.set('key2', 'value2');

      await manager.delete('key1');

      expect(await manager.get('key1')).toBeUndefined();
      expect(await manager.get('key2')).toBe('value2');
    });

    it('should clear all entries', async () => {
      await manager.set('key1', 'value1');
      await manager.set('key2', 'value2');
      await manager.set('key3', 'value3');

      await manager.clear();

      expect(await manager.get('key1')).toBeUndefined();
      expect(await manager.get('key2')).toBeUndefined();
      expect(await manager.get('key3')).toBeUndefined();
    });

    it('should invalidate by pattern', async () => {
      await manager.set('user:1:profile', 'profile1');
      await manager.set('user:1:settings', 'settings1');
      await manager.set('user:2:profile', 'profile2');
      await manager.set('product:123', 'product');

      await manager.invalidatePattern('user:1:*');

      expect(await manager.get('user:1:profile')).toBeUndefined();
      expect(await manager.get('user:1:settings')).toBeUndefined();
      expect(await manager.get('user:2:profile')).toBe('profile2');
      expect(await manager.get('product:123')).toBe('product');
    });
  });

  describe('Cache Metrics', () => {
    beforeEach(() => {
      const config: CacheConfig = {
        enabled: true,
        type: 'memory',
      };
      manager = new CacheManager(config);
    });

    it('should track cache hits', async () => {
      await manager.set('key1', 'value1');
      await manager.get('key1');
      await manager.get('key1');

      const metrics = manager.getMetrics();
      expect(metrics.hits).toBe(2);
    });

    it('should track cache misses', async () => {
      await manager.get('nonexistent1');
      await manager.get('nonexistent2');

      const metrics = manager.getMetrics();
      expect(metrics.misses).toBe(2);
    });

    it('should calculate hit rate', async () => {
      await manager.set('key1', 'value1');
      await manager.get('key1'); // Hit
      await manager.get('key1'); // Hit
      await manager.get('nonexistent'); // Miss

      const metrics = manager.getMetrics();
      expect(metrics.hits).toBe(2);
      expect(metrics.misses).toBe(1);
      expect(metrics.hitRate).toBeCloseTo(0.666, 2); // 2/3
    });

    it('should track cache size', async () => {
      await manager.set('key1', 'value1');
      await manager.set('key2', 'value2');

      const metrics = manager.getMetrics();
      expect(metrics.size).toBe(2);
    });

    it('should reset metrics', async () => {
      await manager.set('key1', 'value1');
      await manager.get('key1');
      await manager.get('nonexistent');

      manager.resetMetrics();

      const metrics = manager.getMetrics();
      expect(metrics.hits).toBe(0);
      expect(metrics.misses).toBe(0);
      expect(metrics.hitRate).toBe(0);
    });
  });

  describe('Cache Disabled', () => {
    beforeEach(() => {
      const config: CacheConfig = {
        enabled: false,
        type: 'memory',
      };
      manager = new CacheManager(config);
    });

    it('should always return undefined when disabled', async () => {
      await manager.set('key1', 'value1');
      expect(await manager.get('key1')).toBeUndefined();
    });

    it('should not track metrics when disabled', async () => {
      await manager.set('key1', 'value1');
      await manager.get('key1');

      const metrics = manager.getMetrics();
      expect(metrics.hits).toBe(0);
      expect(metrics.misses).toBe(0);
    });
  });

  describe('Key Prefix', () => {
    beforeEach(() => {
      const config: CacheConfig = {
        enabled: true,
        type: 'memory',
        keyPrefix: 'myapp:',
      };
      manager = new CacheManager(config);
    });

    it('should automatically add prefix to keys', async () => {
      await manager.set('key1', 'value1');
      expect(await manager.get('key1')).toBe('value1');
    });

    it('should handle prefix in pattern matching', async () => {
      await manager.set('user:1', 'value1');
      await manager.set('user:2', 'value2');
      await manager.set('product:1', 'product');

      await manager.invalidatePattern('user:*');

      expect(await manager.get('user:1')).toBeUndefined();
      expect(await manager.get('user:2')).toBeUndefined();
      expect(await manager.get('product:1')).toBe('product');
    });
  });

  describe('Edge Cases', () => {
    beforeEach(() => {
      const config: CacheConfig = {
        enabled: true,
        type: 'memory',
      };
      manager = new CacheManager(config);
    });

    it('should handle null and undefined values', async () => {
      await manager.set('null', null);
      await manager.set('undefined', undefined);

      expect(await manager.get('null')).toBe(null);
      expect(await manager.get('undefined')).toBe(undefined);
    });

    it('should handle empty string key', async () => {
      await manager.set('', 'empty-key');
      expect(await manager.get('')).toBe('empty-key');
    });

    it('should handle very long keys', async () => {
      const longKey = 'a'.repeat(1000);
      await manager.set(longKey, 'value');
      expect(await manager.get(longKey)).toBe('value');
    });

    it('should handle special characters in keys', async () => {
      await manager.set('key:with:colons', 'value1');
      await manager.set('key/with/slashes', 'value2');
      await manager.set('key with spaces', 'value3');

      expect(await manager.get('key:with:colons')).toBe('value1');
      expect(await manager.get('key/with/slashes')).toBe('value2');
      expect(await manager.get('key with spaces')).toBe('value3');
    });
  });
});
