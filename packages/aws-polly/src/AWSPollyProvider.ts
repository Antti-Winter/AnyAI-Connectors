/**
 * @file AWSPollyProvider.ts
 * @description AWS Polly Text-to-Speech Provider implementation
 * Neural text-to-speech with SSML support and 100+ voices
 */

import {
  PollyClient,
  SynthesizeSpeechCommand,
  DescribeVoicesCommand,
  PutLexiconCommand,
  GetLexiconCommand,
  ListLexiconsCommand,
  DeleteLexiconCommand,
  StartSpeechSynthesisTaskCommand,
  GetSpeechSynthesisTaskCommand,
  ListSpeechSynthesisTasksCommand,
  type SynthesizeSpeechCommandInput,
  type DescribeVoicesCommandInput,
  type PutLexiconCommandInput,
  type GetLexiconCommandInput,
  type DeleteLexiconCommandInput,
  type StartSpeechSynthesisTaskCommandInput,
  type GetSpeechSynthesisTaskCommandInput,
  type Voice,
  type SynthesizeSpeechCommandOutput,
  Engine,
  OutputFormat,
  SpeechMarkType,
  TextType,
  VoiceId,
  LanguageCode,
} from '@aws-sdk/client-polly';
import type { Readable } from 'stream';
import type {
  ITTSProvider,
  TTSProviderConfig,
  TTSRequest,
  TTSResponse,
  VoiceInfo,
  SupportedLanguage,
  AudioFormat,
} from '@anyai/core';
import { AIProviderError } from '@anyai/core';

/**
 * AWS credentials configuration
 */
export interface AWSCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
}

/**
 * AWS Polly provider configuration
 */
export interface AWSPollyProviderConfig extends TTSProviderConfig {
  /**
   * AWS region (e.g., 'us-east-1', 'eu-west-1', 'ap-southeast-1')
   * @required
   */
  region: string;

  /**
   * AWS credentials (optional if using default AWS credential provider chain)
   */
  credentials?: AWSCredentials;

  /**
   * Default voice (optional)
   * @example 'Joanna', 'Matthew', 'Suvi'
   */
  defaultVoice?: string;

  /**
   * Default language (optional)
   */
  defaultLanguage?: SupportedLanguage;

  /**
   * Default engine (optional, defaults to 'neural')
   * @default 'neural'
   */
  defaultEngine?: 'neural' | 'standard' | 'long-form' | 'generative';
}

/**
 * AWS Polly Text-to-Speech Provider
 * Implements ITTSProvider for AWS Polly API
 *
 * Features:
 * - Neural, Standard, Long-form, and Generative voices
 * - SSML (Speech Synthesis Markup Language) support
 * - 100+ voices in 40+ languages
 * - Speech marks for word-level timing
 * - Multiple audio formats and sample rates
 *
 * Note: AWS Polly does not support real-time streaming or voice cloning
 */
export class AWSPollyProvider implements ITTSProvider {
  public readonly name = 'AWS Polly';
  public readonly version = '1.0.0';
  public readonly supportsStreaming = false; // AWS Polly does not support real-time streaming
  public readonly supportsVoiceCloning = false; // AWS Polly does not support public voice cloning
  public readonly supportedLanguages: readonly SupportedLanguage[] = [
    'en',
    'fi',
    'sv',
    'de',
    'fr',
    'es',
    'it',
    'pt',
    'nl',
    'pl',
    'ru',
    'ja',
    'ko',
    'zh',
    'ar',
    'auto',
  ] as const;

  public readonly supportedVoices: readonly string[] = [
    // English (US)
    'Joanna',
    'Matthew',
    'Ivy',
    'Justin',
    'Kendra',
    'Kimberly',
    'Salli',
    'Joey',
    'Kevin',
    'Ruth',
    'Stephen',
    // English (UK)
    'Amy',
    'Emma',
    'Brian',
    'Arthur',
    // English (Australian)
    'Nicole',
    'Russell',
    'Olivia',
    // English (Indian)
    'Aditi',
    'Raveena',
    // Finnish
    'Suvi',
    // Swedish
    'Astrid',
    'Elin',
    // German
    'Hans',
    'Marlene',
    'Vicki',
    'Daniel',
    // French
    'Celine',
    'Lea',
    'Mathieu',
    'Remi',
    // Spanish (European)
    'Conchita',
    'Enrique',
    'Lucia',
    'Sergio',
    // Spanish (Mexican)
    'Mia',
    'Andres',
    // Italian
    'Carla',
    'Giorgio',
    'Bianca',
    'Adriano',
    // Portuguese (Brazilian)
    'Vitoria',
    'Ricardo',
    'Camila',
    'Thiago',
    // Dutch
    'Lotte',
    'Ruben',
    'Laura',
    // Polish
    'Jacek',
    'Jan',
    'Ewa',
    'Maja',
    'Ola',
    // Russian
    'Tatyana',
    'Maxim',
    // Japanese
    'Mizuki',
    'Takumi',
    'Kazuha',
    'Tomoko',
    // Korean
    'Seoyeon',
    // Chinese (Mandarin)
    'Zhiyu',
  ] as const;

  private client: PollyClient | null = null;
  private config: AWSPollyProviderConfig | null = null;
  private readonly defaultVoice = 'Joanna';
  private readonly defaultEngine = Engine.NEURAL;

  /**
   * Configure the AWS Polly provider
   * @param config - Provider configuration
   * @throws AIProviderError if configuration is invalid
   */
  public configure(config: TTSProviderConfig): void {
    const pollyConfig = config as AWSPollyProviderConfig;

    if (!this.validateConfig(pollyConfig)) {
      throw new AIProviderError(
        'Invalid configuration for AWS Polly provider. Region is required.',
        'INVALID_CONFIG',
        undefined,
        this.name
      );
    }

    this.config = { ...pollyConfig };

    // Create AWS Polly client
    const clientConfig: {
      region: string;
      credentials?: AWSCredentials;
    } = {
      region: pollyConfig.region,
    };

    if (pollyConfig.credentials) {
      clientConfig.credentials = pollyConfig.credentials;
    }

    this.client = new PollyClient(clientConfig);
  }

  /**
   * Validate provider configuration
   * @param config - Configuration to validate
   * @returns true if valid
   */
  public validateConfig(config: TTSProviderConfig): boolean {
    const pollyConfig = config as AWSPollyProviderConfig;

    // Region is required
    if (!pollyConfig.region || pollyConfig.region.length === 0) {
      return false;
    }

    // If credentials are provided, validate them
    if (pollyConfig.credentials) {
      const creds = pollyConfig.credentials;
      if (!creds.accessKeyId || !creds.secretAccessKey) {
        return false;
      }
      if (creds.accessKeyId.length === 0 || creds.secretAccessKey.length === 0) {
        return false;
      }
    }

    return true;
  }

  /**
   * Synthesize speech from text
   * @param request - TTS request (supports SSML)
   * @returns TTS response with audio data
   * @throws AIProviderError on API errors
   */
  public async synthesizeSpeech(request: TTSRequest): Promise<TTSResponse> {
    if (!this.client || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }

    // Validate text input
    if (!request.text || request.text.trim().length === 0) {
      throw new AIProviderError(
        'Text input is required and cannot be empty.',
        'INVALID_INPUT',
        undefined,
        this.name
      );
    }

    try {
      const voice = request.voice || this.config.defaultVoice || this.defaultVoice;
      const engine =
        this.config.defaultEngine === 'neural'
          ? Engine.NEURAL
          : this.config.defaultEngine === 'standard'
            ? Engine.STANDARD
            : this.config.defaultEngine === 'long-form'
              ? Engine.LONG_FORM
              : this.config.defaultEngine === 'generative'
                ? Engine.GENERATIVE
                : this.defaultEngine;

      // Determine text type (SSML or plain text)
      const isSSML = request.text.trim().startsWith('<speak>');
      const textType = isSSML ? TextType.SSML : TextType.TEXT;

      // Map format
      const format = this.mapAudioFormat(request.format || 'mp3');

      // Build command input
      const commandInput: SynthesizeSpeechCommandInput = {
        Text: request.text,
        TextType: textType,
        VoiceId: voice as VoiceId,
        Engine: engine as Engine,
        OutputFormat: format as OutputFormat,
        SampleRate: request.sampleRate?.toString(),
      };

      // Add lexicon names if specified
      if (request.lexiconNames && request.lexiconNames.length > 0) {
        commandInput.LexiconNames = request.lexiconNames;
      }

      // Add prosody controls via SSML if specified
      if (request.speed || request.pitch || request.volume) {
        commandInput.Text = this.wrapWithProsody(request.text, request);
        commandInput.TextType = TextType.SSML;
      }

      // Add speaking style via SSML if specified (for neural voices)
      if (
        request.speakingStyle &&
        (request.speakingStyle === 'news' || request.speakingStyle === 'conversational')
      ) {
        commandInput.Text = this.wrapWithSpeakingStyle(
          commandInput.Text || request.text,
          request.speakingStyle
        );
        commandInput.TextType = TextType.SSML;
      }

      // Synthesize speech
      const command = new SynthesizeSpeechCommand(commandInput);
      const response: SynthesizeSpeechCommandOutput = await this.client.send(command);

      if (!response.AudioStream) {
        throw new AIProviderError(
          'No audio stream returned from AWS Polly',
          'API_ERROR',
          undefined,
          this.name
        );
      }

      // Convert AudioStream to Buffer
      const audioData = await this.streamToBuffer(response.AudioStream!);

      // Get timepoints if requested
      let timepoints;
      if (request.enableTimePointing) {
        timepoints = await this.getSpeechMarks(commandInput, voice, engine, format);
      }

      // Calculate duration (rough estimate based on text length and speed)
      const duration = this.estimateDuration(request.text, request.speed || 1.0);

      // Map language
      const language = this.mapLanguage(request.language || 'en');

      return {
        audioData: audioData.toString('base64'),
        format: this.mapOutputFormat(format),
        duration,
        sampleRate: request.sampleRate || this.getDefaultSampleRate(format),
        voice,
        language,
        timepoints,
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * List available voices
   * @param language - Optional language filter
   * @returns Array of voice information
   * @throws AIProviderError on API errors
   */
  public async listVoices(language?: SupportedLanguage): Promise<VoiceInfo[]> {
    if (!this.client || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }

    try {
      const commandInput: DescribeVoicesCommandInput = {};

      // Filter by language if specified
      if (language && language !== 'auto') {
        commandInput.LanguageCode = this.mapLanguageToPolly(language) as LanguageCode;
      }

      const command = new DescribeVoicesCommand(commandInput);
      const response = await this.client.send(command);

      if (!response.Voices) {
        return [];
      }

      return response.Voices.map((voice: Voice) => this.convertVoiceInfo(voice));
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Health check
   * @returns true if provider is healthy
   */
  public async healthCheck(): Promise<boolean> {
    if (!this.client || !this.config) {
      return false;
    }

    try {
      // Simple test by listing voices
      const command = new DescribeVoicesCommand({});
      await this.client.send(command);
      return true;
    } catch {
      return false;
    }
  }

  // Private helper methods

  /**
   * Convert AWS AudioStream to Buffer
   * AWS SDK can return various stream types
   */
  private async streamToBuffer(
    stream: Readable | ReadableStream | Uint8Array | Blob | unknown
  ): Promise<Buffer> {
    if (stream instanceof Uint8Array) {
      return Buffer.from(stream);
    }

    if (stream instanceof Blob) {
      const arrayBuffer = await stream.arrayBuffer();
      return Buffer.from(arrayBuffer);
    }

    // Check if it's a Node.js Readable stream
    if (stream && typeof stream === 'object' && 'on' in stream) {
      const chunks: Buffer[] = [];
      return new Promise((resolve, reject) => {
        (stream as Readable).on('data', (chunk: Buffer) => chunks.push(chunk));
        (stream as Readable).on('error', reject);
        (stream as Readable).on('end', () => resolve(Buffer.concat(chunks)));
      });
    }

    // Check if it's a Web ReadableStream
    if (stream && typeof stream === 'object' && 'getReader' in stream) {
      const reader = (stream as ReadableStream).getReader();
      const chunks: Uint8Array[] = [];
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value as Uint8Array);
      }
      return Buffer.concat(chunks);
    }

    throw new Error('Unsupported stream type');
  }

  /**
   * Get speech marks for word-level timing
   */
  private async getSpeechMarks(
    commandInput: SynthesizeSpeechCommandInput,
    voice: string,
    engine: string,
    _format: string
  ): Promise<Array<{ markName: string; timeSeconds: number }>> {
    const marksInput: SynthesizeSpeechCommandInput = {
      ...commandInput,
      VoiceId: voice as VoiceId,
      Engine: engine as Engine,
      OutputFormat: OutputFormat.JSON,
      SpeechMarkTypes: [SpeechMarkType.WORD],
    };

    const command = new SynthesizeSpeechCommand(marksInput);
    const response = await this.client!.send(command);

    if (!response.AudioStream) {
      return [];
    }

    const marksData = await this.streamToBuffer(response.AudioStream!);
    const marksText = marksData.toString('utf-8');

    // Parse JSON lines
    const marks = marksText
      .split('\n')
      .filter((line) => line.trim().length > 0)
      .map((line) => JSON.parse(line))
      .map((mark) => ({
        markName: mark.value || '',
        timeSeconds: mark.time / 1000, // Convert ms to seconds
      }));

    return marks;
  }

  /**
   * Wrap text with SSML prosody tags
   */
  private wrapWithProsody(text: string, request: TTSRequest): string {
    // If already SSML, extract content
    let content = text;
    if (text.trim().startsWith('<speak>')) {
      content = text.replace(/<speak>|<\/speak>/g, '').trim();
    }

    const prosodyAttrs: string[] = [];

    if (request.speed) {
      const rate = `${Math.round(request.speed * 100)}%`;
      prosodyAttrs.push(`rate="${rate}"`);
    }

    if (request.pitch) {
      const pitchValue =
        request.pitch > 1
          ? `+${Math.round((request.pitch - 1) * 100)}%`
          : `${Math.round((request.pitch - 1) * 100)}%`;
      prosodyAttrs.push(`pitch="${pitchValue}"`);
    }

    if (request.volume) {
      const volumeValue =
        request.volume > 1
          ? `+${Math.round((request.volume - 1) * 100)}dB`
          : `${Math.round((request.volume - 1) * 100)}dB`;
      prosodyAttrs.push(`volume="${volumeValue}"`);
    }

    if (prosodyAttrs.length > 0) {
      return `<speak><prosody ${prosodyAttrs.join(' ')}>${content}</prosody></speak>`;
    }

    return `<speak>${content}</speak>`;
  }

  /**
   * Map audio format to AWS Polly format
   */
  private mapAudioFormat(format: AudioFormat | string): string {
    switch (format) {
      case 'mp3':
        return OutputFormat.MP3;
      case 'ogg':
        return OutputFormat.OGG_VORBIS;
      case 'wav':
      case 'pcm':
        return OutputFormat.PCM;
      default:
        return OutputFormat.MP3;
    }
  }

  /**
   * Map AWS Polly output format back to AudioFormat
   */
  private mapOutputFormat(format: string): AudioFormat {
    switch (format) {
      case OutputFormat.MP3:
        return 'mp3';
      case OutputFormat.OGG_VORBIS:
        return 'ogg';
      case OutputFormat.PCM:
        return 'wav';
      default:
        return 'mp3';
    }
  }

  /**
   * Map language code to AWS Polly language code
   */
  private mapLanguageToPolly(language: SupportedLanguage): string {
    const languageMap: Record<string, string> = {
      en: 'en-US',
      fi: 'fi-FI',
      sv: 'sv-SE',
      de: 'de-DE',
      fr: 'fr-FR',
      es: 'es-ES',
      it: 'it-IT',
      pt: 'pt-BR',
      nl: 'nl-NL',
      pl: 'pl-PL',
      ru: 'ru-RU',
      ja: 'ja-JP',
      ko: 'ko-KR',
      zh: 'cmn-CN',
      ar: 'arb',
    };

    return languageMap[language] || 'en-US';
  }

  /**
   * Map AWS Polly language code back to SupportedLanguage
   */
  private mapLanguage(language: SupportedLanguage | string): SupportedLanguage {
    if (language === 'auto') {
      return 'en';
    }
    return language as SupportedLanguage;
  }

  /**
   * Get default sample rate for format
   */
  private getDefaultSampleRate(format: string): number {
    switch (format) {
      case OutputFormat.MP3:
      case OutputFormat.OGG_VORBIS:
        return 24000;
      case OutputFormat.PCM:
        return 16000;
      default:
        return 24000;
    }
  }

  /**
   * Estimate audio duration based on text length and speed
   */
  private estimateDuration(text: string, speed: number): number {
    // Average speaking rate: 150 words per minute at normal speed
    const cleanText = text.replace(/<[^>]*>/g, ''); // Remove SSML tags
    const wordCount = cleanText.split(/\s+/).length;
    const baseWordsPerMinute = 150;
    const adjustedWordsPerMinute = baseWordsPerMinute * speed;
    const durationMinutes = wordCount / adjustedWordsPerMinute;
    return durationMinutes * 60; // Convert to seconds
  }

  /**
   * Convert AWS Voice to VoiceInfo
   */
  private convertVoiceInfo(voice: Voice): VoiceInfo {
    const languageCode = voice.LanguageCode || 'en-US';
    const language = this.mapPollyLanguageToSupported(languageCode);

    return {
      id: voice.Id || '',
      name: voice.Name || '',
      language,
      gender: this.mapGender(voice.Gender),
      description: `${voice.Name} - ${voice.LanguageName} (${voice.SupportedEngines?.join(', ')})`,
    };
  }

  /**
   * Map AWS Polly language code to SupportedLanguage
   */
  private mapPollyLanguageToSupported(languageCode: string): SupportedLanguage {
    const languageMap: Record<string, SupportedLanguage> = {
      'en-US': 'en',
      'en-GB': 'en',
      'en-AU': 'en',
      'en-IN': 'en',
      'fi-FI': 'fi',
      'sv-SE': 'sv',
      'de-DE': 'de',
      'fr-FR': 'fr',
      'es-ES': 'es',
      'es-MX': 'es',
      'it-IT': 'it',
      'pt-BR': 'pt',
      'nl-NL': 'nl',
      'pl-PL': 'pl',
      'ru-RU': 'ru',
      'ja-JP': 'ja',
      'ko-KR': 'ko',
      'cmn-CN': 'zh',
      arb: 'ar',
    };

    return languageMap[languageCode] || 'en';
  }

  /**
   * Map AWS gender to standard format
   */
  private mapGender(gender?: string): 'male' | 'female' | 'neutral' {
    if (!gender) return 'neutral';
    switch (gender.toLowerCase()) {
      case 'male':
        return 'male';
      case 'female':
        return 'female';
      default:
        return 'neutral';
    }
  }

  /**
   * Wrap text with speaking style SSML domain tag
   * @param text - Input text (can already be SSML)
   * @param style - Speaking style ('news' or 'conversational')
   * @returns SSML-wrapped text
   */
  private wrapWithSpeakingStyle(text: string, style: string): string {
    const trimmedText = text.trim();

    // If already wrapped in <speak>, extract content
    if (trimmedText.startsWith('<speak>') && trimmedText.endsWith('</speak>')) {
      const innerContent = trimmedText.slice(7, -8);
      return `<speak><amazon:domain name="${style}">${innerContent}</amazon:domain></speak>`;
    }

    // Otherwise, wrap with speak and domain tags
    return `<speak><amazon:domain name="${style}">${trimmedText}</amazon:domain></speak>`;
  }

  /**
   * Upload a pronunciation lexicon
   * @param name - Lexicon name
   * @param content - Lexicon content (PLS XML format)
   * @param _alphabet - Phonetic alphabet ('ipa' or 'x-sampa') - auto-detected from content
   * @throws AIProviderError on upload errors
   */
  public async putLexicon(
    name: string,
    content: string,
    _alphabet?: 'ipa' | 'x-sampa'
  ): Promise<void> {
    if (!this.client || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }

    if (!name || !content) {
      throw new AIProviderError(
        'Name and content are required for lexicon upload',
        'INVALID_INPUT',
        undefined,
        this.name
      );
    }

    try {
      const commandInput: PutLexiconCommandInput = {
        Name: name,
        Content: content,
      };

      // Note: alphabet parameter is not supported in AWS SDK PutLexiconCommandInput
      // Alphabet is auto-detected from lexicon content

      const command = new PutLexiconCommand(commandInput);
      await this.client.send(command);
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Retrieve a pronunciation lexicon
   * @param name - Lexicon name
   * @returns Lexicon information
   * @throws AIProviderError if lexicon not found
   */
  public async getLexicon(
    name: string
  ): Promise<{ name: string; content: string; attributes?: Record<string, string | number> }> {
    if (!this.client || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }

    try {
      const commandInput: GetLexiconCommandInput = {
        Name: name,
      };

      const command = new GetLexiconCommand(commandInput);
      const response = await this.client.send(command);

      if (!response.Lexicon) {
        throw new AIProviderError(`Lexicon not found: ${name}`, 'NOT_FOUND', undefined, this.name);
      }

      return {
        name: response.Lexicon.Name || name,
        content: response.Lexicon.Content || '',
        attributes: response.LexiconAttributes
          ? {
              alphabet: response.LexiconAttributes.Alphabet || 'ipa',
              languageCode: response.LexiconAttributes.LanguageCode || '',
              size: response.LexiconAttributes.Size || 0,
            }
          : undefined,
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * List all pronunciation lexicons
   * @returns Array of lexicon information
   * @throws AIProviderError on API errors
   */
  public async listLexicons(): Promise<
    Array<{ name: string; attributes?: Record<string, string | number> }>
  > {
    if (!this.client || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }

    try {
      const command = new ListLexiconsCommand({});
      const response = await this.client.send(command);

      if (!response.Lexicons) {
        return [];
      }

      return response.Lexicons.map((lex) => ({
        name: lex.Name || '',
        attributes: lex.Attributes
          ? {
              alphabet: lex.Attributes.Alphabet || 'ipa',
              languageCode: lex.Attributes.LanguageCode || '',
              size: lex.Attributes.Size || 0,
            }
          : undefined,
      }));
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Delete a pronunciation lexicon
   * @param name - Lexicon name
   * @throws AIProviderError if lexicon not found
   */
  public async deleteLexicon(name: string): Promise<void> {
    if (!this.client || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }

    try {
      const commandInput: DeleteLexiconCommandInput = {
        Name: name,
      };

      const command = new DeleteLexiconCommand(commandInput);
      await this.client.send(command);
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Start asynchronous speech synthesis task
   * @param request - Synthesis task request
   * @returns Task information
   * @throws AIProviderError on task creation errors
   */
  public async startSynthesisTask(request: {
    text: string;
    voice: string;
    outputS3BucketName: string;
    outputS3KeyPrefix?: string;
    snsTopicArn?: string;
    lexiconNames?: string[];
    outputFormat?: AudioFormat;
    sampleRate?: number;
  }): Promise<{ taskId: string; taskStatus: string; outputUri?: string }> {
    if (!this.client || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }

    if (!request.outputS3BucketName) {
      throw new AIProviderError(
        'S3 bucket name is required for async synthesis',
        'INVALID_INPUT',
        undefined,
        this.name
      );
    }

    try {
      const format = this.mapAudioFormat(request.outputFormat || 'mp3');
      const isSSML = request.text.trim().startsWith('<speak>');

      const commandInput: StartSpeechSynthesisTaskCommandInput = {
        Text: request.text,
        TextType: isSSML ? TextType.SSML : TextType.TEXT,
        VoiceId: request.voice as VoiceId,
        OutputFormat: format as OutputFormat,
        OutputS3BucketName: request.outputS3BucketName,
        OutputS3KeyPrefix: request.outputS3KeyPrefix,
        SnsTopicArn: request.snsTopicArn,
        LexiconNames: request.lexiconNames,
        SampleRate: request.sampleRate?.toString(),
      };

      const command = new StartSpeechSynthesisTaskCommand(commandInput);
      const response = await this.client.send(command);

      if (!response.SynthesisTask) {
        throw new AIProviderError(
          'Failed to start synthesis task',
          'API_ERROR',
          undefined,
          this.name
        );
      }

      return {
        taskId: response.SynthesisTask.TaskId || '',
        taskStatus: response.SynthesisTask.TaskStatus || 'unknown',
        outputUri: response.SynthesisTask.OutputUri,
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Get the status of an asynchronous synthesis task
   * @param taskId - Task ID
   * @returns Task information
   * @throws AIProviderError if task not found
   */
  public async getSynthesisTask(
    taskId: string
  ): Promise<{ taskId: string; taskStatus: string; outputUri?: string }> {
    if (!this.client || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }

    try {
      const commandInput: GetSpeechSynthesisTaskCommandInput = {
        TaskId: taskId,
      };

      const command = new GetSpeechSynthesisTaskCommand(commandInput);
      const response = await this.client.send(command);

      if (!response.SynthesisTask) {
        throw new AIProviderError(`Task not found: ${taskId}`, 'NOT_FOUND', undefined, this.name);
      }

      return {
        taskId: response.SynthesisTask.TaskId || taskId,
        taskStatus: response.SynthesisTask.TaskStatus || 'unknown',
        outputUri: response.SynthesisTask.OutputUri,
      };
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * List all synthesis tasks
   * @returns Array of task information
   * @throws AIProviderError on API errors
   */
  public async listSynthesisTasks(): Promise<
    Array<{ taskId: string; taskStatus: string; outputUri?: string }>
  > {
    if (!this.client || !this.config) {
      throw new AIProviderError(
        'Provider not configured. Call configure() first.',
        'NOT_CONFIGURED',
        undefined,
        this.name
      );
    }

    try {
      const command = new ListSpeechSynthesisTasksCommand({});
      const response = await this.client.send(command);

      if (!response.SynthesisTasks) {
        return [];
      }

      return response.SynthesisTasks.map((task) => ({
        taskId: task.TaskId || '',
        taskStatus: task.TaskStatus || 'unknown',
        outputUri: task.OutputUri,
      }));
    } catch (error) {
      throw this.handleError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  /**
   * Handle errors and convert to AIProviderError
   */
  private handleError(error: Error | AIProviderError): AIProviderError {
    if (error instanceof AIProviderError) {
      return error;
    }

    if (error instanceof Error) {
      return new AIProviderError(error.message, 'API_ERROR', undefined, this.name);
    }

    return new AIProviderError('Unknown error occurred', 'UNKNOWN_ERROR', undefined, this.name);
  }
}
