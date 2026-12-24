import type { ListBadgeSummary } from '@/types/list';

export const MAX_PERSON_LIST_BADGE_NAME_LENGTH = 16;
export const TRUNCATED_PERSON_LIST_NAME_LENGTH = 13;

export type PersonListBadgeSummary = {
  primary: ListBadgeSummary;
  displayName: string;
  remainderCount: number;
  pillText: string;
  allNames: string;
};

export function selectPrimaryPersonList(lists: ListBadgeSummary[]): ListBadgeSummary | null {
  if (lists.length === 0) return null;
  return lists.reduce((shortest, candidate) => (candidate.name.length < shortest.name.length ? candidate : shortest));
}

export function formatPersonListBadgeName(name: string): string {
  if (name.length <= MAX_PERSON_LIST_BADGE_NAME_LENGTH) return name;
  return `${name.slice(0, TRUNCATED_PERSON_LIST_NAME_LENGTH).trimEnd()}...`;
}

export function buildPersonListBadgeSummary(lists: ListBadgeSummary[]): PersonListBadgeSummary | null {
  const primary = selectPrimaryPersonList(lists);
  if (!primary) return null;
  const displayName = formatPersonListBadgeName(primary.name);
  const remainderCount = lists.length - 1;
  const pillText = remainderCount > 0 ? `${displayName} +${remainderCount}` : displayName;
  const allNames = lists.map((list) => list.name).join(', ');
  return { primary, displayName, remainderCount, pillText, allNames };
}
