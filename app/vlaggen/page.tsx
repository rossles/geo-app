"use client";

import Image from "next/image";
import Quiz from "@/components/Quiz";
import { Country } from "@/data/countries";

const getName = (c: Country) => c.name;

export default function VlaggenPage() {
  return (
    <Quiz
      title="Raad de vlag"
      emoji="🚩"
      getValue={getName}
      promptLabel="vlag van"
      renderPrompt={(country) => (
        <div>
          <p>Welk land hoort bij deze vlag?</p>
          <Image
            className="flag-img"
            src={`https://flagcdn.com/w320/${country.code}.png`}
            alt="Te raden vlag"
            width={320}
            height={213}
            priority
          />
        </div>
      )}
    />
  );
}
