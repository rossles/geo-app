# 🌍 GeoApp

Een verzameling geografische spelletjes, gebouwd met Next.js. De interface is Nederlands en kleurrijk.

## Spellen

- **🚩 Raad de vlag** — je krijgt een vlag te zien en kiest het juiste land uit vier antwoorden.
- **🏛️ Raad de hoofdstad** — je krijgt een land en kiest de bijbehorende hoofdstad uit vier antwoorden.
- **🚁 Helikoptervlucht** — bestuur een helikopter (van bovenaf gezien, met draaiende rotor) boven Europa (pijltjes of WASD) en vlieg binnen 30 seconden naar de eerste bestemming. Je start boven een willekeurige stad en ziet alleen de stad en het land, geen afstand; zodra je dichtbij bent verschijnt de landingscirkel. Elke arrivée levert 20 seconden extra op en je overgebleven tijd bepaalt mee hoe ver je volgende bestemming mag liggen. Kies twee moeilijkheidsfactoren: stadsgrootte (🌱 makkelijk: alleen grote steden 500.000+, goed herkenbaar / 🌿 250.000+ / 🔥 moeilijk: ook kleinere steden 100.000+, lastiger te vinden) en landingsstraal (15, 10 of 5 km). Bestemmingen en startplaatsen liggen tot uiterlijk 40° oosterlengte (ongeveer Moskou). De overlevingstijd wordt vastgelegd in een lokale topscorelijst (top 10, met naam). Kies vooraf een niveau op basis van stadsformaat: 🌱 makkelijk (100.000+ inwoners), 🌿 gemiddeld (250.000+) of 🔥 moeilijk (500.000+).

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
- Steden-data (Europa, met inwonertal) in `data/cities.ts` — 220 steden; het helikopterspel kiest doelen van 30–400 km, nooit verder dan in de resterende tijd vloogbaar is
- Spel-logica (ronde samenstellen, antwoorden shuffle, ronde-grootte) in `lib/game.ts`
- Afstandsberekening (haversine) in `lib/geo.ts`
- Gedeelde quiz-component in `components/Quiz.tsx`
- Helikopterspel in `components/HelicopterGame.tsx`: Leaflet-kaart met OpenStreetMap-tegels (zoom 11, start boven een willekeurige stad), besturing met pijltjes/WASD, en topscores in `localStorage`
- Bij game over zoomt de kaart uit naar helikopter + gemiste bestemming; eerst een korte melding, na 4 seconden het scorepaneel
- Het spel houdt gevlogen kilometers bij (HUD, eindscherm en topscorelijst) en sluit de laatste 10 bestemmingen uit bij het kiezen van een nieuwe
- De HUD toont via reverse geocoding (Nominatim, max 1 verzoek per 5 s en alleen na 10 km verplaatsing) boven welke plaats, provincie en land je vliegt; boven zee staat er "Boven zee"

## Meer spellen toevoegen

1. Voeg een nieuwe route toe onder `app/`.
2. Hergebruik `components/Quiz.tsx` met een eigen `getValue`-functie, `renderPrompt` en `renderReviewItem`.
