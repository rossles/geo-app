import Link from "next/link";

export default function Home() {
  return (
    <main className="home">
      <h1>🌍 GeoSpellen</h1>
      <p className="subtitle">Leer de wereld kennen, spelletje voor spelletje!</p>

      <div className="game-cards">
        <Link href="/vlaggen" className="game-card flags">
          <span className="emoji">🚩</span>
          <h2>Raad de vlag</h2>
          <p>Bekijk de vlag en kies het juiste land uit vier antwoorden.</p>
        </Link>

        <Link href="/hoofdsteden" className="game-card capitals">
          <span className="emoji">🏛️</span>
          <h2>Raad de hoofdstad</h2>
          <p>Je krijgt een land en kiest de bijbehorende hoofdstad.</p>
        </Link>

        <Link href="/helikopter" className="game-card heli">
          <span className="emoji">🚁</span>
          <h2>Helikoptervlucht</h2>
          <p>Vlieg boven Europa naar de gevraagde stad. Hoe lang houd je het vol?</p>
        </Link>
      </div>
    </main>
  );
}
