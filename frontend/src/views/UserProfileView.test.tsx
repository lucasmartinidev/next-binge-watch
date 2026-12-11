import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import { getUserProfile, updateOwnProfile } from '@/services/userProfileApi';
import { ApiClientError } from '@/types/api';
import type { OwnerUserProfile, PublicUserProfile } from '@/types/userProfile';
import { UserProfileView } from './UserProfileView';

vi.mock('@/services/userProfileApi', () => ({
  getUserProfile: vi.fn(),
  updateOwnProfile: vi.fn(),
}));

const OWNER_PROFILE: OwnerUserProfile = {
  userId: 'u1',
  username: 'lucas',
  isOwner: true,
  email: 'lucas@example.com',
  displayName: 'Lucas',
  avatarColor: 'cyan',
  bio: null,
  country: null,
  memberSince: '2026-01-10T00:00:00.000Z',
  stats: { totalSeries: 4, wantToWatch: 1, watching: 2, watched: 1, watchedEpisodes: 18 },
  subscriptions: [{ id: 's1', streamingService: { id: 'svc1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, isActive: true } }],
  visibility: { displayName: 'public', avatar: 'public', bio: 'private', country: 'private', memberSince: 'private', stats: 'private', subscriptions: 'private' },
  updatedAt: '2026-12-01T00:00:00.000Z',
};

function renderProfileRoute(path = '/u/lucas') {
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/u/:username" element={<UserProfileView />} />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );
}

describe('UserProfileView (UT-06)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders owner profile with visibility badges and saves edits via ProfileEditModal', async () => {
    const user = userEvent.setup();
    vi.mocked(getUserProfile).mockResolvedValue(OWNER_PROFILE);
    vi.mocked(updateOwnProfile).mockResolvedValue({ ...OWNER_PROFILE, bio: 'Updated bio' });
    renderProfileRoute();
    expect(await screen.findByText('Lucas')).toBeInTheDocument();
    expect(screen.getByText('Watching Statistics')).toBeInTheDocument();
    expect(screen.getByText('Netflix')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit Profile & Privacy' }));
    expect(screen.getByText(/lucas@example.com/)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Short Bio'), 'Updated bio');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(updateOwnProfile).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Updated bio')).toBeInTheDocument();
  });

  it('shows validation alert when invalid country is submitted in ProfileEditModal', async () => {
    const user = userEvent.setup();
    vi.mocked(getUserProfile).mockResolvedValue(OWNER_PROFILE);
    renderProfileRoute();
    await user.click(await screen.findByRole('button', { name: 'Edit Profile & Privacy' }));
    await user.type(screen.getByLabelText('Country (ISO-2)'), '1');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(screen.getByRole('alert')).toHaveTextContent('2-letter ISO code');
  });

  it('renders all-private non-owner profile with neutral avatar fallback and 404 state', async () => {
    const privatePublic: PublicUserProfile = {
      userId: 'u2',
      username: 'alice',
      isOwner: false,
      displayName: null,
      avatarColor: null,
      bio: null,
      country: null,
      memberSince: null,
      stats: null,
      subscriptions: null,
    };
    vi.mocked(getUserProfile).mockResolvedValueOnce(privatePublic);
    renderProfileRoute('/u/alice');
    expect(await screen.findByText('@alice')).toBeInTheDocument();
    expect(screen.getByTestId('profile-avatar-neutral')).toBeInTheDocument();
    expect(screen.getByText('This user keeps their profile details private.')).toBeInTheDocument();
    vi.mocked(getUserProfile).mockRejectedValueOnce(new ApiClientError(404, 'NOT_FOUND', 'User profile not found.'));
    renderProfileRoute('/u/missing');
    expect(await screen.findByText('User not found')).toBeInTheDocument();
  });
});
