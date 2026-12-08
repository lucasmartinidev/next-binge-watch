import { useCallback, useEffect, useState } from 'react';
import { isAbortError, toErrorMessage } from '@/hooks/asyncErrors';
import { useI18n } from '@/hooks/useI18n';
import { listActiveStreamingServices } from '@/services/streamingServiceApi';
import {
  createSubscription,
  deleteSubscription,
  inactivateSubscription,
  listSubscriptions,
  updateSubscription,
} from '@/services/subscriptionApi';
import type { StreamingService } from '@/types/streamingService';
import type {
  CreateSubscriptionInput,
  SubscriptionStatusFilter,
  SubscriptionSummary,
  UpdateSubscriptionInput,
  UserSubscription,
} from '@/types/subscription';

const EMPTY_SUMMARY: SubscriptionSummary = {
  activeCount: 0,
  inactiveCount: 0,
  pricedActiveCount: 0,
  unpricedActiveCount: 0,
  estimatedMonthlySpend: 0,
  currency: 'BRL',
  activeServiceIds: [],
};

function useSubscriptionsQuery(statusFilter: SubscriptionStatusFilter) {
  const { locale, t } = useI18n();
  const [subscriptions, setSubscriptions] = useState<UserSubscription[]>([]);
  const [summary, setSummary] = useState<SubscriptionSummary>(EMPTY_SUMMARY);
  const [activeServices, setActiveServices] = useState<StreamingService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchAll = useCallback(async (signal?: AbortSignal, silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [subRes, catalogRes] = await Promise.all([listSubscriptions(statusFilter, locale, signal), listActiveStreamingServices(locale)]);
      if (signal?.aborted) return;
      setSubscriptions(subRes.subscriptions);
      setSummary(subRes.summary);
      setActiveServices(catalogRes);
    } catch (err: unknown) {
      if (!isAbortError(err)) setError(toErrorMessage(err, t('genericError')));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [locale, statusFilter, t]);
  useEffect(() => {
    const controller = new AbortController();
    void fetchAll(controller.signal);
    return () => controller.abort();
  }, [fetchAll]);
  return { subscriptions, summary, activeServices, loading, error, setError, load: () => fetchAll(undefined, false), refresh: () => fetchAll(undefined, true) };
}

function useSubscriptionActions(
  refresh: () => Promise<void>,
  setError: (message: string | null) => void,
) {
  const { locale, t } = useI18n();
  const [busyId, setBusyId] = useState<string | null>(null);
  const createItem = async (input: CreateSubscriptionInput) => {
    const created = await createSubscription(input, locale);
    await refresh();
    return created;
  };
  const updateItem = async (id: string, patch: UpdateSubscriptionInput) => {
    const updated = await updateSubscription(id, patch, locale);
    await refresh();
    return updated;
  };
  const inactivateItem = async (id: string, endDate: string) => {
    const updated = await inactivateSubscription(id, endDate, locale);
    await refresh();
    return updated;
  };
  const deleteItem = async (id: string) => {
    setBusyId(id);
    setError(null);
    try { await deleteSubscription(id, locale); await refresh(); }
    catch (err: unknown) { setError(toErrorMessage(err, t('genericError'))); }
    finally { setBusyId(null); }
  };
  return { busyId, createItem, updateItem, inactivateItem, deleteItem };
}

export function useSubscriptions() {
  const [statusFilter, setStatusFilter] = useState<SubscriptionStatusFilter>('all');
  const queryState = useSubscriptionsQuery(statusFilter);
  const actions = useSubscriptionActions(queryState.refresh, queryState.setError);
  return { ...queryState, ...actions, statusFilter, setStatusFilter };
}
