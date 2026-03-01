/**
 * AWS Textract Capabilities for AnyAI
 * @packageDocumentation
 */

import { registry } from '@anyai/core';
import { AWSTextractCapabilities } from './AWSTextractCapabilities.js';

export { AWSTextractCapabilities };

// AUTO-REGISTER: Kun tämä paketti importataan, rekisteröi capabilities automaattisesti
if (!registry.has('documentintelligence', 'AWS Textract')) {
  const capabilities = new AWSTextractCapabilities();
  registry.register('documentintelligence', capabilities);
}
