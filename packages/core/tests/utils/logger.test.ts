/**
 * Tests for logger utility
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Logger, createLogger, setLogLevel, getLogLevel } from '../../src/utils/logger.js';

describe('logger', () => {
  let consoleOutput: string[];
  let originalConsole: typeof console;

  beforeEach(() => {
    // Capture console output
    consoleOutput = [];
    originalConsole = { ...console };

    // Mock console methods
    global.console = {
      ...console,
      log: vi.fn((...args: unknown[]) => {
        consoleOutput.push(`LOG: ${args.join(' ')}`);
      }),
      info: vi.fn((...args: unknown[]) => {
        consoleOutput.push(`INFO: ${args.join(' ')}`);
      }),
      warn: vi.fn((...args: unknown[]) => {
        consoleOutput.push(`WARN: ${args.join(' ')}`);
      }),
      error: vi.fn((...args: unknown[]) => {
        consoleOutput.push(`ERROR: ${args.join(' ')}`);
      }),
      debug: vi.fn((...args: unknown[]) => {
        consoleOutput.push(`DEBUG: ${args.join(' ')}`);
      }),
    } as typeof console;

    // Reset log level
    setLogLevel('info');
  });

  afterEach(() => {
    // Restore console
    global.console = originalConsole;
  });

  describe('Logger class', () => {
    it('should create logger with namespace', () => {
      const logger = new Logger('TestNamespace');
      expect(logger).toBeDefined();
    });

    it('should log info messages', () => {
      const logger = new Logger('test');
      logger.info('Test message');

      expect(consoleOutput.length).toBeGreaterThan(0);
      expect(consoleOutput[0]).toContain('INFO');
      expect(consoleOutput[0]).toContain('Test message');
    });

    it('should log error messages', () => {
      const logger = new Logger('test');
      logger.error('Error message');

      expect(consoleOutput.length).toBeGreaterThan(0);
      expect(consoleOutput[0]).toContain('ERROR');
      expect(consoleOutput[0]).toContain('Error message');
    });

    it('should log warn messages', () => {
      const logger = new Logger('test');
      logger.warn('Warning message');

      expect(consoleOutput.length).toBeGreaterThan(0);
      expect(consoleOutput[0]).toContain('WARN');
      expect(consoleOutput[0]).toContain('Warning message');
    });

    it('should log debug messages when level is debug', () => {
      setLogLevel('debug');
      const logger = new Logger('test');
      logger.debug('Debug message');

      expect(consoleOutput.length).toBeGreaterThan(0);
      expect(consoleOutput[0]).toContain('DEBUG');
      expect(consoleOutput[0]).toContain('Debug message');
    });

    it('should not log debug messages when level is info', () => {
      setLogLevel('info');
      const logger = new Logger('test');
      logger.debug('Debug message');

      expect(consoleOutput.length).toBe(0);
    });

    it('should include namespace in log output', () => {
      const logger = new Logger('MyNamespace');
      logger.info('Test');

      expect(consoleOutput[0]).toContain('MyNamespace');
    });

    it('should log multiple arguments', () => {
      const logger = new Logger('test');
      logger.info('Message', 'with', 'multiple', 'args');

      expect(consoleOutput[0]).toContain('Message');
      expect(consoleOutput[0]).toContain('multiple');
      expect(consoleOutput[0]).toContain('args');
    });

    it('should log objects', () => {
      const logger = new Logger('test');
      const obj = { key: 'value', number: 42 };
      logger.info('Object:', obj);

      expect(consoleOutput[0]).toContain('Object:');
    });

    it('should log errors with stack traces', () => {
      const logger = new Logger('test');
      const error = new Error('Test error');
      logger.error('Error occurred:', error);

      expect(consoleOutput[0]).toContain('ERROR');
      expect(consoleOutput[0]).toContain('Error occurred:');
    });
  });

  describe('createLogger factory', () => {
    it('should create logger with namespace', () => {
      const logger = createLogger('factory-test');
      expect(logger).toBeDefined();
      logger.info('Test');

      expect(consoleOutput[0]).toContain('factory-test');
    });

    it('should create multiple independent loggers', () => {
      const logger1 = createLogger('logger1');
      const logger2 = createLogger('logger2');

      logger1.info('From logger 1');
      logger2.info('From logger 2');

      expect(consoleOutput[0]).toContain('logger1');
      expect(consoleOutput[1]).toContain('logger2');
    });
  });

  describe('Log levels', () => {
    it('should respect error level', () => {
      setLogLevel('error');
      const logger = new Logger('test');

      logger.debug('debug');
      logger.info('info');
      logger.warn('warn');
      logger.error('error');

      expect(consoleOutput.length).toBe(1);
      expect(consoleOutput[0]).toContain('error');
    });

    it('should respect warn level', () => {
      setLogLevel('warn');
      const logger = new Logger('test');

      logger.debug('debug');
      logger.info('info');
      logger.warn('warn');
      logger.error('error');

      expect(consoleOutput.length).toBe(2);
      expect(consoleOutput.some((log) => log.includes('warn'))).toBe(true);
      expect(consoleOutput.some((log) => log.includes('error'))).toBe(true);
    });

    it('should respect info level (default)', () => {
      setLogLevel('info');
      const logger = new Logger('test');

      logger.debug('debug');
      logger.info('info');
      logger.warn('warn');
      logger.error('error');

      expect(consoleOutput.length).toBe(3);
      expect(consoleOutput.some((log) => log.includes('debug'))).toBe(false);
    });

    it('should respect debug level', () => {
      setLogLevel('debug');
      const logger = new Logger('test');

      logger.debug('debug');
      logger.info('info');
      logger.warn('warn');
      logger.error('error');

      expect(consoleOutput.length).toBe(4);
    });

    it('should get current log level', () => {
      setLogLevel('warn');
      expect(getLogLevel()).toBe('warn');

      setLogLevel('debug');
      expect(getLogLevel()).toBe('debug');
    });
  });

  describe('Silent mode', () => {
    it('should not log anything when level is silent', () => {
      setLogLevel('silent');
      const logger = new Logger('test');

      logger.debug('debug');
      logger.info('info');
      logger.warn('warn');
      logger.error('error');

      expect(consoleOutput.length).toBe(0);
    });
  });

  describe('Real-world scenarios', () => {
    it('should log provider initialization', () => {
      setLogLevel('info');
      const logger = createLogger('OpenAIProvider');

      logger.info('Initializing provider with API key');
      logger.debug('Full config:', { timeout: 30000 });
      logger.info('Provider initialized successfully');

      expect(consoleOutput.length).toBe(2); // Only info, not debug
      expect(consoleOutput[0]).toContain('Initializing');
      expect(consoleOutput[1]).toContain('initialized successfully');
    });

    it('should log API request lifecycle', () => {
      setLogLevel('debug');
      const logger = createLogger('APIClient');

      logger.debug('Preparing request to /v1/chat/completions');
      logger.info('Sending request...');
      logger.debug('Request headers:', { 'Content-Type': 'application/json' });
      logger.info('Response received: 200 OK');

      expect(consoleOutput.length).toBe(4);
    });

    it('should log errors with context', () => {
      const logger = createLogger('ErrorHandler');
      const error = new Error('Network timeout');

      logger.error('API request failed:', error);
      logger.warn('Attempting retry 1/3');

      expect(consoleOutput[0]).toContain('ERROR');
      expect(consoleOutput[0]).toContain('API request failed');
      expect(consoleOutput[1]).toContain('WARN');
      expect(consoleOutput[1]).toContain('retry');
    });

    it('should handle production logging (info level)', () => {
      setLogLevel('info');
      const logger = createLogger('ProductionApp');

      logger.debug('Detailed debug info'); // Ignored
      logger.info('Application started');
      logger.warn('Rate limit approaching');
      logger.error('Critical failure');

      expect(consoleOutput.length).toBe(3);
      expect(consoleOutput.some((log) => log.includes('debug'))).toBe(false);
    });

    it('should handle development logging (debug level)', () => {
      setLogLevel('debug');
      const logger = createLogger('DevApp');

      logger.debug('Variable value:', { x: 10, y: 20 });
      logger.debug('Function called with args:', ['arg1', 'arg2']);
      logger.info('Operation completed');

      expect(consoleOutput.length).toBe(3);
    });
  });

  describe('Edge cases', () => {
    it('should handle empty namespace', () => {
      const logger = new Logger('');
      logger.info('Test');

      expect(consoleOutput.length).toBeGreaterThan(0);
    });

    it('should handle special characters in namespace', () => {
      const logger = new Logger('@anyai/openai:v2');
      logger.info('Test');

      expect(consoleOutput[0]).toContain('@anyai/openai:v2');
    });

    it('should handle null/undefined values', () => {
      const logger = new Logger('test');
      logger.info('Value:', null);
      logger.info('Value:', undefined);

      expect(consoleOutput.length).toBe(2);
    });

    it('should handle very long messages', () => {
      const logger = new Logger('test');
      const longMessage = 'A'.repeat(1000);
      logger.info(longMessage);

      expect(consoleOutput[0]).toContain('AAA');
    });

    it('should handle circular references in objects', () => {
      const logger = new Logger('test');
      const circular: Record<string, unknown> = { a: 1 };
      circular.self = circular;

      // Should not throw
      expect(() => logger.info('Circular:', circular)).not.toThrow();
    });
  });

  describe('Performance', () => {
    it('should not process arguments when log level prevents output', () => {
      setLogLevel('error');
      const logger = new Logger('test');

      // This should be skipped, not processed
      const expensiveOperation = vi.fn(() => 'expensive result');
      logger.debug('Debug:', expensiveOperation());

      // The function should still be called (JS evaluates args before call)
      // but the logger should not process it internally
      expect(consoleOutput.length).toBe(0);
    });

    it('should handle rapid logging', () => {
      setLogLevel('info');
      const logger = new Logger('test');

      for (let i = 0; i < 100; i++) {
        logger.info(`Message ${i}`);
      }

      expect(consoleOutput.length).toBe(100);
    });
  });
});
