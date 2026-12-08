import { useEffect, useState } from 'react';
import { useI18n } from '@/hooks/useI18n';
import { listActiveStreamingServices } from '@/services/streamingServiceApi';
import type { StreamingService } from '@/types/streamingService';

export function useActiveStreamingServices(): StreamingService[] {
  const { locale } = useI18n();
  const [services, setServices] = useState<StreamingService[]>([]);
  useEffect(() => {
    let active = true;
    listActiveStreamingServices(locale)
      .then((rows) => { if (active) setServices(rows); })
      .catch(() => {});
    return () => { active = false; };
  }, [locale]);
  return services;
}
