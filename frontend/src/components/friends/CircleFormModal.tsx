import { useId, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useI18n } from '@/hooks/useI18n';
import { LIST_COLOR_IDS, LIST_COLOR_STYLES } from '@/styles/listPalette';
import type { CreateFriendCircleInput, FriendCircleColor, FriendCircleSummary } from '@/types/friendCircle';

type Props = {
  isOpen: boolean;
  circle: FriendCircleSummary | null;
  busy?: boolean;
  error?: string | null;
  onClose: () => void;
  onSave: (input: CreateFriendCircleInput) => Promise<void>;
};

const MAX_NAME = 50;
const MAX_DESC = 140;

function ColorSwatches({ color, onSelect }: { color: FriendCircleColor; onSelect: (c: FriendCircleColor) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {LIST_COLOR_IDS.map((c) => (
        <button key={c} type="button" aria-label={c} aria-pressed={color === c} onClick={() => onSelect(c)} className={`h-7 w-7 rounded-full ${LIST_COLOR_STYLES[c].swatch} ${color === c ? `ring-2 ring-offset-2 ring-offset-ds-surface ${LIST_COLOR_STYLES[c].ring}` : 'opacity-70 hover:opacity-100'}`} />
      ))}
    </div>
  );
}

export function CircleFormModal({ isOpen, circle, busy = false, error = null, onClose, onSave }: Props) {
  const { t } = useI18n();
  const titleId = useId();
  const errorId = useId();
  const dialogRef = useDialogFocus(isOpen);
  const [name, setName] = useState(circle?.name ?? '');
  const [color, setColor] = useState<FriendCircleColor>(circle?.color ?? 'cyan');
  const [description, setDescription] = useState(circle?.description ?? '');
  const [localError, setLocalError] = useState<string | null>(null);
  useEscapeKey(isOpen && !busy, onClose);
  if (!isOpen) return null;
  const activeError = localError ?? error;
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    if (!trimmedName || trimmedName.length > MAX_NAME) { setLocalError(t('circlesFormNameRequired')); return; }
    if (trimmedDesc.length > MAX_DESC) { setLocalError(t('circlesFormDescriptionTooLong')); return; }
    setLocalError(null);
    await onSave({ name: trimmedName, color, description: trimmedDesc || null });
  };
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="w-full max-w-md rounded-card border border-ds-accent/35 bg-ds-surface p-5 shadow-neon outline-none">
        <h2 id={titleId} className="font-display text-lg font-bold text-ds-text">{circle ? t('circlesFormEditTitle') : t('circlesFormCreateTitle')}</h2>
        <form onSubmit={(e) => { void handleSubmit(e); }} className="mt-4 space-y-4">
          <div>
            <label htmlFor="circle-name-input" className="mb-1 block text-xs font-semibold text-ds-muted">{t('circlesFormNameLabel')}</label>
            <input id="circle-name-input" type="text" value={name} onChange={(e) => { setName(e.target.value); setLocalError(null); }} placeholder={t('circlesFormNamePlaceholder')} aria-invalid={Boolean(activeError)} aria-describedby={activeError ? errorId : undefined} className="w-full rounded-control border border-ds-border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none" />
          </div>
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-ds-muted">{t('circlesFormColorLabel')}</span>
            <ColorSwatches color={color} onSelect={setColor} />
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs font-semibold text-ds-muted">
              <label htmlFor="circle-desc-input">{t('circlesFormDescriptionLabel')}</label>
              <span>{t('circlesFormDescriptionCounter').replace('{count}', String(description.trim().length))}</span>
            </div>
            <textarea id="circle-desc-input" rows={2} value={description} onChange={(e) => { setDescription(e.target.value); setLocalError(null); }} placeholder={t('circlesFormDescriptionPlaceholder')} className="w-full rounded-control border border-ds-border bg-ds-elevated px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none" />
          </div>
          {activeError ? <p id={errorId} role="alert" className="text-sm text-rose-300">{activeError}</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" disabled={busy} onClick={onClose} className="min-h-[40px] rounded-control border border-ds-border px-4 py-2 text-sm font-semibold text-ds-muted hover:bg-ds-elevated disabled:opacity-50">{t('circlesFormCancel')}</button>
            <button type="submit" disabled={busy} className="min-h-[40px] rounded-control bg-ds-accent px-4 py-2 text-sm font-semibold text-ds-ink shadow-neon disabled:opacity-50">{busy ? t('circlesFormSaving') : t('circlesFormSave')}</button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
