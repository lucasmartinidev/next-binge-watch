import { useState } from 'react';
import { Lock } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ProfileAvatar } from '@/components/profile/ProfileAvatar';
import { useI18n } from '@/hooks/useI18n';
import { LIST_COLOR_STYLES } from '@/styles/listPalette';
import { ApiClientError } from '@/types/api';
import type { CreateFriendCircleInput, FriendCircleSummary } from '@/types/friendCircle';
import type { FriendItem } from '@/types/friendship';
import { CircleFormModal } from './CircleFormModal';
import { CircleMembersModal } from './CircleMembersModal';

type Props = {
  circles: FriendCircleSummary[];
  friends: FriendItem[];
  saving: boolean;
  onCreate: (input: CreateFriendCircleInput) => Promise<unknown>;
  onUpdate: (id: string, input: CreateFriendCircleInput) => Promise<unknown>;
  onDelete: (id: string) => Promise<void>;
  onSaveMembers: (circleId: string, friendUserIds: string[]) => Promise<unknown>;
};

function CircleCard({ circle, onMembers, onEdit, onDelete }: { circle: FriendCircleSummary; onMembers: () => void; onEdit: () => void; onDelete: () => void }) {
  const { t } = useI18n();
  const style = LIST_COLOR_STYLES[circle.color];
  return (
    <li className={`flex flex-col justify-between gap-3 rounded-card border bg-ds-surface p-4 ${style.border}`}>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className={`h-3 w-3 shrink-0 rounded-full ${style.swatch}`} aria-hidden="true" />
            <h3 className="truncate font-display text-base font-bold text-ds-text">{circle.name}</h3>
          </div>
          <span className="shrink-0 text-xs font-semibold text-ds-muted">{t('circlesMemberCount').replace('{count}', String(circle.memberCount))}</span>
        </div>
        {circle.description ? <p className="text-xs text-ds-muted">{circle.description}</p> : null}
        {circle.members.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {circle.members.slice(0, 4).map((m) => <ProfileAvatar key={m.userId} displayName={m.displayName} username={m.username} avatarColor={m.avatarColor} size="sm" />)}
            {circle.members.length > 4 ? <span className="text-xs font-semibold text-ds-muted">+{circle.members.length - 4}</span> : null}
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onMembers} className="min-h-[36px] rounded-control border border-ds-accent/40 px-3 py-1 text-xs font-semibold text-ds-accent hover:bg-ds-accent/10">{t('circlesManageMembers')}</button>
        <button type="button" onClick={onEdit} className="min-h-[36px] rounded-control border border-ds-border px-3 py-1 text-xs font-semibold text-ds-text hover:bg-ds-elevated">{t('circlesEditButton')}</button>
        <button type="button" onClick={onDelete} className="min-h-[36px] rounded-control border border-rose-400/50 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-500/20">{t('circlesDeleteButton')}</button>
      </div>
    </li>
  );
}

export function CirclesPanel({ circles, friends, saving, onCreate, onUpdate, onDelete, onSaveMembers }: Props) {
  const { t } = useI18n();
  const [formTarget, setFormTarget] = useState<FriendCircleSummary | 'new' | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [membersTarget, setMembersTarget] = useState<FriendCircleSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FriendCircleSummary | null>(null);
  const openForm = (target: FriendCircleSummary | 'new') => { setFormError(null); setFormTarget(target); };
  const closeForm = () => { setFormError(null); setFormTarget(null); };
  const handleSaveCircle = async (input: CreateFriendCircleInput) => {
    setFormError(null);
    try {
      await (formTarget === 'new' ? onCreate(input) : onUpdate((formTarget as FriendCircleSummary).id, input));
      closeForm();
    } catch (err: unknown) {
      setFormError(err instanceof ApiClientError ? err.message : t('genericError'));
    }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-ds-border bg-ds-surface/80 p-4">
        <p className="flex items-center gap-2 text-xs text-ds-muted"><Lock className="h-4 w-4 shrink-0 text-ds-accent" aria-hidden="true" /><span>{t('circlesPrivacyNote')}</span></p>
        <button type="button" onClick={() => openForm('new')} className="min-h-[40px] rounded-control bg-ds-accent px-4 py-2 text-sm font-semibold text-ds-ink shadow-neon">{t('circlesNewButton')}</button>
      </div>
      {circles.length === 0 ? (
        <div className="rounded-card border border-ds-border bg-ds-surface p-6 text-center space-y-2">
          <h2 className="font-display text-lg font-bold text-ds-text">{t('circlesEmptyTitle')}</h2>
          <p className="text-sm text-ds-muted">{t('circlesEmptyBody')}</p>
          <p className="text-xs font-semibold text-ds-accent">{t('circlesExamplesLabel')}</p>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">{circles.map((c) => <CircleCard key={c.id} circle={c} onMembers={() => setMembersTarget(c)} onEdit={() => openForm(c)} onDelete={() => setDeleteTarget(c)} />)}</ul>
      )}
      {formTarget !== null ? <CircleFormModal key={formTarget === 'new' ? 'new' : formTarget.id} isOpen circle={formTarget === 'new' ? null : formTarget} busy={saving} error={formError} onClose={closeForm} onSave={handleSaveCircle} /> : null}
      {membersTarget ? <CircleMembersModal key={membersTarget.id} isOpen circle={membersTarget} friends={friends} busy={saving} onClose={() => setMembersTarget(null)} onSave={async (id, ids) => { await onSaveMembers(id, ids); setMembersTarget(null); }} /> : null}
      <ConfirmDialog isOpen={deleteTarget !== null} title={t('circlesConfirmDeleteTitle')} description={t('circlesConfirmDeleteBody').replace('{name}', deleteTarget?.name ?? '')} confirmLabel={t('circlesDeleteButton')} busy={saving} tone="danger" onCancel={() => setDeleteTarget(null)} onConfirm={() => { if (deleteTarget) void onDelete(deleteTarget.id).then(() => setDeleteTarget(null)); }} />
    </div>
  );
}
