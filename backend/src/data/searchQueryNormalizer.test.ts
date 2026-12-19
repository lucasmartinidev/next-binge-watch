import { describe, expect, it } from 'vitest';
import { buildSearchCacheKey, hashNormalizedSearchQuery, normalizeSearchQuery } from './searchQueryNormalizer';

describe('searchQueryNormalizer (UT-01)', () => {
  it('UT-01: strips accents, lowercases, collapses punctuation to single space, and produces matching SHA-256 hash', () => {
    const first = buildSearchCacheKey('  Bréaking-Bád!! ');
    const second = buildSearchCacheKey('breaking   bad');
    expect(first.normalizedQuery).toBe('breaking bad');
    expect(first).toEqual(second);
    expect(first.queryHash).toHaveLength(64);
    expect(first.queryHash).toBe(hashNormalizedSearchQuery('breaking bad'));
  });

  it('UT-01: preserves word boundaries to avoid false collisions', () => {
    expect(normalizeSearchQuery('the office')).not.toBe(normalizeSearchQuery('theo ffice'));
    expect(hashNormalizedSearchQuery('the office')).not.toBe(hashNormalizedSearchQuery('theo ffice'));
  });

  it('UT-01: falls back to trimmed lowercase string when punctuation-only input normalizes empty', () => {
    const result = buildSearchCacheKey('  !!!  ');
    expect(result.normalizedQuery).toBe('!!!');
    expect(result.queryHash).toMatch(/^[a-f0-9]{64}$/);
  });
});
