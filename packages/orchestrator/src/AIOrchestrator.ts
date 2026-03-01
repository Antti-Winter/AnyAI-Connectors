/**
 * AIOrchestrator - Intelligent AI Provider Orchestrator
 *
 * Handles provider registration, load balancing, fallback, budget tracking, and caching.
 */

import type {
  ILLMProvider,
  IImageGenProvider,
  IVideoGenProvider,
  ITTSProvider,
  IMusicGenProvider,
  LLMRequest,
  LLMResponse,
  ImageGenRequest,
  ImageGenResponse,
  VideoGenRequest,
  VideoGenResponse,
  TTSRequest,
  TTSResponse,
  MusicGenRequest,
  MusicGenResponse,
  ProviderCapabilities,
  IProviderCapabilities,
} from '@anyai/core';
import type { OrchestratorConfig, Modality } from './types/config.js';
import type { UsageStats, SelectionCriteria, ProviderStats, ModalityStats } from './types/stats.js';
import type { AITask } from './types/selector.js';
import { BudgetManager } from './budget/BudgetManager.js';
import { CacheManager } from './cache/CacheManager.js';
import { FallbackHandler } from './fallback/FallbackHandler.js';
import { LoadBalancer } from './load-balancing/LoadBalancer.js';
import { RoundRobinBalancer } from './load-balancing/RoundRobinBalancer.js';
import { LeastLoadedBalancer } from './load-balancing/LeastLoadedBalancer.js';
import { CostOptimizedBalancer } from './load-balancing/CostOptimizedBalancer.js';
import { LatencyOptimizedBalancer } from './load-balancing/LatencyOptimizedBalancer.js';
import { RandomBalancer } from './load-balancing/RandomBalancer.js';
import { ProviderSelector } from './selection/ProviderSelector.js';
import type { LoadBalancingStrategy } from './types/config.js';
import { registry } from '@anyai/core';
import type { ProviderType } from '@anyai/core';

/**
 * AIOrchestrator class
 * Manages multiple AI providers with intelligent routing, load balancing, and fallback
 */
export class AIOrchestrator {
  private config: OrchestratorConfig;

  // Provider registries per modality
  private textProviders: Map<string, ILLMProvider> = new Map();
  private imageProviders: Map<string, IImageGenProvider> = new Map();
  private videoProviders: Map<string, IVideoGenProvider> = new Map();
  private audioProviders: Map<string, ITTSProvider> = new Map();
  private musicProviders: Map<string, IMusicGenProvider> = new Map();

  // Provider priorities
  private textProviderPriorities: Map<string, number> = new Map();
  private imageProviderPriorities: Map<string, number> = new Map();
  private videoProviderPriorities: Map<string, number> = new Map();
  private audioProviderPriorities: Map<string, number> = new Map();
  private musicProviderPriorities: Map<string, number> = new Map();

  // Statistics
  private stats: Map<string, ProviderStats> = new Map();
  private startTime: Date = new Date();

  // Integrated components
  private budgetManager: BudgetManager;
  private cacheManager: CacheManager;
  private fallbackHandler: FallbackHandler;
  private loadBalancer: LoadBalancer | null = null;

  /**
   * Create a new AIOrchestrator
   * @param config - Orchestrator configuration
   */
  constructor(config: OrchestratorConfig) {
    this.config = config;
    this.initializePriorities();

    // Initialize BudgetManager
    this.budgetManager = new BudgetManager(config.budgetLimits);

    // Initialize CacheManager
    this.cacheManager = new CacheManager(
      config.cacheConfig ?? { enabled: false, type: 'memory', maxSize: 0, ttl: 0 }
    );

    // Initialize FallbackHandler
    this.fallbackHandler = new FallbackHandler();

    // Initialize LoadBalancer
    if (config.loadBalancing) {
      this.loadBalancer = this.createLoadBalancer(config.loadBalancing);
    }
  }

  /**
   * Initialize provider priorities from configuration
   */
  private initializePriorities(): void {
    if (this.config.textProviders) {
      for (const providerConfig of this.config.textProviders) {
        this.textProviderPriorities.set(providerConfig.name, providerConfig.priority);
      }
    }
    if (this.config.imageProviders) {
      for (const providerConfig of this.config.imageProviders) {
        this.imageProviderPriorities.set(providerConfig.name, providerConfig.priority);
      }
    }
    if (this.config.videoProviders) {
      for (const providerConfig of this.config.videoProviders) {
        this.videoProviderPriorities.set(providerConfig.name, providerConfig.priority);
      }
    }
    if (this.config.audioProviders) {
      for (const providerConfig of this.config.audioProviders) {
        this.audioProviderPriorities.set(providerConfig.name, providerConfig.priority);
      }
    }
    if (this.config.musicProviders) {
      for (const providerConfig of this.config.musicProviders) {
        this.musicProviderPriorities.set(providerConfig.name, providerConfig.priority);
      }
    }
  }

  /**
   * Create load balancer based on strategy
   * @param strategy - Load balancing strategy
   * @returns LoadBalancer instance
   */
  private createLoadBalancer(strategy: LoadBalancingStrategy): LoadBalancer {
    switch (strategy) {
      case 'round-robin':
        return new RoundRobinBalancer();
      case 'least-loaded':
        return new LeastLoadedBalancer();
      case 'cost-optimized':
        return new CostOptimizedBalancer();
      case 'latency-optimized':
        return new LatencyOptimizedBalancer();
      case 'random':
        return new RandomBalancer();
      default:
        throw new Error(`Unknown load balancing strategy: ${strategy as string}`);
    }
  }

  /**
   * Register a text (LLM) provider
   * @param name - Provider name
   * @param provider - Provider instance
   * @throws Error if provider is already registered
   */
  public registerTextProvider(name: string, provider: ILLMProvider): void {
    if (this.textProviders.has(name)) {
      throw new Error(`Provider ${name} is already registered for text`);
    }
    this.textProviders.set(name, provider);
    this.initializeProviderStats(name);
  }

  /**
   * Register an image generation provider
   * @param name - Provider name
   * @param provider - Provider instance
   * @throws Error if provider is already registered
   */
  public registerImageProvider(name: string, provider: IImageGenProvider): void {
    if (this.imageProviders.has(name)) {
      throw new Error(`Provider ${name} is already registered for image`);
    }
    this.imageProviders.set(name, provider);
    this.initializeProviderStats(name);
  }

  /**
   * Register a video generation provider
   * @param name - Provider name
   * @param provider - Provider instance
   * @throws Error if provider is already registered
   */
  public registerVideoProvider(name: string, provider: IVideoGenProvider): void {
    if (this.videoProviders.has(name)) {
      throw new Error(`Provider ${name} is already registered for video`);
    }
    this.videoProviders.set(name, provider);
    this.initializeProviderStats(name);
  }

  /**
   * Register a TTS provider
   * @param name - Provider name
   * @param provider - Provider instance
   * @throws Error if provider is already registered
   */
  public registerTTSProvider(name: string, provider: ITTSProvider): void {
    if (this.audioProviders.has(name)) {
      throw new Error(`Provider ${name} is already registered for audio`);
    }
    this.audioProviders.set(name, provider);
    this.initializeProviderStats(name);
  }

  /**
   * Register a music generation provider
   * @param name - Provider name
   * @param provider - Provider instance
   * @throws Error if provider is already registered
   */
  public registerMusicProvider(name: string, provider: IMusicGenProvider): void {
    if (this.musicProviders.has(name)) {
      throw new Error(`Provider ${name} is already registered for music`);
    }
    this.musicProviders.set(name, provider);
    this.initializeProviderStats(name);
  }

  /**
   * Select best provider for a given criteria
   * Uses ProviderSelector for intelligent selection when advanced criteria are provided,
   * falls back to priority-based selection when registry is empty
   *
   * @param modality - Modality type
   * @param criteria - Selection criteria
   * @returns Selected provider name
   * @throws Error if no suitable provider found
   */
  public async selectProvider(modality: Modality, criteria: SelectionCriteria): Promise<string> {
    const providerMap = this.getProviderMap(modality);
    const priorityMap = this.getPriorityMap(modality);

    // If specific provider is preferred, use it
    if (criteria.preferProvider) {
      if (providerMap.has(criteria.preferProvider)) {
        return criteria.preferProvider;
      }
      throw new Error(`Preferred provider ${criteria.preferProvider} not found`);
    }

    // Get all registered providers for this modality
    const availableProviders = Array.from(providerMap.keys());

    // Filter out excluded providers
    const filteredProviders = criteria.excludeProviders
      ? availableProviders.filter((name) => !criteria.excludeProviders?.includes(name))
      : availableProviders;

    if (filteredProviders.length === 0) {
      throw new Error(`No providers available for modality ${modality}`);
    }

    // Check if advanced criteria are provided and capabilities are available in registry
    const hasAdvancedCriteria = Boolean(
      criteria.priority ||
      criteria.maxCost !== undefined ||
      criteria.maxLatency !== undefined ||
      criteria.requiredCapabilities
    );

    if (hasAdvancedCriteria) {
      // Get provider type for registry query
      const providerType = this.getProviderTypeFromModality(modality);

      // Get capabilities from registry for filtered providers
      const capabilities: IProviderCapabilities[] = [];
      for (const providerName of filteredProviders) {
        const caps = registry.get<IProviderCapabilities>(providerType, providerName);
        if (caps) {
          capabilities.push(caps);
        }
      }

      // Use ProviderSelector if we have capabilities
      if (capabilities.length > 0) {
        // Determine use case: analyze prompt if provided, otherwise use default
        let useCase: string;
        if (criteria.promptMessages && criteria.promptMessages.length > 0) {
          // Context-aware: analyze prompt type
          useCase = this.analyzePromptType(criteria.promptMessages);

          // Detect multimodal content (for future use)
          const hasMultimodal = this.detectMultimodal(criteria.promptMessages);
          if (hasMultimodal) {
            // Note: multimodal detected - could influence selection in future
            // For now, we continue with analyzed use case
          }
        } else {
          // No prompt provided - use default
          useCase = this.getDefaultUseCase(modality);
        }

        // Create AITask from SelectionCriteria
        const task: AITask = {
          modality,
          useCase,
          priority: criteria.priority,
          maxCostPerRequest: criteria.maxCost,
          maxLatency: criteria.maxLatency,
          requiredCapabilities: criteria.requiredCapabilities,
        };

        const selector = new ProviderSelector(capabilities);
        const recommendation = await selector.selectBestProvider(task);

        return recommendation.providerName;
      }
    }

    // Fallback to priority-based selection
    // Sort by priority (lower number = higher priority)
    const sortedProviders = filteredProviders.sort((a, b) => {
      const priorityA = priorityMap.get(a) ?? 999;
      const priorityB = priorityMap.get(b) ?? 999;
      return priorityA - priorityB;
    });

    return sortedProviders[0] as string;
  }

  /**
   * Map modality to provider type for registry queries
   * @param modality - Modality type
   * @returns Provider type string
   */
  private getProviderTypeFromModality(modality: Modality): ProviderType {
    switch (modality) {
      case 'text':
        return 'llm';
      case 'image':
        return 'imagegen';
      case 'video':
        return 'videogen';
      case 'audio':
        return 'tts';
      case 'music':
        return 'musicgen';
      default:
        return 'llm';
    }
  }

  /**
   * Get default use case for a modality
   * @param modality - Modality type
   * @returns Default use case string
   */
  private getDefaultUseCase(modality: Modality): string {
    switch (modality) {
      case 'text':
        return 'code_generation'; // Default to code_generation for text (backwards compatibility)
      case 'image':
        return 'image_generation';
      case 'video':
        return 'video_generation';
      case 'audio':
        return 'text_to_speech';
      case 'music':
        return 'music_generation';
      default:
        return 'general';
    }
  }

  /**
   * Analyzes prompt messages to determine the use case type
   * Context-aware analysis for better provider selection
   *
   * @param messages - Array of prompt messages
   * @returns Detected use case string
   */
  private analyzePromptType(
    messages: Array<{
      role: 'system' | 'user' | 'assistant';
      content: string | Array<{ type: string; text?: string; source?: unknown }>;
    }>
  ): string {
    // Extract all text from messages
    const allText = this.extractTextFromMessages(messages).toLowerCase();

    // Code generation keywords
    const codeKeywords = [
      'function',
      'class',
      'implement',
      'algorithm',
      'code',
      'program',
      'debug',
      'typescript',
      'javascript',
      'python',
      'java',
      'method',
      'api',
      'database',
      'sql',
      'refactor',
      'bug',
      'error',
      'compile',
    ];

    // Creative writing keywords
    const creativeKeywords = [
      'story',
      'poem',
      'write',
      'create',
      'imagine',
      'describe',
      'tale',
      'narrative',
      'character',
      'plot',
      'novel',
      'fiction',
      'beautiful',
      'artistic',
      'creative',
    ];

    // Reasoning keywords
    const reasoningKeywords = [
      'calculate',
      'solve',
      'analyze',
      'compare',
      'explain why',
      'reason',
      'logic',
      'mathematical',
      'proof',
      'theorem',
      'compute',
    ];

    // Data analysis keywords
    const dataKeywords = [
      'data',
      'dataset',
      'statistics',
      'analyze',
      'chart',
      'graph',
      'trend',
      'visualization',
      'metrics',
      'report',
    ];

    // Count keyword matches
    const codeScore = codeKeywords.filter((keyword) => allText.includes(keyword)).length;
    const creativeScore = creativeKeywords.filter((keyword) => allText.includes(keyword)).length;
    const reasoningScore = reasoningKeywords.filter((keyword) => allText.includes(keyword)).length;
    const dataScore = dataKeywords.filter((keyword) => allText.includes(keyword)).length;

    // Determine use case based on highest score
    const scores = [
      { useCase: 'code_generation', score: codeScore },
      { useCase: 'creative_writing', score: creativeScore },
      { useCase: 'reasoning', score: reasoningScore },
      { useCase: 'data_analysis', score: dataScore },
    ];

    // Sort by score descending
    scores.sort((a, b) => b.score - a.score);

    // If highest score > 0, return that use case
    const topScore = scores[0];
    if (topScore && topScore.score > 0) {
      return topScore.useCase;
    }

    // Default to conversation if no clear match
    return 'conversation';
  }

  /**
   * Extracts text content from prompt messages
   *
   * @param messages - Array of prompt messages
   * @returns Combined text from all messages
   */
  private extractTextFromMessages(
    messages: Array<{
      role: 'system' | 'user' | 'assistant';
      content: string | Array<{ type: string; text?: string; source?: unknown }>;
    }>
  ): string {
    const textParts: string[] = [];

    for (const message of messages) {
      if (typeof message.content === 'string') {
        textParts.push(message.content);
      } else if (Array.isArray(message.content)) {
        for (const part of message.content) {
          if (part.type === 'text' && part.text) {
            textParts.push(part.text);
          }
        }
      }
    }

    return textParts.join(' ');
  }

  /**
   * Detects if messages contain multimodal content (images, etc.)
   *
   * @param messages - Array of prompt messages
   * @returns True if multimodal content detected
   */
  private detectMultimodal(
    messages: Array<{
      role: 'system' | 'user' | 'assistant';
      content: string | Array<{ type: string; text?: string; source?: unknown }>;
    }>
  ): boolean {
    for (const message of messages) {
      if (Array.isArray(message.content)) {
        for (const part of message.content) {
          if (part.type === 'image' || part.type === 'video' || part.type === 'audio') {
            return true;
          }
        }
      }
    }
    return false;
  }

  /**
   * Get all providers for a modality sorted by priority
   * If load balancing is enabled, returns single provider selected by load balancer
   * Otherwise returns all providers sorted by priority for fallback
   * @param modality - Modality type
   * @returns Array of provider names (single provider if load balancing enabled)
   */
  private async getProvidersByPriority(modality: Modality): Promise<string[]> {
    // Get provider map and priority map based on modality
    let providerMap: Map<string, unknown>;
    let priorityMap: Map<string, number>;

    switch (modality) {
      case 'text':
        providerMap = this.textProviders;
        priorityMap = this.textProviderPriorities;
        break;
      case 'image':
        providerMap = this.imageProviders;
        priorityMap = this.imageProviderPriorities;
        break;
      case 'video':
        providerMap = this.videoProviders;
        priorityMap = this.videoProviderPriorities;
        break;
      case 'audio':
        providerMap = this.audioProviders;
        priorityMap = this.audioProviderPriorities;
        break;
      case 'music':
        providerMap = this.musicProviders;
        priorityMap = this.musicProviderPriorities;
        break;
      default:
        throw new Error(`Unknown modality: ${modality as string}`);
    }

    const providers = Array.from(providerMap.keys());

    // Sort by priority (lower number = higher priority)
    const sortedProviders = providers.sort((a, b) => {
      const priorityA = priorityMap.get(a) ?? 999;
      const priorityB = priorityMap.get(b) ?? 999;
      return priorityA - priorityB;
    });

    // If load balancer is configured, use it to select optimal provider
    if (this.loadBalancer) {
      const selected = await this.loadBalancer.selectProvider(sortedProviders, this.stats);

      // If fallback is enabled, return selected provider first, then others
      // This allows fallback to try other providers if the selected one fails
      if (this.config.fallbackStrategy && this.config.fallbackStrategy !== 'none') {
        const others = sortedProviders.filter((p) => p !== selected);
        return [selected, ...others];
      }

      // No fallback - return only selected provider
      return [selected];
    }

    // No load balancing - return all providers sorted by priority (for fallback)
    return sortedProviders;
  }

  /**
   * Send a text request to an LLM provider
   * @param request - LLM request
   * @param providerName - Optional provider name
   * @returns LLM response
   * @throws Error if budget limit is exceeded
   */
  public async sendTextRequest(request: LLMRequest, providerName?: string): Promise<LLMResponse> {
    // Get providers to try (either single or all by priority)
    const providersToTry = providerName
      ? [providerName]
      : await this.getProvidersByPriority('text');

    if (providersToTry.length === 0) {
      throw new Error('No text providers available');
    }

    // Get fallback strategy from config
    const fallbackStrategy = this.config.fallbackStrategy ?? 'none';

    // Create provider functions for FallbackHandler
    const providerFunctions = providersToTry.map(
      (name): (() => Promise<LLMResponse>) =>
        async () => {
          const provider = this.textProviders.get(name);
          if (!provider) {
            throw new Error(`Provider ${name} not found`);
          }

          // Generate cache key
          const cacheKey = this.generateCacheKey(name, request);

          // Check cache
          const cachedResponse = await this.cacheManager.get<LLMResponse>(cacheKey);
          if (cachedResponse) {
            return cachedResponse;
          }

          // Check budget before making request
          if (!this.budgetManager.canAfford(0.001)) {
            throw new Error('Budget limit exceeded. Daily or monthly budget has been reached.');
          }

          // Create execution function
          const executeRequest = async (): Promise<LLMResponse> => {
            const startTime = Date.now();
            try {
              const response = await provider.sendMessage(request);
              const latency = Date.now() - startTime;

              // Calculate cost based on token usage
              const cost = this.calculateCost(
                response.usage?.inputTokens ?? 0,
                response.usage?.outputTokens ?? 0,
                name
              );

              this.recordSuccess(name, latency, cost);

              // Record cost in BudgetManager
              this.budgetManager.recordCost(name, 'text', cost);

              // Store in cache
              await this.cacheManager.set(cacheKey, response);

              return response;
            } catch (error) {
              const latency = Date.now() - startTime;
              this.recordFailure(name, latency);
              throw error;
            }
          };

          // Apply retry logic if enabled
          if (this.config.retry?.enabled) {
            return await this.fallbackHandler.executeWithRetry(
              executeRequest,
              this.config.retry.maxRetries ?? 3,
              this.config.retry.initialDelay ?? 100
            );
          }

          // Apply circuit breaker if enabled
          if (this.config.circuitBreaker?.enabled) {
            return await this.fallbackHandler.executeWithCircuitBreaker(name, executeRequest);
          }

          return await executeRequest();
        }
    );

    // Execute with fallback strategy
    return await this.fallbackHandler.executeWithFallback(providerFunctions, fallbackStrategy);
  }

  /**
   * Generate image(s) from a provider
   * @param request - Image generation request
   * @param providerName - Optional provider name
   * @returns Image generation response
   */
  public async generateImage(
    request: ImageGenRequest,
    providerName?: string
  ): Promise<ImageGenResponse> {
    const selectedProvider =
      providerName || (await this.selectProvider('image', { modality: 'image' }));
    const provider = this.imageProviders.get(selectedProvider);
    if (!provider) {
      throw new Error(`Provider ${selectedProvider} not found`);
    }

    const startTime = Date.now();
    try {
      const response = await provider.generateImage(request);
      const latency = Date.now() - startTime;
      this.recordSuccess(selectedProvider, latency, 0);
      return response;
    } catch (error) {
      const latency = Date.now() - startTime;
      this.recordFailure(selectedProvider, latency);
      throw error;
    }
  }

  /**
   * Generate video from a provider
   * @param request - Video generation request
   * @param providerName - Optional provider name
   * @returns Video generation response
   */
  public async generateVideo(
    request: VideoGenRequest,
    providerName?: string
  ): Promise<VideoGenResponse> {
    const selectedProvider =
      providerName || (await this.selectProvider('video', { modality: 'video' }));
    const provider = this.videoProviders.get(selectedProvider);
    if (!provider) {
      throw new Error(`Provider ${selectedProvider} not found`);
    }

    const startTime = Date.now();
    try {
      const response = await provider.generateVideo(request);
      const latency = Date.now() - startTime;
      this.recordSuccess(selectedProvider, latency, 0);
      return response;
    } catch (error) {
      const latency = Date.now() - startTime;
      this.recordFailure(selectedProvider, latency);
      throw error;
    }
  }

  /**
   * Synthesize speech from a TTS provider
   * @param request - TTS request
   * @param providerName - Optional provider name
   * @returns TTS response
   */
  public async synthesizeSpeech(request: TTSRequest, providerName?: string): Promise<TTSResponse> {
    const selectedProvider =
      providerName || (await this.selectProvider('audio', { modality: 'audio' }));
    const provider = this.audioProviders.get(selectedProvider);
    if (!provider) {
      throw new Error(`Provider ${selectedProvider} not found`);
    }

    const startTime = Date.now();
    try {
      const response = await provider.synthesizeSpeech(request);
      const latency = Date.now() - startTime;
      this.recordSuccess(selectedProvider, latency, 0);
      return response;
    } catch (error) {
      const latency = Date.now() - startTime;
      this.recordFailure(selectedProvider, latency);
      throw error;
    }
  }

  /**
   * Generate music from a provider
   * @param request - Music generation request
   * @param providerName - Optional provider name
   * @returns Music generation response
   */
  public async generateMusic(
    request: MusicGenRequest,
    providerName?: string
  ): Promise<MusicGenResponse> {
    const selectedProvider =
      providerName || (await this.selectProvider('music', { modality: 'music' }));
    const provider = this.musicProviders.get(selectedProvider);
    if (!provider) {
      throw new Error(`Provider ${selectedProvider} not found`);
    }

    const startTime = Date.now();
    try {
      const response = await provider.generateMusic(request);
      const latency = Date.now() - startTime;
      this.recordSuccess(selectedProvider, latency, 0);
      return response;
    } catch (error) {
      const latency = Date.now() - startTime;
      this.recordFailure(selectedProvider, latency);
      throw error;
    }
  }

  /**
   * Calculate cost based on token usage
   * Uses CapabilitiesRegistry for accurate pricing when available
   * Falls back to default pricing ($0.01/1000 tokens) if not available
   * @param inputTokens - Number of input tokens used
   * @param outputTokens - Number of output tokens used
   * @param providerName - Provider name for capability lookup
   * @returns Estimated cost in USD
   */
  private calculateCost(inputTokens: number, outputTokens: number, providerName: string): number {
    // Try to get pricing from CapabilitiesRegistry
    const capabilities = registry.get<ProviderCapabilities>('llm', providerName);

    if (
      capabilities &&
      'estimateCost' in capabilities &&
      typeof capabilities.estimateCost === 'function'
    ) {
      // Use capabilities pricing
      return (capabilities.estimateCost as (input: number, output: number) => number)(
        inputTokens,
        outputTokens
      );
    }

    // Fallback: Simple cost estimation $0.01 per 1000 tokens
    // This is a conservative fallback when registry is not populated
    const totalTokens = inputTokens + outputTokens;
    return (totalTokens / 1000) * 0.01;
  }

  /**
   * Get usage statistics
   * @returns Usage statistics
   */
  public getUsageStats(): UsageStats {
    const endTime = new Date();
    const providers: Record<string, ProviderStats> = {};

    for (const [name, stats] of this.stats) {
      providers[name] = { ...stats };
    }

    let totalRequests = 0;
    let successfulRequests = 0;
    let failedRequests = 0;
    let totalCost = 0;
    let totalLatency = 0;

    for (const stats of Object.values(providers)) {
      totalRequests += stats.totalRequests;
      successfulRequests += stats.successfulRequests;
      failedRequests += stats.failedRequests;
      totalCost += stats.totalCost;
      totalLatency += stats.averageLatency * stats.totalRequests;
    }

    const averageLatency = totalRequests > 0 ? totalLatency / totalRequests : 0;

    // Get budget information from BudgetManager
    const spending = this.budgetManager.getCurrentSpending();
    const limits = this.budgetManager.getLimits();
    const perProviderSpending = this.budgetManager.getSpendingByProvider();

    const dailyRemaining = limits.daily ? Math.max(0, limits.daily - spending.daily) : undefined;
    const monthlyRemaining = limits.monthly
      ? Math.max(0, limits.monthly - spending.monthly)
      : undefined;

    const usagePercentage =
      limits.daily || limits.monthly
        ? Math.max(
            limits.daily ? (spending.daily / limits.daily) * 100 : 0,
            limits.monthly ? (spending.monthly / limits.monthly) * 100 : 0
          )
        : undefined;

    // Get cache metrics from CacheManager
    const cacheMetrics = this.cacheManager.getMetrics();

    return {
      totalRequests,
      successfulRequests,
      failedRequests,
      totalCost,
      averageLatency,
      providers,
      modalities: this.getModalityStats(),
      startTime: this.startTime,
      endTime,
      budget: {
        totalSpending: spending.daily + spending.monthly, // Approximate
        dailySpending: spending.daily,
        monthlySpending: spending.monthly,
        dailyLimit: limits.daily,
        monthlyLimit: limits.monthly,
        remaining: dailyRemaining ?? monthlyRemaining,
        usagePercentage,
        perProviderSpending,
      },
      cache: cacheMetrics,
    };
  }

  /**
   * Get provider map for a given modality
   */
  private getProviderMap(modality: Modality): Map<string, unknown> {
    switch (modality) {
      case 'text':
        return this.textProviders;
      case 'image':
        return this.imageProviders;
      case 'video':
        return this.videoProviders;
      case 'audio':
        return this.audioProviders;
      case 'music':
        return this.musicProviders;
      default:
        throw new Error(`Unknown modality: ${modality}`);
    }
  }

  /**
   * Get priority map for a given modality
   */
  private getPriorityMap(modality: Modality): Map<string, number> {
    switch (modality) {
      case 'text':
        return this.textProviderPriorities;
      case 'image':
        return this.imageProviderPriorities;
      case 'video':
        return this.videoProviderPriorities;
      case 'audio':
        return this.audioProviderPriorities;
      case 'music':
        return this.musicProviderPriorities;
      default:
        throw new Error(`Unknown modality: ${modality}`);
    }
  }

  /**
   * Initialize provider statistics
   */
  private initializeProviderStats(name: string): void {
    this.stats.set(name, {
      name,
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      totalCost: 0,
      averageLatency: 0,
      minLatency: Number.MAX_SAFE_INTEGER,
      maxLatency: 0,
      concurrentRequests: 0,
      errorRate: 0,
      health: 'unknown',
    });
  }

  /**
   * Record successful request
   */
  private recordSuccess(providerName: string, latency: number, cost: number): void {
    const stats = this.stats.get(providerName);
    if (!stats) return;

    stats.totalRequests++;
    stats.successfulRequests++;
    stats.totalCost += cost;
    stats.averageLatency =
      (stats.averageLatency * (stats.totalRequests - 1) + latency) / stats.totalRequests;
    stats.minLatency = Math.min(stats.minLatency, latency);
    stats.maxLatency = Math.max(stats.maxLatency, latency);
    stats.lastRequest = new Date();
    stats.errorRate = stats.failedRequests / stats.totalRequests;
    stats.health =
      stats.errorRate < 0.1 ? 'healthy' : stats.errorRate < 0.3 ? 'degraded' : 'unhealthy';
  }

  /**
   * Record failed request
   */
  private recordFailure(providerName: string, latency: number): void {
    const stats = this.stats.get(providerName);
    if (!stats) return;

    stats.totalRequests++;
    stats.failedRequests++;
    stats.averageLatency =
      (stats.averageLatency * (stats.totalRequests - 1) + latency) / stats.totalRequests;
    stats.lastError = new Date();
    stats.errorRate = stats.failedRequests / stats.totalRequests;
    stats.health =
      stats.errorRate < 0.1 ? 'healthy' : stats.errorRate < 0.3 ? 'degraded' : 'unhealthy';
  }

  /**
   * Get modality statistics
   */
  private getModalityStats(): Record<Modality, ModalityStats> {
    return {
      text: this.getModalityStatsForType('text', this.textProviders),
      image: this.getModalityStatsForType('image', this.imageProviders),
      video: this.getModalityStatsForType('video', this.videoProviders),
      audio: this.getModalityStatsForType('audio', this.audioProviders),
      music: this.getModalityStatsForType('music', this.musicProviders),
    };
  }

  /**
   * Get modality statistics for a specific type
   */
  private getModalityStatsForType(
    modality: Modality,
    providerMap: Map<string, unknown>
  ): ModalityStats {
    let totalRequests = 0;
    let successfulRequests = 0;
    let failedRequests = 0;
    let totalCost = 0;
    let totalLatency = 0;
    const providerBreakdown: Record<string, number> = {};

    for (const [name] of providerMap) {
      const stats = this.stats.get(name);
      if (stats) {
        totalRequests += stats.totalRequests;
        successfulRequests += stats.successfulRequests;
        failedRequests += stats.failedRequests;
        totalCost += stats.totalCost;
        totalLatency += stats.averageLatency * stats.totalRequests;
        providerBreakdown[name] = stats.totalRequests;
      }
    }

    const averageLatency = totalRequests > 0 ? totalLatency / totalRequests : 0;

    return {
      modality,
      totalRequests,
      successfulRequests,
      failedRequests,
      totalCost,
      averageLatency,
      providerBreakdown,
    };
  }

  /**
   * Generate a cache key for a request
   * @param providerName - Provider name
   * @param request - Request object
   * @returns Cache key string
   */
  private generateCacheKey(providerName: string, request: LLMRequest): string {
    // Create a deterministic hash of the request
    const requestString = JSON.stringify({
      provider: providerName,
      messages: request.messages,
      stream: request.stream,
      language: request.language,
    });

    // Simple hash function (for production, use crypto.createHash)
    let hash = 0;
    for (let i = 0; i < requestString.length; i++) {
      const char = requestString.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }

    return `${providerName}:${Math.abs(hash).toString(36)}`;
  }

  /**
   * Invalidate cache entries for a specific provider
   * @param providerName - Provider name pattern (supports wildcards)
   */
  private async invalidateCache(providerName: string): Promise<void> {
    await this.cacheManager.invalidatePattern(`${providerName}:*`);
  }
}
