import type { SceneProps } from "./types";
import React, { useMemo, useRef, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Starfield } from "./Starfield";
import { Belt } from "./space";
import { Aurora } from "./Aurora";
import { Moonscape } from "./Moonscape";
import * as THREE from "three";
import { Earth } from "./Earth";
import { Sculpture } from "./Sculpture";
import { vertex, fragment, dustVertex, dustFragment } from "./gravity";
import { smooth } from "./orbit";

import { initialPage } from "./navigation";
import { revealPage } from "./launch";
import { AssetBoundary } from "./AssetBoundary";
const Astronaut = React.lazy(() => import("./Astronaut"));
// This marker mounts only after the active scene's Suspense boundary resolves.
function FirstFrame() {
  const frames = useRef(0);
  useFrame(({ invalidate }) => {
    if (++frames.current === 1) invalidate();
    if (frames.current === 2) void revealPage();
  });
  return null;
}
// Mount each expensive section once, shortly before it comes into view.
function Nearby({
  state,
  from,
  to = 4,
  children,
}: SceneProps & { from: number; to?: number; children: React.ReactNode }) {
  const [ready, show] = React.useState(
    state.progress >= from && state.progress <= to,
  );
  useFrame(() => {
    if (!ready && state.progress >= from && state.progress <= to) show(true);
  });
  return ready ? children : null;
}

// Start at CSS resolution, then spend extra pixels only when the GPU has
// headroom. Ignore startup frames and isolated stalls such as tab restores.
function AdaptiveResolution() {
  const sample = useRef({ frames: -6, seconds: 0, fast: 0 });
  useFrame(({ viewport, setDpr, frameloop }, delta) => {
    if (frameloop !== "always") return;
    const stats = sample.current;
    if (delta > 0.25 || document.hidden || ++stats.frames <= 0) return;
    stats.seconds += delta;
    if (stats.seconds < 0.6) return;
    const fps = stats.frames / stats.seconds;
    stats.seconds = stats.frames = 0;
    stats.fast = fps > 53 ? stats.fast + 1 : 0;
    const current = viewport.dpr;
    const max = Math.min(devicePixelRatio, 1.5);
    if (fps < 30 && current > 0.85) {
      setDpr(Math.max(0.85, current - 0.25));
    } else if (stats.fast >= 2 && current < max) {
      setDpr(Math.min(max, current + 0.25));
      stats.fast = 0;
    }
  });
  return null;
}

function Field({ state }: SceneProps) {
  const uniforms = useMemo(
    () => ({
      sources: { value: Array.from({ length: 5 }, () => new THREE.Vector3()) },
      side: { value: 0 },
      detail: { value: 0 },
      size: { value: new THREE.Vector2() },
      center: { value: new THREE.Vector2() },
      cursor: { value: new THREE.Vector2(-999, -999) },
      radius: { value: 1 },
      time: { value: 0 },
      tilt: { value: 0 },
      strength: { value: 0 },
      scrollPhase: { value: 0 },
      dpr: { value: 1 },
    }),
    [],
  );
  const disk = useRef<THREE.ShaderMaterial>(null!),
    dust = useRef<THREE.ShaderMaterial>(null!);
  const points = useMemo(
    () => Float32Array.from({ length: 4200 * 3 }, () => Math.random()),
    [],
  );
  useFrame(({ size: { width: w, height: h }, gl }, dt) => {
    const { progress: p, mouse, paused, held } = state;
    const mobile = w / h < 0.95;
    const side = smooth(p / 0.88) * (1 - smooth((p - 2.1) / 0.9));
    const speed = 1 - Math.exp(-Math.min(dt, 0.1) * 6);
    const u = uniforms;
    u.strength.value = paused
      ? 0
      : u.strength.value + ((held ? 1 : 0) - u.strength.value) * speed;
    state.intensity = paused ? 0 : u.strength.value;
    if (!paused) {
      const elapsed = Math.min(dt, 0.065) * (1 + u.strength.value * 6);
      state.time += elapsed;
      // Freeze both drift and orbit under the pointer, then resume in place.
      for (let i = 0; i < state.orbitTime.length; i++) {
        if (state.pinnedOrbit !== i) state.orbitTime[i] += elapsed;
      }
    }
    u.size.value.set(w, h);
    u.cursor.value.set((mouse.x + 0.5) * w, (mouse.y + 0.5) * h);
    u.time.value = state.time;
    // Bring the horizon back between showcases as the outgoing objects fall in.
    u.detail.value =
      smooth(p / 0.85) *
      (1 - smooth((p - 2.04) / 0.56)) *
      (1 - Math.sin(Math.PI * smooth((p - 1.02) / 0.9)) ** 2);
    u.detail.value = Math.max(u.detail.value, smooth((p - 2.5) / 0.42));
    // The dust exists only while the black hole is visible, including
    // the brief return of the disk between sections.
    disk.current.visible = dust.current.visible = u.detail.value < 0.999;
    u.side.value = mobile ? 0 : side;
    u.sources.value.forEach((v: THREE.Vector3, j: number) => {
      const a = state.sources[j];
      if (!a || paused) v.set(0, 0, 0);
      else v.set(a.x, h - a.y, a.opacity);
    });
    u.dpr.value = gl.getPixelRatio();
    u.scrollPhase.value = paused ? 0 : p * 0.37;
    u.center.value.set(state.cx, h - state.cy);
    u.tilt.value =
      0.095 +
      side * 0.31 +
      mouse.x * 0.18 +
      Math.sin(state.time * 0.32) * 0.022;
    u.radius.value =
      Math.min(h * 0.151, w * 0.193) *
      (1 +
        side * (mobile ? -0.44 : 0.22) +
        u.strength.value * 0.23 +
        0.055 * Math.sin(p * Math.PI));
    for (const key in u) {
      const value = u[key as keyof typeof u].value;
      disk.current.uniforms[key].value = value;
      dust.current.uniforms[key].value = value;
    }
  });
  return (
    <>
      {(initialPage === 1 || initialPage === 2) && <FirstFrame />}
      <Nearby state={state} from={1.8}>
        <Suspense fallback={null}>
          <AssetBoundary>
            <Earth state={state} />
          </AssetBoundary>
          {initialPage === 3 && <FirstFrame />}
        </Suspense>
      </Nearby>
      <Aurora state={state} />
      <Moonscape state={state} />
      <Starfield state={state} />
      <Belt state={state} />
      <Sculpture state={state} />
      <mesh frustumCulled={false} renderOrder={-3}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial
          ref={disk}
          uniforms={uniforms}
          vertexShader={vertex}
          fragmentShader={fragment}
          transparent
          premultipliedAlpha
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
      <points frustumCulled={false} renderOrder={-2}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[points, 3]} />
        </bufferGeometry>
        <shaderMaterial
          ref={dust}
          uniforms={uniforms}
          vertexShader={dustVertex}
          fragmentShader={dustFragment}
          blending={THREE.AdditiveBlending}
          transparent
          depthTest={false}
          depthWrite={false}
        />
      </points>
      <ambientLight intensity={1.45} />
      <directionalLight color="#c6baff" intensity={4} position={[5, 4, 4]} />
      <directionalLight color="#7054ff" intensity={5} position={[-4, -2, -3]} />
      <Nearby state={state} from={0} to={1.15}>
        <Suspense fallback={null}>
          <AssetBoundary>
            <Astronaut state={state} />
          </AssetBoundary>
          {initialPage === 0 && <FirstFrame />}
        </Suspense>
      </Nearby>
    </>
  );
}
export default function Scene({ state }: SceneProps) {
  return (
    <div className="cosmos" aria-hidden="true">
      <Canvas
        frameloop={state.paused ? "demand" : "always"}
        onCreated={({ invalidate }) => {
          state.redraw = invalidate;
        }}
        orthographic
        camera={{ position: [0, 0, 500], near: 0.01, far: 1500, zoom: 1 }}
        gl={{ alpha: true, antialias: false }}
        dpr={1}
        fallback={<div className="fallback" />}
      >
        <AdaptiveResolution />
        <Field state={state} />
      </Canvas>
    </div>
  );
}
