export type Vec2 = { x: number; y: number };

export type Waypoint = {
  name: string;
  pos: Vec2;
  alt: string;
};

export type Blob = {
  ox: number;
  oy: number;
  r: number;
  color: [number, number, number, number];
};

export type ScenarioId = "vhhh" | "myanmar";

export type SimState = {
  scenario: ScenarioId;
  /** Center title on ND (e.g. ILS 25L / MYANMAR CRZ) */
  title: string;
  /** Bottom mode label (e.g. APP 25L / CRZ) */
  modeLabel: string;
  running: boolean;
  lidar: boolean;
  heading: number;
  selectedHeading: number;
  pos: Vec2;
  gsKt: number;
  tasKt: number;
  windDir: number;
  windKt: number;
  simRate: number;
  rangeNm: number;
  waypoints: Waypoint[];
  stormPos: Vec2;
  stormBlobs: Blob[];
  /** Compact CAT cell center (VHHH) — unused when catCenters is non-empty */
  catPos: Vec2;
  /** Long CAT layer centers along track (Myanmar); empty = use catPos only */
  catCenters: Vec2[];
  /** Wet turbulence (radar-detectable) — visible without LiDAR; null = none */
  wetTurbPos: Vec2 | null;
  /** Predictive windshear; null = none */
  pwsPos: Vec2 | null;
  keys: Set<string>;
  injectedKeys: string[] | null;
  /** seconds, used for radar sweep + weather animation */
  time: number;
  /** current radar scan angle in degrees (0 = nose) */
  scanAngle: number;
};

const KT_TO_NM_PER_SEC = 1 / 3600;
const TURN_RATE_DPS = 6;

function nmOffset(bearingDeg: number, distNm: number): Vec2 {
  const r = (bearingDeg * Math.PI) / 180;
  return { x: Math.sin(r) * distNm, y: Math.cos(r) * distNm };
}

function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

const STORM_BLOBS: Blob[] = [
  { ox: -0.55, oy: -0.28, r: 0.72, color: [0, 150, 20, 210] },
  { ox: 0.42, oy: -0.38, r: 0.58, color: [0, 165, 25, 200] },
  { ox: -0.22, oy: 0.4, r: 0.62, color: [0, 140, 18, 205] },
  { ox: 0.5, oy: 0.22, r: 0.5, color: [10, 160, 20, 195] },
  { ox: -0.68, oy: 0.05, r: 0.45, color: [0, 145, 18, 190] },
  { ox: 0.18, oy: -0.55, r: 0.42, color: [20, 170, 25, 185] },
  { ox: -0.18, oy: -0.08, r: 0.4, color: [220, 165, 0, 230] },
  { ox: 0.28, oy: -0.16, r: 0.34, color: [230, 155, 0, 220] },
  { ox: -0.08, oy: 0.26, r: 0.36, color: [210, 145, 0, 225] },
  { ox: 0.36, oy: 0.12, r: 0.3, color: [240, 150, 0, 215] },
  { ox: -0.4, oy: 0.1, r: 0.32, color: [215, 160, 0, 210] },
  { ox: 0.05, oy: -0.04, r: 0.22, color: [220, 28, 28, 245] },
  { ox: -0.16, oy: 0.08, r: 0.18, color: [230, 22, 22, 240] },
  { ox: 0.2, oy: 0.1, r: 0.16, color: [200, 18, 18, 235] },
  { ox: -0.04, oy: -0.18, r: 0.15, color: [240, 32, 32, 230] },
  { ox: 0.07, oy: 0.02, r: 0.1, color: [150, 0, 0, 255] },
];

function buildVhhhState(keys: Set<string>): SimState {
  const origin: Vec2 = { x: 0, y: 0 };
  const hdg = 254;
  return {
    scenario: "vhhh",
    title: "ILS 25L",
    modeLabel: "APP 25L",
    running: false,
    lidar: false,
    heading: hdg,
    selectedHeading: hdg,
    pos: { ...origin },
    gsKt: 180,
    tasKt: 188,
    windDir: 160,
    windKt: 10,
    simRate: 4,
    rangeNm: 10,
    waypoints: [
      { name: "HH873", pos: add(origin, nmOffset(hdg, 4.0)), alt: "+1700" },
      { name: "HH874", pos: add(origin, nmOffset(hdg, 5.7)), alt: "1400" },
      { name: "RW25L", pos: add(origin, nmOffset(hdg, 10.0)), alt: "27" },
    ],
    stormPos: add(origin, nmOffset(250, 8.2)),
    stormBlobs: STORM_BLOBS.map((b) => ({
      ...b,
      color: [...b.color] as [number, number, number, number],
    })),
    catPos: add(origin, nmOffset(242, 5.2)),
    catCenters: [],
    wetTurbPos: add(origin, nmOffset(274, 6.5)),
    pwsPos: add(origin, nmOffset(300, 6.2)),
    keys,
    injectedKeys: null,
    time: 0,
    scanAngle: -60,
  };
}

/** Deterministic pseudo-noise in [0,1] for mosaic intensity */
function hash2(a: number, b: number): number {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Cruise over Myanmar — WXR-style mosaic (green→amber→red→magenta)
 * covering most of the area ahead, with a thin clear corridor just right of route.
 */
function buildMyanmarState(keys: Set<string>): SimState {
  const origin: Vec2 = { x: 0, y: 0 };
  const hdg = 45;
  const stormPos = add(origin, nmOffset(hdg, 40));

  // Classic ND weather palette (matches real WXR returns)
  const LEVEL: [number, number, number, number][] = [
    [0, 0, 0, 0], // unused
    [40, 180, 60, 210], // 1 green light
    [40, 200, 70, 225], // 1b
    [220, 165, 25, 230], // 2 amber
    [230, 120, 20, 235], // 2b orange
    [220, 35, 30, 245], // 3 red
    [200, 15, 25, 250], // 3b deep red
    [200, 40, 200, 240], // 4 magenta / severe
    [180, 30, 220, 235], // 4b purple
  ];

  const stormBlobs: Blob[] = [];
  // Blocky mosaic grid (real ND WXR look); gap +1.6..+5.8 NM right of track
  // Step ~3.6 NM keeps cell count modest for smooth FPS
  const step = 3.6;
  for (let alongOff = -30; alongOff <= 34; alongOff += step) {
    for (let lat = -32; lat <= 32; lat += step) {
      if (lat > 1.6 && lat < 5.8) continue; // thin black/green avoidance corridor

      const n =
        0.55 * hash2(alongOff * 0.17, lat * 0.19) +
        0.3 * hash2(alongOff * 0.09 + 2, lat * 0.11) +
        0.15 * hash2(alongOff * 0.31, lat * 0.27 + 1);
      const bias =
        (lat < 0 ? 0.14 : 0.02) +
        (Math.abs(alongOff) < 16 ? 0.1 : 0) -
        (Math.abs(lat) > 26 ? 0.18 : 0);
      const v = n + bias;
      if (v < 0.3) continue; // black gaps between cells (like real mosaic)

      let li = 1;
      if (v > 0.4) li = 2;
      if (v > 0.5) li = 3;
      if (v > 0.58) li = 4;
      if (v > 0.68) li = 5;
      if (v > 0.78) li = 6;
      if (v > 0.88) li = 7;
      if (v > 0.94) li = 8;

      const c = LEVEL[li];
      const r = step * (0.52 + hash2(lat, alongOff) * 0.4);
      const jitterA = (hash2(alongOff + 3, lat) - 0.5) * step * 0.3;
      const jitterL = (hash2(lat + 5, alongOff) - 0.5) * step * 0.3;
      const world = add(
        nmOffset(hdg, alongOff + jitterA),
        nmOffset(hdg + 90, lat + jitterL),
      );
      stormBlobs.push({
        ox: world.x,
        oy: world.y,
        r,
        color: [...c] as [number, number, number, number],
      });
    }
  }

  // Sparse LiDAR CAT tags on magenta cores
  const catCenters: Vec2[] = [];
  for (const d of [22, 38, 55, 68]) {
    catCenters.push(add(origin, add(nmOffset(hdg, d), nmOffset(hdg + 90, -6))));
  }

  return {
    scenario: "myanmar",
    title: "MYANMAR CRZ",
    modeLabel: "CRZ",
    running: false,
    lidar: false,
    heading: hdg,
    selectedHeading: hdg,
    pos: { ...origin },
    gsKt: 460,
    tasKt: 472,
    windDir: 280,
    windKt: 55,
    simRate: 4,
    rangeNm: 80,
    waypoints: [
      { name: "SADUS", pos: add(origin, nmOffset(hdg, 25)), alt: "FL350" },
      { name: "IKULA", pos: add(origin, nmOffset(hdg, 48)), alt: "FL350" },
      { name: "LEBIX", pos: add(origin, nmOffset(hdg, 75)), alt: "FL350" },
    ],
    stormPos,
    stormBlobs,
    catPos: catCenters[1] ?? origin,
    catCenters,
    wetTurbPos: null,
    pwsPos: null,
    keys,
    injectedKeys: null,
    time: 0,
    scanAngle: -60,
  };
}

export function createInitialState(scenario: ScenarioId = "vhhh"): SimState {
  const keys = new Set<string>();
  return scenario === "myanmar" ? buildMyanmarState(keys) : buildVhhhState(keys);
}

export function applyScenario(s: SimState, scenario: ScenarioId) {
  const keys = s.keys;
  const rate = s.simRate;
  const fresh =
    scenario === "myanmar" ? buildMyanmarState(keys) : buildVhhhState(keys);
  Object.assign(s, fresh);
  s.keys = keys;
  s.simRate = rate;
  s.running = false;
  s.lidar = false;
  s.injectedKeys = null;
}

export function resetState(s: SimState) {
  applyScenario(s, s.scenario);
}

function held(s: SimState, code: string) {
  if (s.injectedKeys) return s.injectedKeys.includes(code);
  return s.keys.has(code);
}

export function stepSim(s: SimState, dt: number) {
  const cap = Math.min(dt, 0.1);

  // Always advance animation clock so radar sweep & weather candy keep moving
  s.time += cap;

  // Radar sweep: full arc ~120° every ~2.8 s (visual candy, independent of pause)
  const SCAN_RATE = 85; // deg/s
  s.scanAngle += SCAN_RATE * cap;
  if (s.scanAngle > 70) s.scanAngle = -70;

  let steer = 0;
  if (held(s, "KeyA") || held(s, "ArrowLeft")) steer -= 1;
  if (held(s, "KeyD") || held(s, "ArrowRight")) steer += 1;
  if (steer !== 0) {
    s.heading = (s.heading + steer * TURN_RATE_DPS * cap + 360) % 360;
    s.selectedHeading = s.heading;
  }

  if (!s.running) return;

  const speed = s.gsKt * KT_TO_NM_PER_SEC * s.simRate;
  const r = (s.heading * Math.PI) / 180;
  s.pos.x += Math.sin(r) * speed * cap;
  s.pos.y += Math.cos(r) * speed * cap;
}

export function worldToRelative(
  wx: number,
  wy: number,
  s: SimState,
): { along: number; right: number; dist: number } {
  const dx = wx - s.pos.x;
  const dy = wy - s.pos.y;
  const h = (s.heading * Math.PI) / 180;
  const along = dx * Math.sin(h) + dy * Math.cos(h);
  const right = dx * Math.cos(h) - dy * Math.sin(h);
  return { along, right, dist: Math.hypot(dx, dy) };
}

export function upcomingWaypoint(s: SimState): Waypoint | null {
  let best: Waypoint | null = null;
  let bestAlong = Infinity;
  for (const wp of s.waypoints) {
    const { along } = worldToRelative(wp.pos.x, wp.pos.y, s);
    if (along > 0.15 && along < bestAlong) {
      bestAlong = along;
      best = wp;
    }
  }
  if (best) return best;
  return s.waypoints[s.waypoints.length - 1] ?? null;
}

export function waypointAlong(s: SimState, wp: Waypoint) {
  return worldToRelative(wp.pos.x, wp.pos.y, s).along;
}
