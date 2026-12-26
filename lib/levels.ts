import { cities } from "../data/cities";

export const MAX_LNG = 40;

export function destinationCities(
  minPopulation: number,
  country: string | null
) {
  return cities.filter(
    (city) =>
      city.population >= minPopulation &&
      city.lng <= MAX_LNG &&
      (country === null || city.country === country)
  );
}
