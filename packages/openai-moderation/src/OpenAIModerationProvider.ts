/**
 * OpenAI Moderation Provider
 * @packageDocumentation
 */

import type {
  IContentModerationProvider,
  ModerationProviderConfig,
  ModerationResult,
  ModerationCategory,
} from '@anyai/core';

/**
 * OpenAI Moderation API response structure
 */
interface OpenAIModerationResponse {
  id: string;
  model: string;
  results: Array<{
    flagged: boolean;
    categories: Record<string, boolean>;
    category_scores: Record<string, number>;
  }>;
}

/**
 * OpenAI Moderation Provider
 * Provides multimodal content moderation using GPT-4o
 */
export class OpenAIModerationProvider implements IContentModerationProvider {
  public readonly name = 'OpenAI Moderation';
  public readonly version = '1.0.0';
  public readonly supportedCategories: readonly ModerationCategory[] = [
    'hate',
    'hate/threatening',
    'harassment',
    'harassment/threatening',
    'self-harm',
    'self-harm/intent',
    'self-harm/instructions',
    'sexual',
    'sexual/minors',
    'violence',
    'violence/graphic',
    'illicit',
    'illicit/violent',
  ];

  private config?: ModerationProviderConfig;
  private baseURL = 'https://api.openai.com/v1';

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
      model: config.model || 'omni-moderation-latest',
      baseURL,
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
   * @param text - Text to moderate
   * @returns Moderation result with categories and scores
   * @throws Error if provider is not configured or API request fails
   */
  public async moderateText(text: string): Promise<ModerationResult> {
    if (!this.config) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    return this.callModerationAPI({ input: text });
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

    return this.callModerationAPI({
      input: [
        {
          type: 'image_url',
          image_url: {
            url: imageUrl,
          },
        },
      ],
    });
  }

  /**
   * Check if the provider is healthy and configured
   * @returns True if provider is configured
   */
  public async healthCheck(): Promise<boolean> {
    return !!this.config;
  }

  /**
   * Call OpenAI Moderation API
   * @param body - Request body
   * @returns Moderation result
   * @throws Error if API request fails
   */
  private async callModerationAPI(body: {
    input: string | Array<{ type: string; image_url: { url: string } }>;
  }): Promise<ModerationResult> {
    if (!this.config) {
      throw new Error('Provider not configured');
    }

    const url = `${this.baseURL}/moderations`;

    const requestBody = {
      ...body,
      model: this.config.model,
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = (await response.json()) as {
          error?: { message?: string };
        };
        throw new Error(
          `OpenAI API error (${response.status}): ${errorData.error?.message || 'Unknown error'}`
        );
      }

      const data = (await response.json()) as OpenAIModerationResponse;

      return this.transformResponse(data);
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Unknown error occurred during moderation');
    }
  }

  /**
   * Transform OpenAI response to ModerationResult
   * @param response - OpenAI API response
   * @returns Transformed moderation result
   */
  private transformResponse(response: OpenAIModerationResponse): ModerationResult {
    const result = response.results[0];
    if (!result) {
      throw new Error('Invalid response from OpenAI API: no results');
    }

    // Convert snake_case to kebab-case for category keys
    const categories: Record<ModerationCategory, boolean> = {} as Record<
      ModerationCategory,
      boolean
    >;
    const categoryScores: Record<ModerationCategory, number> = {} as Record<
      ModerationCategory,
      number
    >;

    for (const category of this.supportedCategories) {
      categories[category] = result.categories[category] ?? false;
      categoryScores[category] = result.category_scores[category] ?? 0;
    }

    // Apply threshold if configured
    const threshold = this.config?.threshold;
    let flagged = result.flagged;

    if (threshold !== undefined) {
      // Override flagged based on threshold
      const maxScore = Math.max(...Object.values(categoryScores));
      flagged = maxScore >= threshold;

      // Also update category flags based on threshold
      for (const category of this.supportedCategories) {
        if (categoryScores[category] < threshold) {
          categories[category] = false;
        }
      }
    }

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
