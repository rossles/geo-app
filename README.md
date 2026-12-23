# 🌍 GeoApp

Een verzameling geografische spelletjes, gebouwd met Next.js. De interface is Nederlands en kleurrijk.

## Spellen

- **🚩 Raad de vlag** — je krijgt een vlag te zien en kiest het juiste land uit vier antwoorden.
- **🏛️ Raad de hoofdstad** — je krijgt een land en kiest de bijbehorende hoofdstad uit vier antwoorden.

Elk spel bestaat uit een ronde van 10 vragen. Je krijgt direct feedback, aan het eind zie je je score en de antwoorden die je mistte.

## Lokaal draaien

```bash
npm install
npm run dev
```

Open daarna [http://localhost:3000](http://localhost:3000).

## Techniek

- Next.js 14 (App Router) + TypeScript
- Landen-data in `data/countries.ts` (40 landen, met ISO-code voor vlagafbeeldingen via flagcdn.com)
- Spel-logica (ronde samenstellen, antwoorden shuffle) in `lib/game.ts`
- Gedeelde quiz-component in `components/Quiz.tsx`

## Meer spellen toevoegen

1. Voeg een nieuwe route toe onder `app/`.
2. Hergebruik `components/Quiz.tsx` met een eigen `getValue`-functie en `renderPrompt`.
