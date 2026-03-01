/**
 * AI-to-AI Provider Capabilities Interfaces
 * @packageDocumentation
 */

import type { SupportedLanguage } from '../types/common.js';

/**
 * Deprecation information for a provider or capability
 */
export interface DeprecationInfo {
  /** Whether the provider/capability is deprecated */
  isDeprecated: boolean;
  /** Date when deprecation was announced */
  deprecatedSince?: Date;
  /** Date when the provider/capability will be sunset */
  sunsetDate?: Date;
  /** Reason for deprecation */
  reason?: string;
  /** Replacement provider/capability information */
  replacement?: {
    /** Name of the replacement provider */
    provider: string;
    /** URL to migration guide */
    migrationGuide?: string;
  };
}

/**
 * Individual capability information
 */
export interface Capability {
  /** Capability name */
  name: string;
  /** Human-readable description */
  description: string;
  /** Whether this capability is supported */
  supported: boolean;
  /** Status of the capability */
  status?: 'stable' | 'beta' | 'experimental' | 'deprecated';
  /** Deprecation information if applicable */
  deprecation?: DeprecationInfo;
  /** Required parameters for using this capability */
  requiredParameters?: string[];
  /** Known limitations */
  limitations?: string[];
  /** Cost estimate for using this capability */
  costEstimate?: {
    currency: string;
    amount: number;
    unit: string;
  };
}

/**
 * Use case recommendation with suitability score
 */
export interface UseCaseRecommendation {
  /** Use case identifier */
  useCase: string;
  /** Suitability score (0-1) */
  suitability: number;
  /** Reasoning for the score */
  reasoning: string;
}

/**
 * Performance metrics for the provider
 */
export interface PerformanceMetrics {
  /** Average latency in milliseconds */
  averageLatency: number;
  /** P95 latency in milliseconds */
  p95Latency: number;
  /** P99 latency in milliseconds */
  p99Latency: number;
  /** Uptime percentage */
  uptime: number;
  /** Throughput (requests per second) */
  throughput?: number;
}

/**
 * Pricing information for the provider
 */
export interface PricingInfo {
  /** Currency code (e.g., "USD") */
  currency: string;
  /** Pricing unit (e.g., "per million tokens") */
  unit: string;
  /** Input cost */
  inputCost: number;
  /** Output cost */
  outputCost: number;
  /** Cached input cost (if applicable) */
  cachedInputCost?: number;
  /** Minimum charge per request */
  minimumCharge?: number;
  /** Additional pricing notes */
  notes?: string[];
}

/**
 * AI-readable description of the provider
 */
export interface AIReadableDescription {
  /** Language of the description */
  language: SupportedLanguage;
  /** Brief 1-2 sentence summary */
  summary: string;
  /** Detailed description */
  detailed: string;
  /** When to use this provider */
  whenToUse: string[];
  /** When NOT to use this provider */
  whenNotToUse: string[];
  /** What this provider is best for */
  bestFor: string[];
  /** What this provider is worst for */
  worstFor: string[];
  /** Quick decision guide (Q&A format) */
  quickDecisionGuide: Array<{
    question: string;
    answer: string;
  }>;
  /** Expected response time */
  expectedResponseTime: string;
  /** Cost estimate per typical use */
  costEstimatePerUse: string;
  /** Deprecation warning if applicable */
  deprecationWarning?: string;
}

/**
 * Provider comparison result
 */
export interface ProviderComparison {
  /** Provider being compared to */
  otherProvider: string;
  /** Capabilities that this provider has but other doesn't */
  uniqueCapabilities: string[];
  /** Capabilities that other provider has but this doesn't */
  missingCapabilities: string[];
  /** Performance comparison */
  performanceComparison: {
    latency: 'better' | 'worse' | 'similar';
    uptime: 'better' | 'worse' | 'similar';
  };
  /** Cost comparison */
  costComparison: 'cheaper' | 'more expensive' | 'similar';
  /** Overall recommendation */
  recommendation: string;
}

/**
 * Deprecation check result
 */
export interface DeprecationCheckResult {
  /** Whether the provider itself is deprecated */
  isProviderDeprecated: boolean;
  /** Deprecated capabilities */
  deprecatedCapabilities: string[];
  /** Warnings */
  warnings: string[];
  /** Recommended actions */
  recommendedActions: string[];
}

/**
 * Extended provider capabilities interface for AI-to-AI communication
 */
export interface IProviderCapabilities {
  // Basic information
  /** Provider name */
  readonly providerName: string;
  /** Provider version */
  readonly providerVersion: string;
  /** API version */
  readonly apiVersion: string;
  /** Supported modalities */
  readonly modalities: ReadonlyArray<'text' | 'image' | 'video' | 'audio' | 'music'>;
  /** Supported languages */
  readonly supportedLanguages: ReadonlyArray<SupportedLanguage>;

  // Deprecation
  /** Deprecation information */
  readonly deprecation?: DeprecationInfo;

  // Capabilities
  /** Provider capabilities */
  readonly capabilities: Readonly<Record<string, Capability>>;

  // Models (can be array or more complex structure)
  /** Available models */
  readonly models: ReadonlyArray<unknown>;

  // Performance & Pricing
  /** Performance metrics */
  readonly performance: PerformanceMetrics;
  /** Pricing information */
  readonly pricing: PricingInfo;

  // Use cases
  /** Use case recommendations */
  readonly useCases: ReadonlyArray<UseCaseRecommendation>;
  /** Provider strengths */
  readonly strengths: ReadonlyArray<string>;
  /** Provider limitations */
  readonly limitations: ReadonlyArray<string>;

  // Methods for AI usage
  /**
   * Get AI-readable description in specified language
   * @param language - Language code (default: 'en')
   * @returns AI-readable description
   */
  getAIReadableDescription(language?: SupportedLanguage): AIReadableDescription;

  /**
   * Check if this version is compatible with another version
   * @param otherVersion - Version to check against
   * @returns true if compatible
   */
  isCompatibleWith(otherVersion: string): boolean;

  /**
   * Get recommended settings for a specific use case
   * @param useCase - Use case identifier
   * @returns Recommended settings
   */
  getRecommendedSettings(useCase: string): Record<string, unknown>;

  /**
   * Compare this provider to another
   * @param other - Other provider capabilities
   * @returns Comparison result
   */
  compareTo(other: IProviderCapabilities): ProviderComparison;

  /**
   * Check deprecation status
   * @returns Deprecation check result
   */
  checkDeprecationStatus(): Promise<DeprecationCheckResult>;
}
