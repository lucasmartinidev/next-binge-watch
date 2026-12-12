import type { FriendshipStore } from '../data/friendshipRepository';
import type { ResolvedViewerRelationship, ViewerRelationshipResolver } from '../types/userProfile';

export class FriendshipRelationshipResolver implements ViewerRelationshipResolver {
  constructor(private readonly store: Pick<FriendshipStore, 'resolveRelationship'>) {}

  async resolve(viewerUserId: string, targetUserId: string): Promise<ResolvedViewerRelationship> {
    if (viewerUserId === targetUserId) {
      return { kind: 'owner', relationship: null };
    }
    return this.store.resolveRelationship(viewerUserId, targetUserId);
  }
}
