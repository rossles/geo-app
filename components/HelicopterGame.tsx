"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { feature } from "topojson-client";
import { cities, City } from "@/data/cities";
import { distanceKm, LatLng } from "@/lib/geo";

const ZOOM = 11;
const SPEED_M_PER_S = 10000;
const TARGET_MIN_KM = 30;
const TARGET_MAX_KM = 400;
const REACHABLE_FACTOR = 0.85;
const VISIBLE_FACTOR = 2.5;
const FADE_START_FACTOR = 1.6;
const START_SECONDS = 20;
const BONUS_SECONDS = 20;
const MAX_SCORES = 10;
const STORAGE_KEY = "geo-app-helikopter-topscores";
const BORDERS_URL =
  "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json";
const EUROPE_BOUNDS: L.LatLngBoundsExpression = [
  [34, -12],
  [72, 40],
];
const MAX_LNG = 40;

const RADIUS_OPTIONS = [15, 10, 5] as const;
type RadiusOption = (typeof RADIUS_OPTIONS)[number];

const DIFFICULTIES = [
  {
    id: "easy",
    emoji: "🌱",
    label: "Makkelijk",
    minPopulation: 500_000,
    description: "Alleen grote steden (500.000+): goed herkenbaar op de kaart.",
  },
  {
    id: "medium",
    emoji: "🌿",
    label: "Gemiddeld",
    minPopulation: 250_000,
    description: "Steden van 250.000+ inwoners.",
  },
  {
    id: "hard",
    emoji: "🔥",
    label: "Moeilijk",
    minPopulation: 100_000,
    description: "Ook kleinere steden (100.000+): lastiger te vinden op de kaart.",
  },
] as const;

type DifficultyId = (typeof DIFFICULTIES)[number]["id"];

type Phase = "start" | "playing" | "gameover";

type Score = { name: string; seconds: number; visited: number };

type Hud = {
  timeLeft: number;
  target: City | null;
  visited: number;
  elapsed: number;
};

function loadScores(): Score[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<Score>[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((s) => ({
      name: String(s.name ?? "Anoniem"),
      seconds: Number(s.seconds) || 0,
      visited: Number(s.visited) || 0,
    }));
  } catch {
    return [];
  }
}

function pickTarget(
  from: LatLng,
  current: City | null,
  minPopulation: number,
  timeLeft: number
): City {
  const pool = cities.filter(
    (c) =>
      c.population >= minPopulation &&
      c.lng <= MAX_LNG &&
      (!current || c.name !== current.name)
  );
  const reachableKm = (SPEED_M_PER_S / 1000) * timeLeft * REACHABLE_FACTOR;
  const maxKm = Math.min(TARGET_MAX_KM, Math.max(reachableKm, TARGET_MIN_KM));

  let candidates = pool.filter((c) => {
    const d = distanceKm(from, c);
    return d >= TARGET_MIN_KM && d <= maxKm;
  });
  if (candidates.length === 0) {
    candidates = pool.filter((c) => distanceKm(from, c) <= maxKm);
  }
  if (candidates.length === 0) {
    candidates = pool;
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function TopScores({ scores }: { scores: Score[] }) {
  if (scores.length === 0) return null;
  return (
    <div className="review heli-scores">
      <h3>🏆 Topscores</h3>
      <ol>
        {scores.map((s, i) => (
          <li key={`${s.name}-${i}`}>
            <strong>{s.name}</strong> — {s.seconds} seconden · {s.visited}{" "}
            {s.visited === 1 ? "stad" : "steden"}
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function HelicopterGame() {
  const [phase, setPhase] = useState<Phase>("start");
  const [difficulty, setDifficulty] = useState<DifficultyId>("medium");
  const [radius, setRadius] = useState<RadiusOption>(10);
  const [hud, setHud] = useState<Hud>({
    timeLeft: START_SECONDS,
    target: null,
    visited: 0,
    elapsed: 0,
  });
  const [scores, setScores] = useState<Score[]>([]);
  const [finalStats, setFinalStats] = useState({ seconds: 0, visited: 0 });
  const [playerName, setPlayerName] = useState("");
  const [saved, setSaved] = useState(false);
  const [showPanel, setShowPanel] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const miniMapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const miniMapRef = useRef<L.Map | null>(null);
  const miniRectRef = useRef<L.Rectangle | null>(null);
  const heliRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const posRef = useRef<LatLng>({ lat: 52.0907, lng: 5.1214 });
  const targetRef = useRef<City | null>(null);
  const minPopulationRef = useRef(250_000);
  const radiusRef = useRef<number>(10);
  const timeLeftRef = useRef(START_SECONDS);
  const elapsedRef = useRef(0);
  const visitedRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const frameRef = useRef(0);
  const lastTsRef = useRef(0);
  const hudLastRef = useRef(0);
  const panelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function destroyMap() {
    cancelAnimationFrame(frameRef.current);
    if (panelTimerRef.current) {
      clearTimeout(panelTimerRef.current);
      panelTimerRef.current = null;
    }
    mapRef.current?.remove();
    mapRef.current = null;
    heliRef.current = null;
    circleRef.current = null;
    miniMapRef.current?.remove();
    miniMapRef.current = null;
    miniRectRef.current = null;
  }

  useEffect(() => {
    setScores(loadScores());
  }, []);

  useEffect(() => {
    return () => destroyMap();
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
    setShowPanel(false);
    panelTimerRef.current = setTimeout(() => setShowPanel(true), 4000);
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
      const radiusKm = radiusRef.current;
      const visibleKm = radiusKm * VISIBLE_FACTOR;
      const fadeStartKm = visibleKm * FADE_START_FACTOR;

      if (dist <= fadeStartKm && mapRef.current) {
        if (!circleRef.current) {
          circleRef.current = L.circle([target.lat, target.lng], {
            radius: radiusKm * 1000,
            color: "#e17055",
            weight: 2,
            opacity: 0,
            fillColor: "#fdcb6e",
            fillOpacity: 0,
          }).addTo(mapRef.current);
        }
        const fade = Math.min(
          1,
          Math.max(0, (visibleKm - dist) / (visibleKm - radiusKm))
        );
        circleRef.current.setStyle({
          opacity: 0.9 * fade,
          fillOpacity: 0.35 * fade,
        });
      } else if (circleRef.current) {
        circleRef.current.remove();
        circleRef.current = null;
      }

      if (dist <= radiusKm) {
        timeLeftRef.current += BONUS_SECONDS;
        visitedRef.current += 1;
        circleRef.current?.remove();
        circleRef.current = null;
        targetRef.current = pickTarget(
          pos,
          target,
          minPopulationRef.current,
          timeLeftRef.current
        );
      }
    }

    if (ts - hudLastRef.current > 100) {
      hudLastRef.current = ts;
      const current = targetRef.current;
      setHud({
        timeLeft: Math.max(0, timeLeftRef.current),
        target: current,
        visited: visitedRef.current,
        elapsed: elapsedRef.current,
      });
    }

    frameRef.current = requestAnimationFrame(loop);
  }

  useEffect(() => {
    if (phase !== "playing" || !mapContainerRef.current || mapRef.current) {
      return;
    }

    const map = L.map(mapContainerRef.current, {
      center: [posRef.current.lat, posRef.current.lng],
      zoom: ZOOM,
      minZoom: 3,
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

    if (miniMapContainerRef.current && !miniMapRef.current) {
      const mini = L.map(miniMapContainerRef.current, {
        center: [56, 18],
        zoom: 2,
        minZoom: 2,
        maxZoom: 3,
        zoomControl: false,
        scrollWheelZoom: false,
        dragging: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
        touchZoom: false,
      });
      mini.attributionControl.setPrefix(false);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(mini);
      miniMapRef.current = mini;
      mini.fitBounds(EUROPE_BOUNDS, { padding: [10, 10] });
      const updateMiniRect = () => {
        const main = mapRef.current;
        const rect = miniRectRef.current;
        if (!main || !rect) return;
        const b = main.getBounds();
        const c = b.getCenter();
        const latSpan = Math.max(b.getNorth() - b.getSouth(), 8);
        const lngSpan = Math.max(b.getEast() - b.getWest(), 12);
        rect.setBounds([
          [c.lat - latSpan / 2, c.lng - lngSpan / 2],
          [c.lat + latSpan / 2, c.lng + lngSpan / 2],
        ]);
      };
      miniRectRef.current = L.rectangle([[0, 0], [1, 1]], {
        color: "#e17055",
        weight: 2,
        fillColor: "#e17055",
        fillOpacity: 0.25,
      }).addTo(mini);
      updateMiniRect();
      map.on("move", updateMiniRect);
    }

    const mini = miniMapRef.current;
    void (async () => {
      try {
        const res = await fetch(BORDERS_URL);
        const topo = await res.json();
        const geo = feature(topo, topo.objects.countries);
        if (mapRef.current === map) {
          L.geoJSON(geo, {
            style: {
              color: "#4a5568",
              weight: 1.5,
              opacity: 0.85,
              fillOpacity: 0,
            },
            interactive: false,
          }).addTo(map);
        }
        if (mini && miniMapRef.current === mini) {
          L.geoJSON(geo, {
            style: {
              color: "#8a94a6",
              weight: 0.7,
              opacity: 0.9,
              fillOpacity: 0,
            },
            interactive: false,
          }).addTo(mini);
        }
      } catch {}
    })();

    const icon = L.divIcon({
      className: "heli-icon",
      html: `<span><svg viewBox="0 0 64 64" width="56" height="56" xmlns="http://www.w3.org/2000/svg">
        <g class="heli-rotor">
          <circle cx="32" cy="32" r="25" fill="rgba(45,49,66,0.08)" stroke="rgba(45,49,66,0.25)" stroke-width="1"/>
          <line x1="32" y1="7" x2="32" y2="57" stroke="#2d3142" stroke-width="3" stroke-linecap="round"/>
          <line x1="7" y1="32" x2="57" y2="32" stroke="#2d3142" stroke-width="3" stroke-linecap="round"/>
        </g>
        <line x1="24" y1="24" x2="24" y2="46" stroke="#2d3142" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="40" y1="24" x2="40" y2="46" stroke="#2d3142" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="30.5" y="40" width="3" height="18" fill="#2d3142"/>
        <line x1="26" y1="58" x2="38" y2="58" stroke="#2d3142" stroke-width="2.5" stroke-linecap="round"/>
        <ellipse cx="32" cy="34" rx="7" ry="12" fill="#e17055" stroke="#2d3142" stroke-width="1.5"/>
        <ellipse cx="32" cy="27" rx="4.5" ry="5" fill="#a8edea" stroke="#2d3142" stroke-width="1.2"/>
      </svg></span>`,
      iconSize: [56, 56],
      iconAnchor: [28, 28],
    });
    heliRef.current = L.marker([posRef.current.lat, posRef.current.lng], {
      icon,
      interactive: false,
      zIndexOffset: 1000,
    }).addTo(map);

    lastTsRef.current = performance.now();
    hudLastRef.current = 0;
    frameRef.current = requestAnimationFrame(loop);
  }, [phase]);

  useEffect(() => {
    if (phase !== "gameover") return;
    const map = mapRef.current;
    const target = targetRef.current;
    if (!map || !target) return;

    const pos = posRef.current;
    L.polyline(
      [
        [pos.lat, pos.lng],
        [target.lat, target.lng],
      ],
      { color: "#e17055", weight: 3, dashArray: "8 8", opacity: 0.9 }
    ).addTo(map);
    L.circle([target.lat, target.lng], {
      radius: radiusRef.current * 1000,
      color: "#e17055",
      weight: 2,
      fillColor: "#fdcb6e",
      fillOpacity: 0.5,
    }).addTo(map);
    L.marker([target.lat, target.lng], {
      icon: L.divIcon({
        className: "heli-target-label",
        html: `<span>🎯 ${target.name}</span>`,
        iconSize: [140, 24],
        iconAnchor: [70, 12],
      }),
      interactive: false,
    }).addTo(map);

    const bounds = L.latLngBounds(
      [pos.lat, pos.lng],
      [target.lat, target.lng]
    );
    map.flyToBounds(bounds, {
      padding: [60, 60],
      duration: 1.5,
      maxZoom: ZOOM,
    });
  }, [phase]);

  function startGame() {
    const level = DIFFICULTIES.find((d) => d.id === difficulty) ?? DIFFICULTIES[1];
    destroyMap();
    setShowPanel(false);
    keysRef.current.clear();

    const pool = cities.filter(
      (c) => c.population >= level.minPopulation && c.lng <= MAX_LNG
    );
    const startCity = pool[Math.floor(Math.random() * pool.length)];
    posRef.current = { lat: startCity.lat, lng: startCity.lng };

    minPopulationRef.current = level.minPopulation;
    radiusRef.current = radius;
    timeLeftRef.current = START_SECONDS;
    elapsedRef.current = 0;
    visitedRef.current = 0;
    targetRef.current = pickTarget(
      posRef.current,
      null,
      level.minPopulation,
      START_SECONDS
    );
    const target = targetRef.current;
    setSaved(false);
    setPlayerName("");
    setFinalStats({ seconds: 0, visited: 0 });
    setHud({
      timeLeft: START_SECONDS,
      target,
      visited: 0,
      elapsed: 0,
    });
    setPhase("playing");
  }

  function goToStart() {
    destroyMap();
    setShowPanel(false);
    setPhase("start");
  }

  const lowestScore =
    scores.length > 0 ? Math.min(...scores.map((s) => s.seconds)) : 0;
  const qualifies =
    finalStats.seconds > 0 &&
    finalStats.visited > 0 &&
    (scores.length < MAX_SCORES || finalStats.seconds > lowestScore);

  const currentLevel =
    DIFFICULTIES.find((d) => d.id === difficulty) ?? DIFFICULTIES[1];

  function saveScore() {
    const name = playerName.trim() || "Anoniem";
    const next = [
      ...scores,
      { name, seconds: finalStats.seconds, visited: finalStats.visited },
    ]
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
            ? `🎯 ${hud.target.name}, ${hud.target.country}`
            : "🎯 —"}
        </div>
        <div className="heli-stats">
          {currentLevel.emoji} {currentLevel.label} · 🎯 {radius} km · ✅{" "}
          {hud.visited} steden · 🕐 {Math.floor(hud.elapsed)}s
        </div>
      </div>

      <div className="heli-container">
        {phase !== "start" && (
          <>
            <div ref={mapContainerRef} className="heli-map" />
            <div ref={miniMapContainerRef} className="heli-minimap" />
          </>
        )}

        {phase === "start" && (
          <div className="heli-overlay">
            <div className="card heli-panel">
              <h2>Klaar voor take-off?</h2>
              <p>
                Je start boven een willekeurige stad in Europa. Je krijgt een
                bestemming te zien en moet er binnen {START_SECONDS} seconden
                zijn. Haal je dat? Dan krijg je er {BONUS_SECONDS} seconden bij
                — én je overgebleven tijd telt mee voor de afstand van je
                volgende bestemming. Hoe lang houd jij het vol?
              </p>
              <p>
                <strong>Besturing:</strong> pijltjestoetsen of WASD. Je ziet
                alleen welke stad je moet zoeken; zodra je dichtbij bent
                verschijnt de landingscirkel op de kaart. Rechtsboven zie je
                een overzichtskaartje van Europa met een blokje dat jouw
                kaartbeeld laat zien.
              </p>

              <p className="heli-option-label">Stadsgrootte</p>
              <div className="heli-levels">
                {DIFFICULTIES.map((level) => (
                  <button
                    key={level.id}
                    className={
                      difficulty === level.id
                        ? "heli-level selected"
                        : "heli-level"
                    }
                    onClick={() => setDifficulty(level.id)}
                  >
                    <strong>
                      {level.emoji} {level.label}
                    </strong>
                    <span>{level.description}</span>
                  </button>
                ))}
              </div>

              <p className="heli-option-label">Landingsstraal</p>
              <div className="heli-radius-options">
                {RADIUS_OPTIONS.map((r) => (
                  <button
                    key={r}
                    className={
                      radius === r ? "heli-radius selected" : "heli-radius"
                    }
                    onClick={() => setRadius(r)}
                  >
                    {r} km
                  </button>
                ))}
              </div>
              <p className="heli-hint">
                Kleinere straal = nauwkeuriger landen.
              </p>

              <button className="btn primary" onClick={startGame}>
                Start vlucht
              </button>
              <TopScores scores={scores} />
            </div>
          </div>
        )}

        {phase === "gameover" && !showPanel && (
          <div className="heli-banner">⛽ Brandstof op!</div>
        )}

        {phase === "gameover" && showPanel && (
          <div className="heli-overlay gameover">
            <div className="card heli-panel">
              <h2>Brandstof op!</h2>
              <p className="score-big">
                Je hield het {finalStats.seconds} seconden vol
              </p>
              <p className="result-text">
                {currentLevel.emoji} {currentLevel.label} · 🎯 {radius} km ·{" "}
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
              {finalStats.visited === 0 && (
                <p className="result-text">
                  Je hebt geen stad bereikt, dus deze vlucht telt niet mee voor
                  de topscorelijst.
                </p>
              )}

              <TopScores scores={scores} />

              <div className="round-options">
                <button className="btn primary" onClick={startGame}>
                  Nog een vlucht
                </button>
                <button className="btn secondary" onClick={goToStart}>
                  Kies ander niveau
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
