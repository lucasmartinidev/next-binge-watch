import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EN_DICTIONARY } from '@/i18n/en';
import { I18nContext } from '@/i18n/i18nContextValue';
import { PT_BR_DICTIONARY } from '@/i18n/ptBR';
import type { SeriesWatchStreaming } from '@/types/watchStreaming';
import { WatchStreamingBadges } from './WatchStreamingBadges';

function makeEntry(id: string, name: string, isSubscribed: boolean): SeriesWatchStreaming {
  return {
    id, seriesId: 10, streamingServiceId: `svc-${id}`,
    service: { id: `svc-${id}`, name, websiteUrl: 'https://example.com', logoUrl: null, isActive: true },
    isSubscribed, watchStatus: 'watching', startedAt: '2026-12-01', finishedAt: null, createdAt: '', updatedAt: '',
  };
}

function renderBadges(entries: SeriesWatchStreaming[], locale: 'en' | 'pt-BR' = 'en') {
  const dictionary = locale === 'pt-BR' ? PT_BR_DICTIONARY : EN_DICTIONARY;
  return render(
    <I18nContext.Provider value={{ locale, t: (key) => dictionary[key], dictionary, setLocale: async () => {} }}>
      <WatchStreamingBadges entries={entries} />
    </I18nContext.Provider>,
  );
}

describe('WatchStreamingBadges (UT-09)', () => {
  it('renders nothing when entries array is empty', () => {
    const { container } = renderBadges([]);
    expect(container).toBeEmptyDOMElement();
  });

  it('displays up to 2 streaming chips with subscribed indicator and +N overflow', () => {
    renderBadges([
      makeEntry('1', 'Netflix', true),
      makeEntry('2', 'Viki Rakuten', false),
      makeEntry('3', 'Max', false),
    ]);
    expect(screen.getByText('Netflix')).toBeInTheDocument();
    expect(screen.getByText('Subscribed')).toBeInTheDocument();
    expect(screen.getByText('Viki Rakuten')).toBeInTheDocument();
    expect(screen.queryByText('Max')).not.toBeInTheDocument();
    expect(screen.getByText('+1')).toBeInTheDocument();
  });
});
