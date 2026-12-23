# 🚁 Helikoptervlucht

Een geografisch spel gebouwd met Next.js: bestuur een helikopter boven Europa en vlieg zo lang mogelijk van stad naar stad. De interface is Nederlands en kleurrijk.

## Het spel

- Je start boven een **willekeurige stad** in Europa en krijgt een bestemming te zien. Je ziet alleen stad en land, geen afstand.
- **Besturing:** pijltjestoetsen of WASD. De helikopter (zelfgemaakte SVG van bovenaf, met draaiende rotor) draait mee met je vliegrichting.
- **Tijd:** je start met 30 seconden; elke arrivée binnen de landingscirkel levert 20 seconden extra. Je overgebleven tijd telt mee voor de afstand van je volgende bestemming. Elke vlucht krijgt minimaal de benodigde tijd + 25% marge, zodat een bestemming altijd haalbaar is.
- **Moeilijkheid kies je zelf**, op twee assen:
  - Stadsgrootte: 🌱 makkelijk (alleen grote steden 500.000+, goed herkenbaar) · 🌿 gemiddeld (250.000+) · 🔥 moeilijk (ook kleinere steden 100.000+, lastiger te vinden).
  - Landingsstraal: 15, 10 of 5 km. De landingscirkel fadet geleidelijk in zodra je dichtbij komt.
- Bestemmingen en startplaatsen liggen tot uiterlijk 40° oosterlengte (ongeveer Moskou). De laatste 10 bestemmingen worden uitgesloten bij de volgende keuze.
- De **HUD** verschijnt alleen tijdens het vliegen en na game over (niet op het startscherm) en heeft twee rijen: boven de locatie (plaats · provincie · land, via Nominatim) en de vluchtstatistieken, onder in grote, gecentreerde tekst de resterende seconden en de bestemming. De stijl gebruikt het lettertype Inter.
- **Eigen plaatsnamen op de kaart:** alle 220 steden uit de dataset krijgen een westerse (Nederlandse) naamlabel met stip; de huidige bestemming is oranje uitgelicht. De basistegels van OSM tonen elders nog lokale schriften.
- **Full screen:** met de knop ⛶ Full screen in de HUD speelt het spel schermvullend (Esc of de knop verlaat weer). Op browsers zonder Fullscreen API (bijv. iPhone Safari) is de knop verborgen.
- **Hintpijlen (optie op het startscherm, standaard aan):** elke 10 seconden verschijnt kort (1,8 s, met snelle fade) een grote, half-transparante pijl (120 px) in een van de 8 richtingen rond de helikopter — noord, noordoost, oost, zuidoost, zuid, zuidwest, west of noordwest — afhankelijk van waar de bestemming het dichtst bij ligt.
- Bij **game over** zoomt de kaart uit naar helikopter + gemiste bestemming, met stippellijn en gecentreerd naambordje. Eerst verschijnt een korte melding, na 4 seconden het scorepaneel.
- **Topscores:** overlevingstijd, aantal steden en gevlogen km, bewaard in `localStorage` (top 10, met naam-invoer). Alleen vluchten met minstens één bereikte stad tellen mee.

## Lokaal draaien

```bash
npm install
npm run dev
```

Open daarna [http://localhost:3000](http://localhost:3000) (de root verwijst door naar `/helikopter`).

## Techniek

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- `components/HelicopterGame.tsx`: het complete spel (Leaflet-kaart met OpenStreetMap-tegels, zoom 11, spel-loop, HUD, fullscreen)
- `data/cities.ts`: 220 Europese steden met coördinaten en inwonertal
- `lib/geo.ts`: haversine-afstandsberekening
- Kaarttegels en reverse geocoding via OpenStreetMap/Nominatim (met throttling: max 1 verzoek per 5 s en alleen na 10 km verplaatsing)
- Topscores in `localStorage` onder de sleutel `geo-app-helikopter-topscores`

## Instelbare constanten

Bovenaan `components/HelicopterGame.tsx`: `ZOOM`, `SPEED_M_PER_S`, `START_SECONDS`, `BONUS_SECONDS`, `TARGET_MIN_KM`, `TARGET_MAX_KM`, `REACHABLE_FACTOR`, `TIME_MARGIN`, `VISIBLE_FACTOR`, `FADE_START_FACTOR`, `HISTORY_SIZE`, `MAX_LNG` en `RADIUS_OPTIONS`.
