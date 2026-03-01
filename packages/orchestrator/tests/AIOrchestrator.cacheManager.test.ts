/**
 * AIOrchestrator CacheManager Integration Tests (TDD RED)
 *
 * Nämä testit odottavat että AIOrchestrator integroi CacheManagerin.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AIOrchestrator } from '../src/AIOrchestrator.js';
import type { OrchestratorConfig } from '../src/types/config.js';
import type { ILLMProvider, LLMRequest, LLMResponse } from '@anyai/core';

// Mock LLM Provider with response tracking
class MockLLMProviderWithTracking implements ILLMProvider {
  public callCount: number = 0;

  async sendMessage(_request: LLMRequest): Promise<LLMResponse> {
    this.callCount++;
    return {
      content: 'Mock response',
      model: 'mock-model',
      usage: {
        promptTokens: 100,
        completionTokens: 50,
        totalTokens: 150,
      },
      finishReason: 'stop',
    };
  }
}

describe('AIOrchestrator - CacheManager Integration (TDD RED)', () => {
  let orchestrator: AIOrchestrator;
  let mockProvider: MockLLMProviderWithTracking;

  beforeEach(() => {
    mockProvider = new MockLLMProviderWithTracking();
  });

  it('should initialize CacheManager from config', () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      cache: {
        enabled: true,
        maxSize: 100,
        ttl: 3600,
        keyPrefix: 'ai:',
      },
    };

    orchestrator = new AIOrchestrator(config);

    // AIOrchestrator pitäisi sisältää CacheManager
    // @ts-expect-error - Testaamme private-jäsentä
    expect(orchestrator.cacheManager).toBeDefined();
  });

  it('should work without cache config (disabled)', () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      // Ei cache-konfiguraatiota
    };

    orchestrator = new AIOrchestrator(config);
    orchestrator.registerTextProvider('mock-provider', mockProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Pitäisi toimia ilman cachea
    expect(orchestrator.sendTextRequest(request, 'mock-provider')).resolves.toBeDefined();
  });

  it('should return cached response on cache hit', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      cache: {
        enabled: true,
        maxSize: 100,
        ttl: 3600,
      },
    };

    orchestrator = new AIOrchestrator(config);
    orchestrator.registerTextProvider('mock-provider', mockProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Ensimmäinen pyyntö - cache miss
    const response1 = await orchestrator.sendTextRequest(request, 'mock-provider');
    expect(response1.content).toBe('Mock response');
    expect(mockProvider.callCount).toBe(1);

    // Toinen pyyntö samalla requestilla - cache hit
    const response2 = await orchestrator.sendTextRequest(request, 'mock-provider');
    expect(response2.content).toBe('Mock response');
    expect(mockProvider.callCount).toBe(1); // Provider ei kutsuttu uudelleen
  });

  it('should make new request on cache miss', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      cache: {
        enabled: true,
        maxSize: 100,
        ttl: 3600,
      },
    };

    orchestrator = new AIOrchestrator(config);
    orchestrator.registerTextProvider('mock-provider', mockProvider);

    const request1: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    const request2: LLMRequest = {
      messages: [{ role: 'user', content: 'Goodbye' }],
    };

    // Ensimmäinen pyyntö
    await orchestrator.sendTextRequest(request1, 'mock-provider');
    expect(mockProvider.callCount).toBe(1);

    // Toinen pyyntö eri sisällöllä - cache miss
    await orchestrator.sendTextRequest(request2, 'mock-provider');
    expect(mockProvider.callCount).toBe(2);
  });

  it('should include cache statistics in usage stats', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      cache: {
        enabled: true,
        maxSize: 100,
        ttl: 3600,
      },
    };

    orchestrator = new AIOrchestrator(config);
    orchestrator.registerTextProvider('mock-provider', mockProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Ensimmäinen pyyntö - cache miss
    await orchestrator.sendTextRequest(request, 'mock-provider');

    // Toinen pyyntö - cache hit
    await orchestrator.sendTextRequest(request, 'mock-provider');

    const stats = orchestrator.getUsageStats();

    // Usage stats pitäisi sisältää cache-statistiikat
    expect(stats.cache).toBeDefined();
    expect(stats.cache?.hits).toBe(1);
    expect(stats.cache?.misses).toBe(1);
    expect(stats.cache?.hitRate).toBeCloseTo(0.5, 1);
    expect(stats.cache?.size).toBeGreaterThan(0);
  });

  it('should generate consistent cache keys for same request', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      cache: {
        enabled: true,
        maxSize: 100,
        ttl: 3600,
      },
    };

    orchestrator = new AIOrchestrator(config);
    orchestrator.registerTextProvider('mock-provider', mockProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Ensimmäinen pyyntö
    await orchestrator.sendTextRequest(request, 'mock-provider');

    // Toinen pyyntö - identtinen request
    await orchestrator.sendTextRequest(request, 'mock-provider');

    // Provider pitäisi kutsua vain kerran (cache hit toisella kerralla)
    expect(mockProvider.callCount).toBe(1);
  });

  it('should respect TTL and expire old entries', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      cache: {
        enabled: true,
        maxSize: 100,
        ttl: 1, // 1 sekunti TTL
      },
    };

    orchestrator = new AIOrchestrator(config);
    orchestrator.registerTextProvider('mock-provider', mockProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Ensimmäinen pyyntö
    await orchestrator.sendTextRequest(request, 'mock-provider');
    expect(mockProvider.callCount).toBe(1);

    // Odotetaan että TTL umpeutuu
    await new Promise((resolve) => setTimeout(resolve, 1100));

    // Toinen pyyntö - cache miss koska TTL umpeutunut
    await orchestrator.sendTextRequest(request, 'mock-provider');
    expect(mockProvider.callCount).toBe(2);
  });

  it('should not cache when cache is disabled', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      cache: {
        enabled: false, // Cache disabloitu
        maxSize: 100,
        ttl: 3600,
      },
    };

    orchestrator = new AIOrchestrator(config);
    orchestrator.registerTextProvider('mock-provider', mockProvider);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Ensimmäinen pyyntö
    await orchestrator.sendTextRequest(request, 'mock-provider');

    // Toinen pyyntö - ei cachea, provider kutsutaan uudelleen
    await orchestrator.sendTextRequest(request, 'mock-provider');

    expect(mockProvider.callCount).toBe(2);
  });

  it('should invalidate cache for specific provider', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      cache: {
        enabled: true,
        maxSize: 100,
        ttl: 3600,
      },
    };

    orchestrator = new AIOrchestrator(config);
    orchestrator.registerTextProvider('provider1', mockProvider);
    orchestrator.registerTextProvider('provider2', new MockLLMProviderWithTracking());

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Cachetetaan provider1:n vastaus
    await orchestrator.sendTextRequest(request, 'provider1');
    expect(mockProvider.callCount).toBe(1);

    // Invalidoidaan provider1:n cache
    // @ts-expect-error - Testaamme private-metodia
    await orchestrator.invalidateCache('provider1');

    // Toinen pyyntö - cache miss koska invalidoitu
    await orchestrator.sendTextRequest(request, 'provider1');
    expect(mockProvider.callCount).toBe(2);
  });

  it('should include provider name in cache key', async () => {
    const config: OrchestratorConfig = {
      loadBalancing: 'round-robin',
      cache: {
        enabled: true,
        maxSize: 100,
        ttl: 3600,
      },
    };

    orchestrator = new AIOrchestrator(config);

    const provider1 = new MockLLMProviderWithTracking();
    const provider2 = new MockLLMProviderWithTracking();

    orchestrator.registerTextProvider('provider1', provider1);
    orchestrator.registerTextProvider('provider2', provider2);

    const request: LLMRequest = {
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Sama request eri providereille - pitäisi cachettaa erikseen
    await orchestrator.sendTextRequest(request, 'provider1');
    await orchestrator.sendTextRequest(request, 'provider2');

    expect(provider1.callCount).toBe(1);
    expect(provider2.callCount).toBe(1);

    // Toinen kerta samoille providereille - cache hit molemmille
    await orchestrator.sendTextRequest(request, 'provider1');
    await orchestrator.sendTextRequest(request, 'provider2');

    expect(provider1.callCount).toBe(1); // Ei uutta kutsua
    expect(provider2.callCount).toBe(1); // Ei uutta kutsua
  });
});
