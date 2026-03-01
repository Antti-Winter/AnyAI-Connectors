/**
 * Logger utility for consistent logging across the application
 * @packageDocumentation
 */

/**
 * Log levels in order of severity
 */
type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

/**
 * Global log level configuration
 */
let currentLogLevel: LogLevel = 'info';

/**
 * Log level priority mapping
 */
const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  silent: 4,
};

/**
 * Logger class with namespace support
 */
export class Logger {
  constructor(private readonly namespace: string) {}

  /**
   * Log a debug message
   */
  debug(...args: unknown[]): void {
    if (this.shouldLog('debug')) {
      // eslint-disable-next-line no-console
      console.debug(`[${this.namespace}] DEBUG:`, ...args);
    }
  }

  /**
   * Log an info message
   */
  info(...args: unknown[]): void {
    if (this.shouldLog('info')) {
      // eslint-disable-next-line no-console
      console.info(`[${this.namespace}] INFO:`, ...args);
    }
  }

  /**
   * Log a warning message
   */
  warn(...args: unknown[]): void {
    if (this.shouldLog('warn')) {
      console.warn(`[${this.namespace}] WARN:`, ...args);
    }
  }

  /**
   * Log an error message
   */
  error(...args: unknown[]): void {
    if (this.shouldLog('error')) {
      console.error(`[${this.namespace}] ERROR:`, ...args);
    }
  }

  /**
   * Check if a message at the given level should be logged
   */
  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVEL_PRIORITY[level] >= LOG_LEVEL_PRIORITY[currentLogLevel];
  }
}

/**
 * Factory function to create a logger with a namespace
 */
export function createLogger(namespace: string): Logger {
  return new Logger(namespace);
}

/**
 * Set the global log level
 */
export function setLogLevel(level: LogLevel): void {
  currentLogLevel = level;
}

/**
 * Get the current global log level
 */
export function getLogLevel(): LogLevel {
  return currentLogLevel;
}
