/**
 * @file index.ts
 * @description Auto-registration and exports for @anyai/aws-polly-capabilities
 */

import { registry } from '@anyai/core';
import { AWSPollyCapabilities } from './AWSPollyCapabilities.js';

export { AWSPollyCapabilities };

// AUTO-REGISTRATION
// Register capabilities to global registry on module import
if (!registry.has('tts', 'AWS Polly')) {
  const capabilities = new AWSPollyCapabilities();
  registry.register('tts', capabilities);
}
