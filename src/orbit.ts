import type { Journey } from "./types";
export function smooth(t: number) {
  const v = Math.min(1, Math.max(0, t));
  return v * v * (3 - 2 * v);
}
function lerp(a: number, b: number, t: number) {
  return (1 - t) * a + t * b;
}
// Positions are in CSS pixels, shared by the orbit labels and orthographic camera.
export function rockPosition(state: Journey, i: number, w: number, h: number) {
  const narrow = w / h < 0.95,
    p = state.progress,
    t = state.orbitTime[i];
  // Both neighboring sections share the same reversible path to the horizon.
  const exit = smooth((Math.abs(p - 2) - 0.049 * i) / 0.68);
  const size = narrow
    ? Math.min(0.41 * w, 0.192 * h)
    : Math.min(0.285 * w, 0.46 * h);
  const phase = i * 2.3 + t * 0.61;
  const drift = state.paused ? 0 : Math.sin(phase) * size * 0.034;
  const x =
    w * (narrow ? 0.261 : 0.19 + 0.31 * i) +
    Math.cos(phase * 0.61) * size * 0.021;
  const y =
    h * (narrow ? 0.267 + i * 0.184 : 0.465 + (i === 1 ? -0.052 : 0.026)) +
    drift;
  return {
    x: lerp(x, state.cx, exit) + Math.sin(exit * Math.PI) * (0.5 - i) * 100,
    y: lerp(y, state.cy, exit) - Math.sin(exit * Math.PI) * h * 0.12,
    size,
    scale: 1 - exit,
    exit,
  };
}
