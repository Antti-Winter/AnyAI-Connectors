/**
 * Capabilities Registry System
 * @packageDocumentation
 */

/**
 * Provider type enumeration
 */
export type ProviderType =
  | 'llm'
  | 'imagegen'
  | 'videogen'
  | 'tts'
  | 'stt'
  | 'musicgen'
  | 'translation'
  | 'vision'
  | 'embedding'
  | 'moderation'
  | 'documentintelligence'
  | 'semanticsearch'
  | 'codegen';

/**
 * Base interface for provider capabilities
 */
export interface ProviderCapabilities {
  /**
   * Provider name (e.g., "Anthropic Claude")
   */
  providerName: string;

  /**
   * Provider version
   */
  providerVersion: string;
}

/**
 * Global singleton registry for provider capabilities
 */
export class CapabilitiesRegistry {
  private registry: Map<ProviderType, Map<string, ProviderCapabilities>>;

  /**
   * Create a new CapabilitiesRegistry
   */
  constructor() {
    this.registry = new Map();
  }

  /**
   * Register provider capabilities
   * @param type - Provider type
   * @param capabilities - Capabilities instance
   * @throws Error if provider is already registered
   */
  public register<T extends ProviderCapabilities>(type: ProviderType, capabilities: T): void {
    if (!this.registry.has(type)) {
      this.registry.set(type, new Map());
    }

    const typeRegistry = this.registry.get(type)!;

    if (typeRegistry.has(capabilities.providerName)) {
      throw new Error(
        `Provider "${capabilities.providerName}" is already registered for type "${type}"`
      );
    }

    typeRegistry.set(capabilities.providerName, capabilities);
  }

  /**
   * Get capabilities by provider name
   * @param type - Provider type
   * @param providerName - Provider name (e.g., "Anthropic Claude")
   * @returns Capabilities or undefined
   */
  public get<T extends ProviderCapabilities>(
    type: ProviderType,
    providerName: string
  ): T | undefined {
    const typeRegistry = this.registry.get(type);
    if (!typeRegistry) {
      return undefined;
    }

    return typeRegistry.get(providerName) as T | undefined;
  }

  /**
   * Check if provider is registered
   * @param type - Provider type
   * @param providerName - Provider name
   * @returns true if registered
   */
  public has(type: ProviderType, providerName: string): boolean {
    const typeRegistry = this.registry.get(type);
    if (!typeRegistry) {
      return false;
    }

    return typeRegistry.has(providerName);
  }

  /**
   * List all providers of a specific type
   * @param type - Provider type
   * @returns Array of capabilities
   */
  public list<T extends ProviderCapabilities>(type: ProviderType): T[] {
    const typeRegistry = this.registry.get(type);
    if (!typeRegistry) {
      return [];
    }

    return Array.from(typeRegistry.values()) as T[];
  }

  /**
   * List all registered providers
   * @returns Object mapping provider types to capabilities arrays
   */
  public listAll(): Record<string, ProviderCapabilities[]> {
    const result: Record<string, ProviderCapabilities[]> = {};

    for (const [type, typeRegistry] of this.registry.entries()) {
      result[type] = Array.from(typeRegistry.values());
    }

    return result;
  }

  /**
   * Unregister a provider
   * @param type - Provider type
   * @param providerName - Provider name
   */
  public unregister(type: ProviderType, providerName: string): void {
    const typeRegistry = this.registry.get(type);
    if (typeRegistry) {
      typeRegistry.delete(providerName);
    }
  }

  /**
   * Clear all providers of a specific type
   * @param type - Provider type
   */
  public clear(type: ProviderType): void {
    this.registry.delete(type);
  }

  /**
   * Clear all registered providers
   */
  public clearAll(): void {
    this.registry.clear();
  }

  /**
   * Find providers by predicate function
   * @param type - Provider type
   * @param predicate - Test function
   * @returns Array of matching capabilities
   */
  public findByCapability<T extends ProviderCapabilities>(
    type: ProviderType,
    predicate: (capabilities: T) => boolean
  ): T[] {
    const typeRegistry = this.registry.get(type);
    if (!typeRegistry) {
      return [];
    }

    const results: T[] = [];
    for (const caps of typeRegistry.values()) {
      if (predicate(caps as T)) {
        results.push(caps as T);
      }
    }

    return results;
  }
}

/**
 * Global singleton instance
 */
export const registry = new CapabilitiesRegistry();
