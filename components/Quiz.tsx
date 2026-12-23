"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { createRound, Question, QUESTIONS_PER_ROUND } from "@/lib/game";
import { Country } from "@/data/countries";

type QuizProps = {
  title: string;
  emoji: string;
  getValue: (c: Country) => string;
  renderPrompt: (country: Country) => React.ReactNode;
  promptLabel: string;
};

export default function Quiz({
  title,
  emoji,
  getValue,
  renderPrompt,
  promptLabel,
}: QuizProps) {
  const [roundKey, setRoundKey] = useState(0);
  const questions = useMemo(() => createRound(getValue), [roundKey, getValue]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [wrongAnswers, setWrongAnswers] = useState<Question[]>([]);

  const finished = index >= questions.length;
  const question = questions[index];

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
    setIndex((i) => i + 1);
  }

  function restart() {
    setPicked(null);
    setIndex(0);
    setScore(0);
    setWrongAnswers([]);
    setRoundKey((k) => k + 1);
  }

  return (
    <main className="quiz">
      <Link href="/" className="back-link">
        ← Alle spellen
      </Link>
      <h1>
        {emoji} {title}
      </h1>

      {finished ? (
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
                  <li key={q.country.code}>
                    {q.country.flag} {promptLabel}: <strong>{q.answer}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button className="btn primary" onClick={restart}>
            Speel nog een ronde
          </button>
        </section>
      ) : (
        <section className="card">
          <div className="progress">
            Vraag {index + 1} van {questions.length} · Score: {score}
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{
                width: `${(index / QUESTIONS_PER_ROUND) * 100}%`,
              }}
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
                <button key={option} className={style} onClick={() => choose(option)}>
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
                {index + 1 === questions.length ? "Bekijk resultaat" : "Volgende vraag →"}
              </button>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
