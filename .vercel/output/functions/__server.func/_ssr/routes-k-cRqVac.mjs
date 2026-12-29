import { i as __toESM } from "../_runtime.mjs";
import { K as require_react, b as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as Pause, i as Play, n as RotateCcw, r as Radar } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-k-cRqVac.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var KT_TO_NM_PER_SEC = 1 / 3600;
var TURN_RATE_DPS = 6;
function nmOffset(bearingDeg, distNm) {
	const r = bearingDeg * Math.PI / 180;
	return {
		x: Math.sin(r) * distNm,
		y: Math.cos(r) * distNm
	};
}
function add(a, b) {
	return {
		x: a.x + b.x,
		y: a.y + b.y
	};
}
var STORM_BLOBS = [
	{
		ox: -.55,
		oy: -.28,
		r: .72,
		color: [
			0,
			150,
			20,
			210
		]
	},
	{
		ox: .42,
		oy: -.38,
		r: .58,
		color: [
			0,
			165,
			25,
			200
		]
	},
	{
		ox: -.22,
		oy: .4,
		r: .62,
		color: [
			0,
			140,
			18,
			205
		]
	},
	{
		ox: .5,
		oy: .22,
		r: .5,
		color: [
			10,
			160,
			20,
			195
		]
	},
	{
		ox: -.68,
		oy: .05,
		r: .45,
		color: [
			0,
			145,
			18,
			190
		]
	},
	{
		ox: .18,
		oy: -.55,
		r: .42,
		color: [
			20,
			170,
			25,
			185
		]
	},
	{
		ox: -.18,
		oy: -.08,
		r: .4,
		color: [
			220,
			165,
			0,
			230
		]
	},
	{
		ox: .28,
		oy: -.16,
		r: .34,
		color: [
			230,
			155,
			0,
			220
		]
	},
	{
		ox: -.08,
		oy: .26,
		r: .36,
		color: [
			210,
			145,
			0,
			225
		]
	},
	{
		ox: .36,
		oy: .12,
		r: .3,
		color: [
			240,
			150,
			0,
			215
		]
	},
	{
		ox: -.4,
		oy: .1,
		r: .32,
		color: [
			215,
			160,
			0,
			210
		]
	},
	{
		ox: .05,
		oy: -.04,
		r: .22,
		color: [
			220,
			28,
			28,
			245
		]
	},
	{
		ox: -.16,
		oy: .08,
		r: .18,
		color: [
			230,
			22,
			22,
			240
		]
	},
	{
		ox: .2,
		oy: .1,
		r: .16,
		color: [
			200,
			18,
			18,
			235
		]
	},
	{
		ox: -.04,
		oy: -.18,
		r: .15,
		color: [
			240,
			32,
			32,
			230
		]
	},
	{
		ox: .07,
		oy: .02,
		r: .1,
		color: [
			150,
			0,
			0,
			255
		]
	}
];
function createInitialState() {
	const origin = {
		x: 0,
		y: 0
	};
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
			{
				name: "HH873",
				pos: add(origin, nmOffset(hdg, 4)),
				alt: "+1700"
			},
			{
				name: "HH874",
				pos: add(origin, nmOffset(hdg, 5.7)),
				alt: "1400"
			},
			{
				name: "RW25L",
				pos: add(origin, nmOffset(hdg, 10)),
				alt: "27"
			}
		],
		stormPos: add(origin, nmOffset(250, 8.2)),
		stormBlobs: STORM_BLOBS,
		catPos: add(origin, nmOffset(242, 5.2)),
		pwsPos: add(origin, nmOffset(300, 6.2)),
		keys: /* @__PURE__ */ new Set(),
		injectedKeys: null
	};
}
function resetState(s) {
	const fresh = createInitialState();
	s.running = false;
	s.heading = fresh.heading;
	s.selectedHeading = fresh.selectedHeading;
	s.pos = fresh.pos;
	s.waypoints = fresh.waypoints;
	s.stormPos = fresh.stormPos;
	s.catPos = fresh.catPos;
	s.pwsPos = fresh.pwsPos;
}
function held(s, code) {
	if (s.injectedKeys) return s.injectedKeys.includes(code);
	return s.keys.has(code);
}
function stepSim(s, dt) {
	const cap = Math.min(dt, .1);
	let steer = 0;
	if (held(s, "KeyA") || held(s, "ArrowLeft")) steer -= 1;
	if (held(s, "KeyD") || held(s, "ArrowRight")) steer += 1;
	if (steer !== 0) s.heading = (s.heading + steer * TURN_RATE_DPS * cap + 360) % 360;
	if (!s.running) return;
	const speed = s.gsKt * KT_TO_NM_PER_SEC * s.simRate;
	const r = s.heading * Math.PI / 180;
	s.pos.x += Math.sin(r) * speed * cap;
	s.pos.y += Math.cos(r) * speed * cap;
}
function worldToRelative(wx, wy, s) {
	const dx = wx - s.pos.x;
	const dy = wy - s.pos.y;
	const h = s.heading * Math.PI / 180;
	return {
		along: dx * Math.sin(h) + dy * Math.cos(h),
		right: dx * Math.cos(h) - dy * Math.sin(h),
		dist: Math.hypot(dx, dy)
	};
}
function upcomingWaypoint(s) {
	let best = null;
	let bestAlong = Infinity;
	for (const wp of s.waypoints) {
		const { along } = worldToRelative(wp.pos.x, wp.pos.y, s);
		if (along > .15 && along < bestAlong) {
			bestAlong = along;
			best = wp;
		}
	}
	if (best) return best;
	return s.waypoints[s.waypoints.length - 1] ?? null;
}
var GREEN = "#00e86a";
var CYAN = "#3cf0ff";
var MAGENTA = "#ff2bd6";
var WHITE = "#f4f7f8";
var YELLOW = "#ffe14a";
var RED = "#ff3b3b";
function toScreen(wx, wy, s, cx, cy, pxPerNm) {
	const { along, right } = worldToRelative(wx, wy, s);
	return {
		x: cx + right * pxPerNm,
		y: cy - along * pxPerNm,
		along,
		right
	};
}
function roundRect(ctx, x, y, w, h, r) {
	ctx.beginPath();
	ctx.roundRect(x, y, w, h, r);
}
function drawNd(ctx, w, h, s) {
	ctx.clearRect(0, 0, w, h);
	ctx.fillStyle = "#010203";
	ctx.fillRect(0, 0, w, h);
	const cx = w * .5;
	const cy = h * .84;
	const pxPerNm = h * .58 / s.rangeNm;
	drawWeather(ctx, s, cx, cy, pxPerNm);
	if (s.lidar) {
		drawPws(ctx, s, cx, cy, pxPerNm);
		drawCat(ctx, s, cx, cy, pxPerNm);
	}
	drawRangeRings(ctx, cx, cy, pxPerNm, s.rangeNm);
	drawCompassArc(ctx, cx, cy, pxPerNm, s);
	drawRoute(ctx, s, cx, cy, pxPerNm);
	drawAircraft(ctx, cx, cy);
	drawTopInfo(ctx, w, s);
	drawBottom(ctx, w, h, s);
}
function drawWeather(ctx, s, cx, cy, pxPerNm) {
	const { along } = worldToRelative(s.stormPos.x, s.stormPos.y, s);
	if (along < -1 || along > s.rangeNm + 2) return;
	toScreen(s.stormPos.x, s.stormPos.y, s, cx, cy, pxPerNm);
	ctx.save();
	for (const b of s.stormBlobs) {
		const p = toScreen(s.stormPos.x + b.ox, s.stormPos.y + b.oy, s, cx, cy, pxPerNm);
		const [r, g, bl, a] = b.color;
		ctx.fillStyle = `rgba(${r},${g},${bl},${a / 255})`;
		ctx.beginPath();
		ctx.arc(p.x, p.y, b.r * pxPerNm, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}
function drawCat(ctx, s, cx, cy, pxPerNm) {
	const p = toScreen(s.catPos.x, s.catPos.y, s, cx, cy, pxPerNm);
	if (p.along < -1 || p.along > s.rangeNm + 1) return;
	const rw = 1.35 * pxPerNm;
	const rh = .85 * pxPerNm;
	ctx.save();
	ctx.translate(p.x, p.y);
	ctx.fillStyle = "rgba(0, 230, 255, 0.42)";
	ctx.strokeStyle = "rgba(60, 240, 255, 0.9)";
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.restore();
	ctx.font = "700 13px 'IBM Plex Mono', monospace";
	ctx.fillStyle = CYAN;
	ctx.fillText("CAT", p.x - 16, p.y - rh - 8);
}
function drawPws(ctx, s, cx, cy, pxPerNm) {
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
	const end = dist * .95;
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
	const severe = dist * .55;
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
function drawRangeRings(ctx, cx, cy, pxPerNm, rangeNm) {
	const rings = [
		5,
		7.5,
		10
	];
	ctx.strokeStyle = "rgba(232, 240, 244, 0.7)";
	ctx.lineWidth = 1.4;
	ctx.setLineDash([5, 5]);
	for (const d of rings) {
		if (d > rangeNm + .01) continue;
		const r = d * pxPerNm;
		ctx.beginPath();
		ctx.arc(cx, cy, r, Math.PI + Math.PI / 6, -Math.PI / 6, false);
		ctx.stroke();
	}
	ctx.setLineDash([]);
	ctx.font = "600 12px 'IBM Plex Mono', monospace";
	ctx.fillStyle = CYAN;
	for (const d of rings) {
		if (d > rangeNm + .01) continue;
		const r = d * pxPerNm;
		const ang = Math.PI + Math.PI / 5.2;
		const lx = cx + Math.cos(ang) * r;
		const ly = cy + Math.sin(ang) * r;
		const label = d === 7.5 ? "7.5" : String(d);
		ctx.fillText(label, lx - 8, ly + 4);
	}
}
function drawRoute(ctx, s, cx, cy, pxPerNm) {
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
function drawWaypoint(ctx, wp, x, y, active) {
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
function drawAircraft(ctx, cx, cy) {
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
function drawTopInfo(ctx, w, s) {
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
	ctx.fillText("ILS 25L", w / 2, 22);
	const next = upcomingWaypoint(s);
	ctx.textAlign = "right";
	ctx.font = "600 14px 'IBM Plex Mono', monospace";
	ctx.fillStyle = GREEN;
	if (next) {
		const rel = worldToRelative(next.pos.x, next.pos.y, s);
		ctx.fillText(next.name, w - 16, 20);
		ctx.fillText(`${Math.round(s.heading).toString().padStart(3, "0")}°`, w - 16, 40);
		ctx.fillText(`${Math.max(0, rel.along).toFixed(1)} NM`, w - 16, 60);
	}
	ctx.textAlign = "left";
}
function drawCompassArc(ctx, cx, cy, pxPerNm, s) {
	const r = s.rangeNm * pxPerNm + 18;
	ctx.strokeStyle = WHITE;
	ctx.lineWidth = 1.6;
	ctx.beginPath();
	ctx.arc(cx, cy, r, Math.PI + Math.PI / 5.5, -Math.PI / 5.5, false);
	ctx.stroke();
	ctx.fillStyle = WHITE;
	ctx.strokeStyle = WHITE;
	ctx.font = "600 12px 'IBM Plex Mono', monospace";
	ctx.textAlign = "center";
	for (let offset = -60; offset <= 60; offset += 5) {
		const hdg = (s.heading + offset + 360) % 360;
		const ang = -Math.PI / 2 + offset * Math.PI / 180;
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
			const label = Math.round(hdg / 10).toString().padStart(2, "0");
			ctx.fillText(label, lx, ly + 4);
		}
	}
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
function drawBottom(ctx, w, h, s) {
	ctx.font = "600 14px 'IBM Plex Mono', monospace";
	ctx.fillStyle = WHITE;
	ctx.textAlign = "left";
	ctx.fillText(`ARC  ${s.rangeNm} NM   APP 25L`, 16, h - 18);
	ctx.textAlign = "right";
	ctx.fillStyle = GREEN;
	ctx.fillText(`HDG ${Math.round(s.heading).toString().padStart(3, "0")}`, w - 16, h - 18);
	ctx.fillStyle = s.running ? GREEN : "#8aa0a8";
	ctx.textAlign = "center";
	ctx.fillText(s.running ? `SIM ${s.simRate}×` : "PAUSED", w / 2, h - 18);
	ctx.textAlign = "left";
}
function NdDisplay() {
	const canvasRef = (0, import_react.useRef)(null);
	const simRef = (0, import_react.useRef)(createInitialState());
	const [running, setRunning] = (0, import_react.useState)(false);
	const [lidar, setLidar] = (0, import_react.useState)(false);
	const [started, setStarted] = (0, import_react.useState)(false);
	const [rate, setRate] = (0, import_react.useState)(4);
	(0, import_react.useEffect)(() => {
		const sim = simRef.current;
		const canvas = canvasRef.current;
		if (!canvas) return;
		const keys = sim.keys;
		const onDown = (e) => {
			keys.add(e.code);
			if (e.code === "Space") {
				e.preventDefault();
				sim.lidar = !sim.lidar;
				setLidar(sim.lidar);
			}
			if (e.code === "KeyP") {
				sim.running = !sim.running;
				setRunning(sim.running);
				setStarted(true);
			}
		};
		const onUp = (e) => keys.delete(e.code);
		const onBlur = () => keys.clear();
		window.addEventListener("keydown", onDown);
		window.addEventListener("keyup", onUp);
		window.addEventListener("blur", onBlur);
		window.__controlsTest = {
			getYaw: () => -sim.heading * Math.PI / 180,
			getSpeed: () => sim.running ? sim.gsKt * sim.simRate : 0,
			getAlong: () => {
				const wp = sim.waypoints[0];
				const dx = wp.pos.x - sim.pos.x;
				const dy = wp.pos.y - sim.pos.y;
				const h = sim.heading * Math.PI / 180;
				return dx * Math.sin(h) + dy * Math.cos(h);
			},
			setSteer: (v) => {
				const codes = [];
				if (v > .2) codes.push("KeyA");
				if (v < -.2) codes.push("KeyD");
				if (sim.running) codes.push("KeyW");
				sim.injectedKeys = codes;
			},
			setKeys: (codes) => {
				sim.injectedKeys = codes;
				if (codes.includes("KeyW") && !sim.running) {
					sim.running = true;
					setRunning(true);
					setStarted(true);
				}
			}
		};
		let raf = 0;
		let last = performance.now();
		const loop = (now) => {
			const dt = Math.min((now - last) / 1e3, .1);
			last = now;
			stepSim(sim, dt);
			const ctx = canvas.getContext("2d");
			if (ctx) {
				const dpr = Math.min(window.devicePixelRatio || 1, 2);
				const rect = canvas.getBoundingClientRect();
				const w = Math.max(1, Math.floor(rect.width * dpr));
				const h = Math.max(1, Math.floor(rect.height * dpr));
				if (canvas.width !== w || canvas.height !== h) {
					canvas.width = w;
					canvas.height = h;
				}
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
				drawNd(ctx, rect.width, rect.height, sim);
			}
			raf = requestAnimationFrame(loop);
		};
		raf = requestAnimationFrame(loop);
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener("keydown", onDown);
			window.removeEventListener("keyup", onUp);
			window.removeEventListener("blur", onBlur);
			delete window.__controlsTest;
		};
	}, []);
	const toggleRun = () => {
		const sim = simRef.current;
		sim.running = !sim.running;
		setRunning(sim.running);
		setStarted(true);
	};
	const toggleLidar = () => {
		const sim = simRef.current;
		sim.lidar = !sim.lidar;
		setLidar(sim.lidar);
	};
	const doReset = () => {
		resetState(simRef.current);
		setRunning(false);
		setStarted(false);
	};
	const setSimRate = (n) => {
		simRef.current.simRate = n;
		setRate(n);
	};
	const hold = (code, down) => {
		const keys = simRef.current.keys;
		if (down) keys.add(code);
		else keys.delete(code);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-dvh flex-col bg-nd-bg text-nd-green",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative mx-auto flex w-full max-w-[920px] flex-1 flex-col px-2 pb-3 pt-2 sm:px-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
					ref: canvasRef,
					className: "h-[min(78dvh,860px)] w-full touch-none rounded-md border border-white/15 bg-black",
					"aria-label": "Airbus navigation display"
				}),
				!started && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "absolute inset-2 flex items-center justify-center rounded-md bg-black/70 sm:inset-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mx-4 max-w-md rounded-lg border border-nd-green/40 bg-nd-panel p-6 text-center shadow-xl",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs tracking-[0.25em] text-nd-cyan",
								children: "VHHH ILS 25L"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "mt-2 text-2xl font-semibold text-nd-green",
								children: "LiDAR Weather ND"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-3 text-sm leading-relaxed text-nd-muted",
								children: "Aircraft flies the approach. Weather cells, CAT and the flight path stay fixed in the world and slide down the display as you fly."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: toggleRun,
								className: "mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-nd-green px-6 text-sm font-semibold text-black",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "size-4" }), "Start simulation"]
							})
						]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: toggleRun,
							className: "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-nd-green/40 bg-nd-panel px-3 text-sm font-semibold",
							children: [running ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "size-4" }), running ? "Pause" : "Fly"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: toggleLidar,
							className: `inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-3 text-sm font-semibold ${lidar ? "border-nd-green bg-nd-green/15 text-nd-green" : "border-nd-red/50 bg-nd-panel text-nd-red"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radar, { className: "size-4" }),
								"LiDAR ",
								lidar ? "ON" : "OFF"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: doReset,
							className: "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-white/20 bg-nd-panel px-3 text-sm font-semibold text-nd-line",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-4" }), "Reset"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex min-h-11 overflow-hidden rounded-md border border-white/20",
							children: [
								1,
								2,
								4
							].map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setSimRate(n),
								className: `flex-1 text-sm font-semibold ${rate === n ? "bg-nd-green text-black" : "bg-nd-panel text-nd-muted"}`,
								children: [n, "×"]
							}, n))
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onPointerDown: () => hold("ArrowLeft", true),
						onPointerUp: () => hold("ArrowLeft", false),
						onPointerCancel: () => hold("ArrowLeft", false),
						onPointerLeave: () => hold("ArrowLeft", false),
						className: "min-h-11 flex-1 rounded-md border border-white/20 bg-nd-panel text-sm font-semibold text-nd-line",
						children: "← Turn left"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onPointerDown: () => hold("ArrowRight", true),
						onPointerUp: () => hold("ArrowRight", false),
						onPointerCancel: () => hold("ArrowRight", false),
						onPointerLeave: () => hold("ArrowRight", false),
						className: "min-h-11 flex-1 rounded-md border border-white/20 bg-nd-panel text-sm font-semibold text-nd-line",
						children: "Turn right →"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-center text-[11px] text-nd-muted",
					children: "Space = LiDAR · ← → / A D = heading · P = pause · weather stays in the world as you fly"
				})
			]
		})
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NdDisplay, {});
}
//#endregion
export { Home as component };
