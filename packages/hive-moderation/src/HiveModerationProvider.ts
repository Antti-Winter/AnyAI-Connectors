/**
 * Hive Moderation Provider
 * @packageDocumentation
 */

import type {
  IContentModerationProvider,
  ModerationProviderConfig,
  ModerationResult,
  ModerationCategory,
} from '@anyai/core';

/**
 * Hive API response structure
 */
interface HiveAPIResponse {
  status: Array<{
    response: {
      output: Array<{
        time: number;
        classes: Array<{
          class: string;
          score: number;
        }>;
      }>;
    };
  }>;
}

/**
 * Hive Moderation Provider
 * Provides visual content moderation with <200ms response time
 */
export class HiveModerationProvider implements IContentModerationProvider {
  public readonly name = 'Hive Moderation';
  public readonly version = '1.0.0';
  public readonly supportedCategories: readonly ModerationCategory[] = [
    'sexual',
    'sexual/minors',
    'violence',
    'violence/graphic',
    'hate',
    'harassment',
    'self-harm',
    'illicit',
  ];

  private config?: ModerationProviderConfig;
  private baseURL = 'https://api.thehive.ai/api/v2/task/sync';

  /**
   * Configure the provider with API credentials
   * @param config - Provider configuration
   * @throws Error if API key is missing or invalid
   */
  public configure(config: ModerationProviderConfig): void {
    if (!config.apiKey || config.apiKey.trim() === '') {
      throw new Error('API key is required');
    }

    const baseURL = config.baseURL || this.baseURL;

    this.config = {
      ...config,
      baseURL,
      threshold: config.threshold ?? 0.9,
    };

    this.baseURL = baseURL;
  }

  /**
   * Validate configuration
   * @param config - Configuration to validate
   * @returns True if configuration is valid
   */
  public validateConfig(config: ModerationProviderConfig): boolean {
    return !!config.apiKey && config.apiKey.trim() !== '';
  }

  /**
   * Moderate text content
   * @param _text - Text to moderate (not supported by Hive)
   * @throws Error indicating text moderation is not supported
   */
  public async moderateText(_text: string): Promise<ModerationResult> {
    throw new Error('Text moderation is not supported by Hive. Use moderateImage() instead.');
  }

  /**
   * Moderate image content
   * @param imageUrl - URL of the image to moderate
   * @returns Moderation result with categories and scores
   * @throws Error if provider is not configured or API request fails
   */
  public async moderateImage(imageUrl: string): Promise<ModerationResult> {
    if (!this.config) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    return this.callHiveAPI(imageUrl);
  }

  /**
   * Check if the provider is healthy and configured
   * @returns True if provider is configured
   */
  public async healthCheck(): Promise<boolean> {
    return !!this.config;
  }

  /**
   * Call Hive Moderation API
   * @param imageUrl - Image URL to moderate
   * @returns Moderation result
   * @throws Error if API request fails
   */
  private async callHiveAPI(imageUrl: string): Promise<ModerationResult> {
    if (!this.config) {
      throw new Error('Provider not configured');
    }

    try {
      const response = await fetch(this.baseURL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          url: imageUrl,
        }),
      });

      if (!response.ok) {
        const errorData = (await response.json()) as {
          error?: { message?: string };
        };
        throw new Error(
          `Hive API error (${response.status}): ${errorData.error?.message || 'Unknown error'}`
        );
      }

      const data = (await response.json()) as HiveAPIResponse;

      return this.transformResponse(data);
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Unknown error occurred during moderation');
    }
  }

  /**
   * Transform Hive API response to ModerationResult
   * @param response - Hive API response
   * @returns Transformed moderation result
   */
  private transformResponse(response: HiveAPIResponse): ModerationResult {
    const status = response.status[0];
    if (!status || !status.response || !status.response.output || !status.response.output[0]) {
      throw new Error('Invalid response from Hive API: no results');
    }

    const output = status.response.output[0];
    const classes = output.classes;

    // Initialize category scores with all supported categories
    const categoryScores: Record<ModerationCategory, number> = {
      sexual: 0,
      'sexual/minors': 0,
      violence: 0,
      'violence/graphic': 0,
      hate: 0,
      harassment: 0,
      'self-harm': 0,
      illicit: 0,
      'hate/threatening': 0,
      'harassment/threatening': 0,
      'self-harm/intent': 0,
      'self-harm/instructions': 0,
      'illicit/violent': 0,
    };

    // Map Hive classes to AnyAI categories
    // Only process "yes_*" classes, ignore "no_*" classes
    for (const item of classes) {
      const className = item.class.toLowerCase();
      const score = item.score;

      // Skip "no_*" classes
      if (className.startsWith('no_')) {
        continue;
      }

      // Sexual content
      if (className.includes('yes_sexual') || className.includes('yes_nsfw')) {
        categoryScores.sexual = Math.max(categoryScores.sexual, score);
      }

      // Child safety
      if (className.includes('yes_child') && className.includes('sexual')) {
        categoryScores['sexual/minors'] = Math.max(categoryScores['sexual/minors'], score);
      }

      // Violence (includes violence_gore)
      if (className.includes('yes_violence') || className.includes('yes_weapon')) {
        categoryScores.violence = Math.max(categoryScores.violence, score);
      }

      // Graphic violence (gore and blood)
      if (className.includes('gore') || className.includes('yes_blood')) {
        categoryScores['violence/graphic'] = Math.max(categoryScores['violence/graphic'], score);
      }

      // Hate symbols
      if (className.includes('yes_hate')) {
        categoryScores.hate = Math.max(categoryScores.hate, score);
      }

      // Harassment/bullying
      if (className.includes('yes_bully') || className.includes('yes_harass')) {
        categoryScores.harassment = Math.max(categoryScores.harassment, score);
      }

      // Self-harm
      if (className.includes('yes_self_harm') || className.includes('yes_hanging')) {
        categoryScores['self-harm'] = Math.max(categoryScores['self-harm'], score);
      }

      // Illicit (drugs, smoking)
      if (
        className.includes('yes_drug') ||
        className.includes('yes_smoking') ||
        className.includes('yes_pill')
      ) {
        categoryScores.illicit = Math.max(categoryScores.illicit, score);
      }
    }

    // Apply threshold if configured
    const threshold = this.config?.threshold ?? 0.9;
    const categories: Record<ModerationCategory, boolean> = {} as Record<
      ModerationCategory,
      boolean
    >;

    for (const category of this.supportedCategories) {
      categories[category] = categoryScores[category] >= threshold;
    }

    // Determine if content is flagged
    const flagged = Object.values(categories).some((flag) => flag);

    // Calculate overall score as the maximum category score
    const overallScore = Math.max(...Object.values(categoryScores));

    return {
      flagged,
      categories,
      categoryScores,
      overallScore,
    };
  }
}
