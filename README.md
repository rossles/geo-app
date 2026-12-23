# 🌍 GeoApp

Een verzameling geografische spelletjes, gebouwd met Next.js. De interface is Nederlands en kleurrijk.

## Spellen

- **🚩 Raad de vlag** — je krijgt een vlag te zien en kiest het juiste land uit vier antwoorden.
- **🏛️ Raad de hoofdstad** — je krijgt een land en kiest de bijbehorende hoofdstad uit vier antwoorden.

Voor elk spel kies je een ronde van **10 of 20 vragen**. Je krijgt direct feedback, aan het eind zie je je score en de antwoorden die je mistte.

## Landen

De spellen gebruiken **129 landen** uit alle werelddelen (`data/countries.ts`). Elke ronde wordt opnieuw geschud, dus twee rondes zijn nooit hetzelfde. Vlaggen worden geladen via flagcdn.com; de vlag-emoji's worden uit de ISO-code gegenereerd met `flagEmoji()`.

## Lokaal draaien

```bash
npm install
npm run dev
```

Open daarna [http://localhost:3000](http://localhost:3000).

## Techniek

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- Landen-data in `data/countries.ts`
- Spel-logica (ronde samenstellen, antwoorden shuffle, ronde-grootte) in `lib/game.ts`
- Gedeelde quiz-component in `components/Quiz.tsx`

## Meer spellen toevoegen

1. Voeg een nieuwe route toe onder `app/`.
2. Hergebruik `components/Quiz.tsx` met een eigen `getValue`-functie, `renderPrompt` en `renderReviewItem`.
