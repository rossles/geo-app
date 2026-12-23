import { Country, countries } from "@/data/countries";

export type Question = {
  country: Country;
  options: string[];
  answer: string;
};

export const DEFAULT_ROUND_SIZE = 10;
export const ROUND_SIZE_OPTIONS = [10, 20];
export const OPTIONS_PER_QUESTION = 4;

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function pickOptions(country: Country, getValue: (c: Country) => string): string[] {
  const wrong = shuffle(countries.filter((c) => c.code !== country.code))
    .slice(0, OPTIONS_PER_QUESTION - 1)
    .map(getValue);
  return shuffle([getValue(country), ...wrong]);
}

export function createRound(
  getValue: (c: Country) => string,
  size: number = DEFAULT_ROUND_SIZE
): Question[] {
  return shuffle(countries)
    .slice(0, Math.min(size, countries.length))
    .map((country) => ({
      country,
      options: pickOptions(country, getValue),
      answer: getValue(country),
    }));
}
