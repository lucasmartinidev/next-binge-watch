export type FriendCircleMessageKey =
  | 'circles.notFound'
  | 'circles.invalidId'
  | 'circles.invalidName'
  | 'circles.invalidColor'
  | 'circles.descriptionTooLong'
  | 'circles.invalidUpdate'
  | 'circles.invalidMemberIds'
  | 'circles.invalidCircleIds'
  | 'circles.memberMustBeFriend'
  | 'circles.nameTaken';

export const EN_FRIEND_CIRCLE_MESSAGES: Record<FriendCircleMessageKey, string> = {
  'circles.notFound': 'Circle not found.',
  'circles.invalidId': 'Invalid circle identifier.',
  'circles.invalidName': 'Circle name must be between 1 and 50 characters.',
  'circles.invalidColor': 'Circle color must be a valid palette token.',
  'circles.descriptionTooLong': 'Circle description must be 140 characters or fewer.',
  'circles.invalidUpdate': 'Provide at least one valid circle field to update.',
  'circles.invalidMemberIds': 'Member IDs must be an array of valid user UUIDs.',
  'circles.invalidCircleIds': 'Circle IDs must be an array of valid circle UUIDs.',
  'circles.memberMustBeFriend': 'Only active accepted friends can be added to a circle.',
  'circles.nameTaken': 'You already have a circle with that name.',
};

export const PT_BR_FRIEND_CIRCLE_MESSAGES: Record<FriendCircleMessageKey, string> = {
  'circles.notFound': 'Círculo não encontrado.',
  'circles.invalidId': 'Identificador de círculo inválido.',
  'circles.invalidName': 'O nome do círculo deve ter entre 1 e 50 caracteres.',
  'circles.invalidColor': 'A cor do círculo deve ser um token válido da paleta.',
  'circles.descriptionTooLong': 'A descrição do círculo deve ter no máximo 140 caracteres.',
  'circles.invalidUpdate': 'Informe pelo menos um campo válido do círculo para atualizar.',
  'circles.invalidMemberIds': 'Os IDs de membros devem ser uma lista de UUIDs válidos.',
  'circles.invalidCircleIds': 'Os IDs de círculos devem ser uma lista de UUIDs válidos.',
  'circles.memberMustBeFriend': 'Apenas amigos ativos e aceitos podem ser adicionados a um círculo.',
  'circles.nameTaken': 'Você já possui um círculo com este nome.',
};
