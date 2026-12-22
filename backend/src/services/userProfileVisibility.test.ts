import { describe, expect, it } from 'vitest';
import type { StoredUserProfileRecord } from '../types/userProfile';
import {
  buildBlockedPublicProfile,
  buildOwnerProfile,
  buildPublicProfile,
  canViewField,
  DEFAULT_RELATIONSHIP_SUMMARY,
  DEFAULT_VIEWER_RELATIONSHIP_RESOLVER,
} from './userProfileVisibility';

const SAMPLE_RECORD: StoredUserProfileRecord = {
  userId: 'user-a',
  username: 'alice',
  email: 'alice@example.com',
  isActive: true,
  memberSince: '2026-01-01T00:00:00.000Z',
  displayName: 'Alice',
  bio: 'Mystery fan',
  avatarColor: 'violet',
  country: 'BR',
  audioPreference: 'dubbed_only',
  preferredAudioLanguage: 'pt-BR',
  visibility: {
    displayName: 'public',
    avatar: 'public',
    bio: 'friends',
    country: 'friends',
    memberSince: 'private',
    stats: 'public',
    subscriptions: 'friends',
    audioPreference: 'friends',
    watchingProgress: 'friends',
  },
  updatedAt: '2026-12-01T00:00:00.000Z',
};

const SAMPLE_EXTRAS = {
  stats: { totalSeries: 5, wantToWatch: 2, watching: 1, watched: 2, watchedEpisodes: 20 },
  subscriptions: [{ id: 'sub-1', streamingService: { id: 'svc-1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, isActive: true } }],
};

describe('userProfileVisibility (UT-02)', () => {
  it('evaluates field visibility across owner, friend, authenticated, and blocked relationships', () => {
    expect(canViewField('private', 'owner')).toBe(true);
    expect(canViewField('private', 'friend')).toBe(false);
    expect(canViewField('friends', 'friend')).toBe(true);
    expect(canViewField('friends', 'authenticated')).toBe(false);
    expect(canViewField('public', 'authenticated')).toBe(true);
    expect(canViewField('public', 'blocked_by_me')).toBe(false);
    expect(canViewField('public', 'blocked_by_target')).toBe(false);
  });

  it('resolves default relationship as owner for self and authenticated otherwise', async () => {
    await expect(DEFAULT_VIEWER_RELATIONSHIP_RESOLVER.resolve('user-a', 'user-a')).resolves.toEqual({
      kind: 'owner',
      relationship: null,
    });
    await expect(DEFAULT_VIEWER_RELATIONSHIP_RESOLVER.resolve('user-b', 'user-a')).resolves.toEqual({
      kind: 'authenticated',
      relationship: DEFAULT_RELATIONSHIP_SUMMARY,
    });
  });

  it('builds PublicUserProfile without email, visibility, or hidden fields for non-friends and reveals friends fields for friends', () => {
    const forAuth = buildPublicProfile(SAMPLE_RECORD, SAMPLE_EXTRAS, {
      kind: 'authenticated',
      relationship: DEFAULT_RELATIONSHIP_SUMMARY,
    });
    expect(forAuth).toEqual({
      userId: 'user-a',
      username: 'alice',
      isOwner: false,
      displayName: 'Alice',
      avatarColor: 'violet',
      bio: null,
      country: null,
      audioPreference: null,
      preferredAudioLanguage: null,
      memberSince: null,
      stats: SAMPLE_EXTRAS.stats,
      subscriptions: null,
      relationship: DEFAULT_RELATIONSHIP_SUMMARY,
    });
    expect('email' in forAuth).toBe(false);
    expect('visibility' in forAuth).toBe(false);
    const friendRel = { status: 'friends' as const, requestId: null, message: null, createdAt: '2026-12-01T00:00:00.000Z' };
    const forFriend = buildPublicProfile(SAMPLE_RECORD, SAMPLE_EXTRAS, { kind: 'friend', relationship: friendRel });
    expect(forFriend.bio).toBe('Mystery fan');
    expect(forFriend.country).toBe('BR');
    expect(forFriend.audioPreference).toBe('dubbed_only');
    expect(forFriend.preferredAudioLanguage).toBe('pt-BR');
    expect(forFriend.subscriptions).toEqual(SAMPLE_EXTRAS.subscriptions);
    expect(forFriend.memberSince).toBeNull();
    expect(forFriend.relationship).toEqual(friendRel);
  });

  it('omits avatarColor when avatar visibility is private, builds blocked minimal profile, and builds full OwnerUserProfile', () => {
    const privateRecord = { ...SAMPLE_RECORD, visibility: { ...SAMPLE_RECORD.visibility, avatar: 'private' as const } };
    expect(
      buildPublicProfile(privateRecord, { stats: null, subscriptions: null }, {
        kind: 'authenticated',
        relationship: DEFAULT_RELATIONSHIP_SUMMARY,
      }).avatarColor,
    ).toBeNull();
    const blockedRel = { status: 'blocked_by_me' as const, requestId: null, message: null, createdAt: '2026-12-01T00:00:00.000Z' };
    expect(buildBlockedPublicProfile(SAMPLE_RECORD, blockedRel)).toEqual({
      userId: 'user-a',
      username: 'alice',
      isOwner: false,
      displayName: null,
      avatarColor: null,
      bio: null,
      country: null,
      audioPreference: null,
      preferredAudioLanguage: null,
      memberSince: null,
      stats: null,
      subscriptions: null,
      relationship: blockedRel,
    });
    const privateAudioRecord = {
      ...SAMPLE_RECORD,
      visibility: { ...SAMPLE_RECORD.visibility, audioPreference: 'private' as const },
    };
    const forFriendPrivateAudio = buildPublicProfile(privateAudioRecord, SAMPLE_EXTRAS, {
      kind: 'friend',
      relationship: { status: 'friends' as const, requestId: null, message: null, createdAt: '2026-12-01T00:00:00.000Z' },
    });
    expect(forFriendPrivateAudio.audioPreference).toBeNull();
    expect(forFriendPrivateAudio.preferredAudioLanguage).toBeNull();
    const ownerProfile = buildOwnerProfile(SAMPLE_RECORD, SAMPLE_EXTRAS);
    expect(ownerProfile.isOwner).toBe(true);
    expect(ownerProfile.audioPreference).toBe('dubbed_only');
    expect(ownerProfile.preferredAudioLanguage).toBe('pt-BR');
    expect(ownerProfile.email).toBe('alice@example.com');
    expect(ownerProfile.visibility).toEqual(SAMPLE_RECORD.visibility);
  });
});
