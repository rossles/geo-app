# 🚁 Helikoptervlucht

Een geografisch spel gebouwd met Next.js: bestuur een helikopter boven Europa en vlieg zo lang mogelijk van stad naar stad. De interface is Nederlands.

## Schermen en menu

- **Startscherm:** titel en menu met **Start een spel**, **Uitleg** en **Topscores**, plus een fullscreen-knop.
- **Niveaukeuze:** kies 🌱 makkelijk (500.000+ inwoners), 🌿 gemiddeld (250.000+), 🔥 moeilijk (100.000+), 🇳🇱 NL 50.000+ of 🇳🇱 NL 25.000+. De twee NL-niveaus gebruiken uitsluitend Nederlandse startplaatsen en bestemmingen. Klikken op een niveau start direct de vlucht. Hier staan ook de margekeuze en de opties voor hintpijlen en quizvragen.
- **Uitleg:** korte beschrijving van het doel, de besturing, de tijd, de scores en de quizvragen.
- **Topscores:** vijf tabs met een eigen top 10 per niveau.
- **Game over:** uitzoom naar de helikopter en de gemiste bestemming, gevolgd door het scorepaneel. Van daar kun je opnieuw starten op hetzelfde niveau of teruggaan naar het startscherm.

## Het spel

- Je start boven een **willekeurige stad** in Europa en krijgt een bestemming te zien. Op de NL-niveaus komen zowel de startplaats als de bestemmingen uit Nederland. Je ziet alleen stad en land, geen afstand.
- **Besturing:** pijltjestoetsen of WASD. De helikopter (zelfgemaakte SVG van bovenaf, met draaiende rotor) draait mee met je vliegrichting.
- **Bestemming:** een groot 🎯-label op de kaart toont de bestemmingsplaats. Het lettertype is 2,1 rem, ongeveer 1,5× de bestemmingstekst in de HUD.
- **Aankomst:** de helikopter moet het 🎯-label echt raken. Contact wordt per frame tussen de schermrechthoeken van de helikopter en het label gedetecteerd; er is geen afstandscirkel meer.
- **Tijd per been:** de tijd wordt altijd berekend als afstand ÷ snelheid × tijdmarge. Makkelijk gebruikt 12 km/s en basismarge 1,25; gemiddeld, moeilijk en beide NL-niveaus gebruiken 10 km/s en basismarge 1,35. Dit geldt ook voor het eerste been. Bij aankomst blijft de resterende tijd behouden en wordt de berekende tijd voor het nieuwe been erbij opgeteld; opgebouwde quiztijd gaat dus niet verloren.
- **Marge per bestemming:** kies bij de niveaukeuze **Kort** (de huidige marge), **Ruim** (+15%) of **Extra ruim** (+30%). De gekozen factor vermenigvuldigt de basismarge van het niveau en geldt voor elk been.
- Bestemmingen en startplaatsen liggen tot uiterlijk 40° oosterlengte (ongeveer Moskou). Voor de NL-niveaus geldt bovendien dat alleen Nederlandse plaatsen worden gebruikt. De laatste 10 bestemmingen worden uitgesloten bij de volgende keuze.
- De **HUD** verschijnt alleen tijdens het vliegen en na game over. Bovenaan staan locatie en vluchtstatistieken; onderaan staan gecentreerd en in grote tekst de resterende seconden en bestemming. Boven zee verschijnt ook de zeenaam, bijvoorbeeld `Boven zee: Noordzee`.
- **Hintpijlen (optie bij de niveaukeuze, standaard uit):** bij elke nieuwe bestemming verschijnt de eerste pijl na maximaal 10 seconden. Bij weinig resterende tijd wordt dat vervroegd tot uiterlijk de helft van de resterende tijd (minimaal 1 seconde); volgende pijlen hebben een interval van 10 seconden. De pijl wijst in een van de 8 richtingen rond de helikopter.
- **Quizvragen (apart aan te zetten bij de niveaukeuze, standaard uit):** alleen plaatsen die in het gekozen niveau als bestemming kunnen voorkomen én minstens één vaste vraag hebben, krijgen een klein ❓-label. Bij contact pauzeert de tijd en verschijnt een pop-up met vier antwoorden, te kiezen via muis of toetsen 1–4. Een goed antwoord geeft 10 seconden extra; een fout antwoord heeft geen straf en je gaat gewoon verder. Een beantwoorde stad krijgt voor de rest van het spel geen nieuwe quiz, maar blijft verkiesbaar als bestemming. Bij een open quiz die bestemming wordt, verdwijnt het label tijdens de vlucht naar die bestemming en tijdens het volgende been; pas na aankomst bij die volgende bestemming verschijnt de quiz weer. De categorie wisselt tussen de beschikbare vragen over voetbal, sport, monumenten, architectuur, historische figuren, boeken, muziek, festivals en evenementen, jubilea, rivieren, parken, geschiedenis, dranken, auto's en lekkernijen. Sportvragen gaan over Olympische Spelen, WK-finales en andere sporten; voetbalvragen over clubs en stadions. Architectuurvragen gaan over ontwerpers en bouwwerken. Festivalvragen gaan over terugkerende evenementen. Muziekvragen gebruiken gevestigde bands en zangers; jubileumvragen gebruiken gedocumenteerde vieringen. Drankvragen gaan over bekende dranken en biermerken. Autovragen gaan over automerken en hun verbinding met een plaats. Vragen over historische figuren gaan over denkers, wetenschappers, kunstenaars en staatslieden die met een plaats verbonden zijn. Boekvragen gaan over auteurs en literaire werken die met een plaats verbonden zijn. Voor alle vaste vragen is gecontroleerd dat geen antwoord de naam van de bestemmingsplaats, een relevante vertaling of een duidelijke afleiding bevat. Waar dat eerder wel het geval was, is de vraag waar mogelijk omgevormd naar bijvoorbeeld een jaartal, datum, duur, stadion, bouwstijl, logo of ingrediënten. Dat geldt ook voor plaatsgebonden evenementen en lekkernijen. Plaatsen zonder een geschikte vaste vraag krijgen geen quizlabel en leveren dus geen quizpunt op. De vroegere inwonersvraag is verwijderd; er wordt geen vraag meer verzonnen om toch overal een label te tonen. Op de NL-niveaus zijn de quizlabels uitsluitend Nederlandse plaatsen met een vaste vraag.
- **Full screen:** de knop ⛶ Full screen staat op de menu-schermen en in de HUD. Esc verlaat fullscreen weer. Op browsers zonder Fullscreen API is de knop verborgen.

## Topscores en opslag

- Scores bevatten overlevingstijd, aantal steden en gevlogen kilometers. Alleen vluchten met minstens één bereikte stad tellen mee.
- Er is een **afzonderlijke top 10 per niveau**, bewaard in `localStorage` onder `geo-app-helikopter-topscores-v2`.
- Bij het openen van de nieuwe versie wordt de oude sleutel `geo-app-helikopter-topscores` verwijderd. Bestaande scores onder de v2-sleutel blijven behouden; de nieuwe NL-niveaus krijgen een eigen lege lijst.

## Lokaal draaien

```bash
npm install
npm run dev
```

Open daarna [http://localhost:3000](http://localhost:3000) (de root verwijst door naar `/helikopter`).

## Techniek

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- `components/HelicopterGame.tsx`: menu-schermen, Leaflet-kaart, spel-loop, quiz-pauze, HUD, fullscreen en score-opslag
- `data/cities.ts`: 391 Europese plaatsen met coördinaten en inwonertal, waaronder 143 Nederlandse plaatsen voor de NL-niveaus
- `data/quiz.ts`: 618 vaste vragen in 307 plaatsen over voetbal, sport, monumenten, architectuur, historische figuren, boeken, auto's, muziek, festivals en evenementen, jubilea, rivieren, parken, geschiedenis, dranken en lekkernijen
- `lib/levels.ts`: gedeelde selectie van startplaatsen, bestemmingen en quizlabels per niveau, inclusief bevolkings- en landfilter en de grens op 40° oosterlengte
- `lib/quiz.ts`: categorierotatie tussen beschikbare vaste vragen en geschudde antwoorden; plaatsen zonder vaste vraag geven `null` en krijgen geen quizlabel
- `lib/geo.ts`: haversine-afstandsberekening
- Kaarttegels en reverse geocoding via OpenStreetMap/Nominatim (met throttling: max 1 verzoek per 5 s en alleen na 10 km verplaatsing)
- Zeenamen via een eenmalig lazy geladen Natural Earth-bestand (publiek domein), met lokale punt-in-polygoon-detectie en Nederlandse namen waar beschikbaar

## Data en definities

- De oorspronkelijke Europese selectie is handmatig samengesteld en niet volledig.
- Voor de eerdere Europese uitbreiding zijn 50 gericht geselecteerde steden toegevoegd: 8 met 500.000+ inwoners, 18 met 250.000–499.999 en 24 met 100.000–249.999. Coördinaten komen uit [GeoNames](https://www.geonames.org/) (CC BY 4.0); waar recentere gemeentelijke of encyclopedische cijfers beschikbaar waren, zijn die voor het inwonertal gebruikt. Luxemburg gebruikt bijvoorbeeld het officiële gemeentelijke cijfer van 137.696. De inwonertallen zijn momentopnames en gemeentelijke en stedelijke definities kunnen verschillen. Dit blijft een gerichte spelselectie, geen volledige Europese lijst. Bergen (Noorwegen) is expliciet zo genoemd om verwarring met Bergen in Nederland te voorkomen.
- Alle 50 nieuwe plaatsen hebben minstens één vaste vraag; er zijn 71 vragen toegevoegd. De feiten zijn gecontroleerd met officiële toeristische bronnen, Unesco en encyclopedische pagina's.
- Voor de sportuitbreiding is **Saint-Denis** toegevoegd als WK-finaleplaats van 1998. Het inwonertal van 149.077 komt uit [INSEE](https://www.insee.fr/fr/statistiques/1405599?geo=COM-93066); de plaats valt daardoor in niveau moeilijk. Andere ontbrekende Olympische en WK-gaststeden, waaronder Colombes, Solna, Chamonix, Albertville en Lillehammer, voldeden niet aan de bestaande bevolkings- of kaartfilters en zijn niet toegevoegd.
- Voor deze NL-aanvulling zijn 63 plaatsgerichte records uit [GeoNames](https://www.geonames.org/) gebruikt (CC BY 4.0), met minstens 25.000 inwoners. Wijken (`PPLX`), dubbele aliassen en reeds vertegenwoordigde combinaties zoals Sittard-Geleen zijn overgeslagen.
- De oudere records zijn niet opnieuw gevalidateerd. De NL-lijst is daarom een ruimere spelselectie, geen volledige of uniforme officiële CBS-woonplaatsenlijst.
- Voor de muziekvragen zijn gevestigde acts geselecteerd die in de [NPO Radio 2 Top 2000](https://www.nporadio2.nl/top2000) voorkomen. Jubileumvragen gebruiken gedocumenteerde vieringen, waaronder [Utrecht 900 jaar](https://www.utrecht.nl/nieuws/nieuwsbericht-gemeente-utrecht/900-jaar-stadsrechten-groot-feest-met-alle-utrechters), [Amsterdam 750 jaar](https://www.iamsterdam.com/ontdek/amsterdam-750-jaar) en [Amersfoort 750 jaar](https://www.rtvutrecht.nl/nieuws/211678/amersfoort-viert-750-jaar-stadsrechten).
- Er zijn 127 riviervragen in 124 steden verspreid over 29 landen. Lyon, Kaunas en Duisburg hebben naast de bestaande riviervraag een aanvullende vraag over een zijrivier of het punt waar twee rivieren samenkomen. De uitbreidingen gebruiken echte, benoemde rivieren en rivierarmen. Kleine stadswaterlopen en beekjes, zoals Akerselva, Huveaune en Ljubljanica, zijn niet toegevoegd. Stadskleuren zijn niet toegevoegd.
- Er zijn 23 parkvragen in 23 steden verspreid over 13 landen. De 120 geschiedenisvragen zijn verspreid over 99 steden in 29 landen. Drie olympische vragen en de San Fermín-vraag zijn naar Sport respectievelijk Festivals en evenementen verplaatst. De vragen gebruiken gedocumenteerde gebeurtenissen, waaronder de [moord op Willem van Oranje in Delft](https://www.nationalgeographic.nl/geschiedenis-archeologie/a45904371/balthasar-gerards), de [executie van Johan van Oldenbarnevelt](https://historiek.net/executie-van-johan-van-oldenbarnevelt-1619/42652/) en de [capitulatiebesprekingen in Wageningen](https://nl.wikipedia.org/wiki/Capitulatiebespreking_in_Wageningen).
- Er zijn 49 sportvragen in 28 steden: 16 over Olympische Zomerspelen, 10 over Olympische Winterspelen, 16 over WK-voetbalfinales en 7 over andere sportonderwerpen. Naast gastjaren en winnaars gaan de vragen ook over stadions, openingsceremonies, olympische schansen, de TT in Assen, de 24-uursrace in Le Mans en rugby in Cardiff. Alleen Europese gastheren die in de dataset en het betreffende niveau passen, zijn gebruikt. De gaststeden en finalelocaties zijn gecontroleerd met de [Olympische gaststedenlijst](https://en.wikipedia.org/wiki/List_of_Olympic_Games_host_cities) en de [WK-finalelijst](https://en.wikipedia.org/wiki/List_of_FIFA_World_Cup_finals).
- Er zijn 12 architectuurvragen over onder andere MVRDV, Renzo Piano, Richard Rogers, Foster + Partners, Stefano Boeri, Frank Gehry, Herzog & de Meuron, Mies van der Rohe en Auguste Perret, en 15 vragen over festivals en evenementen, waaronder de Gouden Leeuw, Gouden Beer, Fringe, IDFA, North Sea Jazz, Floriade, de Biënnale, San Fermín, UNESCO City of Film en documenta.
- Er zijn 18 drankvragen, inclusief de Duitse merken Holsten, Früh, Füchschen, Dortmunder Union, Binding, Dinkelacker, Tucher en Beck’s. Er zijn 11 autovragen over onder andere Mercedes-Benz, Porsche, BMW, Fiat en Volvo, 53 vragen over historische figuren en 23 boekvragen over onder andere Thomas Mann, Tolkien, Kafka en Pessoa. Historische figuren omvat denkers, wetenschappers, kunstenaars, componisten en staatslieden, onder andere Kant, Freud, Newton, Curie, Picasso, Rubens en De Gaulle. De nieuwe vragen zijn gericht gecontroleerd met onder andere Britannica, NobelPrize.org, de University of Cambridge en de National Gallery.
- Bij de redactionele controle zijn de onjuiste koppeling van De Kast aan Leeuwarden, de omstreden koppeling van Doe Maar aan Amsterdam en de onnauwkeurige formuleringen over de Motława en de VOC gecorrigeerd. Leeuwarden gebruikt nu de geverifieerde combinatie van Joost Klein en ‘Europapa’; Amsterdam gebruikt De Dijk en ‘Dansen op de vulkaan’.
- Er zijn 25 lekkernijvragen. Lekkernijantwoorden mogen de plaatsnaam of een duidelijke afleiding daarvan niet bevatten. Arnhemse meisjes, Bossche bollen, Groninger koek, Leidse kaas, Haagse bluf en Deventer koek gebruiken daarom een vraag over ingrediënten, vulling of bereiding in plaats van een antwoord dat de plaatsnaam bevat.
- Bij de eerdere datasetbrede controle zijn 80 bestaande vragen omgevormd en 29 vragen toegevoegd. Onder andere de Sneekweek, Brugse Metten, de Geneefse Conventie, Berliner Kindl en plaatsgebonden lekkernijen gebruiken een alternatieve vraagvorm, zoals een datum, duur, beschermde groep, logo of ingrediënten. Drie oude rivierenvragen voor Nizjni Novgorod, Tbilisi en Volgograd vallen door de grens op 40° oosterlengte buiten elke niveau-pool; de gedeelde quizfilter toont deze records daarom niet.
- Bij het verwijderen van de inwonersfallback zijn 81 aanvullende vaste vragen toegevoegd. Van de 164 bestemmingen die eerder alleen een inwonersvraag hadden, kregen 81 een inhoudelijk onderbouwde vraag en blijven 83 unieke bestemmingen zonder quizlabel. Per niveau zijn dat 0 op makkelijk, 2 op gemiddeld (Wiesbaden en Toela), 7 op moeilijk, 16 op NL 50.000+ en 78 op NL 25.000+; deze niveautellingen overlappen. De dataset bevat nu 618 vragen in 307 plaatsen, waaronder 65 Nederlandse quizplaatsen. Alle vragen en antwoorden zijn gecontroleerd op dubbele vragen, vier unieke antwoorden, een geldige correcte index en plaatsnamen of relevante aliassen in het antwoord.

## Instelbare constanten

Bovenaan `components/HelicopterGame.tsx`: `ZOOM`, `TARGET_SELECTION_SECONDS`, `TARGET_MIN_KM`, `TARGET_MAX_KM`, `REACHABLE_FACTOR`, `HISTORY_SIZE`, `HINT_INTERVAL_MS`, `MIN_HINT_DELAY_MS`, `QUIZ_BONUS_SECONDS`, `QUIZ_LABEL_UPDATE_MS` en `MAX_SCORES`. Snelheid, basismarge en eventuele landfilter staan per niveau in `DIFFICULTIES`; de drie margekeuzes staan in `TIME_MARGIN_OPTIONS`. `MAX_LNG` en de gedeelde bestemmingsfilter staan in `lib/levels.ts`.
