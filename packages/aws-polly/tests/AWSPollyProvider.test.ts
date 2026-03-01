/**
 * @file AWSPollyProvider.test.ts
 * @description Tests for AWSPollyProvider
 * Using mocks to minimize API costs as per instructions
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AWSPollyProvider } from '../src/AWSPollyProvider.js';
import type { AWSPollyProviderConfig } from '../src/AWSPollyProvider.js';
import type { TTSRequest } from '@anyai/core';
import { AIProviderError } from '@anyai/core';

// Mock AWS SDK Polly client
vi.mock('@aws-sdk/client-polly', () => {
  // Create mock audio data (8KB)
  const mockAudioData = new Uint8Array(8192);
  for (let i = 0; i < mockAudioData.length; i++) {
    mockAudioData[i] = Math.floor(Math.random() * 256);
  }

  const allVoices = [
    {
      Id: 'Joanna',
      Name: 'Joanna',
      LanguageCode: 'en-US',
      LanguageName: 'US English',
      Gender: 'Female',
      SupportedEngines: ['standard', 'neural'],
    },
    {
      Id: 'Matthew',
      Name: 'Matthew',
      LanguageCode: 'en-US',
      LanguageName: 'US English',
      Gender: 'Male',
      SupportedEngines: ['standard', 'neural'],
    },
    {
      Id: 'Suvi',
      Name: 'Suvi',
      LanguageCode: 'fi-FI',
      LanguageName: 'Finnish',
      Gender: 'Female',
      SupportedEngines: ['standard', 'neural'],
    },
  ];

  // Mock lexicon storage
  const mockLexicons = new Map<string, { Name: string; Content: string; Alphabet?: string }>();

  // Mock synthesis tasks storage
  const mockTasks = new Map<string, { TaskId: string; TaskStatus: string; OutputUri?: string }>();

  const mockPollyClient = {
    send: vi.fn().mockImplementation((command) => {
      // DescribeVoicesCommand
      if (command.constructor.name === 'DescribeVoicesCommand') {
        const languageCode = command.input?.LanguageCode;
        let filteredVoices = allVoices;

        if (languageCode) {
          filteredVoices = allVoices.filter((v) => v.LanguageCode === languageCode);
        }

        return Promise.resolve({
          Voices: filteredVoices,
        });
      }

      // SynthesizeSpeechCommand
      if (command.constructor.name === 'SynthesizeSpeechCommand') {
        const voiceId = command.input?.VoiceId;
        const outputFormat = command.input?.OutputFormat;

        // Validate voice
        if (voiceId && !allVoices.find((v) => v.Id === voiceId)) {
          return Promise.reject(new Error(`Voice not found: ${voiceId}`));
        }

        // Speech marks request (JSON format)
        if (outputFormat === 'json') {
          const jsonMarks = [
            { time: 100, type: 'word', start: 0, end: 5, value: 'Hello' },
            { time: 300, type: 'word', start: 6, end: 11, value: 'world' },
          ];
          const jsonData = jsonMarks.map((m) => JSON.stringify(m)).join('\n');
          const jsonBuffer = Buffer.from(jsonData, 'utf-8');

          return Promise.resolve({
            AudioStream: jsonBuffer,
            ContentType: 'application/x-json-stream',
            RequestCharacters: 100,
          });
        }

        // Regular audio request
        return Promise.resolve({
          AudioStream: mockAudioData,
          ContentType: 'audio/mpeg',
          RequestCharacters: 100,
        });
      }

      // PutLexiconCommand
      if (command.constructor.name === 'PutLexiconCommand') {
        const { Name, Content } = command.input || {};
        if (!Name || !Content) {
          return Promise.reject(new Error('Name and Content are required'));
        }
        mockLexicons.set(Name, { Name, Content, Alphabet: command.input?.Alphabet });
        return Promise.resolve({});
      }

      // GetLexiconCommand
      if (command.constructor.name === 'GetLexiconCommand') {
        const { Name } = command.input || {};
        const lexicon = mockLexicons.get(Name || '');
        if (!lexicon) {
          return Promise.reject(new Error(`Lexicon not found: ${Name}`));
        }
        return Promise.resolve({
          Lexicon: { Content: lexicon.Content, Name: lexicon.Name },
          LexiconAttributes: {
            Alphabet: lexicon.Alphabet || 'ipa',
            LanguageCode: 'en-US',
            Size: lexicon.Content.length,
          },
        });
      }

      // ListLexiconsCommand
      if (command.constructor.name === 'ListLexiconsCommand') {
        const lexicons = Array.from(mockLexicons.values()).map((lex) => ({
          Name: lex.Name,
          Attributes: {
            Alphabet: lex.Alphabet || 'ipa',
            LanguageCode: 'en-US',
            Size: lex.Content.length,
          },
        }));
        return Promise.resolve({ Lexicons: lexicons });
      }

      // DeleteLexiconCommand
      if (command.constructor.name === 'DeleteLexiconCommand') {
        const { Name } = command.input || {};
        if (!mockLexicons.has(Name || '')) {
          return Promise.reject(new Error(`Lexicon not found: ${Name}`));
        }
        mockLexicons.delete(Name || '');
        return Promise.resolve({});
      }

      // StartSpeechSynthesisTaskCommand
      if (command.constructor.name === 'StartSpeechSynthesisTaskCommand') {
        const taskId = `task-${Date.now()}`;
        mockTasks.set(taskId, {
          TaskId: taskId,
          TaskStatus: 'scheduled',
          OutputUri: `s3://bucket/${taskId}.mp3`,
        });
        return Promise.resolve({
          SynthesisTask: mockTasks.get(taskId),
        });
      }

      // GetSpeechSynthesisTaskCommand
      if (command.constructor.name === 'GetSpeechSynthesisTaskCommand') {
        const { TaskId } = command.input || {};
        const task = mockTasks.get(TaskId || '');
        if (!task) {
          return Promise.reject(new Error(`Task not found: ${TaskId}`));
        }
        // Simulate task completion
        task.TaskStatus = 'completed';
        return Promise.resolve({
          SynthesisTask: task,
        });
      }

      // ListSpeechSynthesisTasksCommand
      if (command.constructor.name === 'ListSpeechSynthesisTasksCommand') {
        const tasks = Array.from(mockTasks.values());
        return Promise.resolve({ SynthesisTasks: tasks });
      }

      return Promise.resolve({});
    }),
  };

  return {
    PollyClient: vi.fn(() => mockPollyClient),
    SynthesizeSpeechCommand: vi.fn((params) => ({
      constructor: { name: 'SynthesizeSpeechCommand' },
      input: params,
      ...params,
    })),
    DescribeVoicesCommand: vi.fn((params) => ({
      constructor: { name: 'DescribeVoicesCommand' },
      input: params,
      ...params,
    })),
    PutLexiconCommand: vi.fn((params) => ({
      constructor: { name: 'PutLexiconCommand' },
      input: params,
      ...params,
    })),
    GetLexiconCommand: vi.fn((params) => ({
      constructor: { name: 'GetLexiconCommand' },
      input: params,
      ...params,
    })),
    ListLexiconsCommand: vi.fn((params) => ({
      constructor: { name: 'ListLexiconsCommand' },
      input: params,
      ...params,
    })),
    DeleteLexiconCommand: vi.fn((params) => ({
      constructor: { name: 'DeleteLexiconCommand' },
      input: params,
      ...params,
    })),
    StartSpeechSynthesisTaskCommand: vi.fn((params) => ({
      constructor: { name: 'StartSpeechSynthesisTaskCommand' },
      input: params,
      ...params,
    })),
    GetSpeechSynthesisTaskCommand: vi.fn((params) => ({
      constructor: { name: 'GetSpeechSynthesisTaskCommand' },
      input: params,
      ...params,
    })),
    ListSpeechSynthesisTasksCommand: vi.fn((params) => ({
      constructor: { name: 'ListSpeechSynthesisTasksCommand' },
      input: params,
      ...params,
    })),
    Engine: {
      NEURAL: 'neural',
      STANDARD: 'standard',
      LONG_FORM: 'long-form',
      GENERATIVE: 'generative',
    },
    OutputFormat: {
      JSON: 'json',
      MP3: 'mp3',
      OGG_VORBIS: 'ogg_vorbis',
      PCM: 'pcm',
    },
    SpeechMarkType: {
      SENTENCE: 'sentence',
      SSML: 'ssml',
      VISEME: 'viseme',
      WORD: 'word',
    },
    TextType: {
      SSML: 'ssml',
      TEXT: 'text',
    },
    VoiceId: {
      JOANNA: 'Joanna',
      MATTHEW: 'Matthew',
      SUVI: 'Suvi',
    },
  };
});

describe('AWSPollyProvider', () => {
  let provider: AWSPollyProvider;
  let validConfig: AWSPollyProviderConfig;

  beforeEach(() => {
    provider = new AWSPollyProvider();
    validConfig = {
      region: 'us-east-1',
      credentials: {
        accessKeyId: 'test-access-key-id',
        secretAccessKey: 'test-secret-access-key',
      },
    };
    vi.clearAllMocks();
  });

  describe('Provider Metadata', () => {
    it('should have correct name', () => {
      expect(provider.name).toBe('AWS Polly');
    });

    it('should have version 1.0.0', () => {
      expect(provider.version).toBe('1.0.0');
    });

    it('should support multiple languages', () => {
      expect(provider.supportedLanguages).toBeDefined();
      expect(provider.supportedLanguages.length).toBeGreaterThan(0);
      expect(provider.supportedLanguages).toContain('en');
    });

    it('should have supported voices array', () => {
      expect(provider.supportedVoices).toBeDefined();
      expect(Array.isArray(provider.supportedVoices)).toBe(true);
    });

    it('should support English neural voices', () => {
      expect(provider.supportedVoices).toContain('Joanna');
      expect(provider.supportedVoices).toContain('Matthew');
    });

    it('should support Finnish neural voices', () => {
      expect(provider.supportedVoices).toContain('Suvi');
    });

    it('should support multilingual voices', () => {
      expect(provider.supportedLanguages).toContain('fi');
      expect(provider.supportedLanguages).toContain('sv');
      expect(provider.supportedLanguages).toContain('de');
      expect(provider.supportedLanguages).toContain('fr');
      expect(provider.supportedLanguages).toContain('es');
      expect(provider.supportedLanguages).toContain('ja');
      expect(provider.supportedLanguages).toContain('zh');
    });

    it('should have supportsStreaming = false (AWS Polly does not support real-time streaming)', () => {
      expect(provider.supportsStreaming).toBe(false);
    });

    it('should have supportsVoiceCloning = false (AWS Polly does not support public voice cloning)', () => {
      expect(provider.supportsVoiceCloning).toBe(false);
    });
  });

  describe('Configuration', () => {
    describe('validateConfig()', () => {
      it('should validate valid configuration with region and credentials', () => {
        expect(provider.validateConfig(validConfig)).toBe(true);
      });

      it('should validate valid configuration with only region (uses default credentials)', () => {
        const configWithRegion = { region: 'us-west-2' };
        expect(provider.validateConfig(configWithRegion)).toBe(true);
      });

      it('should reject configuration without region', () => {
        const invalidConfig = {
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration with empty region', () => {
        const invalidConfig = {
          region: '',
          credentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret',
          },
        };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration with invalid credentials (missing accessKeyId)', () => {
        const invalidConfig = {
          region: 'us-east-1',
          credentials: {
            secretAccessKey: 'test-secret',
          },
        };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });

      it('should reject configuration with invalid credentials (missing secretAccessKey)', () => {
        const invalidConfig = {
          region: 'us-east-1',
          credentials: {
            accessKeyId: 'test-key',
          },
        };
        expect(provider.validateConfig(invalidConfig)).toBe(false);
      });
    });

    describe('configure()', () => {
      it('should configure provider with valid config', () => {
        expect(() => provider.configure(validConfig)).not.toThrow();
      });

      it('should throw error on invalid configuration', () => {
        const invalidConfig = { region: '' };
        expect(() => provider.configure(invalidConfig)).toThrow('Invalid configuration');
      });

      it('should allow reconfiguration', () => {
        provider.configure(validConfig);
        const newConfig: AWSPollyProviderConfig = {
          region: 'eu-west-1',
          credentials: {
            accessKeyId: 'new-key',
            secretAccessKey: 'new-secret',
          },
        };
        expect(() => provider.configure(newConfig)).not.toThrow();
      });
    });
  });

  describe('synthesizeSpeech()', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should throw error if provider is not configured', async () => {
      const unconfiguredProvider = new AWSPollyProvider();
      const request: TTSRequest = {
        text: 'Hello world',
        voice: 'Joanna',
        language: 'en',
      };
      await expect(unconfiguredProvider.synthesizeSpeech(request)).rejects.toThrow(
        'Provider not configured'
      );
    });

    it('should synthesize speech with basic request', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        voice: 'Joanna',
        language: 'en',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
      expect(response.audioData).toBeDefined();
      expect(response.format).toBe('mp3');
      expect(response.voice).toBe('Joanna');
      expect(response.language).toBe('en');
    });

    it('should use default voice if not specified', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        language: 'en',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.voice).toBeDefined();
      expect(response.voice).toBe('Joanna');
    });

    it('should support custom voice selection', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        voice: 'Matthew',
        language: 'en',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.voice).toBe('Matthew');
    });

    it('should support speed control', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        voice: 'Joanna',
        language: 'en',
        speed: 1.5,
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
    });

    it('should support Finnish language', async () => {
      const request: TTSRequest = {
        text: 'Hei maailma',
        voice: 'Suvi',
        language: 'fi',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.voice).toBe('Suvi');
      expect(response.language).toBe('fi');
    });

    it('should support multiple audio formats', async () => {
      const formats: Array<'mp3' | 'ogg' | 'wav'> = ['mp3', 'ogg', 'wav'];

      for (const format of formats) {
        const request: TTSRequest = {
          text: 'Test format',
          voice: 'Joanna',
          language: 'en',
          format,
        };
        const response = await provider.synthesizeSpeech(request);
        expect(response.format).toBe(format);
      }
    });

    it('should support custom sample rates', async () => {
      const request: TTSRequest = {
        text: 'Test sample rate',
        voice: 'Joanna',
        language: 'en',
        sampleRate: 24000,
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.sampleRate).toBe(24000);
    });

    it('should return audio duration', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        voice: 'Joanna',
        language: 'en',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.duration).toBeGreaterThan(0);
    });

    it('should support SSML input', async () => {
      const request: TTSRequest = {
        text: '<speak>Hello <emphasis>world</emphasis></speak>',
        voice: 'Joanna',
        language: 'en',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
    });

    it('should support enableTimePointing for word-level timing', async () => {
      const request: TTSRequest = {
        text: 'Hello world',
        voice: 'Joanna',
        language: 'en',
        enableTimePointing: true,
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.timepoints).toBeDefined();
      expect(Array.isArray(response.timepoints)).toBe(true);
    });
  });

  describe('listVoices()', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should throw error if provider is not configured', async () => {
      const unconfiguredProvider = new AWSPollyProvider();
      await expect(unconfiguredProvider.listVoices()).rejects.toThrow('Provider not configured');
    });

    it('should list all voices without language filter', async () => {
      const voices = await provider.listVoices();

      expect(voices).toBeDefined();
      expect(Array.isArray(voices)).toBe(true);
      expect(voices.length).toBeGreaterThan(0);
    });

    it('should return voices with correct structure', async () => {
      const voices = await provider.listVoices();
      const firstVoice = voices[0];

      expect(firstVoice).toBeDefined();
      expect(firstVoice.id).toBeDefined();
      expect(firstVoice.name).toBeDefined();
      expect(firstVoice.language).toBeDefined();
      expect(firstVoice.gender).toBeDefined();
    });

    it('should filter voices by language (English)', async () => {
      const voices = await provider.listVoices('en');

      expect(voices).toBeDefined();
      expect(voices.length).toBeGreaterThan(0);
      expect(voices.every((v) => v.language === 'en')).toBe(true);
    });

    it('should filter voices by language (Finnish)', async () => {
      const voices = await provider.listVoices('fi');

      expect(voices).toBeDefined();
      expect(voices.length).toBeGreaterThan(0);
      expect(voices.every((v) => v.language === 'fi')).toBe(true);
    });

    it('should return empty array for unsupported language', async () => {
      const voices = await provider.listVoices('auto');

      expect(voices).toBeDefined();
      expect(Array.isArray(voices)).toBe(true);
    });

    it('should include gender information', async () => {
      const voices = await provider.listVoices();
      const joanna = voices.find((v) => v.id === 'Joanna');

      expect(joanna).toBeDefined();
      expect(joanna?.gender).toBe('female');
    });
  });

  describe('healthCheck()', () => {
    it('should return false if provider is not configured', async () => {
      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });

    it('should return true for healthy configured provider', async () => {
      provider.configure(validConfig);
      const result = await provider.healthCheck();
      expect(result).toBe(true);
    });

    it('should return false on API error', async () => {
      provider.configure(validConfig);

      // Mock API error
      const { PollyClient } = await import('@aws-sdk/client-polly');
      const mockClient = new PollyClient({});
      vi.spyOn(mockClient, 'send').mockRejectedValueOnce(new Error('API Error'));

      const result = await provider.healthCheck();
      expect(result).toBe(false);
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should throw AIProviderError on API errors', async () => {
      const { PollyClient } = await import('@aws-sdk/client-polly');
      const mockClient = new PollyClient({});
      vi.spyOn(mockClient, 'send').mockRejectedValueOnce(new Error('API Error'));

      const request: TTSRequest = {
        text: 'Test error',
        voice: 'Joanna',
        language: 'en',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow(AIProviderError);
    });

    it('should handle invalid voice gracefully', async () => {
      const request: TTSRequest = {
        text: 'Test invalid voice',
        voice: 'NonExistentVoice',
        language: 'en',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow();
    });

    it('should handle empty text input', async () => {
      const request: TTSRequest = {
        text: '',
        voice: 'Joanna',
        language: 'en',
      };

      await expect(provider.synthesizeSpeech(request)).rejects.toThrow();
    });
  });

  describe('AWS-specific Features', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    it('should support Neural engine', async () => {
      const request: TTSRequest = {
        text: 'Test neural engine',
        voice: 'Joanna',
        language: 'en',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
    });

    it('should support Standard engine', async () => {
      const request: TTSRequest = {
        text: 'Test standard engine',
        voice: 'Joanna',
        language: 'en',
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response).toBeDefined();
    });

    it('should support speech marks for synchronization', async () => {
      const request: TTSRequest = {
        text: 'Test speech marks',
        voice: 'Joanna',
        language: 'en',
        enableTimePointing: true,
      };
      const response = await provider.synthesizeSpeech(request);

      expect(response.timepoints).toBeDefined();
    });
  });

  describe('Lexicon Management', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    describe('putLexicon()', () => {
      it('should upload a lexicon successfully', async () => {
        const lexiconContent = '<?xml version="1.0" encoding="UTF-8"?><lexicon></lexicon>';
        await expect(provider.putLexicon('TestLexicon', lexiconContent)).resolves.toBeUndefined();
      });

      it('should throw error if provider is not configured', async () => {
        const unconfiguredProvider = new AWSPollyProvider();
        await expect(
          unconfiguredProvider.putLexicon('Test', '<lexicon></lexicon>')
        ).rejects.toThrow('Provider not configured');
      });

      it('should throw error if name is empty', async () => {
        await expect(provider.putLexicon('', '<lexicon></lexicon>')).rejects.toThrow();
      });

      it('should throw error if content is empty', async () => {
        await expect(provider.putLexicon('TestLexicon', '')).rejects.toThrow();
      });
    });

    describe('getLexicon()', () => {
      it('should retrieve an existing lexicon', async () => {
        const lexiconContent = '<?xml version="1.0" encoding="UTF-8"?><lexicon></lexicon>';
        await provider.putLexicon('TestLexicon', lexiconContent);

        const result = await provider.getLexicon('TestLexicon');
        expect(result).toBeDefined();
        expect(result.name).toBe('TestLexicon');
        expect(result.content).toBe(lexiconContent);
      });

      it('should throw error if lexicon does not exist', async () => {
        await expect(provider.getLexicon('NonExistent')).rejects.toThrow('Lexicon not found');
      });

      it('should throw error if provider is not configured', async () => {
        const unconfiguredProvider = new AWSPollyProvider();
        await expect(unconfiguredProvider.getLexicon('Test')).rejects.toThrow(
          'Provider not configured'
        );
      });
    });

    describe('listLexicons()', () => {
      it('should list all lexicons', async () => {
        await provider.putLexicon('Lexicon1', '<lexicon></lexicon>');
        await provider.putLexicon('Lexicon2', '<lexicon></lexicon>');

        const result = await provider.listLexicons();
        expect(result).toBeDefined();
        expect(Array.isArray(result)).toBe(true);
        expect(result.length).toBeGreaterThanOrEqual(2);
      });

      it('should return empty array if no lexicons exist', async () => {
        const result = await provider.listLexicons();
        expect(Array.isArray(result)).toBe(true);
      });

      it('should throw error if provider is not configured', async () => {
        const unconfiguredProvider = new AWSPollyProvider();
        await expect(unconfiguredProvider.listLexicons()).rejects.toThrow(
          'Provider not configured'
        );
      });
    });

    describe('deleteLexicon()', () => {
      it('should delete an existing lexicon', async () => {
        await provider.putLexicon('TestLexicon', '<lexicon></lexicon>');
        await expect(provider.deleteLexicon('TestLexicon')).resolves.toBeUndefined();
      });

      it('should throw error if lexicon does not exist', async () => {
        await expect(provider.deleteLexicon('NonExistent')).rejects.toThrow('Lexicon not found');
      });

      it('should throw error if provider is not configured', async () => {
        const unconfiguredProvider = new AWSPollyProvider();
        await expect(unconfiguredProvider.deleteLexicon('Test')).rejects.toThrow(
          'Provider not configured'
        );
      });
    });
  });

  describe('Async Speech Synthesis', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    describe('startSynthesisTask()', () => {
      it('should start an async synthesis task', async () => {
        const result = await provider.startSynthesisTask({
          text: 'Long document for async processing',
          voice: 'Joanna',
          outputS3BucketName: 'my-bucket',
          outputS3KeyPrefix: 'polly/',
        });

        expect(result).toBeDefined();
        expect(result.taskId).toBeDefined();
        expect(result.taskStatus).toBe('scheduled');
      });

      it('should throw error if provider is not configured', async () => {
        const unconfiguredProvider = new AWSPollyProvider();
        await expect(
          unconfiguredProvider.startSynthesisTask({
            text: 'Test',
            voice: 'Joanna',
            outputS3BucketName: 'bucket',
          })
        ).rejects.toThrow('Provider not configured');
      });

      it('should throw error if S3 bucket name is missing', async () => {
        await expect(
          provider.startSynthesisTask({
            text: 'Test',
            voice: 'Joanna',
          })
        ).rejects.toThrow();
      });
    });

    describe('getSynthesisTask()', () => {
      it('should get the status of an async synthesis task', async () => {
        const task = await provider.startSynthesisTask({
          text: 'Test',
          voice: 'Joanna',
          outputS3BucketName: 'bucket',
        });

        const result = await provider.getSynthesisTask(task.taskId);
        expect(result).toBeDefined();
        expect(result.taskId).toBe(task.taskId);
        expect(result.taskStatus).toBeDefined();
      });

      it('should throw error if task does not exist', async () => {
        await expect(provider.getSynthesisTask('non-existent-task')).rejects.toThrow(
          'Task not found'
        );
      });

      it('should throw error if provider is not configured', async () => {
        const unconfiguredProvider = new AWSPollyProvider();
        await expect(unconfiguredProvider.getSynthesisTask('task-123')).rejects.toThrow(
          'Provider not configured'
        );
      });
    });

    describe('listSynthesisTasks()', () => {
      it('should list all synthesis tasks', async () => {
        await provider.startSynthesisTask({
          text: 'Task 1',
          voice: 'Joanna',
          outputS3BucketName: 'bucket',
        });
        await provider.startSynthesisTask({
          text: 'Task 2',
          voice: 'Matthew',
          outputS3BucketName: 'bucket',
        });

        const result = await provider.listSynthesisTasks();
        expect(result).toBeDefined();
        expect(Array.isArray(result)).toBe(true);
        expect(result.length).toBeGreaterThanOrEqual(2);
      });

      it('should throw error if provider is not configured', async () => {
        const unconfiguredProvider = new AWSPollyProvider();
        await expect(unconfiguredProvider.listSynthesisTasks()).rejects.toThrow(
          'Provider not configured'
        );
      });
    });
  });

  describe('Advanced Features', () => {
    beforeEach(() => {
      provider.configure(validConfig);
    });

    describe('synthesizeSpeech() with lexicons', () => {
      it('should support lexicon names parameter', async () => {
        await provider.putLexicon('TestLexicon', '<lexicon></lexicon>');

        const request: TTSRequest = {
          text: 'Test with lexicon',
          voice: 'Joanna',
          language: 'en',
          lexiconNames: ['TestLexicon'],
        };

        const response = await provider.synthesizeSpeech(request);
        expect(response).toBeDefined();
        expect(response.audioData).toBeDefined();
      });
    });

    describe('synthesizeSpeech() with speaking styles', () => {
      it('should support news speaking style', async () => {
        const request: TTSRequest = {
          text: 'Breaking news today',
          voice: 'Joanna',
          language: 'en',
          speakingStyle: 'news',
        };

        const response = await provider.synthesizeSpeech(request);
        expect(response).toBeDefined();
      });

      it('should support conversational speaking style', async () => {
        const request: TTSRequest = {
          text: 'Let me tell you something',
          voice: 'Matthew',
          language: 'en',
          speakingStyle: 'conversational',
        };

        const response = await provider.synthesizeSpeech(request);
        expect(response).toBeDefined();
      });
    });
  });
});
