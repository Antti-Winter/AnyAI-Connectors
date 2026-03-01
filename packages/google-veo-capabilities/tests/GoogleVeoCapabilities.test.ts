import { describe, it, expect, beforeEach } from 'vitest';
import { GoogleVeoCapabilities } from '../src/GoogleVeoCapabilities.js';

describe('GoogleVeoCapabilities', () => {
  let c: GoogleVeoCapabilities;
  beforeEach(() => {
    c = new GoogleVeoCapabilities();
  });
  it('provider name', () => {
    expect(c.providerName).toBe('Google Veo');
  });
  it('version', () => {
    expect(c.providerVersion).toBe('1.0.0');
  });
  it('manifest', () => {
    expect(c.getManifest().provider.name).toBe('Google Veo');
  });
  it('models', () => {
    expect(c.getModels().models.length).toBe(1);
  });
  it('veo model', () => {
    expect(c.getModel('veo-001')?.name).toBe('Veo 1.0');
  });
  it('text-to-video', () => {
    expect(c.getFeatures().textToVideo.supported).toBe(true);
  });
  it('no image-to-video', () => {
    expect(c.getFeatures().imageToVideo.supported).toBe(false);
  });
  it('description', () => {
    expect(c.getAIReadableDescription()).toContain('Google Veo');
  });
  it('cost', () => {
    expect(c.estimateCost('veo-001', 10)).toBe(0.8);
  });
  it('invalid model', () => {
    expect(() => c.estimateCost('invalid', 1)).toThrow();
  });
  it('recommend', () => {
    expect(c.getRecommendedModel()).toBe('veo-001');
  });
  it('compare', () => {
    expect(c.compareTo(new GoogleVeoCapabilities()).similar.length).toBeGreaterThan(0);
  });
  it('deprecation', () => {
    expect(c.checkDeprecationStatus().hasDeprecated).toBe(false);
  });
  it('feature check', () => {
    expect(c.hasFeature('textToVideo')).toBe(true);
  });
  it('languages', () => {
    expect(c.getSupportedLanguages()).toContain('en');
  });
  it('i18n', () => {
    expect(c.resolveI18nKey('provider.name', 'en')).toBe('Google Veo');
  });
});
