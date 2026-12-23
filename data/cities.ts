export type City = {
  name: string;
  country: string;
  lat: number;
  lng: number;
};

export const cities: City[] = [
  // Nederland
  { name: "Amsterdam", country: "Nederland", lat: 52.3676, lng: 4.9041 },
  { name: "Rotterdam", country: "Nederland", lat: 51.9244, lng: 4.4777 },

  // Duitsland
  { name: "Berlijn", country: "Duitsland", lat: 52.52, lng: 13.405 },
  { name: "Hamburg", country: "Duitsland", lat: 53.5511, lng: 9.9937 },
  { name: "München", country: "Duitsland", lat: 48.1351, lng: 11.582 },
  { name: "Keulen", country: "Duitsland", lat: 50.9375, lng: 6.9603 },
  { name: "Frankfurt", country: "Duitsland", lat: 50.1109, lng: 8.6821 },
  { name: "Stuttgart", country: "Duitsland", lat: 48.7758, lng: 9.1829 },
  { name: "Düsseldorf", country: "Duitsland", lat: 51.2277, lng: 6.7735 },
  { name: "Dortmund", country: "Duitsland", lat: 51.5136, lng: 7.4653 },
  { name: "Essen", country: "Duitsland", lat: 51.4556, lng: 7.0116 },
  { name: "Leipzig", country: "Duitsland", lat: 51.3397, lng: 12.3731 },
  { name: "Dresden", country: "Duitsland", lat: 51.0504, lng: 13.7373 },
  { name: "Hannover", country: "Duitsland", lat: 52.3759, lng: 9.732 },
  { name: "Neurenberg", country: "Duitsland", lat: 49.4521, lng: 11.0767 },
  { name: "Bremen", country: "Duitsland", lat: 53.0793, lng: 8.8017 },

  // Frankrijk
  { name: "Parijs", country: "Frankrijk", lat: 48.8566, lng: 2.3522 },
  { name: "Marseille", country: "Frankrijk", lat: 43.2965, lng: 5.3698 },
  { name: "Lyon", country: "Frankrijk", lat: 45.764, lng: 4.8357 },
  { name: "Toulouse", country: "Frankrijk", lat: 43.6047, lng: 1.4442 },
  { name: "Nice", country: "Frankrijk", lat: 43.7102, lng: 7.262 },
  { name: "Nantes", country: "Frankrijk", lat: 47.2184, lng: -1.5536 },
  { name: "Montpellier", country: "Frankrijk", lat: 43.6108, lng: 3.8767 },
  { name: "Straatsburg", country: "Frankrijk", lat: 48.5734, lng: 7.7521 },
  { name: "Bordeaux", country: "Frankrijk", lat: 44.8378, lng: -0.5792 },
  { name: "Rijsel", country: "Frankrijk", lat: 50.6292, lng: 3.0573 },

  // Verenigd Koninkrijk
  { name: "Londen", country: "Verenigd Koninkrijk", lat: 51.5074, lng: -0.1278 },
  { name: "Birmingham", country: "Verenigd Koninkrijk", lat: 52.4862, lng: -1.8904 },
  { name: "Manchester", country: "Verenigd Koninkrijk", lat: 53.4808, lng: -2.2426 },
  { name: "Leeds", country: "Verenigd Koninkrijk", lat: 53.8008, lng: -1.5491 },
  { name: "Glasgow", country: "Verenigd Koninkrijk", lat: 55.8642, lng: -4.2518 },
  { name: "Sheffield", country: "Verenigd Koninkrijk", lat: 53.3811, lng: -1.4701 },
  { name: "Edinburgh", country: "Verenigd Koninkrijk", lat: 55.9533, lng: -3.1883 },
  { name: "Liverpool", country: "Verenigd Koninkrijk", lat: 53.4084, lng: -2.9916 },
  { name: "Bristol", country: "Verenigd Koninkrijk", lat: 51.4545, lng: -2.5879 },

  // Spanje
  { name: "Madrid", country: "Spanje", lat: 40.4168, lng: -3.7038 },
  { name: "Barcelona", country: "Spanje", lat: 41.3874, lng: 2.1686 },
  { name: "Valencia", country: "Spanje", lat: 39.4699, lng: -0.3763 },
  { name: "Sevilla", country: "Spanje", lat: 37.3891, lng: -5.9845 },
  { name: "Zaragoza", country: "Spanje", lat: 41.6488, lng: -0.8891 },
  { name: "Málaga", country: "Spanje", lat: 36.7213, lng: -4.4214 },

  // Italië
  { name: "Rome", country: "Italië", lat: 41.9028, lng: 12.4964 },
  { name: "Milaan", country: "Italië", lat: 45.4642, lng: 9.19 },
  { name: "Napels", country: "Italië", lat: 40.8518, lng: 14.2681 },
  { name: "Turijn", country: "Italië", lat: 45.0703, lng: 7.6869 },
  { name: "Palermo", country: "Italië", lat: 38.1157, lng: 13.3615 },
  { name: "Genua", country: "Italië", lat: 44.4056, lng: 8.9463 },
  { name: "Bologna", country: "Italië", lat: 44.4949, lng: 11.3426 },
  { name: "Florence", country: "Italië", lat: 43.7696, lng: 11.2558 },

  // Overig Europa
  { name: "Wenen", country: "Oostenrijk", lat: 48.2082, lng: 16.3738 },
  { name: "Warschau", country: "Polen", lat: 52.2297, lng: 21.0122 },
  { name: "Krakau", country: "Polen", lat: 50.0647, lng: 19.945 },
  { name: "Łódź", country: "Polen", lat: 51.7592, lng: 19.456 },
  { name: "Wrocław", country: "Polen", lat: 51.1079, lng: 17.0385 },
  { name: "Praag", country: "Tsjechië", lat: 50.0755, lng: 14.4378 },
  { name: "Boedapest", country: "Hongarije", lat: 47.4979, lng: 19.0402 },
  { name: "Boekarest", country: "Roemenië", lat: 44.4268, lng: 26.1025 },
  { name: "Sofia", country: "Bulgarije", lat: 42.6977, lng: 23.3219 },
  { name: "Belgrado", country: "Servië", lat: 44.7866, lng: 20.4489 },
  { name: "Kyiv", country: "Oekraïne", lat: 50.4501, lng: 30.5234 },
  { name: "Charkiv", country: "Oekraïne", lat: 49.9935, lng: 36.2304 },
  { name: "Odessa", country: "Oekraïne", lat: 46.4825, lng: 30.7233 },
  { name: "Minsk", country: "Wit-Rusland", lat: 53.9006, lng: 27.559 },
  { name: "Moskou", country: "Rusland", lat: 55.7558, lng: 37.6173 },
  { name: "Sint-Petersburg", country: "Rusland", lat: 59.9311, lng: 30.3609 },
  { name: "Istanbul", country: "Turkije", lat: 41.0082, lng: 28.9784 },
  { name: "Ankara", country: "Turkije", lat: 39.9334, lng: 32.8597 },
  { name: "Izmir", country: "Turkije", lat: 38.4237, lng: 27.1428 },
  { name: "Bursa", country: "Turkije", lat: 40.1885, lng: 29.061 },
  { name: "Lissabon", country: "Portugal", lat: 38.7223, lng: -9.1393 },
  { name: "Athene", country: "Griekenland", lat: 37.9838, lng: 23.7275 },
  { name: "Dublin", country: "Ierland", lat: 53.3498, lng: -6.2603 },
  { name: "Kopenhagen", country: "Denemarken", lat: 55.6761, lng: 12.5683 },
  { name: "Stockholm", country: "Zweden", lat: 59.3293, lng: 18.0686 },
  { name: "Oslo", country: "Noorwegen", lat: 59.9139, lng: 10.7522 },
  { name: "Helsinki", country: "Finland", lat: 60.1699, lng: 24.9384 },
  { name: "Riga", country: "Letland", lat: 56.9496, lng: 24.1052 },
  { name: "Vilnius", country: "Litouwen", lat: 54.6872, lng: 25.2797 },
  { name: "Chisinau", country: "Moldavië", lat: 47.0105, lng: 28.8638 },
  { name: "Tbilisi", country: "Georgië", lat: 41.7151, lng: 44.8271 },
  { name: "Jerevan", country: "Armenië", lat: 40.1792, lng: 44.4991 },
  { name: "Bakoe", country: "Azerbeidzjan", lat: 40.4093, lng: 49.8671 },
];
