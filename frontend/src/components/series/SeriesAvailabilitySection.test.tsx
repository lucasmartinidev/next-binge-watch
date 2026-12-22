import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EN_DICTIONARY, type TranslationKey } from '@/i18n/en';
import { I18nContext } from '@/i18n/i18nContextValue';
import { PT_BR_DICTIONARY } from '@/i18n/ptBR';
import * as availabilityApi from '@/services/seriesAvailabilityApi';
import * as streamingServiceApi from '@/services/streamingServiceApi';
import type { SeriesStreamingAvailability } from '@/types/seriesAvailability';
import { SeriesAvailabilitySection } from './SeriesAvailabilitySection';

function makeEntry(overrides: Partial<SeriesStreamingAvailability>): SeriesStreamingAvailability {
  return { id: 'entry-1', seriesId: 169, streamingServiceId: 'svc-1', service: { id: 'svc-1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, isActive: true }, countryCode: 'BR', availableFrom: '2026-01-01', availableTo: null, dubbedLanguages: [], subtitleLanguages: [], subtitledOnly: false, availabilityStatus: 'current', isSubscribed: false, canManage: false, createdByUsername: 'maria', createdAt: '', updatedAt: '', ...overrides };
}

function renderSection(props: { entries: SeriesStreamingAvailability[]; isAuthenticated: boolean; locale?: 'en' | 'pt-BR' }) {
  const locale = props.locale ?? 'en';
  const dictionary = locale === 'pt-BR' ? PT_BR_DICTIONARY : EN_DICTIONARY;
  return render(<MemoryRouter><I18nContext.Provider value={{ locale, dictionary, setLocale: () => Promise.resolve(), t: (k: TranslationKey) => dictionary[k] }}><SeriesAvailabilitySection seriesId={169} initialEntries={props.entries} isAuthenticated={props.isAuthenticated} /></I18nContext.Provider></MemoryRouter>);
}

describe('SeriesAvailabilitySection (UT-07)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('renders public buckets, badges, former-user fallback, collapsible past, and pt-BR copy without auth controls', async () => {
    const user = userEvent.setup();
    const entries = [makeEntry({ id: 'e1', isSubscribed: true, availableTo: '2027-03-01', createdByUsername: 'maria' }), makeEntry({ id: 'e2', streamingServiceId: 'svc-2', service: { id: 'svc-2', name: 'Prime Video', websiteUrl: 'https://primevideo.com', logoUrl: null, isActive: true }, availabilityStatus: 'upcoming', availableFrom: '2028-01-01', createdByUsername: null }), makeEntry({ id: 'e3', streamingServiceId: 'svc-3', service: { id: 'svc-3', name: 'OldMax', websiteUrl: 'https://old.example', logoUrl: null, isActive: false }, availabilityStatus: 'past', availableFrom: '2020-01-01', availableTo: '2021-01-01', createdByUsername: null })];
    const first = renderSection({ entries, isAuthenticated: false, locale: 'en' });
    expect(screen.getByText('Where to Stream')).toBeInTheDocument();
    expect(screen.getByText('Available now')).toBeInTheDocument();
    expect(screen.getByText(/Leaving on/i)).toBeInTheDocument();
    expect(screen.getByText('Subscribed')).toBeInTheDocument();
    expect(screen.getByText(/Former user/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Netflix — Open website' })).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('link', { name: /Log in to contribute/i })).toHaveAttribute('href', '/login');
    expect(screen.queryByRole('button', { name: /Add Streaming Availability/i })).toBeNull();
    expect(screen.queryByText('OldMax')).toBeNull();
    await user.click(screen.getByRole('button', { name: /Show Past Availability/i }));
    expect(screen.getByText('OldMax')).toBeInTheDocument();
    expect(screen.getByText('Catalog inactive')).toBeInTheDocument();
    first.unmount();
    renderSection({ entries, isAuthenticated: false, locale: 'pt-BR' });
    expect(screen.getByText('Onde Assistir')).toBeInTheDocument();
    expect(screen.getByText('Disponível agora')).toBeInTheDocument();
    expect(screen.getByText(/Ex-usuário/)).toBeInTheDocument();
  });

  it('lazy-loads active catalog options, validates form errors, and publishes new availability', async () => {
    const user = userEvent.setup();
    vi.spyOn(streamingServiceApi, 'listActiveStreamingServices').mockResolvedValue([{ id: 'svc-3', name: 'Max', websiteUrl: 'https://max.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' }]);
    vi.spyOn(availabilityApi, 'listSeriesAvailability').mockResolvedValue([]);
    const createSpy = vi.spyOn(availabilityApi, 'createSeriesAvailability').mockResolvedValue(makeEntry({ id: 'e-new', canManage: true }));
    renderSection({ entries: [], isAuthenticated: true });
    await user.click(screen.getByRole('button', { name: /Add Streaming Availability/i }));
    await waitFor(() => expect(screen.getByRole('option', { name: 'Max' })).toBeInTheDocument());
    const publishBtn = screen.getByRole('button', { name: 'Publish Availability' });
    await user.click(publishBtn);
    expect(screen.getByRole('alert')).toHaveTextContent('Select a streaming platform.');
    expect(screen.getByLabelText('Streaming platform')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Country code (ISO-2)')).toHaveAttribute('aria-invalid', 'false');
    expect(screen.getByText('Country code (ISO-2)')).toHaveClass('block');
    await user.selectOptions(screen.getByLabelText('Streaming platform'), 'svc-3');
    const countryInput = screen.getByLabelText('Country code (ISO-2)');
    await user.clear(countryInput);
    await user.type(countryInput, 'us');
    await user.type(screen.getByLabelText('Available from (optional)'), '2026-05-10');
    const toInput = screen.getByLabelText('Available until / leaving date (optional)');
    await user.type(toInput, '2026-05-01');
    await user.click(publishBtn);
    expect(screen.getByRole('alert')).toHaveTextContent('cannot be earlier');
    expect(toInput).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Streaming platform')).toHaveAttribute('aria-invalid', 'false');
    await user.clear(toInput);
    await user.type(toInput, '2026-05-20');
    await user.click(publishBtn);
    await waitFor(() => expect(createSpy).toHaveBeenCalledWith(169, { streamingServiceId: 'svc-3', countryCode: 'US', availableFrom: '2026-05-10', availableTo: '2026-05-20', dubbedLanguages: [], subtitleLanguages: [], subtitledOnly: false }, 'en'));
  });

  it('gates edit/delete by canManage and confirms edit & delete mutations', async () => {
    const user = userEvent.setup();
    const managed = makeEntry({ id: 'e-own', canManage: true });
    const foreign = makeEntry({ id: 'e-other', streamingServiceId: 'svc-2', service: { id: 'svc-2', name: 'Prime Video', websiteUrl: 'https://primevideo.com', logoUrl: null, isActive: true }, canManage: false });
    vi.spyOn(streamingServiceApi, 'listActiveStreamingServices').mockResolvedValue([{ id: 'svc-1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' }]);
    const listSpy = vi.spyOn(availabilityApi, 'listSeriesAvailability').mockResolvedValue([managed, foreign]);
    const updateSpy = vi.spyOn(availabilityApi, 'updateSeriesAvailability').mockResolvedValue({ ...managed, countryCode: 'US' });
    const deleteSpy = vi.spyOn(availabilityApi, 'deleteSeriesAvailability').mockResolvedValue(undefined);
    renderSection({ entries: [managed, foreign], isAuthenticated: true });
    expect(screen.getByRole('button', { name: 'Edit Netflix (BR)' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit Prime Video (BR)' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Edit Netflix (BR)' }));
    await waitFor(() => expect(screen.getByRole('option', { name: 'Netflix' })).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(updateSpy).toHaveBeenCalledWith({ seriesId: 169, entryId: 'e-own' }, { streamingServiceId: 'svc-1', countryCode: 'BR', availableFrom: '2026-01-01', availableTo: null, dubbedLanguages: [], subtitleLanguages: [], subtitledOnly: false }, 'en'));
    await user.click(screen.getByRole('button', { name: 'Delete Netflix (BR)' }));
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(deleteSpy).toHaveBeenCalledWith(169, 'e-own', 'en'));
    expect(listSpy).toHaveBeenCalledTimes(2);
  });

  it('UT-06: toggles subtitled-only to clear/disable dubbed chips and renders language badges only when set', async () => {
    const user = userEvent.setup();
    vi.spyOn(streamingServiceApi, 'listActiveStreamingServices').mockResolvedValue([{ id: 'svc-viki', name: 'Rakuten Viki', websiteUrl: 'https://viki.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' }]);
    vi.spyOn(availabilityApi, 'listSeriesAvailability').mockResolvedValue([]);
    const createSpy = vi.spyOn(availabilityApi, 'createSeriesAvailability').mockResolvedValue(makeEntry({ id: 'e-viki', service: { id: 'svc-viki', name: 'Rakuten Viki', websiteUrl: 'https://viki.com', logoUrl: null, isActive: true }, subtitledOnly: true, subtitleLanguages: ['pt-BR', 'en'] }));
    const legacy = makeEntry({ id: 'e-legacy' });
    const viki = makeEntry({ id: 'e-viki', streamingServiceId: 'svc-viki', service: { id: 'svc-viki', name: 'Rakuten Viki', websiteUrl: 'https://viki.com', logoUrl: null, isActive: true }, subtitledOnly: true, subtitleLanguages: ['pt-BR', 'en'] });
    renderSection({ entries: [legacy, viki], isAuthenticated: true });
    expect(screen.getAllByTestId('availability-language-badges')).toHaveLength(1);
    expect(screen.getByText('Subtitled only')).toBeInTheDocument();
    expect(screen.getByText('Subtitles: PT-BR, EN')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Add Streaming Availability/i }));
    await waitFor(() => expect(screen.getByRole('option', { name: 'Rakuten Viki' })).toBeInTheDocument());
    await user.selectOptions(screen.getByLabelText('Streaming platform'), 'svc-viki');
    const dubbedPtBr = screen.getByRole('button', { name: 'Dubbed audio languages: Portuguese (Brazil)' });
    await user.click(dubbedPtBr);
    expect(dubbedPtBr).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByLabelText(/Subtitled only \(no dubbing\)/i));
    expect(dubbedPtBr).toBeDisabled();
    expect(dubbedPtBr).toHaveAttribute('aria-pressed', 'false');
    await user.click(screen.getByRole('button', { name: 'Subtitle languages: Portuguese (Brazil)' }));
    await user.click(screen.getByRole('button', { name: 'Subtitle languages: English' }));
    await user.click(screen.getByRole('button', { name: 'Publish Availability' }));
    await waitFor(() => expect(createSpy).toHaveBeenCalledWith(169, { streamingServiceId: 'svc-viki', countryCode: 'BR', availableFrom: null, availableTo: null, dubbedLanguages: [], subtitleLanguages: ['pt-BR', 'en'], subtitledOnly: true }, 'en'));
  });
});
