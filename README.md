# 🚁 Helikoptervlucht

Een geografisch spel gebouwd met Next.js: bestuur een helikopter boven Europa en vlieg zo lang mogelijk van stad naar stad. De interface is Nederlands.

## Schermen en menu

- **Startscherm:** titel en menu met **Start een spel**, **Uitleg** en **Topscores**, plus een fullscreen-knop.
- **Niveaukeuze:** kies 🌱 makkelijk (500.000+ inwoners), 🌿 gemiddeld (250.000+) of 🔥 moeilijk (100.000+). Klikken op een niveau start direct de vlucht. Hier staan ook de opties voor hintpijlen en quizvragen.
- **Uitleg:** korte beschrijving van het doel, de besturing, de tijd, de scores en de quizvragen.
- **Topscores:** drie tabs met een eigen top 10 voor makkelijk, gemiddeld en moeilijk.
- **Game over:** uitzoom naar de helikopter en de gemiste bestemming, gevolgd door het scorepaneel. Van daar kun je opnieuw starten op hetzelfde niveau of teruggaan naar het startscherm.

## Het spel

- Je start boven een **willekeurige stad** in Europa en krijgt een bestemming te zien. Je ziet alleen stad en land, geen afstand.
- **Besturing:** pijltjestoetsen of WASD. De helikopter (zelfgemaakte SVG van bovenaf, met draaiende rotor) draait mee met je vliegrichting.
- **Bestemming:** een groot 🎯-label op de kaart toont de bestemmingsplaats. Het lettertype is 2,1 rem, ongeveer 1,5× de bestemmingstekst in de HUD.
- **Aankomst:** de helikopter moet het 🎯-label echt raken. Contact wordt per frame tussen de schermrechthoeken van de helikopter en het label gedetecteerd; er is geen afstandscirkel meer.
- **Tijd per been:** er is geen vaste aankomstbonus meer. De tijd wordt altijd berekend als afstand ÷ snelheid × tijdmarge. Makkelijk gebruikt 12 km/s en marge 1,25; gemiddeld en moeilijk gebruiken 10 km/s en marge 1,35. Dit geldt ook voor het eerste been.
- Bestemmingen en startplaatsen liggen tot uiterlijk 40° oosterlengte (ongeveer Moskou). De laatste 10 bestemmingen worden uitgesloten bij de volgende keuze.
- De **HUD** verschijnt alleen tijdens het vliegen en na game over. Bovenaan staan locatie en vluchtstatistieken; onderaan staan gecentreerd en in grote tekst de resterende seconden en bestemming. Boven zee verschijnt ook de zeenaam, bijvoorbeeld `Boven zee: Noordzee`.
- **Hintpijlen (optie bij de niveaukeuze, standaard aan):** bij elke nieuwe bestemming verschijnt de eerste pijl na maximaal 10 seconden. Bij weinig resterende tijd wordt dat vervroegd tot uiterlijk de helft van de resterende tijd (minimaal 1 seconde); volgende pijlen hebben een interval van 10 seconden. De pijl wijst in een van de 8 richtingen rond de helikopter.
- **Quizvragen (apart aan te zetten bij de niveaukeuze, standaard uit):** andere steden krijgen een klein ❓-label. Bij contact pauzeert de tijd en verschijnt een pop-up met vier antwoorden, te kiezen via muis of toetsen 1–4. Een goed antwoord geeft 10 seconden extra; een fout antwoord heeft geen straf en je gaat gewoon verder. Een beantwoorde stad krijgt voor de rest van het spel geen nieuwe quiz, maar blijft verkiesbaar als bestemming. Bij een open quiz die bestemming wordt, verdwijnt het label tijdens de vlucht naar die bestemming en tijdens het volgende been; pas na aankomst bij die volgende bestemming verschijnt de quiz weer. Vragen gaan over inwonersranges, voetbalclubs, monumenten, boeken en bekende personen. Inwonersvragen gebruiken realistische ranges van nabijgelegen steden als afleiders.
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
- `components/HelicopterGame.tsx`: menu-schermen, Leaflet-kaart, spel-loop, quiz-pauze, HUD, fullscreen en score-opslag
- `data/cities.ts`: 220 Europese steden met coördinaten en inwonertal
- `data/quiz.ts`: 19 curated vragen over voetbal, monumenten, boeken en bekende personen
- `lib/quiz.ts`: vraagselectie, geschudde antwoorden en inwonersvragen met afleiders uit nabijgelegen steden
- `lib/geo.ts`: haversine-afstandsberekening
- Kaarttegels en reverse geocoding via OpenStreetMap/Nominatim (met throttling: max 1 verzoek per 5 s en alleen na 10 km verplaatsing)
- Zeenamen via een eenmalig lazy geladen Natural Earth-bestand (publiek domein), met lokale punt-in-polygoon-detectie en Nederlandse namen waar beschikbaar

## Instelbare constanten

Bovenaan `components/HelicopterGame.tsx`: `ZOOM`, `TARGET_SELECTION_SECONDS`, `TARGET_MIN_KM`, `TARGET_MAX_KM`, `REACHABLE_FACTOR`, `HISTORY_SIZE`, `HINT_INTERVAL_MS`, `MIN_HINT_DELAY_MS`, `QUIZ_BONUS_SECONDS`, `QUIZ_LABEL_UPDATE_MS`, `MAX_LNG` en `MAX_SCORES`. Snelheid en tijdmarge staan per niveau in `DIFFICULTIES`.
