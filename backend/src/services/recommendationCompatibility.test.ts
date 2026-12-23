import { describe, expect, it } from 'vitest';
import type { SeriesStreamingAvailability } from '../types/seriesAvailability';
import { evaluateAudioCompatibility, matchStreamingSubscriptions } from './recommendationCompatibility';

function makeAvailability(overrides: Partial<SeriesStreamingAvailability>): SeriesStreamingAvailability {
  return {
    id: 'av-1', seriesId: 100, streamingServiceId: 'svc-viki',
    service: { id: 'svc-viki', name: 'Rakuten Viki', websiteUrl: 'https://viki.com', logoUrl: null, isActive: true },
    countryCode: 'BR', availableFrom: null, availableTo: null,
    dubbedLanguages: [], subtitleLanguages: [], subtitledOnly: false,
    availabilityStatus: 'current', isSubscribed: false, canManage: false,
    createdByUsername: 'admin', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('recommendationCompatibility (UT-02, UT-03)', () => {
  it('matches only current availability entries (UT-03)', () => {
    const subs = [
      { streamingServiceId: 'svc-netflix', name: 'Netflix', logoUrl: null },
      { streamingServiceId: 'svc-hbo', name: 'Max', logoUrl: null },
    ];
    const avail = [
      makeAvailability({ streamingServiceId: 'svc-netflix', availabilityStatus: 'current' }),
      makeAvailability({ streamingServiceId: 'svc-hbo', availabilityStatus: 'upcoming' }),
    ];
    expect(matchStreamingSubscriptions(subs, avail)).toEqual([subs[0]]);
  });

  it('flags Rakuten Viki subtitled-only warning for dubbed_only preference (UT-02)', () => {
    const viki = makeAvailability({ subtitledOnly: true, subtitleLanguages: ['pt-BR'] });
    const result = evaluateAudioCompatibility({
      audioPreference: 'dubbed_only',
      preferredAudioLanguage: 'pt-BR',
      matchingStreamings: [{ streamingServiceId: 'svc-viki', name: 'Rakuten Viki', logoUrl: null }],
      currentAvailability: [viki],
    });
    expect(result).toEqual({
      status: 'incompatible',
      severity: 'warning',
      reason: 'subtitled_only_platform',
      matchingPlatformNames: [],
      conflictingPlatformNames: ['Rakuten Viki'],
    });
  });

  it('returns info severity for prefer_dubbed mismatch and compatible for matching dub', () => {
    const viki = makeAvailability({ subtitledOnly: true, subtitleLanguages: ['pt-BR'] });
    const netflix = makeAvailability({
      streamingServiceId: 'svc-netflix',
      service: { id: 'svc-netflix', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, isActive: true },
      dubbedLanguages: ['pt-BR'],
    });
    expect(evaluateAudioCompatibility({
      audioPreference: 'prefer_dubbed', preferredAudioLanguage: 'pt-BR',
      matchingStreamings: [], currentAvailability: [viki],
    }).severity).toBe('info');
    expect(evaluateAudioCompatibility({
      audioPreference: 'dubbed_only', preferredAudioLanguage: 'pt-BR',
      matchingStreamings: [{ streamingServiceId: 'svc-netflix', name: 'Netflix', logoUrl: null }],
      currentAvailability: [viki, netflix],
    })).toEqual({
      status: 'compatible', severity: 'none', reason: 'dubbed_available',
      matchingPlatformNames: ['Netflix'], conflictingPlatformNames: [],
    });
  });

  it('returns unknown without warning when metadata is missing and neutral for no_preference', () => {
    const netflix = makeAvailability({ streamingServiceId: 'svc-netflix' });
    expect(evaluateAudioCompatibility({
      audioPreference: 'dubbed_only', preferredAudioLanguage: 'pt-BR',
      matchingStreamings: [], currentAvailability: [netflix],
    }).status).toBe('unknown');
    expect(evaluateAudioCompatibility({
      audioPreference: 'no_preference', preferredAudioLanguage: null,
      matchingStreamings: [], currentAvailability: [netflix],
    }).status).toBe('neutral');
  });

  it('evaluates subtitled_only compatible and missing_subtitle_language', () => {
    const viki = makeAvailability({ subtitledOnly: true, subtitleLanguages: ['pt-BR'] });
    expect(evaluateAudioCompatibility({
      audioPreference: 'subtitled_only', preferredAudioLanguage: 'pt-BR',
      matchingStreamings: [], currentAvailability: [viki],
    }).status).toBe('compatible');
    expect(evaluateAudioCompatibility({
      audioPreference: 'subtitled_only', preferredAudioLanguage: 'es',
      matchingStreamings: [], currentAvailability: [viki],
    })).toEqual({
      status: 'incompatible', severity: 'warning', reason: 'missing_subtitle_language',
      matchingPlatformNames: [], conflictingPlatformNames: ['Rakuten Viki'],
    });
  });
});
