import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import type { ListBadgeSummary } from '@/types/list';
import { CastGrid } from './CastGrid';
import { CrewGrid } from './CrewGrid';

const BADGES: ListBadgeSummary[] = [
  { id: '1', name: 'Comediantes', icon: 'star', color: 'amber', isSystem: false, systemKey: null },
  { id: '2', name: 'Favoritos Americanos', icon: 'heart', color: 'pink', isSystem: false, systemKey: null },
  { id: '3', name: 'Emmy', icon: 'trophy', color: 'emerald', isSystem: false, systemKey: null },
];

describe('CastGrid & CrewGrid person list pills (UT-05)', () => {
  beforeEach(() => {
    window.localStorage.setItem('nbw_locale', 'pt-BR');
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('UT-05: renders colored non-interactive pill with tooltip on cast and crew cards', () => {
    render(
      <I18nProvider>
        <MemoryRouter>
          <CastGrid cast={[{ personId: 14245, name: 'Bryan Cranston', imageUrl: null, characterName: 'Walter White', lists: BADGES }]} />
          <CrewGrid crew={[{ personId: 29873, name: 'Vince Gilligan', imageUrl: null, role: 'Creator', lists: [BADGES[0]] }]} />
        </MemoryRouter>
      </I18nProvider>,
    );
    const castPill = screen.getByText('Emmy +2');
    expect(castPill.tagName).toBe('SPAN');
    expect(castPill).toHaveAttribute('title', 'Listas: Comediantes, Favoritos Americanos, Emmy');
    expect(castPill.className).toContain('emerald');
    expect(screen.getByRole('link', { name: /bryan cranston/i })).toHaveAttribute('href', '/people/14245');

    const crewPill = screen.getByText('Comediantes');
    expect(crewPill.tagName).toBe('SPAN');
    expect(crewPill).toHaveAttribute('title', 'Listas: Comediantes');
    expect(crewPill.className).toContain('amber');
    expect(screen.getByRole('link', { name: /vince gilligan/i })).toHaveAttribute('href', '/people/29873');
  });
});
