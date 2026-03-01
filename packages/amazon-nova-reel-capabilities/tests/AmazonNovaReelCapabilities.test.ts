import { describe, it, expect, beforeEach } from 'vitest';
import { AmazonNovaReelCapabilities } from '../src/AmazonNovaReelCapabilities.js';

describe('AmazonNovaReelCapabilities', () => {
  let c: AmazonNovaReelCapabilities;
  beforeEach(() => {
    c = new AmazonNovaReelCapabilities();
  });
  it('name', () => {
    expect(c.providerName).toBe('Amazon Nova Reel');
  });
  it('version', () => {
    expect(c.providerVersion).toBe('1.0.0');
  });
  it('manifest', () => {
    expect(c.getManifest().provider.name).toBe('Amazon Nova Reel');
  });
  it('models', () => {
    expect(c.getModels().models.length).toBe(1);
  });
  it('model', () => {
    expect(c.getModel('amazon.nova-reel-v1:0')?.name).toBe('Amazon Nova Reel v1');
  });
  it('text-to-video', () => {
    expect(c.getFeatures().textToVideo.supported).toBe(true);
  });
  it('image-to-video', () => {
    expect(c.getFeatures().imageToVideo.supported).toBe(true);
  });
  it('description', () => {
    expect(c.getAIReadableDescription()).toContain('Amazon Nova Reel');
  });
  it('cost', () => {
    expect(c.estimateCost('amazon.nova-reel-v1:0', 10)).toBe(0.6);
  });
  it('invalid', () => {
    expect(() => c.estimateCost('invalid', 1)).toThrow();
  });
  it('recommend', () => {
    expect(c.getRecommendedModel()).toBe('amazon.nova-reel-v1:0');
  });
  it('compare', () => {
    expect(c.compareTo(new AmazonNovaReelCapabilities()).similar.length).toBeGreaterThan(0);
  });
  it('deprecated', () => {
    expect(c.checkDeprecationStatus().hasDeprecated).toBe(false);
  });
  it('feature', () => {
    expect(c.hasFeature('textToVideo')).toBe(true);
  });
  it('lang', () => {
    expect(c.getSupportedLanguages()).toContain('en');
  });
});
