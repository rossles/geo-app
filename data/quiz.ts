export type QuizQuestion = {
  city: string;
  category: string;
  question: string;
  answers: string[];
  correctIndex: number;
};

export const curatedQuestions: QuizQuestion[] = [
  {
    city: "Amsterdam",
    category: "Voetbal",
    question: "Welke club speelt in de Johan Cruijff ArenA in Amsterdam?",
    answers: ["Ajax", "Feyenoord", "PSV", "AZ"],
    correctIndex: 0,
  },
  {
    city: "Rotterdam",
    category: "Voetbal",
    question: "Welke Rotterdamse club speelt in stadion De Kuip?",
    answers: ["Feyenoord", "Ajax", "PSV", "FC Utrecht"],
    correctIndex: 0,
  },
  {
    city: "Eindhoven",
    category: "Voetbal",
    question: "Welke club speelt in het Philips Stadion in Eindhoven?",
    answers: ["PSV", "Ajax", "Feyenoord", "AZ"],
    correctIndex: 0,
  },
  {
    city: "Londen",
    category: "Monument",
    question: "Welk beroemde klok- en torenmonument staat in Londen?",
    answers: ["Big Ben", "Eiffeltoren", "Brandenburger Tor", "Colosseum"],
    correctIndex: 0,
  },
  {
    city: "Parijs",
    category: "Monument",
    question: "Welk monument werd in Parijs gebouwd voor de wereldtentoonstelling van 1889?",
    answers: ["Eiffeltoren", "Big Ben", "Sagrada Família", "Brandenburger Tor"],
    correctIndex: 0,
  },
  {
    city: "Berlijn",
    category: "Monument",
    question: "Welke historische poort is een van de bekendste herkenningspunten van Berlijn?",
    answers: ["Brandenburger Tor", "Eiffeltoren", "Big Ben", "Colosseum"],
    correctIndex: 0,
  },
  {
    city: "Rome",
    category: "Monument",
    question: "Welk antiek amfitheater staat in het centrum van Rome?",
    answers: ["Colosseum", "Eiffeltoren", "Sagrada Família", "Brandenburger Tor"],
    correctIndex: 0,
  },
  {
    city: "Barcelona",
    category: "Monument",
    question: "Welke beroemde basiliek van Antoni Gaudí staat in Barcelona?",
    answers: ["Sagrada Família", "Eiffeltoren", "Big Ben", "Colosseum"],
    correctIndex: 0,
  },
  {
    city: "Madrid",
    category: "Voetbal",
    question: "Welke club speelt in het Santiago Bernabéu in Madrid?",
    answers: ["Real Madrid", "FC Barcelona", "Bayern München", "Juventus"],
    correctIndex: 0,
  },
  {
    city: "München",
    category: "Voetbal",
    question: "Welke club speelt in de Allianz Arena in München?",
    answers: ["Bayern München", "Real Madrid", "FC Barcelona", "Juventus"],
    correctIndex: 0,
  },
  {
    city: "Milaan",
    category: "Monument",
    question: "Welke kathedraal staat op het centrale plein van Milaan?",
    answers: ["Duomo di Milano", "Colosseum", "Sagrada Família", "Eiffeltoren"],
    correctIndex: 0,
  },
  {
    city: "Wenen",
    category: "Monument",
    question: "Welk barokke zomerpaleis staat in Wenen?",
    answers: ["Slot Schönbrunn", "Slot Neuschwanstein", "Paleis van Versailles", "Praagse Burcht"],
    correctIndex: 0,
  },
  {
    city: "Praag",
    category: "Monument",
    question: "Welke historische brug overspant de Moldau in Praag?",
    answers: ["Karelsbrug", "Tower Bridge", "Pont Neuf", "Rialtobrug"],
    correctIndex: 0,
  },
  {
    city: "Salzburg",
    category: "Bekende persoon",
    question: "Welke componist is in Salzburg geboren?",
    answers: ["Wolfgang Amadeus Mozart", "Ludwig van Beethoven", "Johann Sebastian Bach", "Antonio Vivaldi"],
    correctIndex: 0,
  },
  {
    city: "Bonn",
    category: "Bekende persoon",
    question: "Welke componist is in Bonn geboren?",
    answers: ["Wolfgang Amadeus Mozart", "Ludwig van Beethoven", "Johann Sebastian Bach", "Antonio Vivaldi"],
    correctIndex: 1,
  },
  {
    city: "Venetië",
    category: "Bekende persoon",
    question: "Welke componist van De vier jaargetijden is in Venetië geboren?",
    answers: ["Wolfgang Amadeus Mozart", "Ludwig van Beethoven", "Johann Sebastian Bach", "Antonio Vivaldi"],
    correctIndex: 3,
  },
  {
    city: "Florence",
    category: "Bekende persoon",
    question: "Welke dichter van De goddelijke komedie is in Florence geboren?",
    answers: ["Dante Alighieri", "Leonardo da Vinci", "Michelangelo", "Galileo Galilei"],
    correctIndex: 0,
  },
  {
    city: "Dublin",
    category: "Boek",
    question: "Welke schrijver uit Dublin maakte de roman Ulysses?",
    answers: ["James Joyce", "Oscar Wilde", "Samuel Beckett", "Jonathan Swift"],
    correctIndex: 0,
  },
  {
    city: "Stockholm",
    category: "Bekende persoon",
    question: "Welke uitvinder en naamgever van een bekende prijs is in Stockholm geboren?",
    answers: ["Alfred Nobel", "Carl Linnaeus", "Anders Celsius", "Ingmar Bergman"],
    correctIndex: 0,
  },
];
