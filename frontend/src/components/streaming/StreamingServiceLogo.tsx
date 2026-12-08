import { useState } from 'react';
import { useI18n } from '@/hooks/useI18n';

type StreamingServiceLogoProps = {
  name: string;
  logoUrl: string | null;
  size?: 'sm' | 'md' | 'lg';
};

const SIZE_CLASSES: Record<NonNullable<StreamingServiceLogoProps['size']>, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
};

function getServiceMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0]?.[0] ?? ''}${words[1]?.[0] ?? ''}`.toUpperCase();
  }
  const compact = name.replace(/\s+/g, '');
  return (compact.slice(0, 2) || 'ST').toUpperCase();
}

function isRenderableHttpUrl(url: string | null): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function StreamingServiceLogo({ name, logoUrl, size = 'md' }: StreamingServiceLogoProps) {
  const { t } = useI18n();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const altText = `${name.trim() || t('adminStreamingColLogo')} ${t('adminStreamingLogoSuffix')}`;
  const boxClass = `${SIZE_CLASSES[size]} shrink-0 overflow-hidden rounded-control border border-ds-border bg-ds-elevated`;
  if (isRenderableHttpUrl(logoUrl) && failedUrl !== logoUrl) {
    return (
      <div className={`${boxClass} flex items-center justify-center bg-white/5 p-1`}>
        <img
          src={logoUrl}
          alt={altText}
          loading="lazy"
          onError={() => setFailedUrl(logoUrl)}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }
  return (
    <span
      role="img"
      aria-label={altText}
      className={`${boxClass} inline-flex items-center justify-center bg-ds-accent/15 font-display font-bold tracking-wider text-ds-accent`}
    >
      {getServiceMonogram(name)}
    </span>
  );
}
