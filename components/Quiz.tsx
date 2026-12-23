"use client";

import { useState } from "react";
import Link from "next/link";
import {
  createRound,
  Question,
  ROUND_SIZE_OPTIONS,
} from "@/lib/game";
import { Country } from "@/data/countries";

type QuizProps = {
  title: string;
  emoji: string;
  getValue: (c: Country) => string;
  renderPrompt: (country: Country) => React.ReactNode;
  renderReviewItem: (q: Question) => React.ReactNode;
};

type Phase = "start" | "playing" | "finished";

export default function Quiz({
  title,
  emoji,
  getValue,
  renderPrompt,
  renderReviewItem,
}: QuizProps) {
  const [phase, setPhase] = useState<Phase>("start");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [wrongAnswers, setWrongAnswers] = useState<Question[]>([]);

  const question = questions[index];

  function startRound(size: number) {
    setQuestions(createRound(getValue, size));
    setIndex(0);
    setScore(0);
    setPicked(null);
    setWrongAnswers([]);
    setPhase("playing");
  }

  function choose(option: string) {
    if (picked !== null) return;
    setPicked(option);
    if (option === question.answer) {
      setScore((s) => s + 1);
    } else {
      setWrongAnswers((w) => [...w, question]);
    }
  }

  function next() {
    setPicked(null);
    if (index + 1 >= questions.length) {
      setPhase("finished");
    } else {
      setIndex((i) => i + 1);
    }
  }

  return (
    <main className="quiz">
      <Link href="/" className="back-link">
        ← Alle spellen
      </Link>
      <h1>
        {emoji} {title}
      </h1>

      {phase === "start" && (
        <section className="card result-card">
          <h2>Kies je ronde</h2>
          <p className="result-text">
            Hoeveel vragen wil je spelen? De landen worden elke ronde opnieuw
            geschud.
          </p>
          <div className="round-options">
            {ROUND_SIZE_OPTIONS.map((size) => (
              <button
                key={size}
                className="btn primary"
                onClick={() => startRound(size)}
              >
                {size} vragen
              </button>
            ))}
          </div>
        </section>
      )}

      {phase === "playing" && (
        <section className="card">
          <div className="progress">
            Vraag {index + 1} van {questions.length} · Score: {score}
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${(index / questions.length) * 100}%` }}
            />
          </div>

          <div className="prompt">{renderPrompt(question.country)}</div>

          <div className="options">
            {question.options.map((option) => {
              let style = "option";
              if (picked !== null) {
                if (option === question.answer) style += " correct";
                else if (option === picked) style += " wrong";
              }
              return (
                <button
                  key={option}
                  className={style}
                  onClick={() => choose(option)}
                >
                  {option}
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div className="feedback">
              <p>
                {picked === question.answer
                  ? "✅ Goed!"
                  : `❌ Fout, het juiste antwoord is ${question.answer}.`}
              </p>
              <button className="btn primary" onClick={next}>
                {index + 1 === questions.length
                  ? "Bekijk resultaat"
                  : "Volgende vraag →"}
              </button>
            </div>
          )}
        </section>
      )}

      {phase === "finished" && (
        <section className="card result-card">
          <h2>Klaar!</h2>
          <p className="score-big">
            Je score: {score} / {questions.length}
          </p>
          <p className="result-text">
            {score === questions.length
              ? "Perfect, alles goed! 🎉"
              : score >= questions.length / 2
                ? "Goed gedaan! Op naar een perfect rondje."
                : "Oefening baart kunst, probeer nog een keer!"}
          </p>
          {wrongAnswers.length > 0 && (
            <div className="review">
              <h3>Om te onthouden:</h3>
              <ul>
                {wrongAnswers.map((q) => (
                  <li key={q.country.code}>{renderReviewItem(q)}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="round-options">
            <button
              className="btn primary"
              onClick={() => startRound(questions.length)}
            >
              Speel nog een ronde
            </button>
            <button className="btn secondary" onClick={() => setPhase("start")}>
              Kies andere ronde
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
