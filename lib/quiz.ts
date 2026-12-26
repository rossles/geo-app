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

export function getQuizQuestion(city: City): QuizQuestion {
  const curated = curatedQuestions.filter((question) => question.city === city.name);
  const pool = [...curated, populationQuestion(city)];
  const selected = pool[Math.floor(Math.random() * pool.length)];
  const correctAnswer = selected.answers[selected.correctIndex];
  const answers = shuffle(selected.answers);
  return {
    ...selected,
    answers,
    correctIndex: answers.indexOf(correctAnswer),
  };
}
