import { randomUUID } from 'node:crypto';
import type { DatabaseClient } from './database';

type QueryRunner = Pick<DatabaseClient, 'query'>;

export type StreamingServiceSeedItem = {
  name: string;
  websiteUrl: string;
};

export const DEFAULT_COUNTRY_CODES = ['BR'] as const;

export const INITIAL_STREAMING_SERVICES: readonly StreamingServiceSeedItem[] = [
  { name: 'Apple TV+', websiteUrl: 'https://tv.apple.com' },
  { name: 'Disney+', websiteUrl: 'https://www.disneyplus.com' },
  { name: 'Globoplay', websiteUrl: 'https://globoplay.globo.com' },
  { name: 'Max', websiteUrl: 'https://www.max.com' },
  { name: 'Netflix', websiteUrl: 'https://www.netflix.com' },
  { name: 'Prime Video', websiteUrl: 'https://www.primevideo.com' },
];

function escapeSqlLiteral(value: string): string {
  return value.replace(/'/g, "''");
}

export function buildSeedStreamingServicesSql(): string {
  const countriesLiteral = `ARRAY['${DEFAULT_COUNTRY_CODES.join("','")}']::text[]`;
  const tuples = INITIAL_STREAMING_SERVICES.map(
    (item) =>
      `('${randomUUID()}', '${escapeSqlLiteral(item.name)}', '${escapeSqlLiteral(item.websiteUrl)}', NULL, ${countriesLiteral}, TRUE)`,
  ).join(',\n');
  return `INSERT INTO streaming_services (id, name, website_url, logo_url, countries, is_active)\nVALUES ${tuples}\nON CONFLICT DO NOTHING;`;
}

export async function seedStreamingServices(runner: QueryRunner): Promise<void> {
  const countries = [...DEFAULT_COUNTRY_CODES];
  for (const item of INITIAL_STREAMING_SERVICES) {
    await runner.query(
      `INSERT INTO streaming_services (id, name, website_url, logo_url, countries, is_active)
       VALUES ($1, $2, $3, NULL, $4::text[], TRUE)
       ON CONFLICT DO NOTHING`,
      [randomUUID(), item.name, item.websiteUrl, countries],
    );
  }
}
