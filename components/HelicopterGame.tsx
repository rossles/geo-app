"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { cities, City } from "@/data/cities";
import { distanceKm, LatLng } from "@/lib/geo";

const ZOOM = 11;
const SPEED_M_PER_S = 10000;
const TARGET_MIN_KM = 30;
const TARGET_MAX_KM = 400;
const REACHABLE_FACTOR = 0.85;
const TIME_MARGIN = 1.25;
const VISIBLE_FACTOR = 2.5;
const FADE_START_FACTOR = 1.6;
const START_SECONDS = 30;
const BONUS_SECONDS = 20;
const MAX_SCORES = 10;
const HISTORY_SIZE = 10;
const HINT_INTERVAL_MS = 10000;
const STORAGE_KEY = "geo-app-helikopter-topscores";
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

type Score = { name: string; seconds: number; visited: number; km: number };

type Hud = {
  timeLeft: number;
  target: City | null;
  visited: number;
  elapsed: number;
  km: number;
};

type LocationInfo = { place: string; province: string; country: string };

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
      km: Number(s.km) || 0,
    }));
  } catch {
    return [];
  }
}

function bearingDeg(from: LatLng, to: LatLng): number {
  const phi1 = (from.lat * Math.PI) / 180;
  const phi2 = (to.lat * Math.PI) / 180;
  const deltaLng = ((to.lng - from.lng) * Math.PI) / 180;
  const y = Math.sin(deltaLng) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function pickTarget(
  from: LatLng,
  current: City | null,
  minPopulation: number,
  timeLeft: number,
  recent: string[]
): City {
  let pool = cities.filter(
    (c) =>
      c.population >= minPopulation &&
      c.lng <= MAX_LNG &&
      !recent.includes(c.name) &&
      (!current || c.name !== current.name)
  );
  if (pool.length === 0) {
    pool = cities.filter(
      (c) => c.population >= minPopulation && c.lng <= MAX_LNG
    );
  }
  const reachableKm = (SPEED_M_PER_S / 1000) * timeLeft * REACHABLE_FACTOR;
  const maxKm = Math.min(TARGET_MAX_KM, Math.max(reachableKm, TARGET_MIN_KM));

  const withDistance = pool.map((city) => ({
    city,
    d: distanceKm(from, city),
  }));

  let candidates = withDistance.filter(
    (x) => x.d >= TARGET_MIN_KM && x.d <= maxKm
  );
  if (candidates.length === 0) {
    candidates = withDistance.filter((x) => x.d <= maxKm);
  }
  if (candidates.length === 0) {
    candidates = [...withDistance]
      .sort((a, b) => a.d - b.d)
      .slice(0, 5);
  }
  return candidates[Math.floor(Math.random() * candidates.length)].city;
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
            {s.visited === 1 ? "stad" : "steden"} · {s.km} km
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
    km: 0,
  });
  const [scores, setScores] = useState<Score[]>([]);
  const [finalStats, setFinalStats] = useState({ seconds: 0, visited: 0, km: 0 });
  const [playerName, setPlayerName] = useState("");
  const [saved, setSaved] = useState(false);
  const [showPanel, setShowPanel] = useState(false);
  const [location, setLocation] = useState<LocationInfo | null>(null);
  const [hintsEnabled, setHintsEnabled] = useState(true);
  const [hint, setHint] = useState<{ id: number; bearing: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenSupported, setFullscreenSupported] = useState(false);
  const pageRef = useRef<HTMLElement | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const heliRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const cityLabelsRef = useRef<L.LayerGroup | null>(null);
  const lastLabelUpdateRef = useRef(0);
  const posRef = useRef<LatLng>({ lat: 52.0907, lng: 5.1214 });
  const targetRef = useRef<City | null>(null);
  const minPopulationRef = useRef(250_000);
  const radiusRef = useRef<number>(10);
  const timeLeftRef = useRef(START_SECONDS);
  const elapsedRef = useRef(0);
  const visitedRef = useRef(0);
  const distanceFlownRef = useRef(0);
  const historyRef = useRef<string[]>([]);
  const hintsEnabledRef = useRef(true);
  const lastHintRef = useRef(0);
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
    cityLabelsRef.current = null;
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

  useEffect(() => {
    if (phase !== "playing") return;
    let cancelled = false;
    let lastRequest = 0;
    let lastPos: LatLng | null = null;

    const update = async () => {
      const pos = posRef.current;
      const now = Date.now();
      if (now - lastRequest < 5000) return;
      if (lastPos && distanceKm(pos, lastPos) < 10) return;
      lastRequest = now;
      lastPos = pos;
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${pos.lat}&lon=${pos.lng}&zoom=10&addressdetails=1&accept-language=nl`,
          { headers: { Accept: "application/json" } }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        if (data.error) {
          setLocation({ place: "Boven zee", province: "", country: "" });
          return;
        }
        const a = data.address ?? {};
        setLocation({
          place:
            a.city ??
            a.town ??
            a.village ??
            a.municipality ??
            a.county ??
            data.name ??
            "",
          province: a.state ?? a.province ?? a.region ?? "",
          country: a.country ?? "",
        });
      } catch {}
    };

    update();
    const id = setInterval(update, 5000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [phase]);

  useEffect(() => {
    hintsEnabledRef.current = hintsEnabled;
  }, [hintsEnabled]);

  useEffect(() => {
    setFullscreenSupported(Boolean(document.documentElement.requestFullscreen));
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await pageRef.current?.requestFullscreen();
      }
    } catch {}
  }

  function endGame() {
    cancelAnimationFrame(frameRef.current);
    setFinalStats({
      seconds: Math.floor(elapsedRef.current),
      visited: visitedRef.current,
      km: Math.round(distanceFlownRef.current),
    });
    setScores(loadScores());
    setHud((h) => ({ ...h, timeLeft: 0 }));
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
      distanceFlownRef.current += meters / 1000;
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
          timeLeftRef.current,
          historyRef.current
        );
        historyRef.current = [
          ...historyRef.current,
          targetRef.current.name,
        ].slice(-HISTORY_SIZE);
        const nextDist = distanceKm(pos, targetRef.current);
        timeLeftRef.current = Math.max(
          timeLeftRef.current,
          (nextDist / (SPEED_M_PER_S / 1000)) * TIME_MARGIN
        );
      }
    }

    const hintTarget = targetRef.current;
    if (
      hintsEnabledRef.current &&
      hintTarget &&
      ts - lastHintRef.current >= HINT_INTERVAL_MS
    ) {
      lastHintRef.current = ts;
      const bearing = bearingDeg(pos, hintTarget);
      const snapped = (Math.round(bearing / 45) * 45) % 360;
      setHint({ id: ts, bearing: snapped });
    }

    if (ts - hudLastRef.current > 100) {
      hudLastRef.current = ts;
      const current = targetRef.current;
      setHud({
        timeLeft: Math.max(0, timeLeftRef.current),
        target: current,
        visited: visitedRef.current,
        elapsed: elapsedRef.current,
        km: distanceFlownRef.current,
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

    cityLabelsRef.current = L.layerGroup().addTo(map);
    const updateCityLabels = () => {
      const now = performance.now();
      if (now - lastLabelUpdateRef.current < 500) return;
      lastLabelUpdateRef.current = now;
      const group = cityLabelsRef.current;
      const currentMap = mapRef.current;
      if (!group || !currentMap) return;
      group.clearLayers();
      const bounds = currentMap.getBounds().pad(0.2);
      const targetName = targetRef.current?.name;
      for (const city of cities) {
        if (city.lng > MAX_LNG) continue;
        if (!bounds.contains([city.lat, city.lng])) continue;
        const isTarget = city.name === targetName;
        L.circleMarker([city.lat, city.lng], {
          radius: isTarget ? 5 : 3,
          color: isTarget ? "#e17055" : "#4a5568",
          weight: 1.5,
          fillColor: isTarget ? "#e17055" : "#ffffff",
          fillOpacity: 1,
          interactive: false,
        }).addTo(group);
        L.marker([city.lat, city.lng], {
          icon: L.divIcon({
            className: isTarget
              ? "heli-city-label target"
              : "heli-city-label",
            html: `<span>${city.name}</span>`,
            iconSize: [0, 0],
            iconAnchor: [0, 0],
          }),
          interactive: false,
          keyboard: false,
          zIndexOffset: isTarget ? 500 : 0,
        }).addTo(group);
      }
    };
    updateCityLabels();
    map.on("move", updateCityLabels);

    lastTsRef.current = performance.now();
    lastHintRef.current = performance.now();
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
        iconSize: [0, 0],
        iconAnchor: [0, 0],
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
    setLocation(null);
    setHint(null);
    keysRef.current.clear();

    const pool = cities.filter(
      (c) => c.population >= level.minPopulation && c.lng <= MAX_LNG
    );
    const reachableKm =
      (SPEED_M_PER_S / 1000) * START_SECONDS * REACHABLE_FACTOR;
    const maxStartKm = Math.min(
      TARGET_MAX_KM,
      Math.max(reachableKm, TARGET_MIN_KM)
    );
    let startCity = pool[Math.floor(Math.random() * pool.length)];
    for (let attempt = 0; attempt < 25; attempt++) {
      const candidate = pool[Math.floor(Math.random() * pool.length)];
      startCity = candidate;
      const hasReachableTarget = pool.some((c) => {
        if (c.name === candidate.name) return false;
        const d = distanceKm(candidate, c);
        return d >= TARGET_MIN_KM && d <= maxStartKm;
      });
      if (hasReachableTarget) break;
    }
    posRef.current = { lat: startCity.lat, lng: startCity.lng };

    minPopulationRef.current = level.minPopulation;
    radiusRef.current = radius;
    timeLeftRef.current = START_SECONDS;
    elapsedRef.current = 0;
    visitedRef.current = 0;
    distanceFlownRef.current = 0;
    historyRef.current = [];
    targetRef.current = pickTarget(
      posRef.current,
      startCity,
      level.minPopulation,
      START_SECONDS,
      historyRef.current
    );
    historyRef.current = [targetRef.current.name];
    const target = targetRef.current;
    const startDist = distanceKm(posRef.current, target);
    timeLeftRef.current = Math.max(
      timeLeftRef.current,
      (startDist / (SPEED_M_PER_S / 1000)) * TIME_MARGIN
    );
    setSaved(false);
    setPlayerName("");
    setFinalStats({ seconds: 0, visited: 0, km: 0 });
    setHud({
      timeLeft: timeLeftRef.current,
      target,
      visited: 0,
      elapsed: 0,
      km: 0,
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
      {
        name,
        seconds: finalStats.seconds,
        visited: finalStats.visited,
        km: finalStats.km,
      },
    ]
      .sort((a, b) => b.seconds - a.seconds)
      .slice(0, MAX_SCORES);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setScores(next);
    setSaved(true);
  }

  return (
    <main ref={pageRef} className="quiz heli-page">
      {phase !== "start" && (
        <div className="heli-hud">
          <div className="heli-hud-top">
            <div className="heli-location">
              📍{" "}
              {location
                ? [location.place, location.province, location.country]
                    .filter(Boolean)
                    .join(" · ")
                : "locatie bepalen…"}
            </div>
            <div className="heli-stats">
              {currentLevel.emoji} {currentLevel.label} · 🎯 {radius} km · ✅{" "}
              {hud.visited} steden · 🚁 {Math.round(hud.km)} km · 🕐{" "}
              {Math.floor(hud.elapsed)}s
            </div>
            {fullscreenSupported && (
              <button className="heli-fullscreen" onClick={toggleFullscreen}>
                {isFullscreen ? "⛶ Verkleinen" : "⛶ Full screen"}
              </button>
            )}
          </div>
          <div className="heli-hud-bottom">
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
          </div>
        </div>
      )}

      <div className="heli-container">
        {phase !== "start" && (
          <div ref={mapContainerRef} className="heli-map" />
        )}

        {phase === "playing" && hint && (
          <div
            key={hint.id}
            className={`heli-hint-arrow heli-hint-${hint.bearing / 45}`}
          >
            <svg
              viewBox="0 0 64 64"
              width="120"
              height="120"
              style={{ transform: `rotate(${hint.bearing}deg)` }}
            >
              <path
                d="M32 6 L52 40 L40 40 L40 58 L24 58 L24 40 L12 40 Z"
                fill="rgba(225, 112, 85, 0.85)"
                stroke="rgba(255, 255, 255, 0.9)"
                strokeWidth="2"
              />
            </svg>
          </div>
        )}

        {phase === "start" && (
          <div className="heli-overlay start">
            <div className="heli-start-content">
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
                verschijnt de landingscirkel op de kaart.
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

              <label className="heli-hint-toggle">
                <input
                  type="checkbox"
                  checked={hintsEnabled}
                  onChange={(e) => setHintsEnabled(e.target.checked)}
                />
                <span>
                  💡 Hintpijlen aan: elke 5 seconden verschijnt een grote pijl
                  in de richting van de bestemming.
                </span>
              </label>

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
                {finalStats.visited === 1 ? "stad" : "steden"} bereikt · 🚁{" "}
                {finalStats.km} km gevlogen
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
