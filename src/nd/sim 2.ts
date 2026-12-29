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

export type SimState = {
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
  catPos: Vec2;
  pwsPos: Vec2;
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

export function createInitialState(): SimState {
  const origin: Vec2 = { x: 0, y: 0 };
  const hdg = 254;
  return {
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
    stormBlobs: STORM_BLOBS.map((b) => ({ ...b, color: [...b.color] as [number, number, number, number] })),
    catPos: add(origin, nmOffset(242, 5.2)),
    pwsPos: add(origin, nmOffset(300, 6.2)),
    keys: new Set(),
    injectedKeys: null,
    time: 0,
    scanAngle: -60,
  };
}

export function resetState(s: SimState) {
  const fresh = createInitialState();
  s.running = false;
  s.heading = fresh.heading;
  s.selectedHeading = fresh.selectedHeading;
  s.pos = fresh.pos;
  s.waypoints = fresh.waypoints;
  s.stormPos = fresh.stormPos;
  s.stormBlobs = fresh.stormBlobs;
  s.catPos = fresh.catPos;
  s.pwsPos = fresh.pwsPos;
  s.time = 0;
  s.scanAngle = -60;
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
    // Keep selected heading in sync when pilot is hand-flying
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
