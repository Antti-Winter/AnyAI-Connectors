/**
 * Provider Deprecation Checker
 * @packageDocumentation
 */

import type { IProviderCapabilities, DeprecationCheckResult } from './IProviderCapabilities.js';

/**
 * Checks for provider deprecation status
 * Monitors providers for deprecation warnings and sunset dates
 */
export class ProviderDeprecationChecker {
  private monitoringInterval: NodeJS.Timeout | null = null;

  /**
   * Create a new ProviderDeprecationChecker
   * @param provider - Provider capabilities to monitor
   * @param remoteEndpoint - Optional remote endpoint for deprecation data
   */
  constructor(
    private readonly provider: IProviderCapabilities,
    private readonly remoteEndpoint?: string
  ) {}

  /**
   * Start monitoring for deprecation (checks every 24 hours)
   * @returns Promise that resolves when monitoring starts
   */
  public async startMonitoring(): Promise<void> {
    // Clear any existing interval
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }

    // Initial check
    await this.performCheck();

    // Set up 24-hour interval
    this.monitoringInterval = setInterval(
      () => {
        void this.performCheck();
      },
      24 * 60 * 60 * 1000
    ); // 24 hours
  }

  /**
   * Stop monitoring
   */
  public stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }

  /**
   * Check deprecation status
   * @returns Promise that resolves to deprecation check result
   */
  public async checkDeprecation(): Promise<DeprecationCheckResult> {
    // Try remote endpoint first if provided
    if (this.remoteEndpoint) {
      try {
        return await this.checkRemoteDeprecation();
      } catch (error) {
        // Fall back to local check if remote fails
        console.warn('Remote deprecation check failed, falling back to local', error);
      }
    }

    // Use provider's own deprecation check
    return this.provider.checkDeprecationStatus();
  }

  /**
   * Perform deprecation check and emit warnings
   * @private
   */
  private async performCheck(): Promise<void> {
    try {
      const result = await this.checkDeprecation();

      if (result.isProviderDeprecated || result.deprecatedCapabilities.length > 0) {
        this.emitDeprecationWarning(result);
      }
    } catch (error) {
      console.error('Deprecation check failed:', error);
    }
  }

  /**
   * Check deprecation status from remote endpoint
   * @private
   * @returns Promise that resolves to deprecation check result
   */
  private async checkRemoteDeprecation(): Promise<DeprecationCheckResult> {
    if (!this.remoteEndpoint) {
      throw new Error('No remote endpoint configured');
    }

    const url = `${this.remoteEndpoint}/${this.provider.providerName}/${this.provider.providerVersion}`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Remote deprecation check failed: ${response.statusText}`);
    }

    const data = (await response.json()) as DeprecationCheckResult;
    return data;
  }

  /**
   * Emit deprecation warning
   * @private
   * @param result - Deprecation check result
   */
  private emitDeprecationWarning(result: DeprecationCheckResult): void {
    if (result.isProviderDeprecated) {
      console.warn(
        `⚠️  DEPRECATION WARNING: Provider "${this.provider.providerName}" v${this.provider.providerVersion} is deprecated`
      );

      if (this.provider.deprecation?.sunsetDate) {
        console.warn(`   Sunset date: ${this.provider.deprecation.sunsetDate.toISOString()}`);
      }

      if (this.provider.deprecation?.replacement) {
        console.warn(`   Replacement: ${this.provider.deprecation.replacement.provider}`);
      }
    }

    if (result.deprecatedCapabilities.length > 0) {
      console.warn(
        `⚠️  DEPRECATION WARNING: ${result.deprecatedCapabilities.length} capabilities are deprecated:`
      );
      result.deprecatedCapabilities.forEach((cap) => {
        console.warn(`   - ${cap}`);
      });
    }

    if (result.warnings.length > 0) {
      result.warnings.forEach((warning) => {
        console.warn(`   ${warning}`);
      });
    }

    if (result.recommendedActions.length > 0) {
      console.warn('   Recommended actions:');
      result.recommendedActions.forEach((action) => {
        console.warn(`   - ${action}`);
      });
    }
  }
}
