/**
 * @packageDocumentation
 * Azure Speech Services TTS Provider for AnyAI
 *
 * Features:
 * - Neural text-to-speech with 100+ languages
 * - SSML support for fine-grained control
 * - Multiple audio formats (MP3, WAV, OGG)
 * - Voice styles and emotions
 * - Custom neural voices
 *
 * @example
 * ```typescript
 * import { AzureSpeechProvider } from '@anyai/azure-speech';
 *
 * const provider = new AzureSpeechProvider();
 * provider.configure({
 *   apiKey: process.env.AZURE_SPEECH_KEY!,
 *   region: 'westeurope',
 *   defaultVoice: 'en-US-AriaNeural',
 * });
 *
 * const response = await provider.synthesizeSpeech({
 *   text: 'Hello, world!',
 *   voice: 'en-US-JennyNeural',
 * });
 * ```
 */

export { AzureSpeechProvider } from './AzureSpeechProvider.js';
export type { AzureSpeechProviderConfig } from './AzureSpeechProvider.js';
