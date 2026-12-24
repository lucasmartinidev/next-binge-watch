export type UserProfileMessageKey =
  | 'profile.notFound'
  | 'profile.invalidUpdate'
  | 'profile.invalidDisplayName'
  | 'profile.invalidBio'
  | 'profile.invalidAvatarColor'
  | 'profile.invalidCountry'
  | 'profile.invalidVisibility'
  | 'profile.invalidAudioPreference'
  | 'profile.invalidPreferredAudioLanguage';

export const EN_USER_PROFILE_MESSAGES: Record<UserProfileMessageKey, string> = {
  'profile.notFound': 'User profile not found.',
  'profile.invalidUpdate': 'Provide at least one valid profile or privacy field to update.',
  'profile.invalidDisplayName': 'Display name must be at most 60 characters.',
  'profile.invalidBio': 'Bio must be at most 280 characters.',
  'profile.invalidAvatarColor': 'Selected avatar color is not supported.',
  'profile.invalidCountry': 'Country must be a valid 2-letter uppercase ISO code (e.g., BR, US).',
  'profile.invalidVisibility': 'Visibility settings must use valid keys and values (private, friends, or public).',
  'profile.invalidAudioPreference': 'Audio preference must be a valid watching mode or null.',
  'profile.invalidPreferredAudioLanguage': 'Preferred audio language must be a supported language code or null.',
};

export const PT_BR_USER_PROFILE_MESSAGES: Record<UserProfileMessageKey, string> = {
  'profile.notFound': 'Perfil de usuário não encontrado.',
  'profile.invalidUpdate': 'Informe pelo menos um campo válido de perfil ou privacidade para atualizar.',
  'profile.invalidDisplayName': 'O nome de exibição deve ter no máximo 60 caracteres.',
  'profile.invalidBio': 'A bio deve ter no máximo 280 caracteres.',
  'profile.invalidAvatarColor': 'A cor de avatar selecionada não é suportada.',
  'profile.invalidCountry': 'O país deve ser um código ISO de 2 letras (ex.: BR, US).',
  'profile.invalidVisibility': 'As configurações de visibilidade devem usar chaves e valores válidos (private, friends ou public).',
  'profile.invalidAudioPreference': 'A preferência de áudio deve ser um modo válido ou nulo.',
  'profile.invalidPreferredAudioLanguage': 'O idioma de áudio preferido deve ser um código de idioma suportado ou nulo.',
};
