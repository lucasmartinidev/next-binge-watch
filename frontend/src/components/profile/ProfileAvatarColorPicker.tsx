import { useI18n } from '@/hooks/useI18n';
import type { TranslationKey } from '@/i18n/en';
import { LIST_COLOR_IDS, LIST_COLOR_STYLES } from '@/styles/listPalette';
import type { ProfileAvatarColor, ProfileVisibility } from '@/types/userProfile';
import { ProfileAvatar } from './ProfileAvatar';
import { VisibilitySelect } from './ProfilePrivacyFields';

const COLOR_LABEL_KEYS: Record<ProfileAvatarColor, TranslationKey> = {
  cyan: 'profileColorCyan',
  violet: 'profileColorViolet',
  pink: 'profileColorPink',
  amber: 'profileColorAmber',
  emerald: 'profileColorEmerald',
  orange: 'profileColorOrange',
  sky: 'profileColorSky',
  yellow: 'profileColorYellow',
};

type ProfileAvatarColorPickerProps = {
  baseId: string;
  username: string;
  displayName: string;
  avatarColor: ProfileAvatarColor;
  visibility: ProfileVisibility;
  onChangeColor: (color: ProfileAvatarColor) => void;
  onChangeVisibility: (value: ProfileVisibility) => void;
};

type SwatchProps = {
  color: ProfileAvatarColor;
  selected: boolean;
  label: string;
  onSelect: () => void;
};

function AvatarColorSwatch({ color, selected, label, onSelect }: SwatchProps) {
  const activeClass = selected ? 'scale-110 border-white ring-2 ring-ds-accent' : 'border-transparent opacity-75 hover:opacity-100';
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={label}
      onClick={onSelect}
      className={`h-8 w-8 rounded-full border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent ${LIST_COLOR_STYLES[color].swatch} ${activeClass}`}
    />
  );
}

export function ProfileAvatarColorPicker(props: ProfileAvatarColorPickerProps) {
  const { t } = useI18n();
  const visWord = t('profileVisibilityGroupLabel');
  const label = t('profileAvatarColorLabel');
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-ds-text">{label}</span>
        <VisibilitySelect id={`${props.baseId}-vis-avatar`} label={visWord} ariaLabel={`${label} — ${visWord}`} value={props.visibility} onChange={props.onChangeVisibility} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <ProfileAvatar displayName={props.displayName.trim() || null} username={props.username} avatarColor={props.avatarColor} size="sm" />
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
          {LIST_COLOR_IDS.map((color) => (
            <AvatarColorSwatch key={color} color={color} selected={props.avatarColor === color} label={t(COLOR_LABEL_KEYS[color])} onSelect={() => props.onChangeColor(color)} />
          ))}
        </div>
      </div>
    </div>
  );
}
