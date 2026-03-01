/**
 * Cache Manager
 *
 * Manages in-memory LRU cache with TTL support, metrics, and pattern-based invalidation.
 */

import type { CacheConfig } from '../types/config.js';
import type { CacheStats } from '../types/stats.js';

/**
 * Cache entry with value and metadata
 */
interface CacheEntry<T> {
  value: T;
  timestamp: number;
}

export class CacheManager {
  private config: CacheConfig;
  private cache: Map<string, CacheEntry<unknown>> = new Map();
  private hits: number = 0;
  private misses: number = 0;
  private evictions: number = 0;

  constructor(config: CacheConfig) {
    this.config = config;
  }

  /**
   * Sets a value in the cache
   *
   * @param key - Cache key
   * @param value - Value to store
   */
  public async set<T>(key: string, value: T): Promise<void> {
    if (!this.config.enabled) {
      return;
    }

    const fullKey = this.addPrefix(key);

    // Remove old entry if exists (for LRU update)
    if (this.cache.has(fullKey)) {
      this.cache.delete(fullKey);
    }

    // Check if we need to evict
    if (this.config.maxSize && this.cache.size >= this.config.maxSize) {
      this.evictLRU();
    }

    // Add entry
    this.cache.set(fullKey, {
      value,
      timestamp: Date.now(),
    });
  }

  /**
   * Gets a value from the cache
   *
   * @param key - Cache key
   * @returns Cached value or undefined
   */
  public async get<T>(key: string): Promise<T | undefined> {
    if (!this.config.enabled) {
      return undefined;
    }

    const fullKey = this.addPrefix(key);
    const entry = this.cache.get(fullKey);

    if (!entry) {
      this.misses++;
      return undefined;
    }

    // Check TTL
    if (this.config.ttl) {
      const age = (Date.now() - entry.timestamp) / 1000; // Convert to seconds
      if (age > this.config.ttl) {
        this.cache.delete(fullKey);
        this.misses++;
        return undefined;
      }
    }

    // Update LRU order by moving to end
    this.cache.delete(fullKey);
    this.cache.set(fullKey, {
      ...entry,
      timestamp: Date.now(), // Refresh TTL on access
    });

    this.hits++;
    return entry.value as T;
  }

  /**
   * Deletes a specific key from cache
   *
   * @param key - Cache key
   */
  public async delete(key: string): Promise<void> {
    const fullKey = this.addPrefix(key);
    this.cache.delete(fullKey);
  }

  /**
   * Clears all entries from cache
   */
  public async clear(): Promise<void> {
    this.cache.clear();
  }

  /**
   * Invalidates cache entries matching a pattern
   *
   * @param pattern - Pattern with wildcard (*) support
   */
  public async invalidatePattern(pattern: string): Promise<void> {
    const fullPattern = this.addPrefix(pattern);
    const regex = this.patternToRegex(fullPattern);

    const keysToDelete: string[] = [];
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach((key) => this.cache.delete(key));
  }

  /**
   * Gets cache metrics
   *
   * @returns Cache statistics
   */
  public getMetrics(): CacheStats {
    const total = this.hits + this.misses;
    const hitRate = total > 0 ? this.hits / total : 0;

    return {
      hits: this.hits,
      misses: this.misses,
      hitRate,
      size: this.cache.size,
      maxSize: this.config.maxSize ?? 0,
      evictions: this.evictions,
    };
  }

  /**
   * Resets cache metrics
   */
  public resetMetrics(): void {
    this.hits = 0;
    this.misses = 0;
  }

  /**
   * Evicts the least recently used entry
   */
  private evictLRU(): void {
    // First entry is least recently used (Maps maintain insertion order)
    const firstKey = this.cache.keys().next().value;
    if (firstKey) {
      this.cache.delete(firstKey as string);
      this.evictions++;
    }
  }

  /**
   * Adds prefix to key if configured
   */
  private addPrefix(key: string): string {
    return this.config.keyPrefix ? `${this.config.keyPrefix}${key}` : key;
  }

  /**
   * Converts wildcard pattern to regex
   *
   * @param pattern - Pattern with * wildcard
   * @returns Regular expression
   */
  private patternToRegex(pattern: string): RegExp {
    // Escape special regex characters except *
    const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
    // Convert * to .*
    const regexPattern = escaped.replace(/\*/g, '.*');
    return new RegExp(`^${regexPattern}$`);
  }
}
