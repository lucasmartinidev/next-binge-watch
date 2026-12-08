import type { Locale } from '@/types/locale';
import type {
  AdminListStreamingServicesFilter,
  CreateStreamingServiceInput,
  StreamingService,
  UpdateStreamingServiceInput,
} from '@/types/streamingService';
import { apiRequest } from './apiClient';

function buildAdminListPath(filter: AdminListStreamingServicesFilter): string {
  const params = new URLSearchParams();
  if (filter.status && filter.status !== 'all') {
    params.set('status', filter.status);
  }
  const trimmedQuery = filter.query?.trim();
  if (trimmedQuery) {
    params.set('q', trimmedQuery);
  }
  const queryString = params.toString();
  return queryString ? `/api/admin/streaming-services?${queryString}` : '/api/admin/streaming-services';
}

export async function listActiveStreamingServices(locale: Locale): Promise<StreamingService[]> {
  const response = await apiRequest<{ services: StreamingService[] }>('/api/streaming-services', { locale });
  return response.services;
}

export async function listAdminStreamingServices(
  filter: AdminListStreamingServicesFilter,
  locale: Locale,
  signal?: AbortSignal,
): Promise<StreamingService[]> {
  const response = await apiRequest<{ services: StreamingService[] }>(buildAdminListPath(filter), { locale, signal });
  return response.services;
}

export async function createStreamingService(
  input: CreateStreamingServiceInput,
  locale: Locale,
): Promise<StreamingService> {
  const response = await apiRequest<{ service: StreamingService }>('/api/admin/streaming-services', {
    method: 'POST',
    locale,
    body: input,
  });
  return response.service;
}

export async function updateStreamingService(
  serviceId: string,
  patch: UpdateStreamingServiceInput,
  locale: Locale,
): Promise<StreamingService> {
  const response = await apiRequest<{ service: StreamingService }>(
    `/api/admin/streaming-services/${encodeURIComponent(serviceId)}`,
    { method: 'PATCH', locale, body: patch },
  );
  return response.service;
}

export function deleteStreamingService(serviceId: string, locale: Locale): Promise<void> {
  return apiRequest<void>(`/api/admin/streaming-services/${encodeURIComponent(serviceId)}`, {
    method: 'DELETE',
    locale,
  });
}
