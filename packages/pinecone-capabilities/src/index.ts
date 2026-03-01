/**
 * Pinecone Capabilities for AnyAI
 * @packageDocumentation
 */

import { registry } from '@anyai/core';
import {
  PineconeCapabilities,
  type PineconeRecommendation,
  type SemanticSearchModelInfo,
} from './PineconeCapabilities.js';

// Auto-register capabilities
if (!registry.has('semanticsearch', 'Pinecone')) {
  const capabilities = new PineconeCapabilities();
  registry.register('semanticsearch', capabilities);
}

export { PineconeCapabilities, type PineconeRecommendation, type SemanticSearchModelInfo };
