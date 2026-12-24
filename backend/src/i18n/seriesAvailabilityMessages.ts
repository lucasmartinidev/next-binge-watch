export type SeriesAvailabilityMessageKey =
  | 'seriesAvailability.notFound'
  | 'seriesAvailability.forbidden'
  | 'seriesAvailability.serviceInactive'
  | 'seriesAvailability.invalidCountryCode'
  | 'seriesAvailability.invalidAvailableFrom'
  | 'seriesAvailability.invalidAvailableTo'
  | 'seriesAvailability.availableToBeforeFrom'
  | 'seriesAvailability.invalidUpdate'
  | 'seriesAvailability.duplicateOpenEntry'
  | 'seriesAvailability.invalidLanguageList'
  | 'seriesAvailability.subtitledOnlyConflict';

export const EN_SERIES_AVAILABILITY_MESSAGES: Record<SeriesAvailabilityMessageKey, string> = {
  'seriesAvailability.notFound': 'Series availability entry not found.',
  'seriesAvailability.forbidden': 'Only the contributor or an administrator can modify or remove this entry.',
  'seriesAvailability.serviceInactive': 'Only active streaming services can be selected.',
  'seriesAvailability.invalidCountryCode': 'Country code must be a valid 2-letter uppercase ISO code.',
  'seriesAvailability.invalidAvailableFrom': 'Available-from date must be a valid calendar date in YYYY-MM-DD format.',
  'seriesAvailability.invalidAvailableTo': 'Available-to date must be a valid calendar date in YYYY-MM-DD format.',
  'seriesAvailability.availableToBeforeFrom': 'Available-to date cannot be earlier than available-from date.',
  'seriesAvailability.invalidUpdate': 'Provide at least one valid availability field to update.',
  'seriesAvailability.duplicateOpenEntry':
    'An open-ended availability entry already exists for this series and streaming service in this country.',
  'seriesAvailability.invalidLanguageList':
    'Languages must be a list of supported language codes.',
  'seriesAvailability.subtitledOnlyConflict':
    'An entry marked as subtitled only cannot include dubbed audio languages.',
};

export const PT_BR_SERIES_AVAILABILITY_MESSAGES: Record<SeriesAvailabilityMessageKey, string> = {
  'seriesAvailability.notFound': 'Registro de disponibilidade da série não encontrado.',
  'seriesAvailability.forbidden': 'Apenas o autor ou um administrador pode alterar ou remover este registro.',
  'seriesAvailability.serviceInactive': 'Apenas serviços de streaming ativos podem ser selecionados.',
  'seriesAvailability.invalidCountryCode': 'O código do país deve ser uma sigla ISO de 2 letras maiúsculas.',
  'seriesAvailability.invalidAvailableFrom': 'A data de início da disponibilidade deve ser válida no formato AAAA-MM-DD.',
  'seriesAvailability.invalidAvailableTo': 'A data de fim da disponibilidade deve ser válida no formato AAAA-MM-DD.',
  'seriesAvailability.availableToBeforeFrom': 'A data de fim não pode ser anterior à data de início da disponibilidade.',
  'seriesAvailability.invalidUpdate': 'Informe pelo menos um campo válido da disponibilidade para atualizar.',
  'seriesAvailability.duplicateOpenEntry':
    'Já existe um registro de disponibilidade em aberto para esta série e serviço neste país.',
  'seriesAvailability.invalidLanguageList':
    'Os idiomas devem ser uma lista de códigos de idioma suportados.',
  'seriesAvailability.subtitledOnlyConflict':
    'Um registro marcado como apenas legendado não pode incluir idiomas dublados.',
};
