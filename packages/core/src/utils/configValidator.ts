/**
 * Configuration validation utilities
 * @packageDocumentation
 */

import type { AIProviderConfig, RetryConfig } from '../types/common.js';

/**
 * Validation result
 */
export interface ValidationResult {
  /** Whether the validation passed */
  valid: boolean;
  /** Array of error messages if validation failed */
  errors: string[];
}

/**
 * Maximum allowed timeout in milliseconds (5 minutes)
 */
const MAX_TIMEOUT_MS = 300000;

/**
 * Maximum allowed retry attempts
 */
const MAX_RETRIES = 10;

/**
 * Validate API key
 * @param apiKey - API key to validate
 * @returns Validation result
 */
export function validateApiKey(apiKey: string | undefined): ValidationResult {
  const errors: string[] = [];

  if (apiKey === undefined) {
    errors.push('API key is required');
  } else if (apiKey.trim() === '') {
    errors.push('API key cannot be empty');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate timeout value
 * @param timeout - Timeout in milliseconds
 * @returns Validation result
 */
export function validateTimeout(timeout: number | undefined): ValidationResult {
  const errors: string[] = [];

  if (timeout === undefined) {
    // Timeout is optional
    return { valid: true, errors: [] };
  }

  if (timeout <= 0) {
    errors.push('Timeout must be positive');
  }

  if (timeout > MAX_TIMEOUT_MS) {
    errors.push(`Timeout cannot exceed 5 minutes (${MAX_TIMEOUT_MS}ms)`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate retry configuration
 * @param config - Retry configuration
 * @returns Validation result
 */
export function validateRetryConfig(config: RetryConfig | undefined): ValidationResult {
  const errors: string[] = [];

  if (config === undefined) {
    // Retry config is optional
    return { valid: true, errors: [] };
  }

  // Validate maxRetries
  if (config.maxRetries < 0) {
    errors.push('maxRetries must be non-negative');
  }

  if (config.maxRetries > MAX_RETRIES) {
    errors.push(`maxRetries cannot exceed ${MAX_RETRIES}`);
  }

  // Validate initialDelay
  if (config.initialDelay <= 0) {
    errors.push('initialDelay must be positive');
  }

  // Validate maxDelay if present
  if (config.maxDelay !== undefined) {
    if (config.maxDelay <= 0) {
      errors.push('maxDelay must be positive');
    }

    if (config.maxDelay < config.initialDelay) {
      errors.push('maxDelay must be greater than initialDelay');
    }
  }

  // Validate backoffMultiplier if present
  if (config.backoffMultiplier !== undefined && config.backoffMultiplier < 1) {
    errors.push('backoffMultiplier must be at least 1');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate base URL format
 * @param baseUrl - Base URL to validate
 * @returns Validation result
 */
function validateBaseUrl(baseUrl: string | undefined): ValidationResult {
  const errors: string[] = [];

  if (baseUrl === undefined) {
    // Base URL is optional
    return { valid: true, errors: [] };
  }

  try {
    const url = new URL(baseUrl);
    // Must be HTTP or HTTPS
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      errors.push('baseURL must use HTTP or HTTPS protocol');
    }
  } catch {
    errors.push('baseURL must be a valid URL');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate complete provider configuration
 * @param config - Provider configuration to validate
 * @returns Validation result with all accumulated errors
 */
export function validateProviderConfig(config: AIProviderConfig): ValidationResult {
  const allErrors: string[] = [];

  // Validate API key
  const apiKeyResult = validateApiKey(config.apiKey);
  allErrors.push(...apiKeyResult.errors);

  // Validate base URL if present
  const baseUrlResult = validateBaseUrl(config.baseURL);
  allErrors.push(...baseUrlResult.errors);

  // Validate timeout if present
  const timeoutResult = validateTimeout(config.timeout);
  allErrors.push(...timeoutResult.errors);

  // Validate retry config if present
  const retryConfigResult = validateRetryConfig(config.retryConfig);
  allErrors.push(...retryConfigResult.errors);

  return {
    valid: allErrors.length === 0,
    errors: allErrors,
  };
}
