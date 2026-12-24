import { describe, expect, it } from 'vitest';
import type { ListBadgeSummary } from '@/types/list';
import {
  buildPersonListBadgeSummary,
  formatPersonListBadgeName,
  selectPrimaryPersonList,
} from './personListBadgeUtils';

function makeBadge(name: string, color: ListBadgeSummary['color'] = 'cyan'): ListBadgeSummary {
  return { id: name, name, icon: 'star', color, isSystem: false, systemKey: null };
}

describe('personListBadgeUtils (UT-01, UT-02, UT-03)', () => {
  it('UT-01: selects the shortest list name and breaks ties by first match', () => {
    expect(selectPrimaryPersonList([])).toBeNull();
    expect(
      selectPrimaryPersonList([
        makeBadge('Atores Favoritos'),
        makeBadge('Comediantes'),
        makeBadge('Premiados'),
        makeBadge('Emmy', 'amber'),
      ])?.name,
    ).toBe('Emmy');
    expect(selectPrimaryPersonList([makeBadge('Drama', 'pink'), makeBadge('Humor', 'cyan')])?.name).toBe('Drama');
  });

  it('UT-02: caps displayed name at 16 characters with 13-char slice plus ellipsis', () => {
    expect(formatPersonListBadgeName('1234567890123456')).toBe('1234567890123456');
    expect(formatPersonListBadgeName('Favoritos Americanos')).toBe('Favoritos Ame...');
    expect(formatPersonListBadgeName('Lista Grande Demais')).toBe('Lista Grande...');
  });

  it('UT-03: formats single vs multiple lists and comma-separated full names tooltip', () => {
    expect(buildPersonListBadgeSummary([])).toBeNull();
    expect(buildPersonListBadgeSummary([makeBadge('Comediantes', 'emerald')])).toMatchObject({
      pillText: 'Comediantes',
      remainderCount: 0,
      allNames: 'Comediantes',
    });
    expect(
      buildPersonListBadgeSummary([
        makeBadge('Favoritos Americanos', 'pink'),
        makeBadge('Grandes Atores de Drama', 'violet'),
      ]),
    ).toMatchObject({
      displayName: 'Favoritos Ame...',
      remainderCount: 1,
      pillText: 'Favoritos Ame... +1',
      allNames: 'Favoritos Americanos, Grandes Atores de Drama',
    });
  });
});
