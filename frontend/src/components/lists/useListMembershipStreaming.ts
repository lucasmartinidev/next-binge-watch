import { useCallback, useEffect, useState } from 'react';
import {
  buildWatchStreamingPayload,
  validateWatchStreamingForm,
  type WatchStreamingFormDraft,
} from '@/components/streaming/watchStreamingUtils';
import { isAbortError } from '@/hooks/asyncErrors';
import { useI18n } from '@/hooks/useI18n';
import type { TranslationKey } from '@/i18n/en';
import { listActiveStreamingServices } from '@/services/streamingServiceApi';
import { listSubscriptions } from '@/services/subscriptionApi';
import type { ListEntityType } from '@/types/list';
import type { Locale } from '@/types/locale';
import type { StreamingService } from '@/types/streamingService';
import type { CreateWatchStreamingInput } from '@/types/watchStreaming';
import type { WatchStatus } from '@/types/watchlist';

type UseListMembershipStreamingOptions = {
  isOpen: boolean;
  entityType: ListEntityType;
  selectedPrimaryStatus: WatchStatus | null;
  onAutoSelectWantToWatch: () => void;
};

function makeEmptyDraft(watchStatus: WatchStatus): WatchStreamingFormDraft {
  return { streamingServiceId: '', watchStatus, startedAt: '', finishedAt: '' };
}

function applyDraftPatch(prev: WatchStreamingFormDraft, patch: Partial<WatchStreamingFormDraft>): WatchStreamingFormDraft {
  const watchStatus = patch.watchStatus ?? prev.watchStatus;
  return { ...prev, ...patch, watchStatus, finishedAt: watchStatus === 'watched' ? (patch.finishedAt ?? prev.finishedAt) : '' };
}

function useCatalogOnExpand(active: boolean, locale: Locale) {
  const [services, setServices] = useState<StreamingService[]>([]);
  const [activeServiceIds, setActiveServiceIds] = useState<string[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    setCatalogLoading(true);
    Promise.all([listActiveStreamingServices(locale), listSubscriptions('active', locale, controller.signal)])
      .then(([catalog, subs]) => {
        if (!controller.signal.aborted) { setServices(catalog); setActiveServiceIds(subs.summary.activeServiceIds); }
      })
      .catch((err: unknown) => { if (!isAbortError(err)) setServices([]); })
      .finally(() => { if (!controller.signal.aborted) setCatalogLoading(false); });
    return () => controller.abort();
  }, [active, locale]);
  return { services, activeServiceIds, catalogLoading };
}

export function useListMembershipStreaming(options: UseListMembershipStreamingOptions) {
  const { isOpen, entityType, selectedPrimaryStatus, onAutoSelectWantToWatch } = options;
  const { locale } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState<WatchStreamingFormDraft>(() => makeEmptyDraft('want_to_watch'));
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);
  const catalog = useCatalogOnExpand(isOpen && entityType === 'series' && expanded, locale);
  const collapse = useCallback(() => { setExpanded(false); setErrorKey(null); }, []);
  useEffect(() => { if (isOpen) collapse(); }, [collapse, isOpen]);
  const toggleExpanded = () => {
    if (expanded) { collapse(); return; }
    if (selectedPrimaryStatus === null) onAutoSelectWantToWatch();
    setDraft(makeEmptyDraft(selectedPrimaryStatus ?? 'want_to_watch'));
    setErrorKey(null);
    setExpanded(true);
  };
  const updateDraft = (patch: Partial<WatchStreamingFormDraft>) => {
    setErrorKey(null);
    setDraft((prev) => applyDraftPatch(prev, patch));
  };
  const resolveSaveStreaming = (): { valid: boolean; watchStreaming?: CreateWatchStreamingInput } => {
    if (!expanded) return { valid: true };
    const nextError = validateWatchStreamingForm(draft);
    if (nextError) { setErrorKey(nextError); return { valid: false }; }
    return { valid: true, watchStreaming: buildWatchStreamingPayload(draft) };
  };
  return { expanded, ...catalog, draft, errorKey, collapse, toggleExpanded, updateDraft, resolveSaveStreaming };
}
