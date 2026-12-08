export type WatchStreamingMessageKey =
  | 'watchStreamings.notFound'
  | 'watchStreamings.serviceInactive'
  | 'watchStreamings.invalidStatus'
  | 'watchStreamings.invalidStartedAt'
  | 'watchStreamings.startedAtRequired'
  | 'watchStreamings.futureStartedAt'
  | 'watchStreamings.invalidFinishedAt'
  | 'watchStreamings.finishedAtRequired'
  | 'watchStreamings.finishedAtNotAllowed'
  | 'watchStreamings.futureFinishedAt'
  | 'watchStreamings.finishedBeforeStarted'
  | 'watchStreamings.invalidUpdate'
  | 'watchStreamings.seriesNotTracked';

export const EN_WATCH_STREAMING_MESSAGES: Record<WatchStreamingMessageKey, string> = {
  'watchStreamings.notFound': 'Watch streaming record not found.',
  'watchStreamings.serviceInactive': 'Only active streaming services can be selected.',
  'watchStreamings.invalidStatus': 'Watch status must be want_to_watch, watching, or watched.',
  'watchStreamings.invalidStartedAt': 'Start date must be a valid calendar date in YYYY-MM-DD format.',
  'watchStreamings.startedAtRequired': 'Start date is required when watch status is Watching or Watched.',
  'watchStreamings.futureStartedAt': 'Start date cannot be in the future for Watching or Watched.',
  'watchStreamings.invalidFinishedAt': 'Finish date must be a valid calendar date in YYYY-MM-DD format.',
  'watchStreamings.finishedAtRequired': 'Finish date is required when watch status is Watched.',
  'watchStreamings.finishedAtNotAllowed': 'Finish date can only be set when watch status is Watched.',
  'watchStreamings.futureFinishedAt': 'Finish date cannot be in the future.',
  'watchStreamings.finishedBeforeStarted': 'Finish date cannot be earlier than start date.',
  'watchStreamings.invalidUpdate': 'Provide at least one valid watch streaming field to update.',
  'watchStreamings.seriesNotTracked': 'Add the series to at least one list before attaching a streaming service.',
};

export const PT_BR_WATCH_STREAMING_MESSAGES: Record<WatchStreamingMessageKey, string> = {
  'watchStreamings.notFound': 'Registro de streaming assistido não encontrado.',
  'watchStreamings.serviceInactive': 'Apenas serviços de streaming ativos podem ser selecionados.',
  'watchStreamings.invalidStatus': 'O status de acompanhamento deve ser Quero Assistir, Assistindo ou Assistida.',
  'watchStreamings.invalidStartedAt': 'A data de início deve ser uma data válida no formato AAAA-MM-DD.',
  'watchStreamings.startedAtRequired': 'A data de início é obrigatória quando o status é Assistindo ou Assistida.',
  'watchStreamings.futureStartedAt': 'A data de início não pode estar no futuro para Assistindo ou Assistida.',
  'watchStreamings.invalidFinishedAt': 'A data de término deve ser uma data válida no formato AAAA-MM-DD.',
  'watchStreamings.finishedAtRequired': 'A data de término é obrigatória quando o status é Assistida.',
  'watchStreamings.finishedAtNotAllowed': 'A data de término só pode ser informada quando o status é Assistida.',
  'watchStreamings.futureFinishedAt': 'A data de término não pode estar no futuro.',
  'watchStreamings.finishedBeforeStarted': 'A data de término não pode ser anterior à data de início.',
  'watchStreamings.invalidUpdate': 'Informe pelo menos um campo válido do registro de streaming para atualizar.',
  'watchStreamings.seriesNotTracked': 'Adicione a série a pelo menos uma lista antes de vincular um serviço de streaming.',
};
