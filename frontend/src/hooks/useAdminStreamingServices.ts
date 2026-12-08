import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { isAbortError, toErrorMessage } from '@/hooks/asyncErrors';
import { useI18n } from '@/hooks/useI18n';
import { createStreamingService, deleteStreamingService, listAdminStreamingServices, updateStreamingService } from '@/services/streamingServiceApi';
import type { CreateStreamingServiceInput, StreamingService, StreamingServiceStatusFilter, UpdateStreamingServiceInput } from '@/types/streamingService';

type CatalogStateOps = {
  status: StreamingServiceStatusFilter;
  query: string;
  setServices: Dispatch<SetStateAction<StreamingService[]>>;
  setError: Dispatch<SetStateAction<string | null>>;
};

function matchesStatus(isActive: boolean, status: StreamingServiceStatusFilter): boolean {
  if (status === 'active') return isActive;
  if (status === 'inactive') return !isActive;
  return true;
}

function sortAndFilter(list: StreamingService[], status: StreamingServiceStatusFilter, query: string): StreamingService[] {
  const trimmed = query.trim().toLowerCase();
  return [...list]
    .filter((item) => matchesStatus(item.isActive, status))
    .filter((item) => (!trimmed ? true : item.name.toLowerCase().includes(trimmed)))
    .sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
}

function useCatalogQuery(status: StreamingServiceStatusFilter, query: string) {
  const { locale, t } = useI18n();
  const [services, setServices] = useState<StreamingService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      setServices(await listAdminStreamingServices({ status, query }, locale, signal));
    } catch (err: unknown) {
      if (!isAbortError(err)) setError(toErrorMessage(err, t('genericError')));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [locale, query, status, t]);
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);
  return { services, setServices, loading, error, setError, load };
}

function useCatalogMutations(ops: CatalogStateOps) {
  const { locale, t } = useI18n();
  const [busyId, setBusyId] = useState<string | null>(null);
  const runBusy = async (serviceId: string, action: () => Promise<void>) => {
    setBusyId(serviceId);
    ops.setError(null);
    try { await action(); }
    catch (err: unknown) { ops.setError(toErrorMessage(err, t('genericError'))); }
    finally { setBusyId(null); }
  };
  const createService = async (input: CreateStreamingServiceInput) => {
    const created = await createStreamingService(input, locale);
    ops.setError(null);
    ops.setServices((prev) => sortAndFilter([...prev, created], ops.status, ops.query));
  };
  const updateService = async (serviceId: string, patch: UpdateStreamingServiceInput) => {
    const updated = await updateStreamingService(serviceId, patch, locale);
    ops.setError(null);
    ops.setServices((prev) => sortAndFilter(prev.map((x) => (x.id === serviceId ? updated : x)), ops.status, ops.query));
  };
  const toggleActive = (serviceId: string, isActive: boolean) =>
    runBusy(serviceId, async () => updateService(serviceId, { isActive }));
  const deleteService = (serviceId: string) =>
    runBusy(serviceId, async () => {
      await deleteStreamingService(serviceId, locale);
      ops.setServices((prev) => prev.filter((item) => item.id !== serviceId));
    });
  return { busyId, createService, updateService, toggleActive, deleteService };
}

export function useAdminStreamingServices() {
  const [statusFilter, setStatusFilter] = useState<StreamingServiceStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const queryState = useCatalogQuery(statusFilter, searchQuery);
  const mutations = useCatalogMutations({
    status: statusFilter,
    query: searchQuery,
    setServices: queryState.setServices,
    setError: queryState.setError,
  });
  return { ...queryState, ...mutations, statusFilter, searchQuery, setStatusFilter, setSearchQuery };
}
