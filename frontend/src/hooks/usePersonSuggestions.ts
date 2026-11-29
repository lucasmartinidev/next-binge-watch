import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { suggestCollaborationPeople } from '@/services/collaborationService';
import type { CollaborationPersonSuggestion } from '@/types/collaboration';
import type { Locale } from '@/types/locale';
import { isAbortError, toErrorMessage } from './asyncErrors';
import { useI18n } from './useI18n';

export const SUGGEST_DEBOUNCE_MS = 300;
const EMPTY_SUGGESTIONS: CollaborationPersonSuggestion[] = [];

type FetchStateSetters = {
  setSuggestions: Dispatch<SetStateAction<CollaborationPersonSuggestion[]>>;
  setLoading: Dispatch<SetStateAction<boolean>>;
  setError: Dispatch<SetStateAction<string | null>>;
};

function scheduleSuggestionFetch(input: {
  query: string;
  locale: Locale;
  fallbackError: string;
  setters: FetchStateSetters;
}): () => void {
  const controller = new AbortController();
  input.setters.setLoading(true);
  input.setters.setError(null);
  const timerId = setTimeout(async () => {
    try {
      const res = await suggestCollaborationPeople({ query: input.query, locale: input.locale, signal: controller.signal });
      input.setters.setSuggestions(res.items);
      input.setters.setLoading(false);
    } catch (err: unknown) {
      if (isAbortError(err)) return;
      input.setters.setSuggestions(EMPTY_SUGGESTIONS);
      input.setters.setError(toErrorMessage(err, input.fallbackError));
      input.setters.setLoading(false);
    }
  }, SUGGEST_DEBOUNCE_MS);
  return () => {
    clearTimeout(timerId);
    controller.abort();
  };
}

export function usePersonSuggestions(input: { query: string; disabled: boolean }) {
  const { locale, t } = useI18n();
  const [suggestions, setSuggestions] = useState<CollaborationPersonSuggestion[]>(EMPTY_SUGGESTIONS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const trimmed = input.query.trim();
    if (input.disabled || trimmed.length === 0) {
      setSuggestions(EMPTY_SUGGESTIONS);
      setLoading(false);
      setError(null);
      return;
    }
    return scheduleSuggestionFetch({
      query: trimmed,
      locale,
      fallbackError: t('collaborationsSuggestError'),
      setters: { setSuggestions, setLoading, setError },
    });
  }, [input.query, input.disabled, locale, t]);
  return { suggestions, loading, error };
}
