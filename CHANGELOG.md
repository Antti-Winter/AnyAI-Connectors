# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-03-01

### Added

#### Core

- `@anyai/core` - Core interfaces, types, and CapabilitiesRegistry
- `AIProviderError` class with typed error codes
- `CapabilitiesRegistry` with JSON-based self-describing API
- i18n support (15+ languages) across all interfaces
- Automatic deprecation detection system

#### LLM Providers (14)

- `@anyai/claude` - Anthropic Claude (claude-3.5-sonnet, claude-3-opus, claude-3-haiku)
- `@anyai/openai` - OpenAI (GPT-4o, GPT-4, GPT-3.5-turbo)
- `@anyai/gemini` - Google Gemini (gemini-2.0-flash, gemini-1.5-pro)
- `@anyai/grok` - xAI Grok (grok-2, grok-2-mini)
- `@anyai/deepseek` - DeepSeek (deepseek-chat, deepseek-reasoner)
- `@anyai/azure-openai` - Azure OpenAI Service
- `@anyai/aws-bedrock` - AWS Bedrock (multi-model)
- `@anyai/cohere` - Cohere (command-r-plus, command-r)
- `@anyai/mistral` - Mistral AI (mistral-large, mistral-small)
- `@anyai/perplexity` - Perplexity AI (sonar-pro, sonar)
- `@anyai/ollama` - Ollama (local models)
- `@anyai/huggingface` - Hugging Face Inference API
- `@anyai/replicate` - Replicate (multi-model)
- LLM Capabilities packages for all providers

#### Image Generation (6)

- `@anyai/dall-e` - OpenAI DALL-E 3
- `@anyai/stability-ai` - Stability AI (SDXL, SD3)
- `@anyai/replicate-image` - Replicate image models
- `@anyai/amazon-nova-canvas` - Amazon Nova Canvas
- Image Capabilities packages for all providers

#### Video Generation (6)

- `@anyai/runway` - Runway Gen-3 Alpha
- `@anyai/pika` - Pika Labs
- `@anyai/stability-video` - Stability Video Diffusion
- `@anyai/google-veo` - Google Veo
- `@anyai/replicate-video` - Replicate video models
- `@anyai/amazon-nova-reel` - Amazon Nova Reel
- Video Capabilities packages for all providers

#### TTS/Audio (6)

- `@anyai/elevenlabs` - ElevenLabs
- `@anyai/openai-tts` - OpenAI TTS
- `@anyai/play-ht` - PlayHT
- `@anyai/azure-speech` - Azure Speech Services
- `@anyai/google-tts` - Google Cloud TTS
- `@anyai/aws-polly` - AWS Polly
- TTS Capabilities packages for all providers

#### Music (3)

- `@anyai/suno` - Suno AI
- `@anyai/udio` - Udio
- `@anyai/soundverse` - Soundverse
- Music Capabilities packages for all providers

#### Translation (4)

- `@anyai/deepl` - DeepL
- `@anyai/google-translate` - Google Translate
- `@anyai/microsoft-translator` - Microsoft Translator
- `@anyai/aws-translate` - AWS Translate
- Translation Capabilities packages for all providers

#### Content Moderation (3)

- `@anyai/openai-moderation` - OpenAI Moderation
- `@anyai/hive-moderation` - Hive Moderation
- `@anyai/sightengine` - Sightengine
- Moderation Capabilities packages for all providers

#### Document Intelligence (3)

- `@anyai/azure-document-intelligence` - Azure Document Intelligence
- `@anyai/aws-textract` - AWS Textract
- `@anyai/google-document-ai` - Google Document AI
- Document Intelligence Capabilities packages for all providers

#### Semantic Search (3)

- `@anyai/pinecone` - Pinecone
- `@anyai/weaviate` - Weaviate
- `@anyai/algolia` - Algolia
- Semantic Search Capabilities packages for all providers

#### Code Generation (10)

- `@anyai/deepseek-coder` - DeepSeek Coder
- `@anyai/code-llama` - Meta Code Llama
- `@anyai/wizardcoder` - WizardCoder
- `@anyai/stable-code-instruct` - Stable Code Instruct
- `@anyai/replit-code` - Replit Code
- `@anyai/stable-code` - Stable Code
- `@anyai/codegeex` - CodeGeeX
- `@anyai/polycoder` - PolyCoder
- `@anyai/starcoder` - StarCoder/StarCoder2
- `@anyai/deepseek-r1-distill-qwen-coder` - DeepSeek R1 Distill Qwen
- Code Generation Capabilities packages for all providers

#### Utilities

- `@anyai/orchestrator` - Intelligent provider selection and fallback
- `@anyai/embeddings` - Unified embeddings API (OpenAI, Cohere, Gemini, Bedrock)
- `@anyai/transcription` - Unified transcription API (Whisper, Gemini, Voxtral, Azure)
- `@anyai/benchmarks` - Performance benchmarking suite

#### Infrastructure

- pnpm monorepo with workspaces
- TypeScript 5.x strict mode
- Vitest test framework
- ESLint + Prettier code formatting
- Husky pre-commit hooks

### Security

- AbortSignal.timeout() on all fetch() calls
- No credential logging
- Input validation on all provider methods
- npm audit: 7 remaining vulnerabilities (all in transitive dependencies)
