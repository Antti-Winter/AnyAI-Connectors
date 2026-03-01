/**
 * Orchestrator configuration types
 */

/**
 * Modality types supported by the orchestrator
 */
export type Modality = 'text' | 'image' | 'video' | 'audio' | 'music';

/**
 * Load balancing strategies
 */
export type LoadBalancingStrategy =
  | 'round-robin'
  | 'least-loaded'
  | 'cost-optimized'
  | 'latency-optimized'
  | 'random';

/**
 * Fallback strategies
 */
export type FallbackStrategy = 'sequential' | 'parallel-race' | 'none';

/**
 * Provider priority configuration
 */
export interface ProviderPriority {
  /**
   * Provider name (e.g., 'anthropic', 'openai')
   */
  name: string;

  /**
   * Priority (1 = highest priority)
   */
  priority: number;

  /**
   * Optional weight for load balancing (default: 1)
   */
  weight?: number;

  /**
   * Optional health check interval in milliseconds (default: 60000)
   */
  healthCheckInterval?: number;
}

/**
 * Budget configuration
 */
export interface BudgetConfig {
  /**
   * Total budget limit in USD
   */
  totalLimit?: number;

  /**
   * Daily budget limit in USD
   */
  dailyLimit?: number;

  /**
   * Monthly budget limit in USD
   */
  monthlyLimit?: number;

  /**
   * Per-provider budget limits
   */
  perProviderLimits?: Record<string, number>;

  /**
   * Alert thresholds as percentage of limit (e.g., [0.5, 0.8, 0.95])
   */
  alertThresholds?: number[];

  /**
   * Callback for budget alerts
   */
  onBudgetAlert?: (alert: BudgetAlert) => void;
}

/**
 * Budget alert
 */
export interface BudgetAlert {
  /**
   * Alert type
   */
  type: 'warning' | 'critical' | 'exceeded';

  /**
   * Current spending
   */
  currentSpending: number;

  /**
   * Budget limit
   */
  limit: number;

  /**
   * Threshold percentage
   */
  threshold: number;

  /**
   * Optional provider name
   */
  provider?: string;

  /**
   * Alert timestamp
   */
  timestamp: Date;
}

/**
 * Cache configuration
 */
export interface CacheConfig {
  /**
   * Enable caching
   */
  enabled: boolean;

  /**
   * Cache type
   */
  type: 'memory' | 'redis';

  /**
   * Max cache size (number of entries for memory cache)
   */
  maxSize?: number;

  /**
   * TTL in seconds (default: 3600)
   */
  ttl?: number;

  /**
   * Redis configuration (required if type is 'redis')
   */
  redis?: {
    host: string;
    port: number;
    password?: string;
    db?: number;
  };

  /**
   * Cache key prefix
   */
  keyPrefix?: string;
}

/**
 * Retry configuration
 */
export interface RetryConfig {
  /**
   * Enable retries
   */
  enabled: boolean;

  /**
   * Maximum number of retries (default: 3)
   */
  maxRetries?: number;

  /**
   * Initial delay in milliseconds before first retry (default: 100)
   */
  initialDelay?: number;
}

/**
 * Circuit breaker configuration
 */
export interface CircuitBreakerConfig {
  /**
   * Enable circuit breaker
   */
  enabled: boolean;

  /**
   * Number of failures before opening circuit (default: 5)
   */
  failureThreshold?: number;

  /**
   * Time in milliseconds to wait before trying again (default: 60000)
   */
  resetTimeout?: number;

  /**
   * Time in milliseconds for half-open state (default: 10000)
   */
  halfOpenTimeout?: number;
}

/**
 * Main orchestrator configuration
 */
export interface OrchestratorConfig {
  /**
   * Provider priorities per modality
   */
  textProviders?: ProviderPriority[];
  imageProviders?: ProviderPriority[];
  videoProviders?: ProviderPriority[];
  audioProviders?: ProviderPriority[];
  musicProviders?: ProviderPriority[];

  /**
   * Load balancing strategy
   */
  loadBalancing?: LoadBalancingStrategy;

  /**
   * Fallback strategy
   */
  fallbackStrategy?: FallbackStrategy;

  /**
   * Budget configuration
   */
  budgetLimits?: BudgetConfig;

  /**
   * Cache configuration
   */
  cacheConfig?: CacheConfig;

  /**
   * Circuit breaker configuration
   */
  circuitBreaker?: CircuitBreakerConfig;

  /**
   * Retry configuration
   */
  retry?: RetryConfig;

  /**
   * Default timeout for requests in milliseconds (default: 30000)
   */
  defaultTimeout?: number;

  /**
   * Max concurrent requests per provider (default: 10)
   */
  maxConcurrentRequests?: number;

  /**
   * Enable usage analytics
   */
  enableAnalytics?: boolean;
}
