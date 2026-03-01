/**
 * Base Provider Capabilities
 * @packageDocumentation
 */

import { readFileSync } from 'fs';
import { join } from 'path';
import type { ProviderCapabilities } from './CapabilitiesRegistry.js';

/**
 * Capabilities manifest
 */
export interface CapabilitiesManifest {
  provider: {
    name: string;
    version: string;
    apiVersion: string;
  };
  modalities: string[];
  languageCount?: number;
  supportedLanguages: string[];
  metadata: {
    lastManualUpdate: string;
    autoUpdateEnabled: boolean;
    homepage?: string;
    documentation?: string;
    apiDocs?: string;
  };
  authentication?: Record<string, unknown>;
  rateLimits?: Record<string, unknown>;
}

/**
 * Model information in capabilities
 */
export interface CapabilitiesModelInfo {
  id: string;
  name: string;
  description: string;
  contextWindow?: number;
  maxOutputTokens?: number;
  maxDuration?: number;
  supportedModalities?: string[];
  capabilities?: Record<string, unknown>;
  pricing?: {
    currency: string;
    inputTokenPrice?: number;
    outputTokenPrice?: number;
    perGeneration?: number;
    unit: string;
  };
  trainingDataCutoff?: string;
  releaseDate?: string;
  eloScore?: number;
}

/**
 * Models data
 */
export interface ModelsData {
  lastUpdated: string;
  source: string;
  models: CapabilitiesModelInfo[];
}

/**
 * Pricing data
 */
export interface PricingData {
  currency: string;
  unit: string;
  models: Record<
    string,
    {
      input: number;
      output: number;
      cachedInput?: number;
      description?: string;
    }
  >;
  features?: Record<string, unknown>;
  notes?: string[];
}

/**
 * Features data
 */
export interface FeaturesData {
  [featureName: string]: {
    supported: boolean;
    description: string;
    [key: string]: unknown;
  };
}

/**
 * I18n translations
 */
export interface I18nTranslations {
  [key: string]: string | I18nTranslations;
}

/**
 * Abstract base class for provider capabilities
 */
export abstract class BaseProviderCapabilities implements ProviderCapabilities {
  public readonly providerName: string;
  public readonly providerVersion: string;

  protected manifest: CapabilitiesManifest;
  protected models: ModelsData;
  protected pricing: PricingData;
  protected features: FeaturesData;
  protected i18n: Map<string, I18nTranslations>;

  /**
   * Create a new BaseProviderCapabilities
   * @param capabilitiesPath - Path to capabilities directory
   * @param supportedLanguages - Supported languages (default: ['en'])
   */
  constructor(
    protected readonly capabilitiesPath: string,
    protected readonly supportedLanguages: string[] = ['en']
  ) {
    // Load JSON files
    this.manifest = this.loadJSON<CapabilitiesManifest>('manifest.json');
    this.models = this.loadJSON<ModelsData>('models.json');
    this.pricing = this.loadJSON<PricingData>('pricing.json');
    this.features = this.loadJSON<FeaturesData>('features.json');

    // Load i18n files
    this.i18n = new Map();
    for (const lang of supportedLanguages) {
      const translations = this.loadJSON<I18nTranslations>(`i18n/${lang}.json`);
      this.i18n.set(lang, translations);
    }

    // Set provider name and version from manifest
    this.providerName = this.manifest.provider.name;
    this.providerVersion = this.manifest.provider.version;
  }

  /**
   * Load JSON file from capabilities directory
   * @param filename - Filename (e.g., "manifest.json")
   * @returns Parsed JSON data
   */
  protected loadJSON<T>(filename: string): T {
    const filePath = join(this.capabilitiesPath, filename);
    const content = readFileSync(filePath, 'utf-8');
    return JSON.parse(content) as T;
  }

  /**
   * Resolve i18n key with dot notation
   * @param key - Key (e.g., "models.claude-3-5-sonnet.name")
   * @param language - Language code (default: 'en')
   * @returns Translated value or key itself if not found
   */
  public resolveI18nKey(key: string, language: string = 'en'): string {
    // Try requested language first
    let translations = this.i18n.get(language);

    // Fallback to 'en' if requested language not found
    if (!translations && language !== 'en') {
      translations = this.i18n.get('en');
    }

    // Fallback to first available language
    if (!translations && this.i18n.size > 0) {
      translations = Array.from(this.i18n.values())[0];
    }

    if (!translations) {
      return key;
    }

    const parts = key.split('.');
    let current: unknown = translations;

    for (const part of parts) {
      if (typeof current === 'object' && current !== null && part in current) {
        current = (current as Record<string, unknown>)[part];
      } else {
        return key;
      }
    }

    return typeof current === 'string' ? current : key;
  }

  /**
   * Get manifest data
   * @returns Capabilities manifest
   */
  public getManifest(): CapabilitiesManifest {
    return this.manifest;
  }

  /**
   * Get models data
   * @returns Models data
   */
  public getModels(): ModelsData {
    return this.models;
  }

  /**
   * Get pricing data
   * @returns Pricing data
   */
  public getPricing(): PricingData {
    return this.pricing;
  }

  /**
   * Get features data
   * @returns Features data
   */
  public getFeatures(): FeaturesData {
    return this.features;
  }

  /**
   * Get supported languages
   * @returns Array of language codes
   */
  public getSupportedLanguages(): string[] {
    return this.supportedLanguages;
  }

  /**
   * Check if feature is supported
   * @param featureName - Feature name
   * @returns true if supported
   */
  public hasFeature(featureName: string): boolean {
    const feature = this.features[featureName];
    return feature?.supported === true;
  }

  /**
   * Get model by ID
   * @param modelId - Model ID
   * @returns Model info or undefined
   */
  public getModel(modelId: string): CapabilitiesModelInfo | undefined {
    return this.models.models.find((m) => m.id === modelId);
  }
}
