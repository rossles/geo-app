import { cities, City } from "../data/cities";
import { curatedQuestions } from "../data/quiz";
import type { QuizQuestion } from "../data/quiz";
import { distanceKm } from "./geo";

export type { QuizQuestion } from "../data/quiz";

type PopulationRange = {
  label: string;
  min: number;
  max?: number;
};

const POPULATION_RANGES: PopulationRange[] = [
  { label: "minder dan 100.000", min: 0, max: 100_000 },
  { label: "100.000 tot 250.000", min: 100_000, max: 250_000 },
  { label: "250.000 tot 500.000", min: 250_000, max: 500_000 },
  { label: "500.000 tot 1 miljoen", min: 500_000, max: 1_000_000 },
  { label: "meer dan 1 miljoen", min: 1_000_000 },
];

const NL_POPULATION_RANGES: PopulationRange[] = [
  { label: "25.000 tot 50.000", min: 25_000, max: 50_000 },
  { label: "50.000 tot 100.000", min: 50_000, max: 100_000 },
  { label: "100.000 tot 250.000", min: 100_000, max: 250_000 },
  { label: "250.000+", min: 250_000 },
];

const CATEGORY_ORDER = [
  "Voetbal",
  "Monument",
  "Bekende persoon",
  "Boek",
  "Geografie",
  "Inwoners",
];

function populationRangeIndex(
  population: number,
  ranges: PopulationRange[]
) {
  return ranges.findIndex(
    (range) =>
      population >= range.min &&
      (range.max === undefined || population < range.max)
  );
}

function shuffle<T>(items: T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function populationQuestion(
  city: City,
  ranges: PopulationRange[]
): QuizQuestion {
  const correctRange = populationRangeIndex(city.population, ranges);
  const nearbyRanges = cities
    .filter((other) => other.name !== city.name && other.lng <= 40)
    .map((other) => ({
      range: populationRangeIndex(other.population, ranges),
      distance: distanceKm(city, other),
    }))
    .filter((item) => item.range >= 0)
    .sort((a, b) => a.distance - b.distance)
    .map((item) => item.range);
  const distractorRanges: number[] = [];

  for (const range of [
    ...nearbyRanges,
    ...ranges.map((_, index) => index),
  ]) {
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
    answers: rangeIndices.map((index) => ranges[index].label),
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
  previousCategory?: string | null,
  populationRangeMode: "standard" | "nl" = "standard"
): QuizQuestion {
  const ranges =
    populationRangeMode === "nl" &&
    populationRangeIndex(city.population, NL_POPULATION_RANGES) >= 0
      ? NL_POPULATION_RANGES
      : POPULATION_RANGES;
  const rangeLabels = ranges.map((range) => range.label);
  const pool = [
    ...curatedQuestions.filter((question) => question.city === city.name),
    nearbyCityQuestion(city),
    populationQuestion(city, ranges),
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
          (a, b) => rangeLabels.indexOf(a) - rangeLabels.indexOf(b)
        )
      : shuffle(selected.answers);

  return {
    ...selected,
    answers,
    correctIndex: answers.indexOf(correctAnswer),
  };
}
