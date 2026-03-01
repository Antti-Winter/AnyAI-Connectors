/**
 * Soundverse AI Music Generation Provider
 * @packageDocumentation
 */

import type {
  IMusicGenProvider,
  MusicGenProviderConfig,
  MusicGenRequest,
  MusicGenResponse,
  MusicFormat,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Configuration for Soundverse AI provider
 */
export interface SoundverseProviderConfig extends MusicGenProviderConfig {
  apiKey: string;
  baseURL?: string;
  defaultFormat?: MusicFormat;
  licenseType?: 'royalty-free' | 'sample' | 'distribution' | 'sync' | 'full-ownership';
}

/**
 * Soundverse AI Music Generation Provider
 * Implements IMusicGenProvider for Soundverse AI API
 */
export class SoundverseProvider implements IMusicGenProvider {
  public readonly name = 'Soundverse AI';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly MusicFormat[] = ['mp3', 'wav', 'ogg'];
  public readonly supportsAsync = false; // Soundverse returns audio directly
  public readonly supportedGenres: readonly string[] = [
    'Pop',
    'Rock',
    'Hip-Hop',
    'Electronic',
    'Classical',
    'Jazz',
    'Country',
    'R&B',
    'Metal',
    'Folk',
    'Blues',
    'Reggae',
    'Funk',
    'Soul',
    'Disco',
    'House',
    'Techno',
    'Trance',
    'Ambient',
    'Indie',
    'Lo-Fi',
    'Orchestral',
  ];

  private config: SoundverseProviderConfig | null = null;
  private baseURL = 'https://api.soundverse.ai/v1/generate/text-to-music';

  /**
   * Configure the Soundverse provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: SoundverseProviderConfig): void {
    if (!this.validateConfig(config)) {
      throw new AIProviderError('API key is required', 'INVALID_CONFIG', undefined, this.name);
    }

    this.config = { ...config };
    if (config.baseURL) {
      this.baseURL = config.baseURL;
    }
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: MusicGenProviderConfig): boolean {
    const soundverseConfig = config as SoundverseProviderConfig;
    return typeof soundverseConfig.apiKey === 'string' && soundverseConfig.apiKey.length > 0;
  }

  /**
   * Generate music from a text prompt
   * @param request - Music generation request
   * @returns Promise with music generation response (includes audio data)
   * @throws AIProviderError on API errors
   */
  public async generateMusic(request: MusicGenRequest): Promise<MusicGenResponse> {
    if (!this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }

    try {
      const requestBody = this.buildGenerateRequest(request);

      const response = await fetch(this.baseURL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw this.handleError(response.status);
      }

      // Soundverse returns audio data directly
      const audioBuffer = await response.arrayBuffer();
      const audioData = Buffer.from(audioBuffer).toString('base64');

      return {
        audioData,
        format: request.format || this.config?.defaultFormat || 'mp3',
        duration: request.duration || 120,
        model: 'soundverse-v1',
      };
    } catch (error) {
      if (error instanceof AIProviderError) {
        throw error;
      }
      throw new AIProviderError(
        `Music generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'GENERATION_ERROR',
        undefined,
        this.name
      );
    }
  }

  /**
   * Check provider health
   * @returns Promise that resolves to true if provider is healthy
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.config) {
      return false;
    }

    try {
      // Simple test request to check API availability
      const response = await fetch(this.baseURL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: 'health check',
          duration: '0:05',
        }),
      });

      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Build request body for music generation
   * @param request - Music generation request
   * @returns Request body for Soundverse API
   */
  private buildGenerateRequest(request: MusicGenRequest): Record<string, unknown> {
    let prompt = request.prompt;

    // Include genre and mood in prompt if provided
    if (request.genre) {
      prompt = `${request.genre} ${prompt}`;
    }
    if (request.mood) {
      prompt = `${prompt} with ${request.mood} mood`;
    }

    const body: Record<string, unknown> = {
      prompt,
      license_type: this.config?.licenseType || 'royalty-free',
    };

    // Add duration if provided (convert seconds to MM:SS format)
    if (request.duration !== undefined) {
      const minutes = Math.floor(request.duration / 60);
      const seconds = request.duration % 60;
      body['duration'] = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }

    // Add tempo (BPM) if provided
    if (request.tempo !== undefined) {
      body['bpm'] = request.tempo;
    }

    return body;
  }

  /**
   * Handle API errors
   * @param statusCode - HTTP status code
   * @returns AIProviderError
   */
  private handleError(statusCode: number): AIProviderError {
    switch (statusCode) {
      case 400:
        return new AIProviderError(
          'Invalid parameters',
          'INVALID_PARAMETERS',
          statusCode,
          this.name
        );
      case 401:
        return new AIProviderError(
          'Unauthorized access - invalid API key',
          'UNAUTHORIZED',
          statusCode,
          this.name
        );
      case 403:
        return new AIProviderError(
          'Forbidden - insufficient permissions',
          'FORBIDDEN',
          statusCode,
          this.name
        );
      case 429:
        return new AIProviderError(
          'Rate limit exceeded',
          'RATE_LIMIT_EXCEEDED',
          statusCode,
          this.name
        );
      case 500:
        return new AIProviderError('Server error', 'SERVER_ERROR', statusCode, this.name);
      case 503:
        return new AIProviderError(
          'Service unavailable',
          'SERVICE_UNAVAILABLE',
          statusCode,
          this.name
        );
      default:
        return new AIProviderError(`HTTP error ${statusCode}`, 'API_ERROR', statusCode, this.name);
    }
  }
}
