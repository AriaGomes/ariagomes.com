import type { Mesh, Points, BufferGeometry, ShaderMaterial } from "three";

export type ShaderMesh = Mesh<BufferGeometry, ShaderMaterial>;
export type ShaderPoints = Points<BufferGeometry, ShaderMaterial>;
interface Flight {
  initialized: boolean;
  handle?: HTMLButtonElement | null;
  pointer: number | null;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  dx: number;
  dy: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
}
export interface Journey {
  redraw?: () => void;
  sources: { x: number; y: number; opacity: number }[];
  flight: Flight;
  tracing: boolean;
  scanning: boolean;
  paused: boolean;
  held: boolean;
  channel: number;
  longitude: number;
  project: number;
  skill: number;
  orbitTime: number[];
  pinnedOrbit: number | null;
  rx: number;
  ry: number;
  time: number;
  progress: number;
  cx: number;
  cy: number;
  mouse: { x: number; y: number };
  intensity: number;
}
export interface SceneProps {
  state: Journey;
}
declare module "react" {
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined;
  }
}
