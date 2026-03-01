/**
 * Suno AI Music Generation Provider
 * @packageDocumentation
 */

import type {
  IMusicGenProvider,
  MusicGenProviderConfig,
  MusicGenRequest,
  MusicGenResponse,
  MusicJobStatus,
  MusicFormat,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * Configuration for Suno AI provider
 */
export interface SunoProviderConfig extends MusicGenProviderConfig {
  apiKey: string;
  baseURL?: string;
  model?: string;
  callbackUrl?: string;
  defaultFormat?: MusicFormat;
}

/**
 * Suno AI Music Generation Provider
 * Implements IMusicGenProvider for Suno AI API
 */
export class SunoProvider implements IMusicGenProvider {
  public readonly name = 'Suno AI';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly MusicFormat[] = ['mp3', 'wav', 'ogg'];
  public readonly supportsAsync = true;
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
  ];

  private config: SunoProviderConfig | null = null;
  private baseURL = 'https://api.sunoapi.org';

  /**
   * Configure the Suno provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: SunoProviderConfig): void {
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
    const sunoConfig = config as SunoProviderConfig;
    return typeof sunoConfig.apiKey === 'string' && sunoConfig.apiKey.length > 0;
  }

  /**
   * Generate music from a text prompt
   * @param request - Music generation request
   * @returns Promise with music generation response (includes taskId for async polling)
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

      const response = await fetch(`${this.baseURL}/api/v1/generate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const data = (await response.json()) as {
        code: number;
        msg: string;
        data: { taskId: string };
      };

      if (!response.ok || data.code !== 200) {
        throw this.handleError(data as Record<string, unknown>, response.status);
      }

      return {
        taskId: data.data.taskId,
        format: request.format || this.config?.defaultFormat || 'mp3',
        duration: request.duration || 240,
        model: this.config.model || 'chirp-v5',
        status: 'pending',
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
   * Get status of music generation task
   * @param taskId - Task ID from generateMusic()
   * @returns Promise with task status
   * @throws AIProviderError on API errors
   */
  public async getMusicStatus(taskId: string): Promise<MusicJobStatus> {
    if (!this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }

    try {
      const response = await fetch(`${this.baseURL}/api/v1/generate/record-info?taskId=${taskId}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
        },
      });

      const data = (await response.json()) as {
        code: number;
        msg: string;
        data: Record<string, unknown>;
      };

      if (!response.ok || data.code !== 200) {
        throw this.handleError(data as Record<string, unknown>, response.status);
      }

      return this.convertTaskStatus(data.data);
    } catch (error) {
      if (error instanceof AIProviderError) {
        throw error;
      }
      throw new AIProviderError(
        `Failed to get task status: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'STATUS_ERROR',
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
      const response = await fetch(`${this.baseURL}/api/v1/generate/credit`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
        },
      });

      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Build request body for music generation
   * @param request - Music generation request
   * @returns Request body for Suno API
   */
  private buildGenerateRequest(request: MusicGenRequest): Record<string, unknown> {
    const body: Record<string, unknown> = {
      customMode: request.customMode ?? true,
      instrumental: request.instrumental ?? false,
      model: this.config?.model || 'chirp-v5',
    };

    // Add callback URL if configured
    if (this.config?.callbackUrl) {
      body['callBackUrl'] = this.config.callbackUrl;
    }

    // Use lyrics if provided, otherwise use prompt
    if (request.lyrics) {
      body['prompt'] = request.lyrics;
    } else {
      body['prompt'] = request.prompt;
    }

    // Add title if provided
    if (request.title) {
      body['title'] = request.title;
    }

    // Build style parameter from genre and mood
    if (request.genre || request.mood) {
      const styleParts: string[] = [];
      if (request.genre) styleParts.push(request.genre);
      if (request.mood) styleParts.push(request.mood);
      body['style'] = styleParts.join(', ');
    }

    // Add vocal gender (convert 'male'/'female' to 'm'/'f')
    if (request.vocalGender) {
      body['vocalGender'] = request.vocalGender === 'male' ? 'm' : 'f';
    }

    // Add style weight if provided
    if (request.styleWeight !== undefined) {
      body['styleWeight'] = request.styleWeight;
    }

    // Add seed for reproducible generation
    if (request.seed !== undefined) {
      body['seed'] = request.seed;
    }

    // Add tempo (BPM) if provided
    if (request.tempo !== undefined) {
      body['tempo'] = request.tempo;
    }

    // Add musical key if provided
    if (request.key) {
      body['key'] = request.key;
    }

    // Add duration if provided
    if (request.duration !== undefined) {
      body['duration'] = request.duration;
    }

    return body;
  }

  /**
   * Convert Suno API task status to MusicJobStatus
   * @param data - Task data from Suno API
   * @returns MusicJobStatus
   */
  private convertTaskStatus(data: Record<string, unknown>): MusicJobStatus {
    const status = this.mapStatus(data['status'] as string);

    return {
      taskId: data['taskId'] as string,
      status,
      audioUrl: data['audioUrl'] as string | undefined,
      videoUrl: data['videoUrl'] as string | undefined,
      imageUrl: data['imageUrl'] as string | undefined,
      title: data['title'] as string | undefined,
      lyrics: data['lyrics'] as string | undefined,
      duration: data['duration'] as number | undefined,
      error: data['error'] as string | undefined,
      progress: data['progress'] as number | undefined,
      createdAt: data['createdAt'] as string | undefined,
      completedAt: data['completedAt'] as string | undefined,
    };
  }

  /**
   * Map Suno API status to standard status
   * @param status - Suno API status
   * @returns Standard status
   */
  private mapStatus(status: string): 'pending' | 'processing' | 'completed' | 'failed' {
    switch (status) {
      case 'pending':
      case 'queued':
        return 'pending';
      case 'processing':
      case 'generating':
        return 'processing';
      case 'completed':
      case 'success':
        return 'completed';
      case 'failed':
      case 'error':
        return 'failed';
      default:
        return 'pending';
    }
  }

  /**
   * Handle API errors
   * @param data - Error data from API
   * @param statusCode - HTTP status code
   * @returns AIProviderError
   */
  private handleError(data: Record<string, unknown>, statusCode: number): AIProviderError {
    const message = (data['msg'] as string) || 'Unknown error';
    const code = data['code'] as number;

    switch (code) {
      case 400:
        return new AIProviderError(
          'Invalid parameters',
          'INVALID_PARAMETERS',
          statusCode,
          this.name
        );
      case 401:
        return new AIProviderError('Unauthorized access', 'UNAUTHORIZED', statusCode, this.name);
      case 404:
        return new AIProviderError('Task not found', 'NOT_FOUND', statusCode, this.name);
      case 413:
        return new AIProviderError(
          'Theme or prompt too long',
          'PROMPT_TOO_LONG',
          statusCode,
          this.name
        );
      case 429:
        return new AIProviderError(
          'Insufficient credits',
          'INSUFFICIENT_CREDITS',
          statusCode,
          this.name
        );
      case 430:
        return new AIProviderError(
          'Rate limit exceeded',
          'RATE_LIMIT_EXCEEDED',
          statusCode,
          this.name
        );
      case 455:
        return new AIProviderError('System maintenance', 'MAINTENANCE', statusCode, this.name);
      case 500:
        return new AIProviderError('Server error', 'SERVER_ERROR', statusCode, this.name);
      default:
        return new AIProviderError(message, 'API_ERROR', statusCode, this.name);
    }
  }
}
