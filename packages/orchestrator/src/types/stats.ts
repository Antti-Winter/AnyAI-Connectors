/**
 * Statistics and analytics types
 */

import type { Modality } from './config.js';

/**
 * Provider statistics
 */
export interface ProviderStats {
  /**
   * Provider name
   */
  name: string;

  /**
   * Total requests
   */
  totalRequests: number;

  /**
   * Successful requests
   */
  successfulRequests: number;

  /**
   * Failed requests
   */
  failedRequests: number;

  /**
   * Total cost in USD
   */
  totalCost: number;

  /**
   * Average latency in milliseconds
   */
  averageLatency: number;

  /**
   * Min latency in milliseconds
   */
  minLatency: number;

  /**
   * Max latency in milliseconds
   */
  maxLatency: number;

  /**
   * Current concurrent requests
   */
  concurrentRequests: number;

  /**
   * Last request timestamp
   */
  lastRequest?: Date;

  /**
   * Last error timestamp
   */
  lastError?: Date;

  /**
   * Error rate (0-1)
   */
  errorRate: number;

  /**
   * Health status
   */
  health: 'healthy' | 'degraded' | 'unhealthy' | 'unknown';
}

/**
 * Modality-specific statistics
 */
export interface ModalityStats {
  /**
   * Modality type
   */
  modality: Modality;

  /**
   * Total requests
   */
  totalRequests: number;

  /**
   * Successful requests
   */
  successfulRequests: number;

  /**
   * Failed requests
   */
  failedRequests: number;

  /**
   * Total cost in USD
   */
  totalCost: number;

  /**
   * Average latency in milliseconds
   */
  averageLatency: number;

  /**
   * Provider breakdown
   */
  providerBreakdown: Record<string, number>;
}

/**
 * Cache statistics
 */
export interface CacheStats {
  /**
   * Total cache hits
   */
  hits: number;

  /**
   * Total cache misses
   */
  misses: number;

  /**
   * Cache hit rate (0-1)
   */
  hitRate: number;

  /**
   * Current cache size
   */
  size: number;

  /**
   * Max cache size
   */
  maxSize: number;

  /**
   * Total evictions
   */
  evictions: number;
}

/**
 * Budget statistics
 */
export interface BudgetStats {
  /**
   * Total spending in USD
   */
  totalSpending: number;

  /**
   * Daily spending in USD
   */
  dailySpending: number;

  /**
   * Monthly spending in USD
   */
  monthlySpending: number;

  /**
   * Total budget limit
   */
  totalLimit?: number;

  /**
   * Daily budget limit
   */
  dailyLimit?: number;

  /**
   * Monthly budget limit
   */
  monthlyLimit?: number;

  /**
   * Remaining budget
   */
  remaining?: number;

  /**
   * Usage percentage (0-1)
   */
  usagePercentage?: number;

  /**
   * Per-provider spending
   */
  perProviderSpending: Record<string, number>;
}

/**
 * Overall usage statistics
 */
export interface UsageStats {
  /**
   * Total requests across all providers
   */
  totalRequests: number;

  /**
   * Successful requests
   */
  successfulRequests: number;

  /**
   * Failed requests
   */
  failedRequests: number;

  /**
   * Total cost in USD
   */
  totalCost: number;

  /**
   * Average latency in milliseconds
   */
  averageLatency: number;

  /**
   * Provider statistics
   */
  providers: Record<string, ProviderStats>;

  /**
   * Modality statistics
   */
  modalities: Record<Modality, ModalityStats>;

  /**
   * Cache statistics
   */
  cache?: CacheStats;

  /**
   * Budget statistics
   */
  budget?: BudgetStats;

  /**
   * Start time of statistics collection
   */
  startTime: Date;

  /**
   * End time of statistics collection
   */
  endTime: Date;
}

/**
 * Selection criteria for provider selection
 */
export interface SelectionCriteria {
  /**
   * Modality type
   */
  modality: Modality;

  /**
   * Required capabilities
   */
  requiredCapabilities?: string[];

  /**
   * Max cost per request in USD
   */
  maxCost?: number;

  /**
   * Max latency in milliseconds
   */
  maxLatency?: number;

  /**
   * Priority: 'cost', 'speed', 'quality'
   */
  priority?: 'cost' | 'speed' | 'quality';

  /**
   * Prefer specific provider
   */
  preferProvider?: string;

  /**
   * Exclude providers
   */
  excludeProviders?: string[];

  /**
   * Prompt messages for context-aware analysis (optional)
   * Used to analyze prompt type and content for better provider selection
   */
  promptMessages?: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string | Array<{ type: string; text?: string; source?: unknown }>;
  }>;
}
