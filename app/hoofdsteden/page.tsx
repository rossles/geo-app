"use client";

import Quiz from "@/components/Quiz";
import { Country, flagEmoji } from "@/data/countries";
import { Question } from "@/lib/game";

const getCapital = (c: Country) => c.capital;

export default function HoofdstedenPage() {
  return (
    <Quiz
      title="Raad de hoofdstad"
      emoji="🏛️"
      getValue={getCapital}
      renderPrompt={(country) => (
        <div>
          <p>Wat is de hoofdstad van:</p>
          <p className="country-name">
            {flagEmoji(country.code)} {country.name}
          </p>
        </div>
      )}
      renderReviewItem={(q: Question) => (
        <>
          {flagEmoji(q.country.code)} {q.country.name}:{" "}
          <strong>{q.country.capital}</strong>
        </>
      )}
    />
  );
}
