import { useEffect, useRef, useState } from "react";
import { Pause, Play, Radar, RotateCcw } from "lucide-react";
import {
  applyScenario,
  createInitialState,
  resetState,
  stepSim,
  type ScenarioId,
  type SimState,
} from "./sim";
import { drawNd } from "./draw";

type Probe = {
  getYaw: () => number;
  getSpeed: () => number;
  setSteer: (v: number) => void;
  setKeys: (codes: string[]) => void;
  getAlong: () => number;
};

declare global {
  interface Window {
    __controlsTest?: Probe;
  }
}

export function NdDisplay() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<SimState>(createInitialState());
  const [running, setRunning] = useState(false);
  const [lidar, setLidar] = useState(false);
  const [started, setStarted] = useState(false);
  const [rate, setRate] = useState(4);
  const [scenario, setScenario] = useState<ScenarioId>("vhhh");

  useEffect(() => {
    const sim = simRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const keys = sim.keys;
    const onDown = (e: KeyboardEvent) => {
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
    const onUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onBlur = () => keys.clear();
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);

    window.__controlsTest = {
      getYaw: () => (-sim.heading * Math.PI) / 180,
      getSpeed: () => (sim.running ? sim.gsKt * sim.simRate : 0),
      getAlong: () => {
        const wp = sim.waypoints[0];
        const dx = wp.pos.x - sim.pos.x;
        const dy = wp.pos.y - sim.pos.y;
        const h = (sim.heading * Math.PI) / 180;
        return dx * Math.sin(h) + dy * Math.cos(h);
      },
      setSteer: (v) => {
        const codes: string[] = [];
        if (v > 0.2) codes.push("KeyA");
        if (v < -0.2) codes.push("KeyD");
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
      },
    };

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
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
    setLidar(false);
  };

  const switchScenario = (id: ScenarioId) => {
    applyScenario(simRef.current, id);
    setScenario(id);
    setRunning(false);
    setStarted(false);
    setLidar(false);
  };

  const setSimRate = (n: number) => {
    simRef.current.simRate = n;
    setRate(n);
  };

  const hold = (code: string, down: boolean) => {
    const keys = simRef.current.keys;
    if (down) keys.add(code);
    else keys.delete(code);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-nd-bg text-nd-green">
      <div className="relative mx-auto flex w-full max-w-[920px] flex-1 flex-col px-2 pb-3 pt-2 sm:px-4">
        <canvas
          ref={canvasRef}
          className="h-[min(78dvh,860px)] w-full touch-none rounded-md border border-white/15 bg-black"
          aria-label="Airbus navigation display"
        />

        {!started && (
          <div className="absolute inset-2 flex items-center justify-center rounded-md bg-black/70 sm:inset-4">
            <div className="mx-4 max-w-md rounded-lg border border-nd-green/40 bg-nd-panel p-6 text-center shadow-xl">
              <p className="text-xs tracking-[0.25em] text-nd-cyan">
                {scenario === "myanmar" ? "MYANMAR · FL350" : "VHHH ILS 25L"}
              </p>
              <h1 className="mt-2 text-2xl font-semibold text-nd-green">LiDAR Weather ND</h1>
              <p className="mt-3 text-sm leading-relaxed text-nd-muted">
                {scenario === "myanmar"
                  ? "Cruise over Myanmar. A long clear-air turbulence layer sits on the planned route — visible only with LiDAR."
                  : "Aircraft flies the approach. Weather cells, CAT and the flight path stay fixed in the world and slide down the display as you fly."}
              </p>
              <button
                type="button"
                onClick={toggleRun}
                className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-nd-green px-6 text-sm font-semibold text-black"
              >
                <Play className="size-4" />
                Start simulation
              </button>
            </div>
          </div>
        )}

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => switchScenario("vhhh")}
            className={`inline-flex min-h-11 items-center justify-center rounded-md border px-3 text-sm font-semibold ${
              scenario === "vhhh"
                ? "border-nd-green bg-nd-green/15 text-nd-green"
                : "border-white/20 bg-nd-panel text-nd-muted"
            }`}
          >
            VHHH 25L
          </button>
          <button
            type="button"
            onClick={() => switchScenario("myanmar")}
            className={`inline-flex min-h-11 items-center justify-center rounded-md border px-3 text-sm font-semibold ${
              scenario === "myanmar"
                ? "border-nd-green bg-nd-green/15 text-nd-green"
                : "border-white/20 bg-nd-panel text-nd-muted"
            }`}
          >
            Myanmar CRZ
          </button>
          <button
            type="button"
            onClick={toggleRun}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-nd-green/40 bg-nd-panel px-3 text-sm font-semibold"
          >
            {running ? <Pause className="size-4" /> : <Play className="size-4" />}
            {running ? "Pause" : "Fly"}
          </button>
          <button
            type="button"
            onClick={toggleLidar}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-3 text-sm font-semibold ${
              lidar
                ? "border-nd-green bg-nd-green/15 text-nd-green"
                : "border-nd-red/50 bg-nd-panel text-nd-red"
            }`}
          >
            <Radar className="size-4" />
            LiDAR {lidar ? "ON" : "OFF"}
          </button>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            type="button"
            onClick={doReset}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-white/20 bg-nd-panel px-3 text-sm font-semibold text-nd-line"
          >
            <RotateCcw className="size-4" />
            Reset
          </button>
          <div className="col-span-1 flex min-h-11 overflow-hidden rounded-md border border-white/20 sm:col-span-3">
            {[1, 2, 4].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setSimRate(n)}
                className={`flex-1 text-sm font-semibold ${
                  rate === n ? "bg-nd-green text-black" : "bg-nd-panel text-nd-muted"
                }`}
              >
                {n}×
              </button>
            ))}
          </div>
        </div>

        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onPointerDown={() => hold("ArrowLeft", true)}
            onPointerUp={() => hold("ArrowLeft", false)}
            onPointerCancel={() => hold("ArrowLeft", false)}
            onPointerLeave={() => hold("ArrowLeft", false)}
            className="min-h-11 flex-1 rounded-md border border-white/20 bg-nd-panel text-sm font-semibold text-nd-line"
          >
            ← Turn left
          </button>
          <button
            type="button"
            onPointerDown={() => hold("ArrowRight", true)}
            onPointerUp={() => hold("ArrowRight", false)}
            onPointerCancel={() => hold("ArrowRight", false)}
            onPointerLeave={() => hold("ArrowRight", false)}
            className="min-h-11 flex-1 rounded-md border border-white/20 bg-nd-panel text-sm font-semibold text-nd-line"
          >
            Turn right →
          </button>
        </div>

        <p className="mt-2 text-center text-[11px] text-nd-muted">
          Space = LiDAR · ← → / A D = heading (tape rotates) · P = pause · radar scans continuously
        </p>
      </div>
    </div>
  );
}
