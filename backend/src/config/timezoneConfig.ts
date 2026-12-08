export const DEFAULT_APP_TIMEZONE = 'America/Sao_Paulo';

export function loadTimezoneConfig(): string {
  const configured = process.env.APP_TIMEZONE?.trim();
  if (!configured) {
    return DEFAULT_APP_TIMEZONE;
  }
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: configured });
    return configured;
  } catch {
    throw new Error(`APP_TIMEZONE must be a valid IANA time zone: ${configured}`);
  }
}
