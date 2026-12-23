"use client";

import Image from "next/image";
import Quiz from "@/components/Quiz";
import { Country, flagEmoji } from "@/data/countries";
import { Question } from "@/lib/game";

const getName = (c: Country) => c.name;

export default function VlaggenPage() {
  return (
    <Quiz
      title="Raad de vlag"
      emoji="🚩"
      getValue={getName}
      renderPrompt={(country) => (
        <div>
          <p>Welk land hoort bij deze vlag?</p>
          <div className="flag-wrapper">
            <Image
              src={`https://flagcdn.com/w320/${country.code}.png`}
              alt="Te raden vlag"
              fill
              sizes="(max-width: 640px) 90vw, 320px"
              style={{ objectFit: "contain" }}
              priority
            />
          </div>
        </div>
      )}
      renderReviewItem={(q: Question) => (
        <>
          {flagEmoji(q.country.code)} vlag van <strong>{q.country.name}</strong>
        </>
      )}
    />
  );
}
