/**
 * AWS Bedrock Embeddings Provider
 * Implements IEmbeddingsProvider for AWS Bedrock Titan embedding models
 * Uses direct fetch() calls with AWS Signature V4 authentication
 * @packageDocumentation
 */

import { createHmac, createHash } from 'crypto';
import {
  AIProviderError,
  type IEmbeddingsProvider,
  type EmbeddingsProviderConfig,
  type EmbeddingsRequest,
  type EmbeddingsResponse,
  type EmbeddingModelInfo,
} from '@anyai/core';

/**
 * Bedrock Titan embedding response type
 */
interface BedrockTitanEmbeddingResponse {
  embedding: number[];
  inputTextTokenCount: number;
}

/**
 * Bedrock API error response type
 */
interface BedrockApiErrorResponse {
  message: string;
}

/**
 * AWS credentials for signing requests
 */
interface AWSCredentials {
  accessKeyId: string;
  secretAccessKey: string;
}

/**
 * Configuration for Bedrock Embeddings provider
 */
export interface BedrockEmbeddingsConfig extends EmbeddingsProviderConfig {
  /**
   * AWS region (default: us-east-1)
   */
  region?: string;

  /**
   * AWS credentials
   */
  credentials?: {
    accessKeyId?: string;
    secretAccessKey?: string;
  };
}

/**
 * AWS Bedrock Embeddings Provider implementation
 * Supports Amazon Titan Embed Text V2 and V1
 */
export class BedrockEmbeddingsProvider implements IEmbeddingsProvider {
  /** Provider display name */
  public readonly name = 'Bedrock Embeddings';

  /** Provider version */
  public readonly version = '1.0.0';

  /** Maximum number of texts per batch request (Bedrock does not support batch natively) */
  public readonly maxBatchSize = 1;

  /** Maximum input length in tokens per text */
  public readonly maxInputTokens = 8192;

  /** Supported embedding dimensions */
  public readonly supportedDimensions: readonly number[] = [256, 512, 1024, 1536] as const;

  /** Internal configuration */
  private config: BedrockEmbeddingsConfig | null = null;

  /**
   * Configure the Bedrock Embeddings provider
   * @param config - Provider configuration with AWS credentials
   * @throws AIProviderError if credentials are missing
   */
  public configure(config: EmbeddingsProviderConfig): void {
    const bedrockConfig = config as BedrockEmbeddingsConfig;
    if (
      !bedrockConfig.credentials ||
      !bedrockConfig.credentials.accessKeyId ||
      !bedrockConfig.credentials.secretAccessKey
    ) {
      throw new AIProviderError(
        'AWS credentials (accessKeyId and secretAccessKey) are required',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }
    this.config = { ...bedrockConfig };
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if configuration is valid
   */
  public validateConfig(config: EmbeddingsProviderConfig): boolean {
    const bedrockConfig = config as BedrockEmbeddingsConfig;
    return (
      typeof bedrockConfig.credentials?.accessKeyId === 'string' &&
      bedrockConfig.credentials.accessKeyId.length > 0 &&
      typeof bedrockConfig.credentials?.secretAccessKey === 'string' &&
      bedrockConfig.credentials.secretAccessKey.length > 0
    );
  }

  /**
   * Create embeddings for one or more texts
   * For batch texts, makes parallel requests since Bedrock does not support batch natively
   * @param request - Embeddings request with input text(s)
   * @returns Embeddings response with vectors and usage
   * @throws AIProviderError if provider is not configured or API call fails
   */
  public async createEmbeddings(request: EmbeddingsRequest): Promise<EmbeddingsResponse> {
    this.ensureConfigured();

    const model = request.model || this.config!.model || 'amazon.titan-embed-text-v2:0';
    const texts = Array.isArray(request.input) ? request.input : [request.input];

    const results = await Promise.all(
      texts.map(
        (
          text: string,
          index: number
        ): Promise<{ index: number; embedding: number[]; tokenCount: number }> => {
          return this.invokeSingleEmbedding(model, text, index, request.dimensions);
        }
      )
    );

    let totalTokens = 0;
    const embeddings = results.map(function (result) {
      totalTokens += result.tokenCount;
      return {
        index: result.index,
        embedding: result.embedding,
        dimensions: result.embedding.length,
      };
    });

    return {
      embeddings: embeddings,
      model: model,
      usage: {
        totalTokens: totalTokens,
      },
    };
  }

  /**
   * Invoke a single embedding request to Bedrock
   * @param model - Model identifier
   * @param text - Text to embed
   * @param index - Index of the text in the batch
   * @param dimensions - Optional output dimensions
   * @returns Object with embedding, index, and token count
   */
  private async invokeSingleEmbedding(
    model: string,
    text: string,
    index: number,
    dimensions?: number
  ): Promise<{ embedding: number[]; index: number; tokenCount: number }> {
    const region = this.config!.region || 'us-east-1';
    const host = 'bedrock-runtime.' + region + '.amazonaws.com';
    const path = '/model/' + encodeURIComponent(model) + '/invoke';
    const url = 'https://' + host + path;

    const body: Record<string, string | number> = {
      inputText: text,
    };

    if (dimensions !== undefined) {
      body['dimensions'] = dimensions;
    }

    const bodyString = JSON.stringify(body);

    const credentials: AWSCredentials = {
      accessKeyId: this.config!.credentials!.accessKeyId!,
      secretAccessKey: this.config!.credentials!.secretAccessKey!,
    };

    const headers = this.signRequest(
      'POST',
      path,
      host,
      bodyString,
      region,
      'bedrock',
      credentials
    );

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: bodyString,
        signal: AbortSignal.timeout(this.config!.timeout || 30000),
      });

      if (!response.ok) {
        const errorBody = (await response.json()) as BedrockApiErrorResponse;
        throw new AIProviderError(
          errorBody.message || 'Bedrock API error: ' + response.status,
          'API_ERROR',
          response.status,
          this.name
        );
      }

      const data = (await response.json()) as BedrockTitanEmbeddingResponse;

      return {
        embedding: data.embedding,
        index: index,
        tokenCount: data.inputTextTokenCount,
      };
    } catch (error) {
      if (error instanceof AIProviderError) {
        throw error;
      }
      const err = error as Error;
      throw new AIProviderError(
        'Network error: ' + err.message,
        'NETWORK_ERROR',
        undefined,
        this.name
      );
    }
  }

  /**
   * Sign an AWS API request using Signature Version 4
   * @param method - HTTP method
   * @param path - Request path
   * @param host - Request host
   * @param body - Request body string
   * @param region - AWS region
   * @param service - AWS service name
   * @param credentials - AWS credentials
   * @returns Headers object with Authorization and other required headers
   */
  private signRequest(
    method: string,
    path: string,
    host: string,
    body: string,
    region: string,
    service: string,
    credentials: AWSCredentials
  ): Record<string, string> {
    const now = new Date();
    const dateStamp = now
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z/, '');
    const dateOnly = dateStamp.substring(0, 8);

    const payloadHash = this.sha256(body);

    const canonicalHeaders =
      'content-type:application/json\n' +
      'host:' +
      host +
      '\n' +
      'x-amz-content-sha256:' +
      payloadHash +
      '\n' +
      'x-amz-date:' +
      dateStamp +
      '\n';

    const signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date';

    const canonicalRequest =
      method +
      '\n' +
      path +
      '\n' +
      '\n' +
      canonicalHeaders +
      '\n' +
      signedHeaders +
      '\n' +
      payloadHash;

    const credentialScope = dateOnly + '/' + region + '/' + service + '/aws4_request';

    const stringToSign =
      'AWS4-HMAC-SHA256\n' +
      dateStamp +
      '\n' +
      credentialScope +
      '\n' +
      this.sha256(canonicalRequest);

    const signingKey = this.getSigningKey(credentials.secretAccessKey, dateOnly, region, service);

    const signature = this.hmacHex(signingKey, stringToSign);

    const authorizationHeader =
      'AWS4-HMAC-SHA256 Credential=' +
      credentials.accessKeyId +
      '/' +
      credentialScope +
      ', SignedHeaders=' +
      signedHeaders +
      ', Signature=' +
      signature;

    return {
      'Content-Type': 'application/json',
      Host: host,
      'X-Amz-Date': dateStamp,
      'X-Amz-Content-Sha256': payloadHash,
      Authorization: authorizationHeader,
    };
  }

  /**
   * Generate the AWS4 signing key using HMAC chain
   * @param secretKey - AWS secret access key
   * @param dateStamp - Date in YYYYMMDD format
   * @param region - AWS region
   * @param service - AWS service name
   * @returns Signing key as Buffer
   */
  private getSigningKey(
    secretKey: string,
    dateStamp: string,
    region: string,
    service: string
  ): Buffer {
    const kDate = this.hmac('AWS4' + secretKey, dateStamp);
    const kRegion = this.hmac(kDate, region);
    const kService = this.hmac(kRegion, service);
    const kSigning = this.hmac(kService, 'aws4_request');
    return kSigning;
  }

  /**
   * Compute HMAC-SHA256
   * @param key - Key (string or Buffer)
   * @param data - Data to sign
   * @returns HMAC digest as Buffer
   */
  private hmac(key: string | Buffer, data: string): Buffer {
    return createHmac('sha256', key).update(data).digest();
  }

  /**
   * Compute HMAC-SHA256 and return as hex string
   * @param key - Key as Buffer
   * @param data - Data to sign
   * @returns HMAC digest as hex string
   */
  private hmacHex(key: Buffer, data: string): string {
    return createHmac('sha256', key).update(data).digest('hex');
  }

  /**
   * Compute SHA-256 hash
   * @param data - Data to hash
   * @returns SHA-256 hash as hex string
   */
  private sha256(data: string): string {
    return createHash('sha256').update(data).digest('hex');
  }

  /**
   * List available embedding models
   * @returns Array of embedding model information
   */
  public async listModels(): Promise<EmbeddingModelInfo[]> {
    return [
      {
        id: 'amazon.titan-embed-text-v2:0',
        name: 'Amazon Titan Embed Text V2',
        description:
          'Latest Amazon Titan embedding model with 1024 dimensions and dimension reduction',
        dimensions: 1024,
        maxInputTokens: 8192,
        supportsDimensionReduction: true,
      },
      {
        id: 'amazon.titan-embed-text-v1',
        name: 'Amazon Titan Embed Text V1',
        description: 'Amazon Titan embedding model with 1536 dimensions',
        dimensions: 1536,
        maxInputTokens: 8192,
        supportsDimensionReduction: false,
      },
    ];
  }

  /**
   * Calculate cosine similarity between two embedding vectors
   * @param a - First embedding vector
   * @param b - Second embedding vector
   * @returns Cosine similarity score between -1 and 1
   * @throws AIProviderError if vectors have different dimensions
   */
  public cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new AIProviderError(
        'Vectors must have the same dimensions. Got ' + a.length + ' and ' + b.length,
        'INVALID_INPUT',
        undefined,
        this.name
      );
    }

    let dotProduct = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i]! * b[i]!;
      magnitudeA += a[i]! * a[i]!;
      magnitudeB += b[i]! * b[i]!;
    }

    magnitudeA = Math.sqrt(magnitudeA);
    magnitudeB = Math.sqrt(magnitudeB);

    if (magnitudeA === 0 || magnitudeB === 0) {
      return 0;
    }

    return dotProduct / (magnitudeA * magnitudeB);
  }

  /**
   * Check provider health by making a small API call
   * @returns true if provider is healthy and accessible
   */
  public async healthCheck(): Promise<boolean> {
    try {
      if (!this.config) {
        return false;
      }
      await this.createEmbeddings({ input: 'health check' });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Ensure the provider has been configured
   * @throws AIProviderError if not configured
   */
  private ensureConfigured(): void {
    if (!this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }
  }
}
