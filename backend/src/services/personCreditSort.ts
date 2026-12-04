import type { PersonSeriesCredit } from '../types/person';

export type CreditSortInput = {
  credit: PersonSeriesCredit;
  premiered?: string | null;
};

type ParsedPremiere = {
  year: number;
  yearText: string;
  fullDate: string | null;
};

const YEAR_PATTERN = /^\d{4}$/;
const FULL_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_OFFSET = 1;

function parseFullDate(trimmed: string): ParsedPremiere | null {
  const match = FULL_DATE_PATTERN.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const candidate = new Date(Date.UTC(year, month - MONTH_OFFSET, day));
  const isValid = candidate.getUTCFullYear() === year
    && candidate.getUTCMonth() === month - MONTH_OFFSET
    && candidate.getUTCDate() === day;
  if (!isValid) return null;
  return { year, yearText: match[1], fullDate: trimmed };
}

function parsePremiere(premiered?: string | null): ParsedPremiere | null {
  if (!premiered) return null;
  const trimmed = premiered.trim();
  if (!trimmed) return null;
  if (YEAR_PATTERN.test(trimmed)) {
    return { year: Number(trimmed), yearText: trimmed, fullDate: null };
  }
  return parseFullDate(trimmed);
}

function compareParsedPremieres(a: ParsedPremiere | null, b: ParsedPremiere | null): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  if (a.year !== b.year) return b.year - a.year;
  if (a.fullDate === b.fullDate) return 0;
  if (!a.fullDate) return 1;
  if (!b.fullDate) return -1;
  return b.fullDate > a.fullDate ? 1 : -1;
}

export function extractPremieredYear(premiered?: string | null): string | null {
  return parsePremiere(premiered)?.yearText ?? null;
}

export function sortPersonCredits(entries: ReadonlyArray<CreditSortInput>): PersonSeriesCredit[] {
  return [...entries]
    .map((entry) => ({ credit: entry.credit, parsed: parsePremiere(entry.premiered) }))
    .sort((left, right) => compareParsedPremieres(left.parsed, right.parsed))
    .map((item) => item.credit);
}
