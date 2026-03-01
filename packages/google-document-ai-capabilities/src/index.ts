/**
 * Google Document AI Capabilities
 * @packageDocumentation
 */

import { registry } from '@anyai/core';
import { GoogleDocumentAICapabilities } from './GoogleDocumentAICapabilities.js';

export { GoogleDocumentAICapabilities };
export type {
  DocumentIntelligenceModelInfo,
  GoogleDocumentAIRecommendation,
} from './GoogleDocumentAICapabilities.js';

// AUTO-REGISTRATION
if (!registry.has('documentintelligence', 'Google Document AI')) {
  const capabilities = new GoogleDocumentAICapabilities();
  registry.register('documentintelligence', capabilities);
}
