import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useFriendCircles } from '@/hooks/useFriendCircles';
import { useFriendsHub } from '@/hooks/useFriendsHub';
import { useI18n } from '@/hooks/useI18n';
import { createSeriesShares } from '@/services/seriesShareApi';
import { ApiClientError } from '@/types/api';
import { ShareSeriesDialog } from './ShareSeriesModalContent';

export type ShareSeriesModalProps = {
  isOpen: boolean;
  series: { id: number; name: string };
  onClose: () => void;
  onShared?: (deliveredCount: number) => void;
};

export function ShareSeriesModal({ isOpen, series, onClose, onShared }: ShareSeriesModalProps) {
  const { locale, t } = useI18n();
  const { friends, loading } = useFriendsHub();
  const { circles } = useFriendCircles();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEscapeKey(isOpen, onClose);
  if (!isOpen) return null;
  const handleSubmit = async () => {
    if (selectedIds.length === 0) { setError(t('seriesShareNeedRecipient')); return; }
    setSubmitting(true);
    setError(null);
    try {
      const res = await createSeriesShares({ seriesId: series.id, recipientUserIds: selectedIds, note: note.trim() || null }, locale);
      setSelectedIds([]);
      setNote('');
      onShared?.(res.deliveredCount);
      onClose();
    } catch (err: unknown) { setError(err instanceof ApiClientError ? err.message : t('genericError')); } finally { setSubmitting(false); }
  };
  return createPortal(
    <ShareSeriesDialog seriesName={series.name} loading={loading} friends={friends} circles={circles} selectedIds={selectedIds} note={note} submitting={submitting} error={error} onSelectIds={(ids) => { setError(null); setSelectedIds(ids); }} onChangeNote={setNote} onClose={onClose} onSubmit={() => void handleSubmit()} />,
    document.body,
  );
}
