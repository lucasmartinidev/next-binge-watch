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
  canStart: boolean;
  canExplore: boolean;
  isSelected: (personId: number) => boolean;
  startSelection: () => void;
  cancelSelection: () => void;
  togglePerson: (person: CollaborationPersonSummary) => void;
};

export function useCollaborationSelection(availableCount: number): CollaborationSelectionState {
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedPeople, setSelectedPeople] = useState<CollaborationPersonSummary[]>([]);
  const [limitAttempted, setLimitAttempted] = useState(false);
  const selectedIds = useMemo(() => new Set(selectedPeople.map((person) => person.id)), [selectedPeople]);
  const isSelected = useCallback((personId: number) => selectedIds.has(personId), [selectedIds]);
  const startSelection = useCallback(() => {
    if (availableCount <= 0) return;
    setIsSelecting(true);
    setSelectedPeople([]);
    setLimitAttempted(false);
  }, [availableCount]);
  const cancelSelection = useCallback(() => {
    setIsSelecting(false);
    setSelectedPeople([]);
    setLimitAttempted(false);
  }, []);
  const togglePerson = useCallback((person: CollaborationPersonSummary) => {
    if (selectedIds.has(person.id)) {
      setSelectedPeople((prev) => prev.filter((item) => item.id !== person.id));
      setLimitAttempted(false);
      return;
    }
    if (selectedPeople.length >= MAX_COLLABORATION_PEOPLE) {
      setLimitAttempted(true);
      return;
    }
    setSelectedPeople((prev) => (prev.length >= MAX_COLLABORATION_PEOPLE || prev.some((item) => item.id === person.id) ? prev : [...prev, person]));
    setLimitAttempted(false);
  }, [selectedIds, selectedPeople.length]);
  return {
    isSelecting, selectedPeople, selectedCount: selectedPeople.length, maxPeople: MAX_COLLABORATION_PEOPLE,
    isAtLimit: selectedPeople.length >= MAX_COLLABORATION_PEOPLE, limitAttempted,
    canStart: availableCount > 0, canExplore: selectedPeople.length >= 1 && selectedPeople.length <= MAX_COLLABORATION_PEOPLE,
    isSelected, startSelection, cancelSelection, togglePerson,
  };
}
