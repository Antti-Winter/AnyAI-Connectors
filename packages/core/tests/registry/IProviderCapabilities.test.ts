/**
 * Tests for IProviderCapabilities and related interfaces
 */

import { describe, it, expect } from 'vitest';
import type {
  IProviderCapabilities,
  AIReadableDescription,
  DeprecationInfo,
  Capability,
  UseCaseRecommendation,
  PerformanceMetrics,
  PricingInfo,
} from '../../src/registry/IProviderCapabilities.js';

describe('IProviderCapabilities Interface', () => {
  it('should have required properties', () => {
    const caps: Partial<IProviderCapabilities> = {
      providerName: 'Test Provider',
      providerVersion: '1.0.0',
      apiVersion: '2023-01-01',
      modalities: ['text'],
      supportedLanguages: ['en'],
    };

    expect(caps.providerName).toBe('Test Provider');
    expect(caps.providerVersion).toBe('1.0.0');
    expect(caps.apiVersion).toBe('2023-01-01');
    expect(caps.modalities).toEqual(['text']);
    expect(caps.supportedLanguages).toEqual(['en']);
  });
});

describe('AIReadableDescription', () => {
  it('should have all required fields', () => {
    const desc: AIReadableDescription = {
      language: 'en',
      summary: 'Test summary',
      detailed: 'Detailed description',
      whenToUse: ['Use case 1'],
      whenNotToUse: ['Not for use case 1'],
      bestFor: ['Best for task 1'],
      worstFor: ['Worst for task 1'],
      quickDecisionGuide: [{ question: 'Q1?', answer: 'A1' }],
      expectedResponseTime: '100ms',
      costEstimatePerUse: '$0.001',
    };

    expect(desc.language).toBe('en');
    expect(desc.summary).toBe('Test summary');
    expect(desc.whenToUse).toHaveLength(1);
    expect(desc.quickDecisionGuide[0].question).toBe('Q1?');
  });

  it('should support optional deprecationWarning', () => {
    const desc: AIReadableDescription = {
      language: 'en',
      summary: 'Test',
      detailed: 'Test detailed',
      whenToUse: [],
      whenNotToUse: [],
      bestFor: [],
      worstFor: [],
      quickDecisionGuide: [],
      expectedResponseTime: '100ms',
      costEstimatePerUse: '$0.001',
      deprecationWarning: 'Deprecated since 2025-01-01',
    };

    expect(desc.deprecationWarning).toBe('Deprecated since 2025-01-01');
  });
});

describe('DeprecationInfo', () => {
  it('should represent non-deprecated state', () => {
    const info: DeprecationInfo = {
      isDeprecated: false,
    };

    expect(info.isDeprecated).toBe(false);
    expect(info.deprecatedSince).toBeUndefined();
  });

  it('should represent deprecated state with full details', () => {
    const info: DeprecationInfo = {
      isDeprecated: true,
      deprecatedSince: new Date('2025-01-01'),
      sunsetDate: new Date('2025-12-31'),
      reason: 'Replaced by newer version',
      replacement: {
        provider: 'New Provider',
        migrationGuide: 'https://docs.example.com/migration',
      },
    };

    expect(info.isDeprecated).toBe(true);
    expect(info.deprecatedSince).toBeInstanceOf(Date);
    expect(info.replacement?.provider).toBe('New Provider');
  });
});

describe('Capability', () => {
  it('should have required fields', () => {
    const capability: Capability = {
      name: 'streaming',
      description: 'Supports streaming responses',
      supported: true,
    };

    expect(capability.name).toBe('streaming');
    expect(capability.description).toBe('Supports streaming responses');
    expect(capability.supported).toBe(true);
  });

  it('should support all optional fields', () => {
    const capability: Capability = {
      name: 'toolUse',
      description: 'Supports tool/function calling',
      supported: true,
      status: 'beta',
      deprecation: {
        isDeprecated: false,
      },
      requiredParameters: ['tools', 'toolChoice'],
      limitations: ['Max 10 tools per request'],
      costEstimate: {
        currency: 'USD',
        amount: 0.001,
        unit: 'per request',
      },
    };

    expect(capability.status).toBe('beta');
    expect(capability.requiredParameters).toHaveLength(2);
    expect(capability.limitations).toHaveLength(1);
    expect(capability.costEstimate?.currency).toBe('USD');
  });
});

describe('UseCaseRecommendation', () => {
  it('should have required fields', () => {
    const useCase: UseCaseRecommendation = {
      useCase: 'code_generation',
      suitability: 0.9,
      reasoning: 'Excellent for code generation tasks',
    };

    expect(useCase.useCase).toBe('code_generation');
    expect(useCase.suitability).toBe(0.9);
    expect(useCase.reasoning).toBe('Excellent for code generation tasks');
  });
});

describe('PerformanceMetrics', () => {
  it('should have required fields', () => {
    const metrics: PerformanceMetrics = {
      averageLatency: 150,
      p95Latency: 300,
      p99Latency: 500,
      uptime: 99.9,
    };

    expect(metrics.averageLatency).toBe(150);
    expect(metrics.p95Latency).toBe(300);
    expect(metrics.p99Latency).toBe(500);
    expect(metrics.uptime).toBe(99.9);
  });

  it('should support optional throughput', () => {
    const metrics: PerformanceMetrics = {
      averageLatency: 150,
      p95Latency: 300,
      p99Latency: 500,
      uptime: 99.9,
      throughput: 1000,
    };

    expect(metrics.throughput).toBe(1000);
  });
});

describe('PricingInfo', () => {
  it('should have required fields', () => {
    const pricing: PricingInfo = {
      currency: 'USD',
      unit: 'per million tokens',
      inputCost: 3.0,
      outputCost: 15.0,
    };

    expect(pricing.currency).toBe('USD');
    expect(pricing.unit).toBe('per million tokens');
    expect(pricing.inputCost).toBe(3.0);
    expect(pricing.outputCost).toBe(15.0);
  });

  it('should support optional fields', () => {
    const pricing: PricingInfo = {
      currency: 'USD',
      unit: 'per million tokens',
      inputCost: 3.0,
      outputCost: 15.0,
      cachedInputCost: 0.3,
      minimumCharge: 0.001,
      notes: ['Volume discounts available'],
    };

    expect(pricing.cachedInputCost).toBe(0.3);
    expect(pricing.minimumCharge).toBe(0.001);
    expect(pricing.notes).toHaveLength(1);
  });
});
