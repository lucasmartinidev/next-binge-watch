export type SharedListMessageKey =
  | 'sharedLists.notFound'
  | 'sharedLists.shareNotFound'
  | 'sharedLists.invalidVisibility'
  | 'sharedLists.invalidRecipients'
  | 'sharedLists.recipientMustBeFriend';

export const EN_SHARED_LIST_MESSAGES: Record<SharedListMessageKey, string> = {
  'sharedLists.notFound': 'List not found.',
  'sharedLists.shareNotFound': 'Shared list entry not found.',
  'sharedLists.invalidVisibility': 'List visibility must be private, selected, friends, or public.',
  'sharedLists.invalidRecipients': 'Recipient IDs must be an array of valid user UUIDs.',
  'sharedLists.recipientMustBeFriend': 'Only active accepted friends can receive a direct list share.',
};

export const PT_BR_SHARED_LIST_MESSAGES: Record<SharedListMessageKey, string> = {
  'sharedLists.notFound': 'Lista não encontrada.',
  'sharedLists.shareNotFound': 'Compartilhamento de lista não encontrado.',
  'sharedLists.invalidVisibility': 'A visibilidade da lista deve ser private, selected, friends ou public.',
  'sharedLists.invalidRecipients': 'Os IDs de destinatários devem ser uma lista de UUIDs válidos.',
  'sharedLists.recipientMustBeFriend': 'Apenas amigos ativos e aceitos podem receber listas compartilhadas diretamente.',
};
