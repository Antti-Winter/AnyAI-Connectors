import { describe, it, expect, beforeEach } from 'vitest';
import { StabilityVideoCapabilities } from '../src/StabilityVideoCapabilities.js';

describe('StabilityVideoCapabilities', () => {
  let capabilities: StabilityVideoCapabilities;
  beforeEach(() => {
    capabilities = new StabilityVideoCapabilities();
  });

  it('has correct provider name', () => {
    expect(capabilities.providerName).toBe('Stability AI Video');
  });
  it('has correct version', () => {
    expect(capabilities.providerVersion).toBe('1.0.0');
  });
  it('returns manifest', () => {
    expect(capabilities.getManifest().provider.name).toBe('Stability AI Video');
  });
  it('returns 1 model', () => {
    expect(capabilities.getModels().models.length).toBe(1);
  });
  it('includes SVD model', () => {
    const m = capabilities.getModel('stable-video-diffusion-img2vid-xt');
    expect(m?.name).toBe('Stable Video Diffusion');
  });
  it('supports image-to-video', () => {
    expect(capabilities.getFeatures().imageToVideo.supported).toBe(true);
  });
  it('does not support text-to-video', () => {
    expect(capabilities.getFeatures().textToVideo.supported).toBe(false);
  });
  it('returns AI description', () => {
    const d = capabilities.getAIReadableDescription();
    expect(d).toContain('Stability AI Video');
  });
  it('estimates cost', () => {
    expect(capabilities.estimateCost('stable-video-diffusion-img2vid-xt', 10)).toBe(0.5);
  });
  it('throws for invalid model', () => {
    expect(() => capabilities.estimateCost('invalid', 1)).toThrow();
  });
  it('recommends model', () => {
    expect(capabilities.getRecommendedModel()).toBe('stable-video-diffusion-img2vid-xt');
  });
  it('compares with itself', () => {
    const c = capabilities.compareTo(new StabilityVideoCapabilities());
    expect(c.similar.length).toBeGreaterThan(0);
  });
  it('has no deprecation', () => {
    expect(capabilities.checkDeprecationStatus().hasDeprecated).toBe(false);
  });
  it('checks features', () => {
    expect(capabilities.hasFeature('imageToVideo')).toBe(true);
  });
  it('returns languages', () => {
    expect(capabilities.getSupportedLanguages()).toContain('en');
  });
  it('resolves i18n', () => {
    expect(capabilities.resolveI18nKey('provider.name', 'en')).toBe('Stability AI Video');
  });
});
