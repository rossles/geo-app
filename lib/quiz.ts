import { cities, City } from "../data/cities";
import { curatedQuestions } from "../data/quiz";
import type { QuizQuestion } from "../data/quiz";
import { distanceKm } from "./geo";

export type { QuizQuestion } from "../data/quiz";

const POPULATION_RANGES = [
  "minder dan 100.000",
  "100.000 tot 250.000",
  "250.000 tot 500.000",
  "500.000 tot 1 miljoen",
  "meer dan 1 miljoen",
];

const CATEGORY_ORDER = [
  "Voetbal",
  "Monument",
  "Bekende persoon",
  "Boek",
  "Land",
  "Geografie",
  "Inwoners",
];

function populationRangeIndex(population: number) {
  if (population < 100_000) return 0;
  if (population < 250_000) return 1;
  if (population < 500_000) return 2;
  if (population < 1_000_000) return 3;
  return 4;
}

function shuffle<T>(items: T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function populationQuestion(city: City): QuizQuestion {
  const correctRange = populationRangeIndex(city.population);
  const nearbyRanges = cities
    .filter((other) => other.name !== city.name && other.lng <= 40)
    .map((other) => ({
      range: populationRangeIndex(other.population),
      distance: distanceKm(city, other),
    }))
    .sort((a, b) => a.distance - b.distance)
    .map((item) => item.range);
  const distractorRanges: number[] = [];

  for (const range of [...nearbyRanges, 0, 1, 2, 3, 4]) {
    if (
      range !== correctRange &&
      !distractorRanges.includes(range) &&
      distractorRanges.length < 3
    ) {
      distractorRanges.push(range);
    }
  }

  const rangeIndices = [correctRange, ...distractorRanges];
  return {
    city: city.name,
    category: "Inwoners",
    question: `Welke inwonersrange past bij ${city.name}?`,
    answers: rangeIndices.map((index) => POPULATION_RANGES[index]),
    correctIndex: 0,
  };
}

function countryQuestion(city: City): QuizQuestion {
  const otherCountries = [...new Set(cities.map((item) => item.country))].filter(
    (country) => country !== city.country
  );
  const nearbyCountries = cities
    .filter((other) => other.country !== city.country)
    .map((other) => ({
      country: other.country,
      distance: distanceKm(city, other),
    }))
    .sort((a, b) => a.distance - b.distance);
  const distractors: string[] = [];

  for (const country of [
    ...nearbyCountries.map((item) => item.country),
    ...otherCountries,
  ]) {
    if (!distractors.includes(country) && distractors.length < 3) {
      distractors.push(country);
    }
  }

  return {
    city: city.name,
    category: "Land",
    question: `In welk land ligt ${city.name}?`,
    answers: [city.country, ...distractors],
    correctIndex: 0,
  };
}

function nearbyCityQuestion(city: City): QuizQuestion {
  const nearby = cities
    .filter((other) => other.name !== city.name)
    .map((other) => ({
      name: other.name,
      distance: distanceKm(city, other),
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 4);

  return {
    city: city.name,
    category: "Geografie",
    question: `Welke van deze plaatsen ligt het dichtst bij ${city.name}?`,
    answers: nearby.map((item) => item.name),
    correctIndex: 0,
  };
}

export function getQuizQuestion(
  city: City,
  previousCategory?: string | null
): QuizQuestion {
  const pool = [
    ...curatedQuestions.filter((question) => question.city === city.name),
    countryQuestion(city),
    nearbyCityQuestion(city),
    populationQuestion(city),
  ];
  const availableCategories = [...new Set(pool.map((question) => question.category))];
  const previousIndex = previousCategory
    ? CATEGORY_ORDER.indexOf(previousCategory)
    : -1;
  let selectedCategory: string | undefined;

  for (let offset = 1; offset <= CATEGORY_ORDER.length; offset++) {
    const index =
      (previousIndex + offset + CATEGORY_ORDER.length) % CATEGORY_ORDER.length;
    const category = CATEGORY_ORDER[index];
    if (availableCategories.includes(category) && category !== previousCategory) {
      selectedCategory = category;
      break;
    }
  }

  selectedCategory ??=
    availableCategories.find((category) => category !== previousCategory) ??
    availableCategories[0];
  const categoryPool = pool.filter(
    (question) => question.category === selectedCategory
  );
  const selected = categoryPool[Math.floor(Math.random() * categoryPool.length)];
  const correctAnswer = selected.answers[selected.correctIndex];
  const answers =
    selected.category === "Inwoners"
      ? [...selected.answers].sort(
          (a, b) => POPULATION_RANGES.indexOf(a) - POPULATION_RANGES.indexOf(b)
        )
      : shuffle(selected.answers);

  return {
    ...selected,
    answers,
    correctIndex: answers.indexOf(correctAnswer),
  };
}
