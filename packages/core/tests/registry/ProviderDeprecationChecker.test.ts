/**
 * Tests for ProviderDeprecationChecker
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ProviderDeprecationChecker } from '../../src/registry/ProviderDeprecationChecker.js';
import type { IProviderCapabilities } from '../../src/registry/IProviderCapabilities.js';

describe('ProviderDeprecationChecker', () => {
  let mockProvider: IProviderCapabilities;

  beforeEach(() => {
    mockProvider = {
      providerName: 'Test Provider',
      providerVersion: '1.0.0',
      apiVersion: '2023-01-01',
      modalities: ['text'],
      supportedLanguages: ['en'],
      capabilities: {},
      models: [],
      performance: {
        averageLatency: 100,
        p95Latency: 200,
        p99Latency: 300,
        uptime: 99.9,
      },
      pricing: {
        currency: 'USD',
        unit: 'per million tokens',
        inputCost: 1.0,
        outputCost: 3.0,
      },
      useCases: [],
      strengths: [],
      limitations: [],
      getAIReadableDescription: vi.fn(),
      isCompatibleWith: vi.fn(),
      getRecommendedSettings: vi.fn(),
      compareTo: vi.fn(),
      checkDeprecationStatus: vi.fn().mockResolvedValue({
        isProviderDeprecated: false,
        deprecatedCapabilities: [],
        warnings: [],
        recommendedActions: [],
      }),
    };
  });

  it('should create checker instance', () => {
    const checker = new ProviderDeprecationChecker(mockProvider);
    expect(checker).toBeDefined();
  });

  it('should create checker with remote endpoint', () => {
    const checker = new ProviderDeprecationChecker(
      mockProvider,
      'https://api.anyai.dev/deprecation'
    );
    expect(checker).toBeDefined();
  });

  it('should check deprecation status', async () => {
    const checker = new ProviderDeprecationChecker(mockProvider);
    const result = await checker.checkDeprecation();

    expect(result).toBeDefined();
    expect(result.isProviderDeprecated).toBe(false);
    expect(result.deprecatedCapabilities).toEqual([]);
  });

  it('should detect deprecated provider', async () => {
    const deprecatedProvider = {
      ...mockProvider,
      deprecation: {
        isDeprecated: true,
        deprecatedSince: new Date('2025-01-01'),
        reason: 'Replaced by newer version',
      },
      checkDeprecationStatus: vi.fn().mockResolvedValue({
        isProviderDeprecated: true,
        deprecatedCapabilities: [],
        warnings: ['Provider is deprecated'],
        recommendedActions: ['Migrate to newer version'],
      }),
    };

    const checker = new ProviderDeprecationChecker(deprecatedProvider);
    const result = await checker.checkDeprecation();

    expect(result.isProviderDeprecated).toBe(true);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('should detect deprecated capabilities', async () => {
    const providerWithDeprecatedCaps = {
      ...mockProvider,
      checkDeprecationStatus: vi.fn().mockResolvedValue({
        isProviderDeprecated: false,
        deprecatedCapabilities: ['streaming', 'toolUse'],
        warnings: ['2 capabilities are deprecated'],
        recommendedActions: ['Update to use new capabilities'],
      }),
    };

    const checker = new ProviderDeprecationChecker(providerWithDeprecatedCaps);
    const result = await checker.checkDeprecation();

    expect(result.deprecatedCapabilities).toHaveLength(2);
    expect(result.deprecatedCapabilities).toContain('streaming');
    expect(result.deprecatedCapabilities).toContain('toolUse');
  });

  it('should handle check errors gracefully', async () => {
    const errorProvider = {
      ...mockProvider,
      checkDeprecationStatus: vi.fn().mockRejectedValue(new Error('Network error')),
    };

    const checker = new ProviderDeprecationChecker(errorProvider);

    await expect(checker.checkDeprecation()).rejects.toThrow('Network error');
  });
});
