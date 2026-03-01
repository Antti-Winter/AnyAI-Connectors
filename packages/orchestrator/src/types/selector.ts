/**
 * Types for provider selection
 */

import type { Modality } from './config.js';
import type { SupportedLanguage } from '@anyai/core';

/**
 * AI task definition for provider selection
 */
export interface AITask {
  /**
   * Task modality
   */
  modality: Modality;

  /**
   * Use case identifier (e.g., 'code_generation', 'conversation', 'translation')
   */
  useCase: string;

  /**
   * Required capabilities for the task
   */
  requiredCapabilities?: string[];

  /**
   * Preferred language
   */
  language?: SupportedLanguage;

  /**
   * Maximum acceptable latency in milliseconds
   */
  maxLatency?: number;

  /**
   * Maximum acceptable cost per request in USD
   */
  maxCostPerRequest?: number;

  /**
   * Selection priority
   */
  priority?: 'cost' | 'speed' | 'quality';
}

/**
 * Provider recommendation result
 */
export interface ProviderRecommendation {
  /**
   * Recommended provider name
   */
  providerName: string;

  /**
   * Overall score (0-100)
   */
  score: number;

  /**
   * Reasoning for the recommendation
   */
  reasoning: string;

  /**
   * Score breakdown
   */
  scoreBreakdown: {
    /**
     * Use case suitability score (0-40)
     */
    useCaseSuitability: number;

    /**
     * Performance/latency score (0-20)
     */
    performance: number;

    /**
     * Cost score (0-20)
     */
    cost: number;

    /**
     * Feature match score (0-10)
     */
    features: number;

    /**
     * Reliability/uptime score (0-10)
     */
    reliability: number;
  };

  /**
   * Alternative providers
   */
  alternatives?: Array<{
    providerName: string;
    score: number;
    reasoning: string;
  }>;
}
