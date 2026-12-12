import { useCallback, useState } from 'react';
import { useI18n } from './useI18n';
import { ApiClientError } from '@/types/api';
import { lookupUserByUsername } from '@/services/friendshipApi';
import type { UsernameLookupResult } from '@/types/friendship';

export function useUsernameLookup() {
  const { locale, t } = useI18n();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<UsernameLookupResult | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const search = useCallback(async (override?: string) => {
    const raw = (override ?? query).trim();
    const clean = raw.startsWith('@') ? raw.slice(1).trim() : raw;
    if (!clean) {
      setError(t('friendsLookupValidationEmpty'));
      setResult(null);
      setNotFound(false);
      return;
    }
    setSearching(true);
    setError(null);
    setNotFound(false);
    try {
      setResult(await lookupUserByUsername(raw, locale));
    } catch (err: unknown) {
      setResult(null);
      if (err instanceof ApiClientError && err.status === 404) {
        setNotFound(true);
        return;
      }
      setError(err instanceof ApiClientError ? err.message : t('genericError'));
    } finally {
      setSearching(false);
    }
  }, [locale, query, t]);

  const clear = useCallback(() => {
    setQuery('');
    setResult(null);
    setError(null);
    setNotFound(false);
  }, []);

  return { query, setQuery, result, searching, error, notFound, search, clear };
}
