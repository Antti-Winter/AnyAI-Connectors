import { describe, it, expect, beforeEach } from 'vitest';
import { ReplicateVideoCapabilities } from '../src/ReplicateVideoCapabilities.js';

describe('ReplicateVideoCapabilities', () => {
  let c: ReplicateVideoCapabilities;
  beforeEach(() => {
    c = new ReplicateVideoCapabilities();
  });
  it('name', () => {
    expect(c.providerName).toBe('Replicate Video');
  });
  it('version', () => {
    expect(c.providerVersion).toBe('1.0.0');
  });
  it('manifest', () => {
    expect(c.getManifest().provider.name).toBe('Replicate Video');
  });
  it('models', () => {
    expect(c.getModels().models.length).toBe(1);
  });
  it('model', () => {
    expect(c.getModel('minimax-video-01')?.name).toBe('MiniMax Video-01');
  });
  it('text-to-video', () => {
    expect(c.getFeatures().textToVideo.supported).toBe(true);
  });
  it('description', () => {
    expect(c.getAIReadableDescription()).toContain('Replicate Video');
  });
  it('cost', () => {
    expect(c.estimateCost('minimax-video-01', 10)).toBe(0.5);
  });
  it('invalid', () => {
    expect(() => c.estimateCost('invalid', 1)).toThrow();
  });
  it('recommend', () => {
    expect(c.getRecommendedModel()).toBe('minimax-video-01');
  });
  it('compare', () => {
    expect(c.compareTo(new ReplicateVideoCapabilities()).similar.length).toBeGreaterThan(0);
  });
  it('no deprecated', () => {
    expect(c.checkDeprecationStatus().hasDeprecated).toBe(false);
  });
  it('feature', () => {
    expect(c.hasFeature('textToVideo')).toBe(true);
  });
  it('lang', () => {
    expect(c.getSupportedLanguages()).toContain('en');
  });
});
