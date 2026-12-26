import { City } from "../data/cities";
import { curatedQuestions } from "../data/quiz";
import type { QuizQuestion } from "../data/quiz";

export type { QuizQuestion } from "../data/quiz";

const CATEGORY_ORDER = [
  "Voetbal",
  "Sport",
  "Monument",
  "Architectuur",
  "Historische figuren",
  "Boek",
  "Muziek",
  "Festivals en evenementen",
  "Jubileum",
  "Rivier",
  "Park",
  "Geschiedenis",
  "Drank",
  "Auto",
  "Lekkernij",
];

const QUIZ_CITY_NAMES = new Set(curatedQuestions.map((question) => question.city));

export function hasQuizQuestion(cityName: string) {
  return QUIZ_CITY_NAMES.has(cityName);
}

function shuffle<T>(items: T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function getQuizQuestion(
  city: City,
  previousCategory?: string | null
): QuizQuestion | null {
  const pool = curatedQuestions.filter((question) => question.city === city.name);
  if (pool.length === 0) return null;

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
  const answers = shuffle(selected.answers);

  return {
    ...selected,
    answers,
    correctIndex: answers.indexOf(correctAnswer),
  };
}
