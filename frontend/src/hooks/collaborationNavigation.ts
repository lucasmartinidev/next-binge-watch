import type { CollaborationPersonSummary } from '@/types/collaboration';
import type { CastMember, CrewMember } from '@/types/series';

export const MIN_COLLABORATION_PEOPLE = 2;
export const MAX_COLLABORATION_PEOPLE = 8;

export type CollaborationsLocationState = {
  preselectedPerson?: CollaborationPersonSummary;
  preselectedPeople?: CollaborationPersonSummary[];
} | null;

function parsePositiveInt(raw: string | null): number | null {
  const trimmed = raw?.trim() ?? '';
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function deduplicatePeople(people: readonly CollaborationPersonSummary[]): CollaborationPersonSummary[] {
  const seen = new Set<number>();
  const unique: CollaborationPersonSummary[] = [];
  for (const person of people) {
    if (seen.has(person.id)) continue;
    seen.add(person.id);
    unique.push(person);
    if (unique.length >= MAX_COLLABORATION_PEOPLE) break;
  }
  return unique;
}

export function parseInitialPersonIds(searchParams: URLSearchParams): number[] {
  const rawList = searchParams.get('personIds');
  if (rawList !== null) {
    const seen = new Set<number>();
    const ids: number[] = [];
    for (const token of rawList.split(',')) {
      const parsed = parsePositiveInt(token);
      if (parsed === null || seen.has(parsed)) continue;
      seen.add(parsed);
      ids.push(parsed);
      if (ids.length >= MAX_COLLABORATION_PEOPLE) break;
    }
    return ids;
  }
  const single = parsePositiveInt(searchParams.get('personId'));
  return single === null ? [] : [single];
}

export function buildCollaborationsHandoffTarget(people: readonly CollaborationPersonSummary[]): {
  url: string;
  state: { preselectedPeople: CollaborationPersonSummary[] };
} {
  const uniquePeople = deduplicatePeople(people);
  const query = uniquePeople.map((person) => person.id).join(',');
  return {
    url: query.length > 0 ? `/collaborations?personIds=${query}` : '/collaborations',
    state: { preselectedPeople: uniquePeople },
  };
}

export function countDistinctSeriesPeople(cast: readonly CastMember[], crew: readonly CrewMember[] | null): number {
  const uniqueIds = new Set<number>();
  for (const member of cast) uniqueIds.add(member.personId);
  for (const member of crew ?? []) uniqueIds.add(member.personId);
  return uniqueIds.size;
}

export function toCollaborationPersonSummary(person: {
  id: number;
  name: string;
  imageUrl: string | null;
  country?: string | null;
  tvmazeUrl?: string;
}): CollaborationPersonSummary {
  return {
    id: person.id,
    name: person.name,
    imageUrl: person.imageUrl,
    country: person.country ?? null,
    tvmazeUrl: person.tvmazeUrl ?? '',
  };
}
