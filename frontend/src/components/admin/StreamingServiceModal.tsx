import { useId, useState, type FormEvent } from 'react';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useI18n } from '@/hooks/useI18n';
import type { CreateStreamingServiceInput, StreamingService } from '@/types/streamingService';
import { StreamingServiceFormFields } from './StreamingServiceFormFields';
import { validateStreamingServiceForm } from './streamingServiceValidation';

type StreamingServiceModalProps = {
  isOpen: boolean;
  service: StreamingService | null;
  onClose: () => void;
  onSubmit: (values: CreateStreamingServiceInput) => Promise<void>;
};

export function StreamingServiceModal({ isOpen, service, onClose, onSubmit }: StreamingServiceModalProps) {
  const { t } = useI18n();
  const titleId = useId();
  const [name, setName] = useState(service?.name ?? '');
  const [websiteUrl, setWebsiteUrl] = useState(service?.websiteUrl ?? '');
  const [logoUrl, setLogoUrl] = useState(service?.logoUrl ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEscapeKey(isOpen && !saving, onClose);
  if (!isOpen) return null;
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validationError = validateStreamingServiceForm({ name, websiteUrl, logoUrl }, t);
    if (validationError) { setError(validationError); return; }
    setError(null);
    setSaving(true);
    try { await onSubmit({ name: name.trim(), websiteUrl: websiteUrl.trim(), logoUrl: logoUrl.trim() ? logoUrl.trim() : null }); onClose(); }
    catch (err: unknown) { setError(err instanceof Error ? err.message : t('genericError')); }
    finally { setSaving(false); }
  };
  return (
    <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md">
      <div className="w-full max-w-md rounded-card border border-ds-border bg-ds-surface p-6 shadow-card space-y-4">
        <h2 id={titleId} className="font-display text-xl font-bold text-ds-text">{service ? t('adminStreamingEditTitle') : t('adminStreamingCreateTitle')}</h2>
        {error ? <p id="streaming-form-error" role="alert" className="rounded-control border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-sm text-rose-200">{error}</p> : null}
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5" noValidate><StreamingServiceFormFields isEditing={Boolean(service)} name={name} websiteUrl={websiteUrl} logoUrl={logoUrl} saving={saving} hasError={Boolean(error)} onNameChange={setName} onWebsiteChange={setWebsiteUrl} onLogoChange={setLogoUrl} onClose={onClose} /></form>
      </div>
    </div>
  );
}
