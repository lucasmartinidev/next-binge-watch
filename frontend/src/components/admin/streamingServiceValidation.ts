import type { TranslationKey } from '@/i18n/en';

const MAX_NAME_LENGTH = 120;
const MAX_URL_LENGTH = 2048;
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

export type StreamingFormValues = {
  name: string;
  websiteUrl: string;
  logoUrl: string;
};

export function isValidHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return ALLOWED_PROTOCOLS.has(parsed.protocol) && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function validateStreamingServiceForm(
  values: StreamingFormValues,
  t: (key: TranslationKey) => string,
): string | null {
  const cleanName = values.name.trim();
  if (!cleanName || cleanName.length > MAX_NAME_LENGTH) {
    return t('adminStreamingNameRequiredError');
  }
  if (!isValidHttpUrl(values.websiteUrl)) {
    return t('adminStreamingWebsiteInvalidError');
  }
  if (values.logoUrl.trim() && !isValidHttpUrl(values.logoUrl)) {
    return t('adminStreamingLogoInvalidError');
  }
  return null;
}
