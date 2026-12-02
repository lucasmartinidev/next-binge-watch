import { useCallback, useMemo, useState } from 'react';
import type { CollaborationPersonSummary } from '@/types/collaboration';
import { MAX_COLLABORATION_PEOPLE } from './collaborationNavigation';

export type CollaborationSelectionState = {
  isSelecting: boolean;
  selectedPeople: CollaborationPersonSummary[];
  selectedCount: number;
  maxPeople: number;
  isAtLimit: boolean;
  limitAttempted: boolean;
  wasCancelled?: boolean;
  canStart: boolean;
  canExplore: boolean;
  isSelected: (personId: number) => boolean;
  startSelection: () => void;
  cancelSelection: () => void;
  togglePerson: (person: CollaborationPersonSummary) => void;
};

type DraftSelection = {
  scopeKey: string;
  isSelecting: boolean;
  selectedPeople: CollaborationPersonSummary[];
  limitAttempted: boolean;
  wasCancelled: boolean;
};

function createIdleDraft(scopeKey: string, wasCancelled = false): DraftSelection {
  return { scopeKey, isSelecting: false, selectedPeople: [], limitAttempted: false, wasCancelled };
}

function toggleDraftPerson(draft: DraftSelection, person: CollaborationPersonSummary): DraftSelection {
  if (draft.selectedPeople.some((item) => item.id === person.id)) {
    return { ...draft, selectedPeople: draft.selectedPeople.filter((item) => item.id !== person.id), limitAttempted: false };
  }
  if (draft.selectedPeople.length >= MAX_COLLABORATION_PEOPLE) {
    return { ...draft, limitAttempted: true };
  }
  return { ...draft, selectedPeople: [...draft.selectedPeople, person], limitAttempted: false };
}

export function useCollaborationSelection(availableCount: number, scopeKey = ''): CollaborationSelectionState {
  const [draft, setDraft] = useState<DraftSelection>(() => createIdleDraft(scopeKey));
  const active = draft.scopeKey === scopeKey ? draft : createIdleDraft(scopeKey);
  const selectedIds = useMemo(() => new Set(active.selectedPeople.map((person) => person.id)), [active.selectedPeople]);
  const isSelected = useCallback((personId: number) => selectedIds.has(personId), [selectedIds]);
  const startSelection = useCallback(() => {
    if (availableCount <= 0) return;
    setDraft({ scopeKey, isSelecting: true, selectedPeople: [], limitAttempted: false, wasCancelled: false });
  }, [availableCount, scopeKey]);
  const cancelSelection = useCallback(() => setDraft(createIdleDraft(scopeKey, true)), [scopeKey]);
  const togglePerson = useCallback((person: CollaborationPersonSummary) => {
    setDraft((prev) => toggleDraftPerson(prev.scopeKey === scopeKey ? prev : createIdleDraft(scopeKey), person));
  }, [scopeKey]);
  const selectedCount = active.selectedPeople.length;
  return {
    isSelecting: active.isSelecting, selectedPeople: active.selectedPeople, selectedCount,
    maxPeople: MAX_COLLABORATION_PEOPLE, isAtLimit: selectedCount >= MAX_COLLABORATION_PEOPLE,
    limitAttempted: active.limitAttempted, wasCancelled: active.wasCancelled,
    canStart: availableCount > 0, canExplore: selectedCount >= 1 && selectedCount <= MAX_COLLABORATION_PEOPLE,
    isSelected, startSelection, cancelSelection, togglePerson,
  };
}
