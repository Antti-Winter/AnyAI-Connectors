/**
 * Udio AI Music Generation Provider
 * @packageDocumentation
 */

import type {
  IMusicGenProvider,
  MusicGenRequest,
  MusicGenResponse,
  MusicGenProviderConfig,
  MusicFormat,
  MusicJobStatus,
} from '@anyai/core';

/**
 * Udio API response for error
 */
interface UdioErrorResponse {
  msg?: string;
}

/**
 * Udio API response for generation
 */
interface UdioGenerateResponse {
  code: number;
  msg?: string;
  data: {
    workId: string;
  };
}

/**
 * Udio API response for status
 */
interface UdioStatusResponse {
  code: number;
  msg?: string;
  data: {
    status: string;
    audioUrl?: string;
    duration?: number;
    error?: string;
  };
}

/**
 * Udio AI provider for music generation
 * Uses third-party UdioAPI.pro service for API access
 */
export class UdioProvider implements IMusicGenProvider {
  public readonly name = 'Udio AI';
  public readonly version = '1.0.0';
  public readonly supportedFormats: readonly MusicFormat[] = ['mp3', 'wav', 'ogg'];
  public readonly supportsAsync = true;

  public readonly supportedGenres: readonly string[] = [
    'Pop',
    'Rock',
    'Hip Hop',
    'Electronic',
    'Jazz',
    'Classical',
    'Country',
    'R&B',
    'Metal',
    'Folk',
    'Blues',
    'Reggae',
    'Latin',
    'Indie',
    'Alternative',
    'Punk',
    'Soul',
    'Funk',
    'Dance',
    'Ambient',
  ];

  private config?: MusicGenProviderConfig;
  private baseURL = 'https://udioapi.pro';

  /**
   * Configure the provider with API credentials
   * @param config - Configuration object
   * @throws Error if apiKey is missing or empty
   */
  public configure(config: MusicGenProviderConfig): void {
    if (!config.apiKey || config.apiKey.trim() === '') {
      throw new Error('API key is required');
    }

    const baseURL = config.baseURL || this.baseURL;

    this.config = {
      ...config,
      model: config.model || 'udio-v1.5',
      baseURL,
    };

    this.baseURL = baseURL;
  }

  /**
   * Validate configuration without applying it
   * @param config - Configuration to validate
   * @returns true if configuration is valid
   */
  public validateConfig(config: MusicGenProviderConfig): boolean {
    return !!config.apiKey && config.apiKey.trim() !== '';
  }

  /**
   * Generate music from a prompt
   * @param request - Music generation request
   * @returns Music generation response with task ID
   * @throws Error if provider is not configured or API request fails
   */
  public async generateMusic(request: MusicGenRequest): Promise<MusicGenResponse> {
    if (!this.config) {
      throw new Error('Provider not configured');
    }

    const body = {
      prompt: request.prompt,
      ...(request.genre && { genre: request.genre }),
      ...(request.lyrics && { lyrics: request.lyrics }),
      ...(request.duration && { duration: request.duration }),
      model: this.config.model,
    };

    const response = await fetch(`${this.baseURL}/api/v2/generate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorData = (await response
        .json()
        .catch(() => ({ msg: 'Unknown error' }))) as UdioErrorResponse;
      throw new Error(`Udio API error: ${errorData.msg || response.statusText}`);
    }

    const data = (await response.json()) as UdioGenerateResponse;

    if (data.code !== 200) {
      throw new Error(`Udio API error: ${data.msg || 'Request failed'}`);
    }

    return {
      taskId: data.data.workId,
      status: 'pending',
      format: (request.format || 'mp3') as MusicFormat,
      duration: request.duration || 180,
      model: this.config.model || 'udio-v1.5',
    };
  }

  /**
   * Get the status of a music generation task
   * @param taskId - Task ID from generateMusic response
   * @returns Current status of the generation task
   * @throws Error if provider is not configured or API request fails
   */
  public async getMusicStatus(taskId: string): Promise<MusicJobStatus> {
    if (!this.config) {
      throw new Error('Provider not configured');
    }

    const response = await fetch(`${this.baseURL}/api/v2/feed?workId=${taskId}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
      },
    });

    if (!response.ok) {
      const errorData = (await response
        .json()
        .catch(() => ({ msg: 'Unknown error' }))) as UdioErrorResponse;
      throw new Error(`Udio API error: ${errorData.msg || response.statusText}`);
    }

    const data = (await response.json()) as UdioStatusResponse;

    if (data.code !== 200) {
      throw new Error(`Udio API error: ${data.msg || 'Request failed'}`);
    }

    const result = data.data;

    // Map Udio status to our status types
    let status: 'pending' | 'processing' | 'completed' | 'failed';
    if (result.status === 'completed') {
      status = 'completed';
    } else if (result.status === 'failed') {
      status = 'failed';
    } else if (result.status === 'processing') {
      status = 'processing';
    } else {
      status = 'pending';
    }

    return {
      taskId,
      status,
      ...(result.audioUrl && { audioUrl: result.audioUrl }),
      ...(result.duration && { duration: result.duration }),
      ...(result.error && { error: result.error }),
    };
  }

  /**
   * Check if the provider is properly configured
   * @returns true if provider is configured and healthy
   */
  public async healthCheck(): Promise<boolean> {
    return !!this.config;
  }
}
