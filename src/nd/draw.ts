import type { SimState, Waypoint } from "./sim";
import { upcomingWaypoint, worldToRelative } from "./sim";

const GREEN = "#00e86a";
const CYAN = "#3cf0ff";
const MAGENTA = "#ff2bd6";
const WHITE = "#f4f7f8";
const YELLOW = "#ffe14a";
const RED = "#ff3b3b";

function toScreen(
  wx: number,
  wy: number,
  s: SimState,
  cx: number,
  cy: number,
  pxPerNm: number,
) {
  const { along, right } = worldToRelative(wx, wy, s);
  return { x: cx + right * pxPerNm, y: cy - along * pxPerNm, along, right };
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawNd(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  s: SimState,
) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#010203";
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.84;
  const pxPerNm = (h * 0.58) / s.rangeNm;

  drawWeather(ctx, s, cx, cy, pxPerNm);
  // Wet turbulence is radar-detectable — shown when present (no LiDAR needed)
  if (s.wetTurbPos) drawWetTurbulence(ctx, s, cx, cy, pxPerNm);
  if (s.lidar) {
    if (s.pwsPos) drawPws(ctx, s, cx, cy, pxPerNm);
    drawCat(ctx, s, cx, cy, pxPerNm);
  }
  drawRadarScan(ctx, s, cx, cy, pxPerNm);
  drawRangeRings(ctx, cx, cy, pxPerNm, s.rangeNm);
  drawCompassArc(ctx, cx, cy, pxPerNm, s);
  drawRoute(ctx, s, cx, cy, pxPerNm);
  drawAircraft(ctx, cx, cy);
  drawTopInfo(ctx, w, s);
  drawBottom(ctx, w, h, s);
}

function drawWeather(
  ctx: CanvasRenderingContext2D,
  s: SimState,
  cx: number,
  cy: number,
  pxPerNm: number,
) {
  if (s.stormBlobs.length === 0) return;
  const { along } = worldToRelative(s.stormPos.x, s.stormPos.y, s);
  // Cruise mosaic spans a wide area; skip only if whole cell is far behind
  if (along < -s.rangeNm && s.scenario !== "myanmar") return;

  const t = s.time;
  const mosaic = s.scenario === "myanmar";
  ctx.save();
  // Soft global pulse (cheap) so returns feel alive without per-cell drift cost
  const globalPulse = mosaic ? 0.92 + 0.08 * Math.sin(t * 0.9) : 1;

  for (let i = 0; i < s.stormBlobs.length; i++) {
    const b = s.stormBlobs[i];
    let wx = s.stormPos.x + b.ox;
    let wy = s.stormPos.y + b.oy;
    if (!mosaic) {
      const phase = t * 1.7 + i * 0.9;
      wx += Math.sin(t * 0.35 + i) * 0.04;
      wy += Math.cos(t * 0.28 + i * 1.3) * 0.035;
      const p = toScreen(wx, wy, s, cx, cy, pxPerNm);
      if (p.along < -2 || p.along > s.rangeNm + 3) continue;
      const [r, g, bl, a] = b.color;
      const pulse = 0.88 + 0.14 * Math.sin(phase);
      ctx.fillStyle = `rgba(${r},${g},${bl},${Math.min(1, (a / 255) * pulse)})`;
      ctx.beginPath();
      ctx.arc(
        p.x,
        p.y,
        b.r * pxPerNm * (0.96 + 0.06 * Math.sin(phase * 1.2)),
        0,
        Math.PI * 2,
      );
      ctx.fill();
      continue;
    }

    // WXR mosaic: blocky rounded squares (real ND weather look)
    const p = toScreen(wx, wy, s, cx, cy, pxPerNm);
    if (p.along < -3 || p.along > s.rangeNm + 4) continue;
    if (Math.abs(p.right) > s.rangeNm * 1.15) continue;
    const [r, g, bl, a] = b.color;
    ctx.fillStyle = `rgba(${r},${g},${bl},${Math.min(1, (a / 255) * globalPulse)})`;
    const sz = Math.max(3, b.r * pxPerNm * 1.7);
    const half = sz * 0.5;
    // Slightly irregular block edges
    const jx = ((i * 13) % 5) - 2;
    const jy = ((i * 7) % 5) - 2;
    ctx.beginPath();
    ctx.roundRect(p.x - half + jx, p.y - half + jy, sz, sz, 1.5);
    ctx.fill();
  }
  ctx.restore();
}

/** Radar-style scan beam that repeatedly sweeps the ND arc */
function drawRadarScan(
  ctx: CanvasRenderingContext2D,
  s: SimState,
  cx: number,
  cy: number,
  pxPerNm: number,
) {
  const maxR = s.rangeNm * pxPerNm;
  // Convert scanAngle (deg from nose, positive = right) into screen angle
  // Nose is straight up = -π/2
  const ang = -Math.PI / 2 + (s.scanAngle * Math.PI) / 180;

  // Soft trailing wedge for the classic weather-radar look
  const trailDeg = 18;
  const steps = 12;
  for (let i = steps; i >= 0; i--) {
    const frac = i / steps;
    const a = ang - ((trailDeg * Math.PI) / 180) * frac;
    const alpha = 0.22 * (1 - frac);
    ctx.strokeStyle = `rgba(0, 232, 106, ${alpha})`;
    ctx.lineWidth = 2.5 - frac * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
    ctx.stroke();
  }

  // Bright leading edge
  ctx.strokeStyle = "rgba(180, 255, 210, 0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
  ctx.stroke();

  // Small tip glow
  const tipX = cx + Math.cos(ang) * maxR;
  const tipY = cy + Math.sin(ang) * maxR;
  ctx.fillStyle = "rgba(200, 255, 220, 0.55)";
  ctx.beginPath();
  ctx.arc(tipX, tipY, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

/** Irregular blot offsets for LiDAR CAT as a magenta turbulence layer (nm relative) */
const CAT_BLOBS: { ox: number; oy: number; r: number; a: number }[] = [
  { ox: 0.0, oy: 0.0, r: 1.15, a: 0.58 },
  { ox: -0.55, oy: -0.28, r: 0.78, a: 0.55 },
  { ox: 0.52, oy: -0.22, r: 0.72, a: 0.52 },
  { ox: -0.3, oy: 0.42, r: 0.82, a: 0.55 },
  { ox: 0.38, oy: 0.38, r: 0.68, a: 0.56 },
  { ox: -0.78, oy: 0.1, r: 0.55, a: 0.48 },
  { ox: 0.75, oy: 0.08, r: 0.52, a: 0.48 },
  { ox: 0.08, oy: -0.58, r: 0.6, a: 0.52 },
  { ox: -0.18, oy: -0.05, r: 0.62, a: 0.62 },
  { ox: 0.22, oy: 0.12, r: 0.55, a: 0.64 },
  { ox: -0.42, oy: -0.48, r: 0.45, a: 0.42 },
  { ox: 0.48, oy: -0.42, r: 0.42, a: 0.42 },
  { ox: -0.12, oy: 0.68, r: 0.5, a: 0.45 },
  { ox: 0.28, oy: 0.62, r: 0.48, a: 0.46 },
  { ox: 0.02, oy: -0.2, r: 0.4, a: 0.68 },
];

/** Draw magenta turbulence blobs around a world-space center */
function drawCatCell(
  ctx: CanvasRenderingContext2D,
  s: SimState,
  cx: number,
  cy: number,
  pxPerNm: number,
  center: { x: number; y: number },
  scale: number,
  seed: number,
  intense: boolean,
) {
  const { along } = worldToRelative(center.x, center.y, s);
  if (along < -2 || along > s.rangeNm + 3) return false;

  const t = s.time;
  const alphaBoost = intense ? 1.35 : 1;
  for (let i = 0; i < CAT_BLOBS.length; i++) {
    const b = CAT_BLOBS[i];
    const phase = t * 1.5 + i * 0.95 + seed;
    const pulse = 0.88 + 0.14 * Math.sin(phase);
    const driftX = Math.sin(t * 0.38 + i * 0.65 + seed) * 0.05 * scale;
    const driftY = Math.cos(t * 0.3 + i * 1.15 + seed) * 0.04 * scale;
    const p = toScreen(
      center.x + b.ox * scale + driftX,
      center.y + b.oy * scale + driftY,
      s,
      cx,
      cy,
      pxPerNm,
    );
    const alpha = Math.min(intense ? 0.92 : 0.7, b.a * pulse * alphaBoost);
    ctx.fillStyle = `rgba(255, 43, 214, ${alpha})`;
    ctx.beginPath();
    const rx = b.r * scale * pxPerNm * (0.94 + 0.08 * Math.sin(phase * 1.25));
    const ry = b.r * scale * pxPerNm * (0.8 + 0.1 * Math.cos(phase * 0.85));
    ctx.ellipse(p.x, p.y, rx, ry, (i * 0.65 + t * 0.12 + seed) % Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return true;
}

/** LiDAR CAT — magenta turbulence layer (visible only with LiDAR on) */
function drawCat(
  ctx: CanvasRenderingContext2D,
  s: SimState,
  cx: number,
  cy: number,
  pxPerNm: number,
) {
  const centers =
    s.catCenters.length > 0 ? s.catCenters : [s.catPos];
  // Myanmar: few light CAT cells over the weather field; VHHH: single cell
  const cruise = s.scenario === "myanmar";
  const scale = cruise ? 0.9 : 1;

  ctx.save();
  let anyVisible = false;
  let labelCenter = centers[Math.floor(centers.length / 2)] ?? s.catPos;
  for (let i = 0; i < centers.length; i++) {
    const ok = drawCatCell(
      ctx,
      s,
      cx,
      cy,
      pxPerNm,
      centers[i],
      scale,
      i * 1.7,
      cruise,
    );
    if (ok) {
      anyVisible = true;
      const rel = worldToRelative(centers[i].x, centers[i].y, s);
      if (rel.along > 2 && rel.along < s.rangeNm * 0.55) labelCenter = centers[i];
    }
  }
  ctx.restore();

  if (!anyVisible) return;
  const label = toScreen(labelCenter.x, labelCenter.y, s, cx, cy, pxPerNm);
  ctx.font = "700 13px 'IBM Plex Mono', monospace";
  ctx.fillStyle = MAGENTA;
  ctx.fillText("CAT", label.x - 16, label.y - 0.7 * pxPerNm);
}

/** Fixed irregular blot offsets for a splash-like wet turbulence cell (nm relative) */
const WET_TURB_BLOBS: { ox: number; oy: number; r: number; a: number }[] = [
  { ox: 0.0, oy: 0.05, r: 0.95, a: 0.38 },
  { ox: -0.72, oy: -0.35, r: 0.62, a: 0.45 },
  { ox: 0.68, oy: -0.28, r: 0.58, a: 0.42 },
  { ox: -0.38, oy: 0.55, r: 0.7, a: 0.4 },
  { ox: 0.48, oy: 0.48, r: 0.55, a: 0.44 },
  { ox: -0.95, oy: 0.18, r: 0.42, a: 0.36 },
  { ox: 0.92, oy: 0.12, r: 0.4, a: 0.35 },
  { ox: 0.12, oy: -0.72, r: 0.48, a: 0.4 },
  { ox: -0.22, oy: -0.08, r: 0.52, a: 0.48 },
  { ox: 0.28, oy: 0.18, r: 0.45, a: 0.5 },
  { ox: -0.55, oy: -0.62, r: 0.36, a: 0.32 },
  { ox: 0.6, oy: -0.55, r: 0.34, a: 0.33 },
  { ox: -0.15, oy: 0.85, r: 0.4, a: 0.34 },
  { ox: 0.35, oy: 0.78, r: 0.38, a: 0.36 },
  { ox: -1.1, oy: -0.15, r: 0.3, a: 0.28 },
  { ox: 1.05, oy: -0.22, r: 0.28, a: 0.28 },
  { ox: 0.05, oy: -0.25, r: 0.32, a: 0.55 },
  { ox: -0.4, oy: 0.2, r: 0.28, a: 0.52 },
  { ox: 0.42, oy: -0.05, r: 0.26, a: 0.5 },
];

/** Wet turbulence — irregular magenta splash, weather-radar detectable (no LiDAR) */
function drawWetTurbulence(
  ctx: CanvasRenderingContext2D,
  s: SimState,
  cx: number,
  cy: number,
  pxPerNm: number,
) {
  if (!s.wetTurbPos) return;
  const wet = s.wetTurbPos;
  const { along } = worldToRelative(wet.x, wet.y, s);
  if (along < -1 || along > s.rangeNm + 2) return;

  const t = s.time;
  ctx.save();
  for (let i = 0; i < WET_TURB_BLOBS.length; i++) {
    const b = WET_TURB_BLOBS[i];
    const phase = t * 1.4 + i * 1.1;
    const pulse = 0.86 + 0.16 * Math.sin(phase);
    const driftX = Math.sin(t * 0.42 + i * 0.7) * 0.05;
    const driftY = Math.cos(t * 0.33 + i * 1.2) * 0.045;
    const p = toScreen(
      wet.x + b.ox + driftX,
      wet.y + b.oy + driftY,
      s,
      cx,
      cy,
      pxPerNm,
    );
    const alpha = Math.min(0.72, b.a * pulse);
    ctx.fillStyle = `rgba(255, 43, 214, ${alpha})`;
    ctx.beginPath();
    const rx = b.r * pxPerNm * (0.95 + 0.08 * Math.sin(phase * 1.3));
    const ry = b.r * pxPerNm * (0.82 + 0.1 * Math.cos(phase * 0.9));
    ctx.ellipse(p.x, p.y, rx, ry, (i * 0.7 + t * 0.15) % Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const label = toScreen(wet.x, wet.y, s, cx, cy, pxPerNm);
  ctx.font = "700 13px 'IBM Plex Mono', monospace";
  ctx.fillStyle = MAGENTA;
  ctx.fillText("TURB", label.x - 18, label.y - 1.15 * pxPerNm);
}

function drawPws(
  ctx: CanvasRenderingContext2D,
  s: SimState,
  cx: number,
  cy: number,
  pxPerNm: number,
) {
  if (!s.pwsPos) return;
  const p = toScreen(s.pwsPos.x, s.pwsPos.y, s, cx, cy, pxPerNm);
  if (p.along < -1 || p.along > s.rangeNm + 1) return;

  const dx = p.x - cx;
  const dy = p.y - cy;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  const px = -uy;
  const py = ux;

  ctx.save();
  ctx.fillStyle = "rgba(0, 232, 106, 0.12)";
  ctx.strokeStyle = "rgba(0, 232, 106, 0.85)";
  ctx.lineWidth = 2;
  const start = 36;
  const end = dist * 0.95;
  const w0 = 8;
  const w1 = 48;
  ctx.beginPath();
  ctx.moveTo(cx + ux * start + px * w0, cy + uy * start + py * w0);
  ctx.lineTo(cx + ux * start - px * w0, cy + uy * start - py * w0);
  ctx.lineTo(cx + ux * end - px * w1, cy + uy * end - py * w1);
  ctx.lineTo(cx + ux * end + px * w1, cy + uy * end + py * w1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const severe = dist * 0.55;
  ctx.strokeStyle = RED;
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const along = severe + i * 8;
    ctx.beginPath();
    for (let step = -10; step <= 10; step++) {
      const t = step / 10;
      const side = t * 28;
      const curve = -Math.abs(t) * 6;
      const x = cx + ux * (along + curve) + px * side;
      const y = cy + uy * (along + curve) + py * side;
      if (step === -10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  ctx.font = "700 13px 'IBM Plex Mono', monospace";
  ctx.fillStyle = RED;
  ctx.fillText("PWS", p.x + 18, p.y);
  ctx.restore();
}

function drawRangeRings(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  pxPerNm: number,
  rangeNm: number,
) {
  // Approach vs cruise range marks
  const rings =
    rangeNm <= 20
      ? [5, 7.5, 10]
      : rangeNm <= 40
        ? [10, 20, 40]
        : [20, 40, 60, 80].filter((d) => d <= rangeNm + 0.01);
  ctx.strokeStyle = "rgba(232, 240, 244, 0.7)";
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 5]);
  for (const d of rings) {
    if (d > rangeNm + 0.01) continue;
    const r = d * pxPerNm;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI + Math.PI / 6, -Math.PI / 6, false);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  ctx.font = "600 12px 'IBM Plex Mono', monospace";
  ctx.fillStyle = CYAN;
  for (const d of rings) {
    if (d > rangeNm + 0.01) continue;
    const r = d * pxPerNm;
    const ang = Math.PI + Math.PI / 5.2;
    const lx = cx + Math.cos(ang) * r;
    const ly = cy + Math.sin(ang) * r;
    const label = d === 7.5 ? "7.5" : String(d);
    ctx.fillText(label, lx - 8, ly + 4);
  }
}

function drawRoute(
  ctx: CanvasRenderingContext2D,
  s: SimState,
  cx: number,
  cy: number,
  pxPerNm: number,
) {
  const pts = s.waypoints.map((wp) => toScreen(wp.pos.x, wp.pos.y, s, cx, cy, pxPerNm));
  const next = upcomingWaypoint(s);

  ctx.strokeStyle = GREEN;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.stroke();

  s.waypoints.forEach((wp, i) => {
    const p = pts[i];
    const isNext = next?.name === wp.name;
    drawWaypoint(ctx, wp, p.x, p.y, isNext);
  });
}

function drawWaypoint(
  ctx: CanvasRenderingContext2D,
  wp: Waypoint,
  x: number,
  y: number,
  active: boolean,
) {
  const colour = active ? WHITE : MAGENTA;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.stroke();
  if (active) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.font = "700 13px 'IBM Plex Mono', monospace";
  ctx.fillStyle = colour;
  ctx.fillText(wp.name, x + 10, y - 4);
  ctx.font = "600 12px 'IBM Plex Mono', monospace";
  ctx.fillStyle = MAGENTA;
  ctx.fillText(wp.alt, x + 10, y + 14);
}

function drawAircraft(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.strokeStyle = YELLOW;
  ctx.lineCap = "square";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 16);
  ctx.lineTo(cx, cy + 16);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy - 4);
  ctx.lineTo(cx + 16, cy - 4);
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy + 14);
  ctx.lineTo(cx + 8, cy + 14);
  ctx.stroke();
  ctx.restore();
}

function drawTopInfo(ctx: CanvasRenderingContext2D, w: number, s: SimState) {
  ctx.font = "600 14px 'IBM Plex Mono', monospace";
  ctx.fillStyle = GREEN;
  ctx.textAlign = "left";
  ctx.fillText(`GS  ${Math.round(s.gsKt)}`, 14, 20);
  ctx.fillText(`TAS ${Math.round(s.tasKt)}`, 14, 40);
  ctx.fillText(`${s.windDir}° / ${s.windKt}`, 14, 60);
  ctx.beginPath();
  ctx.moveTo(118, 56);
  ctx.lineTo(136, 56);
  ctx.lineTo(130, 52);
  ctx.moveTo(136, 56);
  ctx.lineTo(130, 60);
  ctx.strokeStyle = GREEN;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = s.lidar ? GREEN : RED;
  ctx.fillText(`LiDAR: ${s.lidar ? "ON" : "OFF"}`, 14, 82);

  ctx.textAlign = "center";
  ctx.font = "700 18px 'IBM Plex Mono', monospace";
  ctx.fillStyle = GREEN;
  ctx.fillText(s.title, w / 2, 22);

  const next = upcomingWaypoint(s);
  ctx.textAlign = "right";
  ctx.font = "600 14px 'IBM Plex Mono', monospace";
  ctx.fillStyle = GREEN;
  if (next) {
    const rel = worldToRelative(next.pos.x, next.pos.y, s);
    // Bearing from aircraft to waypoint (absolute), not current heading
    const brgToWp =
      (Math.atan2(next.pos.x - s.pos.x, next.pos.y - s.pos.y) * 180) / Math.PI;
    const brg = ((Math.round(brgToWp) % 360) + 360) % 360;
    ctx.fillText(next.name, w - 16, 20);
    ctx.fillText(`${brg.toString().padStart(3, "0")}°`, w - 16, 40);
    ctx.fillText(`${Math.max(0, rel.along).toFixed(1)} NM`, w - 16, 60);
  }
  ctx.textAlign = "left";
}

function drawCompassArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  pxPerNm: number,
  s: SimState,
) {
  const r = s.rangeNm * pxPerNm + 18;
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI + Math.PI / 5.5, -Math.PI / 5.5, false);
  ctx.stroke();

  // Heading tape: ticks & labels rotate with aircraft heading (current HDG always under lubber)
  ctx.fillStyle = WHITE;
  ctx.strokeStyle = WHITE;
  ctx.font = "600 12px 'IBM Plex Mono', monospace";
  ctx.textAlign = "center";
  for (let offset = -60; offset <= 60; offset += 5) {
    const hdg = (s.heading + offset + 360) % 360;
    const ang = -Math.PI / 2 + (offset * Math.PI) / 180;
    const x1 = cx + Math.cos(ang) * r;
    const y1 = cy + Math.sin(ang) * r;
    const major = offset % 10 === 0;
    const tick = major ? 10 : 5;
    const x2 = cx + Math.cos(ang) * (r - tick);
    const y2 = cy + Math.sin(ang) * (r - tick);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    if (major) {
      const lx = cx + Math.cos(ang) * (r + 14);
      const ly = cy + Math.sin(ang) * (r + 14);
      const label = Math.round(hdg / 10)
        .toString()
        .padStart(2, "0");
      ctx.fillText(label, lx, ly + 4);
    }
  }

  // Selected heading bug (magenta) when different from current heading
  let selDiff = ((s.selectedHeading - s.heading + 540) % 360) - 180;
  if (Math.abs(selDiff) <= 55) {
    const ang = -Math.PI / 2 + (selDiff * Math.PI) / 180;
    const bx = cx + Math.cos(ang) * (r + 2);
    const by = cy + Math.sin(ang) * (r + 2);
    ctx.fillStyle = MAGENTA;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(ang + 2.4) * 9, by + Math.sin(ang + 2.4) * 9);
    ctx.lineTo(bx + Math.cos(ang - 2.4) * 9, by + Math.sin(ang - 2.4) * 9);
    ctx.closePath();
    ctx.fill();
  }

  // yellow lubber line (fixed at top)
  ctx.strokeStyle = YELLOW;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r + 2);
  ctx.lineTo(cx, cy - r - 16);
  ctx.stroke();

  const boxW = 54;
  const boxH = 22;
  const boxY = cy - r - 42;
  ctx.fillStyle = "#010203";
  ctx.strokeStyle = GREEN;
  ctx.lineWidth = 2;
  roundRect(ctx, cx - boxW / 2, boxY, boxW, boxH, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = GREEN;
  ctx.font = "700 15px 'IBM Plex Mono', monospace";
  ctx.fillText(Math.round(s.heading).toString().padStart(3, "0"), cx, boxY + 16);
  ctx.textAlign = "left";
}

function drawBottom(ctx: CanvasRenderingContext2D, w: number, h: number, s: SimState) {
  ctx.font = "600 14px 'IBM Plex Mono', monospace";
  ctx.fillStyle = WHITE;
  ctx.textAlign = "left";
  ctx.fillText(`ARC  ${s.rangeNm} NM   ${s.modeLabel}`, 16, h - 18);
  ctx.textAlign = "right";
  ctx.fillStyle = GREEN;
  ctx.fillText(`HDG ${Math.round(s.heading).toString().padStart(3, "0")}`, w - 16, h - 18);
  ctx.fillStyle = s.running ? GREEN : "#8aa0a8";
  ctx.textAlign = "center";
  ctx.fillText(s.running ? `SIM ${s.simRate}×` : "PAUSED", w / 2, h - 18);
  ctx.textAlign = "left";
}
