export type SeriesShareMessageKey =
  | 'seriesShares.invalidSeriesId'
  | 'seriesShares.invalidRecipients'
  | 'seriesShares.recipientMustBeFriend'
  | 'seriesShares.noteTooLong'
  | 'seriesShares.invalidShareId'
  | 'seriesShares.notFound';

export const EN_SERIES_SHARE_MESSAGES: Record<SeriesShareMessageKey, string> = {
  'seriesShares.invalidSeriesId': 'Series ID must be a positive integer.',
  'seriesShares.invalidRecipients': 'Select between 1 and 50 valid friend recipients.',
  'seriesShares.recipientMustBeFriend': 'All recipients must be active accepted friends.',
  'seriesShares.noteTooLong': 'Recommendation note must be a string of 280 characters or fewer.',
  'seriesShares.invalidShareId': 'Recommendation ID must be a valid UUID.',
  'seriesShares.notFound': 'Recommendation not found.',
};

export const PT_BR_SERIES_SHARE_MESSAGES: Record<SeriesShareMessageKey, string> = {
  'seriesShares.invalidSeriesId': 'O ID da série deve ser um número inteiro positivo.',
  'seriesShares.invalidRecipients': 'Selecione entre 1 e 50 amigos válidos para recomendar.',
  'seriesShares.recipientMustBeFriend': 'Todos os destinatários devem ser amigos ativos aceitos.',
  'seriesShares.noteTooLong': 'A nota da recomendação deve ter no máximo 280 caracteres.',
  'seriesShares.invalidShareId': 'O ID da recomendação deve ser um UUID válido.',
  'seriesShares.notFound': 'Recomendação não encontrada.',
};
