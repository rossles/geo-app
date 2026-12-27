"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { City } from "@/data/cities";
import { distanceKm, LatLng } from "@/lib/geo";
import { destinationCities, MAX_LNG } from "@/lib/levels";
import { getQuizQuestion, hasQuizQuestion } from "@/lib/quiz";
import type { QuizQuestion } from "@/lib/quiz";

const ZOOM = 11;
const TARGET_MIN_KM = 30;
const TARGET_MAX_KM = 400;
const REACHABLE_FACTOR = 0.85;
const TARGET_SELECTION_SECONDS = 30;
const MAX_SCORES = 10;
const HISTORY_SIZE = 10;
const HINT_INTERVAL_MS = 10000;
const MIN_HINT_DELAY_MS = 1000;
const QUIZ_BONUS_SECONDS = 10;
const QUIZ_LABEL_UPDATE_MS = 250;
const SEA_DATA_URL =
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_geography_marine_polys.geojson";
const STORAGE_KEY = "geo-app-helikopter-topscores-v2";
const LEGACY_STORAGE_KEY = "geo-app-helikopter-topscores";
const EUROPE_BOUNDS: L.LatLngBoundsExpression = [
  [34, -12],
  [72, MAX_LNG],
];
const TIME_MARGIN_OPTIONS = [
  { id: "standard", label: "Kort", detail: "huidige marge", factor: 1 },
  { id: "roomy", label: "Ruim", detail: "+15%", factor: 1.15 },
  { id: "extra", label: "Extra ruim", detail: "+30%", factor: 1.3 },
] as const;

type TimeMarginOptionId = (typeof TIME_MARGIN_OPTIONS)[number]["id"];

const DIFFICULTIES = [
  {
    id: "easy",
    emoji: "🌱",
    label: "Makkelijk",
    minPopulation: 500_000,
    country: null,
    speedMPerS: 12_000,
    timeMargin: 1.25,
    description:
      "Alleen grote steden (500.000+): snellere helikopter en een krapper tijdmarge.",
  },
  {
    id: "medium",
    emoji: "🌿",
    label: "Gemiddeld",
    minPopulation: 250_000,
    country: null,
    speedMPerS: 10_000,
    timeMargin: 1.35,
    description: "Steden van 250.000+ inwoners.",
  },
  {
    id: "hard",
    emoji: "🔥",
    label: "Moeilijk",
    minPopulation: 100_000,
    country: null,
    speedMPerS: 10_000,
    timeMargin: 1.35,
    description: "Ook kleinere steden (100.000+): lastiger te vinden op de kaart.",
  },
  {
    id: "nl50",
    emoji: "🇳🇱",
    label: "NL 50.000+",
    minPopulation: 50_000,
    country: "Nederland",
    speedMPerS: 10_000,
    timeMargin: 1.35,
    description: "Alleen Nederlandse plaatsen vanaf 50.000 inwoners.",
  },
  {
    id: "nl25",
    emoji: "🇳🇱",
    label: "NL 25.000+",
    minPopulation: 25_000,
    country: "Nederland",
    speedMPerS: 10_000,
    timeMargin: 1.35,
    description: "Alleen Nederlandse plaatsen vanaf 25.000 inwoners.",
  },
] as const;

type DifficultyId = (typeof DIFFICULTIES)[number]["id"];

type Phase = "menu" | "levels" | "help" | "scores" | "playing" | "gameover";

type Score = { name: string; seconds: number; visited: number; km: number };
type ScoreBook = Record<DifficultyId, Score[]>;

type Hud = {
  timeLeft: number;
  target: City | null;
  visited: number;
  elapsed: number;
  km: number;
};

type LocationInfo = { place: string; province: string; country: string };
type ActiveQuiz = {
  city: City;
  question: QuizQuestion;
  selected: number | null;
};
type QuizMarker = { city: City; marker: L.Marker };

function emptyScores(): ScoreBook {
  return DIFFICULTIES.reduce((scores, level) => {
    scores[level.id] = [];
    return scores;
  }, {} as ScoreBook);
}

function normalizeScores(value: unknown): Score[] {
  if (!Array.isArray(value)) return [];
  return (value as Partial<Score>[]).map((s) => ({
    name: String(s.name ?? "Anoniem"),
    seconds: Number(s.seconds) || 0,
    visited: Number(s.visited) || 0,
    km: Number(s.km) || 0,
  }));
}

function loadScores(): ScoreBook {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyScores();
    const parsed = JSON.parse(raw) as Partial<Record<DifficultyId, unknown>>;
    const scores = emptyScores();
    for (const level of DIFFICULTIES) {
      scores[level.id] = normalizeScores(parsed[level.id]);
    }
    return scores;
  } catch {
    return emptyScores();
  }
}

type SeaPolygon = number[][][];
type SeaFeature = {
  properties: {
    name?: string | null;
    name_en?: string | null;
    name_nl?: string | null;
  };
  geometry: {
    type: string;
    coordinates: SeaPolygon | SeaPolygon[];
  };
};

let seaFeaturesPromise: Promise<SeaFeature[]> | null = null;

function pointInRing(lng: number, lat: number, ring: number[][]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersects =
      (yi > lat) !== (yj > lat) &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

function pointInPolygon(lng: number, lat: number, polygon: SeaPolygon) {
  return (
    pointInRing(lng, lat, polygon[0]) &&
    !polygon.slice(1).some((ring) => pointInRing(lng, lat, ring))
  );
}

async function seaNameAt(lat: number, lng: number) {
  try {
    if (!seaFeaturesPromise) {
      seaFeaturesPromise = fetch(SEA_DATA_URL).then(async (response) => {
        if (!response.ok) throw new Error("Zeedata ophalen mislukt");
        const data = (await response.json()) as { features: SeaFeature[] };
        return data.features;
      });
    }
    const features = await seaFeaturesPromise;
    for (const feature of features) {
      const geometry = feature.geometry;
      const polygons =
        geometry.type === "Polygon"
          ? [geometry.coordinates as SeaPolygon]
          : (geometry.coordinates as SeaPolygon[]);
      if (polygons.some((polygon) => pointInPolygon(lng, lat, polygon))) {
        return (
          feature.properties.name_nl ||
          feature.properties.name_en ||
          feature.properties.name ||
          null
        );
      }
    }
    return null;
  } catch {
    seaFeaturesPromise = null;
    return null;
  }
}

function legTimeSeconds(
  distance: number,
  speedMPerS: number,
  timeMargin: number
) {
  return (distance / (speedMPerS / 1000)) * timeMargin;
}

function firstHintDelayMs(timeLeftSeconds: number) {
  const remainingMs = Math.max(0, timeLeftSeconds * 1000);
  return Math.min(
    HINT_INTERVAL_MS,
    Math.max(MIN_HINT_DELAY_MS, remainingMs / 2)
  );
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
  country: string | null,
  speedMPerS: number,
  timeLeft: number,
  recent: string[]
): City {
  let pool = destinationCities(minPopulation, country).filter(
    (city) =>
      !recent.includes(city.name) &&
      (!current || city.name !== current.name)
  );
  if (pool.length === 0) {
    pool = destinationCities(minPopulation, country);
  }
  const reachableKm = (speedMPerS / 1000) * timeLeft * REACHABLE_FACTOR;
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

function TopScores({
  scores,
  title = "🏆 Topscores",
  newScoreIndex = null,
}: {
  scores: Score[];
  title?: string;
  newScoreIndex?: number | null;
}) {
  return (
    <div className="review heli-scores">
      <h3>{title}</h3>
      {scores.length === 0 ? (
        <p>Nog geen scores op dit niveau. Wees de eerste!</p>
      ) : (
        <ol>
          {scores.map((s, i) => (
            <li
              key={`${s.name}-${i}`}
              className={i === newScoreIndex ? "heli-score-new" : undefined}
            >
              <strong>{s.name}</strong> — {s.seconds} seconden · {s.visited}{" "}
              {s.visited === 1 ? "stad" : "steden"} · {s.km} km
              {i === newScoreIndex && (
                <span className="heli-score-new-label">Nieuw</span>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function targetIcon(target: City) {
  return L.divIcon({
    className: "heli-target-label",
    html: `<span>🎯 ${target.name}</span>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function isTouchingLabel(
  heliMarker: L.Marker | null,
  targetMarker: L.Marker | null
) {
  const heliElement = heliMarker?.getElement();
  const labelElement = targetMarker?.getElement()?.querySelector("span");
  if (!(heliElement instanceof HTMLElement)) return false;
  if (!(labelElement instanceof HTMLElement)) return false;
  const heli = heliElement.getBoundingClientRect();
  const label = labelElement.getBoundingClientRect();
  return (
    heli.left <= label.right &&
    heli.right >= label.left &&
    heli.top <= label.bottom &&
    heli.bottom >= label.top
  );
}

export default function HelicopterGame() {
  const [phase, setPhase] = useState<Phase>("menu");
  const [difficulty, setDifficulty] = useState<DifficultyId>("medium");
  const [timeMarginOption, setTimeMarginOption] =
    useState<TimeMarginOptionId>("standard");
  const [scoreTab, setScoreTab] = useState<DifficultyId>("easy");
  const [hud, setHud] = useState<Hud>({
    timeLeft: TARGET_SELECTION_SECONDS,
    target: null,
    visited: 0,
    elapsed: 0,
    km: 0,
  });
  const [scores, setScores] = useState<ScoreBook>(() => emptyScores());
  const [finalStats, setFinalStats] = useState({ seconds: 0, visited: 0, km: 0 });
  const [playerName, setPlayerName] = useState("");
  const [saved, setSaved] = useState(false);
  const [newScoreIndex, setNewScoreIndex] = useState<number | null>(null);
  const [showPanel, setShowPanel] = useState(false);
  const [location, setLocation] = useState<LocationInfo | null>(null);
  const [hintsEnabled, setHintsEnabled] = useState(false);
  const [quizEnabled, setQuizEnabled] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<ActiveQuiz | null>(null);
  const [hint, setHint] = useState<{ id: number; bearing: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenSupported, setFullscreenSupported] = useState(false);
  const pageRef = useRef<HTMLElement | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const heliRef = useRef<L.Marker | null>(null);
  const targetMarkerRef = useRef<L.Marker | null>(null);
  const quizLayerRef = useRef<L.LayerGroup | null>(null);
  const quizMarkersRef = useRef<QuizMarker[]>([]);
  const activeQuizRef = useRef<ActiveQuiz | null>(null);
  const answeredQuizCitiesRef = useRef<Set<string>>(new Set());
  const lastQuizLabelUpdateRef = useRef(0);
  const quizOpenedAtRef = useRef(0);
  const lastQuizCategoryRef = useRef<string | null>(null);
  const posRef = useRef<LatLng>({ lat: 52.0907, lng: 5.1214 });
  const targetRef = useRef<City | null>(null);
  const minPopulationRef = useRef(250_000);
  const countryRef = useRef<string | null>(null);
  const speedMPerSRef = useRef(10_000);
  const timeMarginRef = useRef(1.35);
  const timeLeftRef = useRef(TARGET_SELECTION_SECONDS);
  const elapsedRef = useRef(0);
  const visitedRef = useRef(0);
  const distanceFlownRef = useRef(0);
  const historyRef = useRef<string[]>([]);
  const hintsEnabledRef = useRef(false);
  const quizEnabledRef = useRef(false);
  const previousDestinationRef = useRef<string | null>(null);
  const nextHintAtRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const frameRef = useRef(0);
  const lastTsRef = useRef(0);
  const hudLastRef = useRef(0);
  const panelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function updateQuizLabels(force = false) {
    const now = performance.now();
    if (!force && now - lastQuizLabelUpdateRef.current < QUIZ_LABEL_UPDATE_MS) {
      return;
    }
    lastQuizLabelUpdateRef.current = now;
    const layer = quizLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();
    quizMarkersRef.current = [];
    if (!quizEnabledRef.current || activeQuizRef.current) return;

    const bounds = map.getBounds().pad(0.5);
    const targetName = targetRef.current?.name;
    const previousDestinationName = previousDestinationRef.current;
    for (const city of destinationCities(
      minPopulationRef.current,
      countryRef.current
    )) {
      if (
        city.name === targetName ||
        city.name === previousDestinationName ||
        answeredQuizCitiesRef.current.has(city.name) ||
        !hasQuizQuestion(city.name) ||
        !bounds.contains([city.lat, city.lng])
      ) {
        continue;
      }
      const marker = L.marker([city.lat, city.lng], {
        icon: L.divIcon({
          className: "heli-quiz-label",
          html: `<span>❓ ${city.name}</span>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
        interactive: false,
        keyboard: false,
        zIndexOffset: 300,
      }).addTo(layer);
      quizMarkersRef.current.push({ city, marker });
    }
  }

  function destroyMap() {
    cancelAnimationFrame(frameRef.current);
    if (panelTimerRef.current) {
      clearTimeout(panelTimerRef.current);
      panelTimerRef.current = null;
    }
    mapRef.current?.remove();
    mapRef.current = null;
    heliRef.current = null;
    targetMarkerRef.current = null;
    quizLayerRef.current = null;
    quizMarkersRef.current = [];
    activeQuizRef.current = null;
  }

  useEffect(() => {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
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
          const seaName = await seaNameAt(pos.lat, pos.lng);
          if (cancelled) return;
          setLocation({
            place: seaName ? `Boven zee: ${seaName}` : "Boven zee",
            province: "",
            country: "",
          });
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
    quizEnabledRef.current = quizEnabled;
    updateQuizLabels(true);
  }, [quizEnabled]);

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

  useEffect(() => {
    if (!activeQuiz) return;
    const down = (event: KeyboardEvent) => {
      if (activeQuiz.selected === null && /^[1-4]$/.test(event.key)) {
        event.preventDefault();
        answerQuiz(Number(event.key) - 1);
      } else if (activeQuiz.selected !== null && event.key === "Enter") {
        event.preventDefault();
        closeQuiz();
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [activeQuiz]);

  function openQuiz(city: City) {
    if (activeQuizRef.current) return;
    const isDestination = destinationCities(
      minPopulationRef.current,
      countryRef.current
    ).some((destination) => destination.name === city.name);
    if (!isDestination) return;
    const question = getQuizQuestion(city, lastQuizCategoryRef.current);
    if (!question) return;
    lastQuizCategoryRef.current = question.category;
    const next: ActiveQuiz = {
      city,
      question,
      selected: null,
    };
    activeQuizRef.current = next;
    setActiveQuiz(next);
    quizOpenedAtRef.current = performance.now();
    keysRef.current.clear();
    cancelAnimationFrame(frameRef.current);
    updateQuizLabels(true);
  }

  function answerQuiz(index: number) {
    const current = activeQuizRef.current;
    if (!current || current.selected !== null) return;
    answeredQuizCitiesRef.current.add(current.city.name);
    const next = { ...current, selected: index };
    activeQuizRef.current = next;
    setActiveQuiz(next);
    if (index === current.question.correctIndex) {
      timeLeftRef.current += QUIZ_BONUS_SECONDS;
      setHud((hud) => ({ ...hud, timeLeft: timeLeftRef.current }));
    }
  }

  function closeQuiz() {
    if (!activeQuizRef.current) return;
    const now = performance.now();
    nextHintAtRef.current += now - quizOpenedAtRef.current;
    activeQuizRef.current = null;
    setActiveQuiz(null);
    keysRef.current.clear();
    lastTsRef.current = now;
    updateQuizLabels(true);
    if (mapRef.current) {
      frameRef.current = requestAnimationFrame(loop);
    }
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
    const dt = Math.max(
      0,
      Math.min((ts - lastTsRef.current) / 1000, 0.1)
    );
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
      const meters = speedMPerSRef.current * dt;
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
    if (
      target &&
      isTouchingLabel(heliRef.current, targetMarkerRef.current)
    ) {
      visitedRef.current += 1;
      const nextTarget = pickTarget(
        pos,
        target,
        minPopulationRef.current,
        countryRef.current,
        speedMPerSRef.current,
        timeLeftRef.current,
        historyRef.current
      );
      previousDestinationRef.current = target.name;
      targetRef.current = nextTarget;
      historyRef.current = [
        ...historyRef.current,
        nextTarget.name,
      ].slice(-HISTORY_SIZE);
      targetMarkerRef.current?.setLatLng([nextTarget.lat, nextTarget.lng]);
      targetMarkerRef.current?.setIcon(targetIcon(nextTarget));
      const nextDist = distanceKm(pos, nextTarget);
      timeLeftRef.current += legTimeSeconds(
        nextDist,
        speedMPerSRef.current,
        timeMarginRef.current
      );
      setHint(null);
      nextHintAtRef.current = ts + firstHintDelayMs(timeLeftRef.current);
      updateQuizLabels(true);
    }

    if (quizEnabledRef.current && !activeQuizRef.current) {
      const touched = quizMarkersRef.current.find(({ marker }) =>
        isTouchingLabel(heliRef.current, marker)
      );
      if (touched) {
        openQuiz(touched.city);
        return;
      }
    }

    const hintTarget = targetRef.current;
    if (
      hintsEnabledRef.current &&
      hintTarget &&
      ts >= nextHintAtRef.current
    ) {
      nextHintAtRef.current = ts + HINT_INTERVAL_MS;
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

    if (targetRef.current) {
      targetMarkerRef.current = L.marker(
        [targetRef.current.lat, targetRef.current.lng],
        {
          icon: targetIcon(targetRef.current),
          interactive: false,
          zIndexOffset: 500,
        }
      ).addTo(map);
    }

    quizLayerRef.current = L.layerGroup().addTo(map);
    updateQuizLabels(true);
    map.on("move", () => updateQuizLabels());

    const now = performance.now();
    lastTsRef.current = now;
    nextHintAtRef.current = now + firstHintDelayMs(timeLeftRef.current);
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

  function startGame(levelId: DifficultyId = difficulty) {
    const level = DIFFICULTIES.find((d) => d.id === levelId) ?? DIFFICULTIES[1];
    setDifficulty(levelId);
    setScoreTab(levelId);
    destroyMap();
    setShowPanel(false);
    setLocation(null);
    setHint(null);
    setActiveQuiz(null);
    activeQuizRef.current = null;
    answeredQuizCitiesRef.current.clear();
    previousDestinationRef.current = null;
    lastQuizCategoryRef.current = null;
    keysRef.current.clear();

    const pool = destinationCities(
      level.minPopulation,
      level.country
    );
    const reachableKm =
      (level.speedMPerS / 1000) *
      TARGET_SELECTION_SECONDS *
      REACHABLE_FACTOR;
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
    answeredQuizCitiesRef.current.add(startCity.name);

    minPopulationRef.current = level.minPopulation;
    countryRef.current = level.country;
    speedMPerSRef.current = level.speedMPerS;
    const marginFactor =
      TIME_MARGIN_OPTIONS.find((option) => option.id === timeMarginOption)
        ?.factor ?? 1;
    timeMarginRef.current = level.timeMargin * marginFactor;
    timeLeftRef.current = TARGET_SELECTION_SECONDS;
    elapsedRef.current = 0;
    visitedRef.current = 0;
    distanceFlownRef.current = 0;
    historyRef.current = [];
    targetRef.current = pickTarget(
      posRef.current,
      startCity,
      level.minPopulation,
      level.country,
      level.speedMPerS,
      TARGET_SELECTION_SECONDS,
      historyRef.current
    );
    historyRef.current = [targetRef.current.name];
    const target = targetRef.current;
    const startDist = distanceKm(posRef.current, target);
    timeLeftRef.current = legTimeSeconds(
      startDist,
      level.speedMPerS,
      timeMarginRef.current
    );
    setSaved(false);
    setNewScoreIndex(null);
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
    setHint(null);
    setLocation(null);
    setActiveQuiz(null);
    activeQuizRef.current = null;
    answeredQuizCitiesRef.current.clear();
    previousDestinationRef.current = null;
    lastQuizCategoryRef.current = null;
    keysRef.current.clear();
    setPhase("menu");
  }

  const levelScores = scores[difficulty];
  const lowestScore =
    levelScores.length > 0
      ? Math.min(...levelScores.map((s) => s.seconds))
      : 0;
  const qualifies =
    finalStats.seconds > 0 &&
    finalStats.visited > 0 &&
    (levelScores.length < MAX_SCORES || finalStats.seconds > lowestScore);

  const currentLevel =
    DIFFICULTIES.find((d) => d.id === difficulty) ?? DIFFICULTIES[1];
  const scoreTabLevel =
    DIFFICULTIES.find((d) => d.id === scoreTab) ?? DIFFICULTIES[0];

  function saveScore() {
    if (saved || !qualifies) return;
    const name = playerName.trim() || "Anoniem";
    const score = {
      name,
      seconds: finalStats.seconds,
      visited: finalStats.visited,
      km: finalStats.km,
    };
    const nextForLevel = [...levelScores, score]
      .sort((a, b) => b.seconds - a.seconds)
      .slice(0, MAX_SCORES);
    const next = { ...scores, [difficulty]: nextForLevel };
    const savedIndex = nextForLevel.indexOf(score);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setScores(next);
    setNewScoreIndex(savedIndex >= 0 ? savedIndex : null);
    setSaved(true);
  }

  return (
    <main ref={pageRef} className="quiz heli-page">
      {(phase === "playing" || phase === "gameover") && (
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
              {currentLevel.emoji} {currentLevel.label} · ✅ {hud.visited}{" "}
              steden · 🚁 {Math.round(hud.km)} km · 🕐{" "}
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
        {(phase === "playing" || phase === "gameover") && (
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

        {activeQuiz && (
          <div className="heli-overlay quiz">
            <div
              className="card heli-panel heli-quiz-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="quiz-title"
            >
              <p className="heli-quiz-category">
                {activeQuiz.question.category} · {activeQuiz.city.name}
              </p>
              <h2 id="quiz-title">{activeQuiz.question.question}</h2>
              <div className="heli-quiz-answers">
                {activeQuiz.question.answers.map((answer, index) => {
                  const selected = activeQuiz.selected;
                  const stateClass =
                    selected === null
                      ? ""
                      : index === activeQuiz.question.correctIndex
                        ? " correct"
                        : index === selected
                          ? " wrong"
                          : "";
                  return (
                    <button
                      key={answer}
                      className={`heli-quiz-answer${stateClass}`}
                      onClick={() => answerQuiz(index)}
                      disabled={selected !== null}
                    >
                      <span className="heli-quiz-key">{index + 1}</span>
                      <span>{answer}</span>
                    </button>
                  );
                })}
              </div>
              {activeQuiz.selected === null ? (
                <p className="heli-quiz-help">
                  Klik op een antwoord of gebruik de toetsen 1–4. De tijd staat
                  gepauzeerd.
                </p>
              ) : (
                <div className="heli-quiz-feedback">
                  <p>
                    {activeQuiz.selected === activeQuiz.question.correctIndex
                      ? `✅ Goed! Je krijgt ${QUIZ_BONUS_SECONDS} seconden extra.`
                      : `❌ Niet goed. Het juiste antwoord is: ${activeQuiz.question.answers[activeQuiz.question.correctIndex]}. Je gaat gewoon verder.`}
                  </p>
                  <button className="btn primary" onClick={closeQuiz}>
                    Verder
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {(phase === "menu" ||
          phase === "levels" ||
          phase === "help" ||
          phase === "scores") && (
          <div className="heli-overlay start">
            <div className="heli-start-titlebar">
              <div>
                <div className="heli-start-title">🚁 Helikoptervlucht</div>
                <div className="heli-start-subtitle">Vlieg boven Europa</div>
              </div>
              {fullscreenSupported && (
                <button className="heli-fullscreen" onClick={toggleFullscreen}>
                  {isFullscreen ? "⛶ Verkleinen" : "⛶ Full screen"}
                </button>
              )}
            </div>
            <div className="heli-start-content">
              {phase === "menu" && (
                <div className="heli-menu">
                  <h2>Wat wil je doen?</h2>
                  <button
                    className="heli-menu-button"
                    onClick={() => setPhase("levels")}
                  >
                    <strong>▶️ Start een spel</strong>
                    <span>Kies een niveau en begin je vlucht.</span>
                  </button>
                  <button
                    className="heli-menu-button"
                    onClick={() => setPhase("help")}
                  >
                    <strong>📖 Uitleg</strong>
                    <span>Lees het doel, de regels en hoe de tijd werkt.</span>
                  </button>
                  <button
                    className="heli-menu-button"
                    onClick={() => setPhase("scores")}
                  >
                    <strong>🏆 Topscores</strong>
                    <span>Bekijk de beste vluchten per niveau.</span>
                  </button>
                </div>
              )}

              {phase === "levels" && (
                <>
                  <button
                    className="heli-back"
                    onClick={() => setPhase("menu")}
                  >
                    ← Terug naar menu
                  </button>
                  <h2>Kies je niveau</h2>
                  <p>
                    Op makkelijke niveaus zijn de steden groter en beter
                    herkenbaar. Op moeilijke niveaus vliegen ook kleinere steden
                    mee.
                  </p>
                  <fieldset className="heli-margin-picker">
                    <legend>Marge per bestemming</legend>
                    <p>Kies een marge en klik daarna op een niveau om te starten.</p>
                    <div className="heli-margin-options">
                      {TIME_MARGIN_OPTIONS.map((option) => (
                        <button
                          key={option.id}
                          type="button"
                          className={
                            timeMarginOption === option.id
                              ? "heli-margin-option selected"
                              : "heli-margin-option"
                          }
                          aria-pressed={timeMarginOption === option.id}
                          onClick={() => setTimeMarginOption(option.id)}
                        >
                          <strong>{option.label}</strong>
                          <span>{option.detail}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  <label className="heli-hint-toggle">
                    <input
                      type="checkbox"
                      checked={hintsEnabled}
                      onChange={(e) => setHintsEnabled(e.target.checked)}
                    />
                    <span>
                      💡 Hintpijlen aanzetten: bij een nieuwe bestemming verschijnt
                      de eerste pijl na maximaal 10 seconden, of eerder bij weinig
                      resterende tijd. Standaard staan ze uit.
                    </span>
                  </label>
                  <label className="heli-hint-toggle">
                    <input
                      type="checkbox"
                      checked={quizEnabled}
                      onChange={(e) => setQuizEnabled(e.target.checked)}
                    />
                    <span>
                      ❓ Quizvragen aanzetten: vlieg over een klein ❓-label voor
                      een vraag. Goed is +10 seconden, fout is gewoon verder.
                    </span>
                  </label>
                  <div className="heli-levels">
                    {DIFFICULTIES.map((level) => (
                      <button
                        key={level.id}
                        className="heli-level"
                        onClick={() => startGame(level.id)}
                      >
                        <strong>
                          {level.emoji} {level.label}
                        </strong>
                        <span>{level.description}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {phase === "help" && (
                <>
                  <button
                    className="heli-back"
                    onClick={() => setPhase("menu")}
                  >
                    ← Terug naar menu
                  </button>
                  <h2>Uitleg</h2>
                  <section className="heli-help-section">
                    <h3>🎯 Doel</h3>
                    <p>
                      Vlieg van stad naar stad en blijf zo lang mogelijk in de
                      lucht. De bestemming staat met een 🎯-label op de kaart.
                    </p>
                  </section>
                  <section className="heli-help-section">
                    <h3>🕹️ Besturing</h3>
                    <p>
                      Gebruik de pijltjestoetsen of WASD. Zodra de helikopter
                      het 🎯-label raakt, is de stad bereikt en krijg je een
                      nieuwe bestemming.
                    </p>
                  </section>
                  <section className="heli-help-section">
                    <h3>⏱️ Zo werkt de tijd</h3>
                    <p>
                      De tijd voor elk vluchtbeen wordt berekend uit de afstand
                      tot de bestemming: afstand gedeeld door de snelheid van
                      je niveau, maal de tijdmarge. Bij aankomst blijft je
                      resterende tijd behouden en komt de tijd voor het nieuwe
                      been daar bovenop. Zo verlies je opgebouwde quiztijd niet.
                      Op makkelijk vliegt de helikopter sneller en is de
                      tijdmarge krapper. Een goed quizantwoord levert wél 10
                      seconden extra op.
                    </p>
                    <p>
                      Bij de niveaukeuze stel je de marge per bestemming in:
                      Kort gebruikt de huidige marge, Ruim geeft 15% extra en
                      Extra ruim 30% extra. Deze factor geldt voor elk been,
                      ook voor het eerste. Er zijn vijf niveaus: drie voor
                      Europa en twee Nederlandse niveaus met bestemmingen vanaf
                      50.000 respectievelijk 25.000 inwoners.
                    </p>
                  </section>
                  <section className="heli-help-section">
                    <h3>🏆 Scores en hints</h3>
                    <p>
                      Je overlevingstijd bepaalt je topscore. Alleen vluchten
                      met minstens één bereikte stad tellen mee. Hintpijlen staan
                      standaard uit. Als je ze aanzet, verschijnt bij een nieuwe
                      bestemming de eerste pijl na maximaal 10 seconden, of eerder
                      als je resterende tijd kort is.
                    </p>
                  </section>
                  <section className="heli-help-section">
                    <h3>❓ Quizvragen</h3>
                    <p>
                      De quiz staat standaard uit en zet je apart aan bij de
                      niveaukeuze. Onderweg zie je dan kleine ❓-labels bij andere
                      plaatsen die in het gekozen niveau als bestemming kunnen
                      voorkomen én een vaste vraag hebben. Als je zo’n label raakt,
                      pauzeert de tijd en krijg
                      je vier antwoorden via muis of toetsen 1–4. Een goed
                      antwoord levert 10 seconden extra op; bij een fout antwoord
                      ga je gewoon verder.
                    </p>
                    <p>
                      De categorie wisselt tussen de beschikbare vragen over
                      voetbal, sport, monumenten, architectuur, historische
                      figuren, boeken, muziek, festivals en evenementen, jubilea,
                      rivieren, parken, geschiedenis, dranken, auto's en
                      lekkernijen. Sportvragen gaan over Olympische Spelen,
                      WK-finales en andere sporten; voetbalvragen over clubs en
                      stadions. Architectuurvragen gaan over ontwerpers en
                      bouwwerken. Festivalvragen gaan over terugkerende
                      evenementen. Muziekvragen gebruiken gevestigde bands en
                      zangers; jubileumvragen gebruiken gedocumenteerde vieringen.
                      Drankvragen gaan over bekende dranken en biermerken.
                      Autovragen gaan over automerken en hun verbinding met een
                      plaats. Vragen over historische figuren gaan over denkers,
                      wetenschappers, kunstenaars en staatslieden die met een
                      plaats verbonden zijn. Boekvragen gaan over auteurs en
                      literaire werken die met een plaats verbonden zijn.
                      Bij alle vaste vragen is gecontroleerd dat geen antwoord
                      de naam van de bestemmingsplaats, een relevante vertaling
                      of een duidelijke afleiding bevat. Waar dat eerder wel het
                      geval was, is de vraag waar mogelijk omgevormd naar
                      bijvoorbeeld een jaartal, datum, duur, stadion, bouwstijl,
                      logo of ingrediënten. Dat geldt ook voor evenementen en
                      lekkernijen.
                      Plaatsen zonder een geschikte vaste vraag krijgen geen
                      quizlabel en leveren dus geen quizpunt op. De vroegere
                      inwonersvraag is verwijderd; er wordt geen vraag verzonnen
                      om toch overal een label te tonen.
                    </p>
                    <p>
                      Quizlabels verschijnen alleen bij plaatsen die in het
                      gekozen niveau als bestemming kunnen voorkomen en een vaste
                      vraag hebben. Op de NL-niveaus zijn dat uitsluitend
                      Nederlandse plaatsen met een vaste vraag.
                    </p>
                    <p>
                      Een beantwoorde plaats krijgt voor de rest van het spel geen
                      nieuwe quiz, maar kan nog wel bestemming worden. Wordt een
                      plaats met een open quiz bestemming, dan verdwijnt het label
                      tijdelijk. Pas nadat de volgende bestemming is bereikt,
                      verschijnt de quiz van de eerste plaats weer.
                    </p>
                  </section>
                </>
              )}

              {phase === "scores" && (
                <>
                  <button
                    className="heli-back"
                    onClick={() => setPhase("menu")}
                  >
                    ← Terug naar menu
                  </button>
                  <h2>Topscores</h2>
                  <p>Kies een niveau om de bijbehorende topscores te zien.</p>
                  <div
                    className="heli-score-tabs"
                    role="tablist"
                    aria-label="Topscores per niveau"
                  >
                    {DIFFICULTIES.map((level) => (
                      <button
                        key={level.id}
                        role="tab"
                        aria-selected={scoreTab === level.id}
                        className={
                          scoreTab === level.id
                            ? "heli-score-tab selected"
                            : "heli-score-tab"
                        }
                        onClick={() => setScoreTab(level.id)}
                      >
                        {level.emoji} {level.label}
                      </button>
                    ))}
                  </div>
                  <TopScores
                    scores={scores[scoreTab]}
                    title={`🏆 Topscores ${scoreTabLevel.label}`}
                    newScoreIndex={scoreTab === difficulty ? newScoreIndex : null}
                  />
                </>
              )}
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
                {currentLevel.emoji} {currentLevel.label} · {finalStats.visited}{" "}
                {finalStats.visited === 1 ? "stad" : "steden"} bereikt · 🚁{" "}
                {finalStats.km} km gevlogen
              </p>

              {qualifies && !saved && (
                <form
                  className="heli-save"
                  onSubmit={(event) => {
                    event.preventDefault();
                    saveScore();
                  }}
                >
                  <p>🎉 Dat is een topscore! Onder welke naam?</p>
                  <input
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Jouw naam"
                    maxLength={20}
                  />
                  <button type="submit" className="btn primary">
                    Sla score op
                  </button>
                </form>
              )}
              {saved && <p>✅ Score opgeslagen in de topscorelijst!</p>}
              {finalStats.visited === 0 && (
                <p className="result-text">
                  Je hebt geen stad bereikt, dus deze vlucht telt niet mee voor
                  de topscorelijst.
                </p>
              )}

              <TopScores
                scores={levelScores}
                title={`🏆 Topscores ${currentLevel.label}`}
                newScoreIndex={newScoreIndex}
              />

              <div className="round-options">
                <button
                  className="btn primary"
                  onClick={() => startGame(difficulty)}
                >
                  Nog een vlucht
                </button>
                <button className="btn secondary" onClick={goToStart}>
                  Naar startscherm
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
