"use client";

import Quiz from "@/components/Quiz";
import { Country } from "@/data/countries";

const getCapital = (c: Country) => c.capital;

export default function HoofdstedenPage() {
  return (
    <Quiz
      title="Raad de hoofdstad"
      emoji="🏛️"
      getValue={getCapital}
      promptLabel="hoofdstad van"
      renderPrompt={(country) => (
        <div>
          <p>Wat is de hoofdstad van:</p>
          <p className="country-name">
            {country.flag} {country.name}
          </p>
        </div>
      )}
    />
  );
}
