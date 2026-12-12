import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import { getUserProfile, updateOwnProfile } from '@/services/userProfileApi';
import { ApiClientError } from '@/types/api';
import type { OwnerUserProfile, PublicUserProfile } from '@/types/userProfile';
import { UserProfileView } from './UserProfileView';

vi.mock('@/services/userProfileApi', () => ({ getUserProfile: vi.fn(), updateOwnProfile: vi.fn() }));

const OWNER_PROFILE: OwnerUserProfile = {
  userId: 'u1',
  username: 'lucas',
  isOwner: true,
  email: 'lucas@example.com',
  displayName: null,
  avatarColor: 'cyan',
  bio: null,
  country: null,
  memberSince: '2026-01-10T00:00:00.000Z',
  stats: { totalSeries: 4, wantToWatch: 1, watching: 2, watched: 1, watchedEpisodes: 18 },
  subscriptions: [{ id: 's1', streamingService: { id: 'svc1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, isActive: true } }],
  visibility: { displayName: 'public', avatar: 'public', bio: 'private', country: 'private', memberSince: 'private', stats: 'private', subscriptions: 'private' },
  updatedAt: '2026-12-01T00:00:00.000Z',
};

const PRIVATE_PUBLIC_PROFILE: PublicUserProfile = {
  userId: 'u2', username: 'alice', isOwner: false, displayName: null, avatarColor: null,
  bio: null, country: null, memberSince: null, stats: null, subscriptions: null,
  relationship: { status: 'none', requestId: null, message: null, createdAt: null },
};

function renderProfileRoute(path = '/u/lucas') {
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes><Route path="/u/:username" element={<UserProfileView />} /></Routes>
      </MemoryRouter>
    </I18nProvider>,
  );
}

describe('UserProfileView (UT-06)', () => {
  beforeEach(() => { vi.clearAllMocks(); localStorage.clear(); });

  it('renders h1 fallback, owner placeholders, live avatar preview, contextual visibility names, and saves edits', async () => {
    const user = userEvent.setup();
    vi.mocked(getUserProfile).mockResolvedValue(OWNER_PROFILE);
    vi.mocked(updateOwnProfile).mockResolvedValue({ ...OWNER_PROFILE, displayName: 'Lucas M', bio: 'Updated bio' });
    renderProfileRoute();
    expect(await screen.findByRole('heading', { level: 1, name: '@lucas' })).toBeInTheDocument();
    expect(screen.getByText('Display name not set')).toBeInTheDocument();
    expect(screen.getByText('No bio added yet.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit Profile & Privacy' }));
    expect(screen.getByTestId('profile-avatar-preview')).toHaveTextContent('LU');
    expect(screen.getByRole('combobox', { name: 'Display Name — Visibility' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Violet' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Display Name'), 'Lucas M');
    expect(screen.getByTestId('profile-avatar-preview')).toHaveTextContent('LM');
    await user.type(screen.getByLabelText('Short Bio'), 'Updated bio');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(updateOwnProfile).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('heading', { level: 1, name: 'Lucas M' })).toBeInTheDocument();
  });

  it('links aria-invalid and aria-describedby on invalid country and localizes pt-BR color labels', async () => {
    localStorage.setItem('nbw_locale', 'pt-BR');
    const user = userEvent.setup();
    vi.mocked(getUserProfile).mockResolvedValue(OWNER_PROFILE);
    renderProfileRoute();
    await user.click(await screen.findByRole('button', { name: 'Editar Perfil e Privacidade' }));
    expect(screen.getByRole('radio', { name: 'Violeta' })).toBeInTheDocument();
    const countryInput = screen.getByLabelText('País (ISO-2)');
    await user.type(countryInput, '1');
    await user.click(screen.getByRole('button', { name: 'Salvar Alterações' }));
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('código ISO de 2 letras');
    expect(countryInput).toHaveAttribute('aria-invalid', 'true');
    expect(countryInput).toHaveAttribute('aria-describedby', alert.id);
    expect(screen.getByLabelText('Bio Curta')).toHaveAttribute('aria-describedby');
  });

  it('renders h1 on all-private non-owner profile with neutral avatar fallback and 404 state', async () => {
    vi.mocked(getUserProfile).mockResolvedValueOnce(PRIVATE_PUBLIC_PROFILE);
    renderProfileRoute('/u/alice');
    expect(await screen.findByRole('heading', { level: 1, name: '@alice' })).toBeInTheDocument();
    expect(screen.getByTestId('profile-avatar-neutral')).toBeInTheDocument();
    expect(screen.getByText('This user keeps their profile details private.')).toBeInTheDocument();
    vi.mocked(getUserProfile).mockRejectedValueOnce(new ApiClientError(404, 'NOT_FOUND', 'User profile not found.'));
    renderProfileRoute('/u/missing');
    expect(await screen.findByText('User not found')).toBeInTheDocument();
  });

  it('renders contextual relationship actions and blocked_by_me notice on non-owner profiles', async () => {
    vi.mocked(getUserProfile).mockResolvedValueOnce({
      ...PRIVATE_PUBLIC_PROFILE,
      relationship: { status: 'blocked_by_me', requestId: null, message: null, createdAt: '2026-12-12T00:00:00.000Z' },
    });
    renderProfileRoute('/u/alice');
    expect(await screen.findByText(/You blocked @alice/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Unblock' })).toBeInTheDocument();
    expect(screen.queryByText('This user keeps their profile details private.')).not.toBeInTheDocument();
  });
});
