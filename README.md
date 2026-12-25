# 🚁 Helikoptervlucht

Een geografisch spel gebouwd met Next.js: bestuur een helikopter boven Europa en vlieg zo lang mogelijk van stad naar stad. De interface is Nederlands.

## Schermen en menu

- **Startscherm:** titel en menu met **Start een spel**, **Uitleg** en **Topscores**, plus een fullscreen-knop.
- **Niveaukeuze:** kies 🌱 makkelijk (500.000+ inwoners), 🌿 gemiddeld (250.000+) of 🔥 moeilijk (100.000+). Klikken op een niveau start direct de vlucht. Hier staat ook de optie voor hintpijlen.
- **Uitleg:** korte beschrijving van het doel, de besturing, de tijd en de scores.
- **Topscores:** drie tabs met een eigen top 10 voor makkelijk, gemiddeld en moeilijk.
- **Game over:** uitzoom naar de helikopter en de gemiste bestemming, gevolgd door het scorepaneel. Van daar kun je opnieuw starten op hetzelfde niveau of teruggaan naar het startscherm.

## Het spel

- Je start boven een **willekeurige stad** in Europa en krijgt een bestemming te zien. Je ziet alleen stad en land, geen afstand.
- **Besturing:** pijltjestoetsen of WASD. De helikopter (zelfgemaakte SVG van bovenaf, met draaiende rotor) draait mee met je vliegrichting.
- **Bestemming:** een groot 🎯-label op de kaart toont de bestemmingsplaats. Het lettertype is 2,1 rem, ongeveer 1,5× de bestemmingstekst in de HUD.
- **Aankomst:** de instelbare landingsstraal is verwijderd. Een stad wordt bereikt zodra je binnen vaste **10 km** van de bestemming komt; er wordt geen landingscirkel meer getoond.
- **Tijd:** je start met 30 seconden; elke arrivé levert 20 seconden extra. Je overgebleven tijd telt mee voor de afstand van je volgende bestemming. Elke vlucht krijgt minimaal de benodigde tijd + 25% marge, zodat een bestemming altijd haalbaar is.
- Bestemmingen en startplaatsen liggen tot uiterlijk 40° oosterlengte (ongeveer Moskou). De laatste 10 bestemmingen worden uitgesloten bij de volgende keuze.
- De **HUD** verschijnt alleen tijdens het vliegen en na game over. Bovenaan staan locatie en vluchtstatistieken; onderaan staan gecentreerd en in grote tekst de resterende seconden en bestemming.
- **Hintpijlen (optie bij de niveaukeuze, standaard aan):** elke 10 seconden verschijnt kort een grote, half-transparante pijl in een van de 8 richtingen rond de helikopter.
- **Full screen:** de knop ⛶ Full screen staat op de menu-schermen en in de HUD. Esc verlaat fullscreen weer. Op browsers zonder Fullscreen API is de knop verborgen.

## Topscores en opslag

- Scores bevatten overlevingstijd, aantal steden en gevlogen kilometers. Alleen vluchten met minstens één bereikte stad tellen mee.
- Er is een **afzonderlijke top 10 per niveau**, bewaard in `localStorage` onder `geo-app-helikopter-topscores-v2`.
- Bij het openen van de nieuwe versie wordt de oude sleutel `geo-app-helikopter-topscores` verwijderd. Daardoor beginnen alle niveaus met nieuwe, lege lijsten.

## Lokaal draaien

```bash
npm install
npm run dev
```

Open daarna [http://localhost:3000](http://localhost:3000) (de root verwijst door naar `/helikopter`).

## Techniek

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- `components/HelicopterGame.tsx`: menu-schermen, Leaflet-kaart, spel-loop, HUD, fullscreen en score-opslag
- `data/cities.ts`: 220 Europese steden met coördinaten en inwonertal
- `lib/geo.ts`: haversine-afstandsberekening
- Kaarttegels en reverse geocoding via OpenStreetMap/Nominatim (met throttling: max 1 verzoek per 5 s en alleen na 10 km verplaatsing)

## Instelbare constanten

Bovenaan `components/HelicopterGame.tsx`: `ZOOM`, `SPEED_M_PER_S`, `START_SECONDS`, `BONUS_SECONDS`, `ARRIVAL_RADIUS_KM`, `TARGET_MIN_KM`, `TARGET_MAX_KM`, `REACHABLE_FACTOR`, `TIME_MARGIN`, `HISTORY_SIZE`, `HINT_INTERVAL_MS`, `MAX_LNG` en `MAX_SCORES`.
