import { StreamingServiceLogo } from '@/components/streaming/StreamingServiceLogo';
import { useI18n } from '@/hooks/useI18n';
import type { TranslationKey } from '@/i18n/en';

type StreamingServiceFormFieldsProps = {
  isEditing: boolean;
  name: string;
  websiteUrl: string;
  logoUrl: string;
  saving: boolean;
  hasError: boolean;
  onNameChange: (value: string) => void;
  onWebsiteChange: (value: string) => void;
  onLogoChange: (value: string) => void;
  onClose: () => void;
};

const FIELD_CLASS =
  'min-h-[40px] w-full rounded-control border border-ds-border bg-ds-void/80 px-3 text-sm text-ds-text placeholder:text-ds-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent';

function getSubmitLabel(saving: boolean, isEditing: boolean, t: (key: TranslationKey) => string): string {
  if (saving) return t('adminStreamingSaving');
  return isEditing ? t('adminStreamingSaveEdit') : t('adminStreamingSaveCreate');
}

function LogoPreviewSection({ name, logoUrl }: { name: string; logoUrl: string }) {
  const { t } = useI18n();
  const normalizedLogo = logoUrl.trim() ? logoUrl.trim() : null;
  return (
    <div className="flex items-center gap-3 rounded-control border border-ds-border bg-ds-void/50 p-3">
      <StreamingServiceLogo name={name || 'Streaming'} logoUrl={normalizedLogo} size="lg" />
      <div className="min-w-0">
        <p className="text-xs font-semibold text-ds-text">{t('adminStreamingLogoPreviewLabel')}</p>
        <p className="text-xs text-ds-muted">{t('adminStreamingLogoFallbackNotice')}</p>
      </div>
    </div>
  );
}

function FormActionButtons({ isEditing, saving, onClose }: { isEditing: boolean; saving: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const submitLabel = getSubmitLabel(saving, isEditing, t);
  return (
    <div className="flex justify-end gap-2 pt-2">
      <button type="button" onClick={onClose} className="min-h-[40px] rounded-control border border-ds-border px-4 py-1.5 text-sm font-semibold text-ds-muted hover:text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">{t('adminCancelButton')}</button>
      <button type="submit" disabled={saving} aria-busy={saving} className="min-h-[40px] rounded-control bg-ds-accent px-4 py-1.5 text-sm font-bold text-ds-ink shadow-neon disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">{submitLabel}</button>
    </div>
  );
}

export function StreamingServiceFormFields(props: StreamingServiceFormFieldsProps) {
  const { t } = useI18n();
  const describedBy = props.hasError ? 'streaming-form-error' : undefined;
  return (
    <>
      <div className="space-y-1">
        <label htmlFor="streaming-name" className="block text-sm font-medium text-ds-text">{t('adminStreamingNameLabel')}</label>
        <input id="streaming-name" type="text" required maxLength={120} autoFocus value={props.name} placeholder={t('adminStreamingNamePlaceholder')} aria-invalid={props.hasError} aria-describedby={describedBy} onChange={(e) => props.onNameChange(e.target.value)} className={FIELD_CLASS} />
      </div>
      <div className="space-y-1">
        <label htmlFor="streaming-website" className="block text-sm font-medium text-ds-text">{t('adminStreamingWebsiteLabel')}</label>
        <input id="streaming-website" type="url" required maxLength={2048} value={props.websiteUrl} placeholder={t('adminStreamingWebsitePlaceholder')} aria-invalid={props.hasError} aria-describedby={describedBy} onChange={(e) => props.onWebsiteChange(e.target.value)} className={FIELD_CLASS} />
      </div>
      <div className="space-y-1">
        <label htmlFor="streaming-logo" className="block text-sm font-medium text-ds-text">{t('adminStreamingLogoLabel')}</label>
        <input id="streaming-logo" type="url" maxLength={2048} value={props.logoUrl} placeholder={t('adminStreamingLogoPlaceholder')} aria-invalid={props.hasError} aria-describedby={describedBy} onChange={(e) => props.onLogoChange(e.target.value)} className={FIELD_CLASS} />
      </div>
      <LogoPreviewSection name={props.name} logoUrl={props.logoUrl} />
      <div className="flex items-center justify-between rounded-control border border-ds-border bg-ds-void/40 px-3 py-2">
        <div>
          <p className="text-xs font-semibold text-ds-text">{t('adminStreamingCountriesLabel')}</p>
          <p className="text-xs text-ds-muted">{t('adminStreamingCountriesDefaultNotice')}</p>
        </div>
        <span className="rounded border border-ds-border bg-ds-elevated px-2 py-0.5 text-xs font-bold text-ds-accent">BR</span>
      </div>
      <FormActionButtons isEditing={props.isEditing} saving={props.saving} onClose={props.onClose} />
    </>
  );
}
