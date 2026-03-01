/**
 * Token counting utilities for LLM usage estimation
 * @packageDocumentation
 */

import type { LLMMessage, ContentPart } from '../types/llm.js';

/**
 * Base token overhead per message for role metadata
 * Based on OpenAI's token counting methodology
 */
const ROLE_OVERHEAD_TOKENS = 4;

/**
 * Base overhead for conversation priming
 */
const CONVERSATION_BASE_OVERHEAD = 3;

/**
 * Estimated tokens per image (low detail)
 * Based on OpenAI Vision API estimates
 */
const IMAGE_BASE_TOKENS = 85;

/**
 * Estimate token count for a text string
 * Uses simple heuristic: ~1 token per 4 characters
 * This is a rough approximation suitable for UI estimates
 *
 * @param text - Text to estimate tokens for
 * @returns Estimated token count
 */
export function estimateTokenCount(text: string): number {
  if (!text || text.length === 0) {
    return 0;
  }

  // Rough heuristic: 1 token ≈ 4 characters for English
  // Adjust for different content types:
  // - Whitespace is often tokenized separately
  // - Punctuation and special chars can be separate tokens
  // - Code has more symbols, so lower ratio

  // Remove excessive whitespace but keep line breaks
  const normalized = text.replace(/\s+/g, ' ').trim();

  if (normalized.length === 0) {
    return 0;
  }

  // Count words, punctuation, and special characters separately
  const words = normalized.split(/\s+/).length;
  const specialChars = (normalized.match(/[^\w\s]/g) || []).length;

  // Estimate: words + half of special chars (many are separate tokens)
  const estimate = words + Math.ceil(specialChars * 0.5);

  return Math.max(1, estimate);
}

/**
 * Count tokens in a single LLM message
 * Includes role overhead and content tokens
 *
 * @param message - Message to count tokens for
 * @returns Estimated token count
 */
export function countTokensInMessage(message: LLMMessage): number {
  let totalTokens = ROLE_OVERHEAD_TOKENS; // Base overhead for role

  // Handle string content
  if (typeof message.content === 'string') {
    totalTokens += estimateTokenCount(message.content);
    return totalTokens;
  }

  // Handle multi-part content
  if (Array.isArray(message.content)) {
    for (const part of message.content) {
      totalTokens += countTokensInContentPart(part);
    }
  }

  return totalTokens;
}

/**
 * Count tokens in a content part (text or image)
 *
 * @param part - Content part to count
 * @returns Estimated token count
 */
function countTokensInContentPart(part: ContentPart): number {
  if (part.type === 'text') {
    return estimateTokenCount(part.text);
  }

  if (part.type === 'image') {
    // Images have a base token cost
    // In reality, this varies by image size and detail level
    // Using low detail estimate as default
    return IMAGE_BASE_TOKENS;
  }

  return 0;
}

/**
 * Count tokens across multiple messages
 * Includes per-message overhead and conversation base overhead
 *
 * @param messages - Array of messages to count
 * @returns Total estimated token count
 */
export function countTokensInMessages(messages: LLMMessage[]): number {
  if (!messages || messages.length === 0) {
    return 0;
  }

  let totalTokens = CONVERSATION_BASE_OVERHEAD;

  for (const message of messages) {
    totalTokens += countTokensInMessage(message);
  }

  return totalTokens;
}
