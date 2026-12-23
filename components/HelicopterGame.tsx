"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { cities, City } from "@/data/cities";
import { distanceKm, LatLng } from "@/lib/geo";

const START_POSITION: LatLng = { lat: 52.0907, lng: 5.1214 };
const ZOOM = 12;
const SPEED_M_PER_S = 6000;
const ARRIVAL_RADIUS_KM = 10;
const TARGET_MIN_KM = 30;
const TARGET_MAX_KM = 140;
const MARKER_VISIBLE_KM = 25;
const START_SECONDS = 30;
const BONUS_SECONDS = 30;
const MAX_SCORES = 10;
const STORAGE_KEY = "geo-app-helikopter-topscores";
const EUROPE_BOUNDS: L.LatLngBoundsExpression = [
  [34, -12],
  [72, 45],
];

type Phase = "start" | "playing" | "gameover";

type Score = { name: string; seconds: number };

type Hud = {
  timeLeft: number;
  distance: number;
  target: City | null;
  visited: number;
  elapsed: number;
};

function loadScores(): Score[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Score[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function pickTarget(from: LatLng, current: City | null): City {
  const inRange = cities.filter((c) => {
    if (current && c.name === current.name) return false;
    const d = distanceKm(from, c);
    return d >= TARGET_MIN_KM && d <= TARGET_MAX_KM;
  });
  const pool =
    inRange.length > 0
      ? inRange
      : cities.filter((c) => !current || c.name !== current.name);
  return pool[Math.floor(Math.random() * pool.length)];
}

function TopScores({ scores }: { scores: Score[] }) {
  if (scores.length === 0) return null;
  return (
    <div className="review heli-scores">
      <h3>🏆 Topscores</h3>
      <ol>
        {scores.map((s, i) => (
          <li key={`${s.name}-${i}`}>
            <strong>{s.name}</strong> — {s.seconds} seconden
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function HelicopterGame() {
  const [phase, setPhase] = useState<Phase>("start");
  const [hud, setHud] = useState<Hud>({
    timeLeft: START_SECONDS,
    distance: 0,
    target: null,
    visited: 0,
    elapsed: 0,
  });
  const [scores, setScores] = useState<Score[]>([]);
  const [finalStats, setFinalStats] = useState({ seconds: 0, visited: 0 });
  const [playerName, setPlayerName] = useState("");
  const [saved, setSaved] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const heliRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const posRef = useRef<LatLng>({ ...START_POSITION });
  const targetRef = useRef<City | null>(null);
  const timeLeftRef = useRef(START_SECONDS);
  const elapsedRef = useRef(0);
  const visitedRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const frameRef = useRef(0);
  const lastTsRef = useRef(0);
  const hudLastRef = useRef(0);

  useEffect(() => {
    setScores(loadScores());
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key.startsWith("arrow")) e.preventDefault();
      keysRef.current.add(key);
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  function endGame() {
    cancelAnimationFrame(frameRef.current);
    setFinalStats({
      seconds: Math.floor(elapsedRef.current),
      visited: visitedRef.current,
    });
    setScores(loadScores());
    setPhase("gameover");
  }

  function loop(ts: number) {
    const dt = Math.min((ts - lastTsRef.current) / 1000, 0.1);
    lastTsRef.current = ts;

    timeLeftRef.current -= dt;
    elapsedRef.current += dt;

    if (timeLeftRef.current <= 0) {
      endGame();
      return;
    }

    const keys = keysRef.current;
    let dx = 0;
    let dy = 0;
    if (keys.has("arrowleft") || keys.has("a")) dx -= 1;
    if (keys.has("arrowright") || keys.has("d")) dx += 1;
    if (keys.has("arrowup") || keys.has("w")) dy += 1;
    if (keys.has("arrowdown") || keys.has("s")) dy -= 1;

    if (dx !== 0 || dy !== 0) {
      const length = Math.hypot(dx, dy);
      dx /= length;
      dy /= length;
      const meters = SPEED_M_PER_S * dt;
      const pos = posRef.current;
      posRef.current = {
        lat: pos.lat + (dy * meters) / 111320,
        lng:
          pos.lng +
          (dx * meters) / (111320 * Math.cos((pos.lat * Math.PI) / 180)),
      };
      const angle = (Math.atan2(dx, dy) * 180) / Math.PI;
      const span = heliRef.current?.getElement()?.querySelector("span");
      if (span instanceof HTMLElement) {
        span.style.transform = `rotate(${angle}deg)`;
      }
    }

    const pos = posRef.current;
    heliRef.current?.setLatLng([pos.lat, pos.lng]);
    mapRef.current?.panTo([pos.lat, pos.lng], { animate: false });

    const target = targetRef.current;
    if (target) {
      const dist = distanceKm(pos, target);

      if (dist <= MARKER_VISIBLE_KM && !circleRef.current && mapRef.current) {
        circleRef.current = L.circle([target.lat, target.lng], {
          radius: ARRIVAL_RADIUS_KM * 1000,
          color: "#e17055",
          weight: 2,
          fillColor: "#fdcb6e",
          fillOpacity: 0.35,
        }).addTo(mapRef.current);
      } else if (dist > MARKER_VISIBLE_KM && circleRef.current) {
        circleRef.current.remove();
        circleRef.current = null;
      }

      if (dist <= ARRIVAL_RADIUS_KM) {
        timeLeftRef.current += BONUS_SECONDS;
        visitedRef.current += 1;
        circleRef.current?.remove();
        circleRef.current = null;
        targetRef.current = pickTarget(pos, target);
      }
    }

    if (ts - hudLastRef.current > 100) {
      hudLastRef.current = ts;
      const current = targetRef.current;
      setHud({
        timeLeft: Math.max(0, timeLeftRef.current),
        distance: current ? distanceKm(pos, current) : 0,
        target: current,
        visited: visitedRef.current,
        elapsed: elapsedRef.current,
      });
    }

    frameRef.current = requestAnimationFrame(loop);
  }

  useEffect(() => {
    if (phase !== "playing" || !mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [posRef.current.lat, posRef.current.lng],
      zoom: ZOOM,
      minZoom: ZOOM,
      maxZoom: ZOOM,
      zoomControl: false,
      scrollWheelZoom: false,
      dragging: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false,
      touchZoom: false,
      maxBounds: EUROPE_BOUNDS,
      maxBoundsViscosity: 1.0,
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-bijdragers',
    }).addTo(map);
    mapRef.current = map;

    const icon = L.divIcon({
      className: "heli-icon",
      html: "<span>🚁</span>",
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    });
    heliRef.current = L.marker([posRef.current.lat, posRef.current.lng], {
      icon,
      interactive: false,
      zIndexOffset: 1000,
    }).addTo(map);

    lastTsRef.current = performance.now();
    hudLastRef.current = 0;
    frameRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frameRef.current);
      map.remove();
      mapRef.current = null;
      heliRef.current = null;
      circleRef.current = null;
    };
  }, [phase]);

  function startGame() {
    keysRef.current.clear();
    posRef.current = { ...START_POSITION };
    timeLeftRef.current = START_SECONDS;
    elapsedRef.current = 0;
    visitedRef.current = 0;
    targetRef.current = pickTarget(posRef.current, null);
    const target = targetRef.current;
    setSaved(false);
    setPlayerName("");
    setFinalStats({ seconds: 0, visited: 0 });
    setHud({
      timeLeft: START_SECONDS,
      distance: distanceKm(posRef.current, target),
      target,
      visited: 0,
      elapsed: 0,
    });
    setPhase("playing");
  }

  const lowestScore =
    scores.length > 0 ? Math.min(...scores.map((s) => s.seconds)) : 0;
  const qualifies =
    finalStats.seconds > 0 &&
    (scores.length < MAX_SCORES || finalStats.seconds > lowestScore);

  function saveScore() {
    const name = playerName.trim() || "Anoniem";
    const next = [...scores, { name, seconds: finalStats.seconds }]
      .sort((a, b) => b.seconds - a.seconds)
      .slice(0, MAX_SCORES);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setScores(next);
    setSaved(true);
  }

  return (
    <main className="quiz heli-page">
      <Link href="/" className="back-link">
        ← Alle spellen
      </Link>
      <h1>🚁 Helikoptervlucht</h1>

      <div className="heli-hud">
        <div
          className={
            phase === "playing" && hud.timeLeft <= 10
              ? "heli-time low"
              : "heli-time"
          }
        >
          ⏱️ {Math.ceil(hud.timeLeft)}s
        </div>
        <div className="heli-target">
          {hud.target
            ? `🎯 ${hud.target.name}, ${hud.target.country} · 📍 ${Math.round(hud.distance)} km`
            : "🎯 —"}
        </div>
        <div className="heli-stats">
          ✅ {hud.visited} steden · 🕐 {Math.floor(hud.elapsed)}s
        </div>
      </div>

      <div className="heli-container">
        {phase === "playing" && (
          <div ref={mapContainerRef} className="heli-map" />
        )}

        {phase === "start" && (
          <div className="heli-overlay">
            <div className="card heli-panel">
              <h2>Klaar voor take-off?</h2>
              <p>
                Je vliegt in een helikopter boven Europa. Je krijgt een stad
                te zien met meer dan 500.000 inwoners en moet er binnen{" "}
                {START_SECONDS} seconden zijn. Haal je dat? Dan krijg je er{" "}
                {BONUS_SECONDS} seconden bij. Hoe lang houd jij het vol?
              </p>
              <p>
                <strong>Besturing:</strong> pijltjestoetsen of WASD. De
                afstand tot je doel staat bovenin; vanaf {MARKER_VISIBLE_KM}{" "}
                km zie je de landingscirkel verschijnen.
              </p>
              <button className="btn primary" onClick={startGame}>
                Start vlucht
              </button>
              <TopScores scores={scores} />
            </div>
          </div>
        )}

        {phase === "gameover" && (
          <div className="heli-overlay">
            <div className="card heli-panel">
              <h2>Brandstof op!</h2>
              <p className="score-big">
                Je hield het {finalStats.seconds} seconden vol
              </p>
              <p className="result-text">
                {finalStats.visited}{" "}
                {finalStats.visited === 1 ? "stad" : "steden"} bereikt
              </p>

              {qualifies && !saved && (
                <div className="heli-save">
                  <p>🎉 Dat is een topscore! Onder welke naam?</p>
                  <input
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Jouw naam"
                    maxLength={20}
                  />
                  <button className="btn primary" onClick={saveScore}>
                    Sla score op
                  </button>
                </div>
              )}
              {saved && <p>✅ Score opgeslagen in de topscorelijst!</p>}

              <TopScores scores={scores} />

              <div className="round-options">
                <button className="btn primary" onClick={startGame}>
                  Nog een vlucht
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
