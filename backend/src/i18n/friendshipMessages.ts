export type FriendshipMessageKey =
  | 'friendships.userNotFound'
  | 'friendships.requestNotFound'
  | 'friendships.notFriends'
  | 'friendships.blockNotFound'
  | 'friendships.invalidUsernameLookup'
  | 'friendships.invalidUserId'
  | 'friendships.invalidRequestId'
  | 'friendships.messageTooLong'
  | 'friendships.cannotTargetSelf'
  | 'friendships.alreadyFriends'
  | 'friendships.requestAlreadySent'
  | 'friendships.incomingRequestExists'
  | 'friendships.userBlockedByMe';

export const EN_FRIENDSHIP_MESSAGES: Record<FriendshipMessageKey, string> = {
  'friendships.userNotFound': 'User not found.',
  'friendships.requestNotFound': 'Friend request not found.',
  'friendships.notFriends': 'You are not friends with this user.',
  'friendships.blockNotFound': 'User is not blocked.',
  'friendships.invalidUsernameLookup': 'Enter an exact username to search.',
  'friendships.invalidUserId': 'Invalid user identifier.',
  'friendships.invalidRequestId': 'Invalid friend request identifier.',
  'friendships.messageTooLong': 'Invite message must be 200 characters or fewer.',
  'friendships.cannotTargetSelf': 'You cannot perform this action on yourself.',
  'friendships.alreadyFriends': 'You are already friends with this user.',
  'friendships.requestAlreadySent': 'A friend request has already been sent to this user.',
  'friendships.incomingRequestExists': 'This user has already sent you a friend request. Accept their incoming request instead.',
  'friendships.userBlockedByMe': 'Unblock this user before sending a friend request.',
};

export const PT_BR_FRIENDSHIP_MESSAGES: Record<FriendshipMessageKey, string> = {
  'friendships.userNotFound': 'Usuário não encontrado.',
  'friendships.requestNotFound': 'Solicitação de amizade não encontrada.',
  'friendships.notFriends': 'Vocês não são amigos.',
  'friendships.blockNotFound': 'Este usuário não está bloqueado.',
  'friendships.invalidUsernameLookup': 'Informe um nome de usuário exato para buscar.',
  'friendships.invalidUserId': 'Identificador de usuário inválido.',
  'friendships.invalidRequestId': 'Identificador de solicitação de amizade inválido.',
  'friendships.messageTooLong': 'A mensagem do convite deve ter no máximo 200 caracteres.',
  'friendships.cannotTargetSelf': 'Você não pode realizar esta ação consigo mesmo.',
  'friendships.alreadyFriends': 'Vocês já são amigos.',
  'friendships.requestAlreadySent': 'Já existe um convite de amizade enviado para este usuário.',
  'friendships.incomingRequestExists': 'Este usuário já enviou um convite para você. Aceite o convite recebido.',
  'friendships.userBlockedByMe': 'Desbloqueie este usuário antes de enviar um convite de amizade.',
};
