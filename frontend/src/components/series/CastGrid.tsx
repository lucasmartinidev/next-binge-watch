import { toCollaborationPersonSummary } from '@/hooks/collaborationNavigation';
import type { CollaborationSelectionState } from '@/hooks/useCollaborationSelection';
import { useI18n } from '@/hooks/useI18n';
import type { CastMember } from '@/types/series';
import { PersonCreditCard } from './PersonCreditCard';

export function CastGrid({ cast, selection }: { cast: CastMember[]; selection?: CollaborationSelectionState }) {
  const { t } = useI18n();
  const isSelecting = selection?.isSelecting ?? false;
  return (
    <section aria-labelledby="cast-heading" className="space-y-3">
      <h2 id="cast-heading" className="text-lg font-bold text-foreground">{t('seriesCastHeading')}</h2>
      {cast.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('seriesNoCast')}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {cast.map((member) => (
            <li key={`${member.personId}-${member.characterName}`}>
              <PersonCreditCard
                personId={member.personId}
                name={member.name}
                imageUrl={member.imageUrl}
                roleLabel={member.characterName}
                lists={member.lists}
                isSelecting={isSelecting}
                isSelected={selection?.isSelected(member.personId) ?? false}
                onToggle={() => selection?.togglePerson(toCollaborationPersonSummary({ id: member.personId, name: member.name, imageUrl: member.imageUrl }))}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
