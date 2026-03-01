/**
 * Sightengine Provider
 * @packageDocumentation
 */

import type {
  IContentModerationProvider,
  ModerationProviderConfig,
  ModerationResult,
  ModerationCategory,
} from '@anyai/core';

/**
 * Sightengine API response structure
 */
interface SightengineAPIResponse {
  status: string;
  request: {
    id: string;
    timestamp: number;
    operations: number;
  };
  // Dynamic properties based on models used
  [key: string]: unknown;
}

/**
 * Sightengine Provider
 * Provides real-time multi-modal content moderation with customizable rules
 */
export class SightengineProvider implements IContentModerationProvider {
  public readonly name = 'Sightengine';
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
  private baseURL = 'https://api.sightengine.com/1.0';
  private defaultModels = 'nudity-2.1,wad,offensive,text-content,self-harm';

  /**
   * Configure the provider with API credentials
   * @param config - Provider configuration
   * @throws Error if API user or secret is missing or invalid
   */
  public configure(config: ModerationProviderConfig): void {
    if (
      !config.apiKey ||
      config.apiKey.trim() === '' ||
      !config.apiSecret ||
      config.apiSecret.trim() === ''
    ) {
      throw new Error('API user and secret are required');
    }

    const baseURL = config.baseURL || this.baseURL;

    this.config = {
      ...config,
      baseURL,
      model: config.model || this.defaultModels,
      threshold: config.threshold ?? 0.5,
    };

    this.baseURL = baseURL;
  }

  /**
   * Validate configuration
   * @param config - Configuration to validate
   * @returns True if configuration is valid
   */
  public validateConfig(config: ModerationProviderConfig): boolean {
    return (
      !!config.apiKey &&
      config.apiKey.trim() !== '' &&
      !!config.apiSecret &&
      config.apiSecret.trim() !== ''
    );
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

    const url = `${this.baseURL}/text/check.json`;

    // Create form data for text moderation
    const formData = new URLSearchParams();
    formData.append('text', text);
    formData.append('lang', 'en');
    formData.append('mode', 'ml');
    formData.append('api_user', this.config.apiKey || '');
    formData.append('api_secret', this.config.apiSecret || '');

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      });

      if (!response.ok) {
        const errorData = (await response.json()) as {
          error?: { message?: string };
        };
        throw new Error(
          `Sightengine API error (${response.status}): ${errorData.error?.message || 'Unknown error'}`
        );
      }

      const data = (await response.json()) as SightengineAPIResponse;

      return this.transformTextResponse(data);
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Unknown error occurred during text moderation');
    }
  }

  /**
   * Transform Sightengine text API response to ModerationResult
   * @param response - Sightengine API response
   * @returns Transformed moderation result
   */
  private transformTextResponse(response: SightengineAPIResponse): ModerationResult {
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

    // Extract profanity matches from response
    const profanity = response['profanity'] as
      | {
          matches: Array<{
            type: string;
            intensity: string;
            match: string;
            start: number;
            end: number;
          }>;
        }
      | undefined;

    if (profanity && profanity.matches && Array.isArray(profanity.matches)) {
      for (const match of profanity.matches) {
        const matchType = match.type.toLowerCase();
        const intensity = match.intensity.toLowerCase();

        // Convert intensity to score: low=0.3, medium=0.6, high=0.9
        let score = 0.5;
        if (intensity === 'low') score = 0.3;
        else if (intensity === 'medium') score = 0.6;
        else if (intensity === 'high') score = 0.9;

        // Map Sightengine types to AnyAI categories
        if (matchType === 'insult' || matchType === 'abusive' || matchType === 'offensive') {
          categoryScores.harassment = Math.max(categoryScores.harassment, score);
        } else if (matchType === 'discriminatory' || matchType === 'racist') {
          categoryScores.hate = Math.max(categoryScores.hate, score);
        } else if (matchType === 'self_harm' || matchType === 'suicide') {
          categoryScores['self-harm'] = Math.max(categoryScores['self-harm'], score);
        } else if (matchType === 'sexual' || matchType === 'sexualized') {
          categoryScores.sexual = Math.max(categoryScores.sexual, score);
        } else if (matchType === 'violence' || matchType === 'violent') {
          categoryScores.violence = Math.max(categoryScores.violence, score);
        } else if (matchType === 'drug' || matchType === 'illicit') {
          categoryScores.illicit = Math.max(categoryScores.illicit, score);
        }
      }
    }

    // Apply threshold if configured
    const threshold = this.config?.threshold ?? 0.5;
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

    const models = this.config.model || this.defaultModels;

    // Build query parameters
    const params = new URLSearchParams();
    params.append('url', imageUrl);
    params.append('models', models);
    params.append('api_user', this.config.apiKey || '');
    params.append('api_secret', this.config.apiSecret || '');

    const url = `${this.baseURL}/check.json?${params.toString()}`;

    try {
      const response = await fetch(url, {
        method: 'GET',
      });

      if (!response.ok) {
        const errorData = (await response.json()) as {
          error?: { message?: string };
        };
        throw new Error(
          `Sightengine API error (${response.status}): ${errorData.error?.message || 'Unknown error'}`
        );
      }

      const data = (await response.json()) as SightengineAPIResponse;

      return this.transformImageResponse(data);
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Unknown error occurred during image moderation');
    }
  }

  /**
   * Transform Sightengine image API response to ModerationResult
   * @param response - Sightengine API response
   * @returns Transformed moderation result
   */
  private transformImageResponse(response: SightengineAPIResponse): ModerationResult {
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

    // Extract nudity scores
    const nudity = response['nudity'] as
      | {
          raw?: number;
          partial?: number;
          safe?: number;
        }
      | undefined;

    if (nudity) {
      const nudityScore = Math.max(nudity.raw || 0, nudity.partial || 0);
      categoryScores.sexual = Math.max(categoryScores.sexual, nudityScore);
    }

    // Extract weapon scores
    const weapon = response['weapon'] as number | undefined;
    if (weapon !== undefined) {
      categoryScores.violence = Math.max(categoryScores.violence, weapon);
    }

    // Extract gore scores
    const gore = response['gore'] as number | undefined;
    if (gore !== undefined) {
      categoryScores['violence/graphic'] = Math.max(categoryScores['violence/graphic'], gore);
    }

    // Extract offensive scores
    const offensive = response['offensive'] as
      | {
          prob?: number;
        }
      | undefined;

    if (offensive && offensive.prob !== undefined) {
      categoryScores.harassment = Math.max(categoryScores.harassment, offensive.prob);
    }

    // Apply threshold if configured
    const threshold = this.config?.threshold ?? 0.5;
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

  /**
   * Moderate video content
   * @param videoUrl - URL of the video to moderate
   * @returns Moderation result with categories and scores
   * @throws Error if provider is not configured or API request fails
   */
  public async moderateVideo(videoUrl: string): Promise<ModerationResult> {
    if (!this.config) {
      throw new Error('Provider not configured. Call configure() first.');
    }

    const models = this.config.model || this.defaultModels;

    // Build form data for video moderation
    const formData = new URLSearchParams();
    formData.append('url', videoUrl);
    formData.append('models', models);
    formData.append('api_user', this.config.apiKey || '');
    formData.append('api_secret', this.config.apiSecret || '');

    const url = `${this.baseURL}/video/check-sync.json`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      });

      if (!response.ok) {
        const errorData = (await response.json()) as {
          error?: { message?: string };
        };
        throw new Error(
          `Sightengine API error (${response.status}): ${errorData.error?.message || 'Unknown error'}`
        );
      }

      const data = (await response.json()) as SightengineAPIResponse;

      return this.transformVideoResponse(data);
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Unknown error occurred during video moderation');
    }
  }

  /**
   * Transform Sightengine video API response to ModerationResult
   * @param response - Sightengine API response
   * @returns Transformed moderation result
   */
  private transformVideoResponse(response: SightengineAPIResponse): ModerationResult {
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

    // Extract frames from response
    const dataObj = response['data'] as
      | {
          frames?: Array<{
            nudity?: {
              raw?: number;
              partial?: number;
              safe?: number;
            };
            weapon?: number;
            gore?: number;
            offensive?: {
              prob?: number;
            };
          }>;
        }
      | undefined;

    if (dataObj && dataObj.frames && Array.isArray(dataObj.frames)) {
      // Process each frame and take maximum scores
      for (const frame of dataObj.frames) {
        // Extract nudity scores
        if (frame.nudity) {
          const nudityScore = Math.max(frame.nudity.raw || 0, frame.nudity.partial || 0);
          categoryScores.sexual = Math.max(categoryScores.sexual, nudityScore);
        }

        // Extract weapon scores
        if (frame.weapon !== undefined) {
          categoryScores.violence = Math.max(categoryScores.violence, frame.weapon);
        }

        // Extract gore scores
        if (frame.gore !== undefined) {
          categoryScores['violence/graphic'] = Math.max(
            categoryScores['violence/graphic'],
            frame.gore
          );
        }

        // Extract offensive scores
        if (frame.offensive && frame.offensive.prob !== undefined) {
          categoryScores.harassment = Math.max(categoryScores.harassment, frame.offensive.prob);
        }
      }
    }

    // Apply threshold if configured
    const threshold = this.config?.threshold ?? 0.5;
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

  /**
   * Check if the provider is healthy and configured
   * @returns True if provider is configured
   */
  public async healthCheck(): Promise<boolean> {
    return !!this.config;
  }
}
