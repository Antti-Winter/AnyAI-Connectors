import { describe, it, expect, beforeEach } from 'vitest';
import { PikaCapabilities } from '../src/PikaCapabilities.js';

describe('PikaCapabilities', () => {
  let capabilities: PikaCapabilities;

  beforeEach(() => {
    capabilities = new PikaCapabilities();
  });

  it('should have correct provider name', () => {
    expect(capabilities.providerName).toBe('Pika Labs');
  });
  it('should have correct version', () => {
    expect(capabilities.providerVersion).toBe('1.0.0');
  });
  it('should return manifest', () => {
    const m = capabilities.getManifest();
    expect(m.provider.name).toBe('Pika Labs');
  });
  it('should return 1 model', () => {
    expect(capabilities.getModels().models.length).toBe(1);
  });
  it('should include Pika 2.2', () => {
    const m = capabilities.getModel('pika-2.2');
    expect(m).toBeDefined();
    expect(m?.name).toBe('Pika 2.2');
  });
  it('should support text-to-video', () => {
    expect(capabilities.getFeatures().textToVideo.supported).toBe(true);
  });
  it('should support image-to-video', () => {
    expect(capabilities.getFeatures().imageToVideo.supported).toBe(true);
  });
  it('should return AI description', () => {
    const d = capabilities.getAIReadableDescription('en');
    expect(d).toContain('Pika Labs');
  });
  it('should estimate cost', () => {
    expect(capabilities.estimateCost('pika-2.2', 10)).toBe(1.0);
  });
  it('should throw for invalid model', () => {
    expect(() => capabilities.estimateCost('invalid', 1)).toThrow();
  });
  it('should recommend model', () => {
    expect(capabilities.getRecommendedModel({})).toBe('pika-2.2');
  });
  it('should compare with itself', () => {
    const c = capabilities.compareTo(new PikaCapabilities());
    expect(c.similar.length).toBeGreaterThan(0);
  });
  it('should check deprecation', () => {
    expect(capabilities.checkDeprecationStatus().hasDeprecated).toBe(false);
  });
  it('should check features', () => {
    expect(capabilities.hasFeature('textToVideo')).toBe(true);
  });
  it('should return languages', () => {
    const l = capabilities.getSupportedLanguages();
    expect(l).toContain('en');
  });
  it('should resolve i18n', () => {
    expect(capabilities.resolveI18nKey('provider.name', 'en')).toBe('Pika Labs');
  });
});
