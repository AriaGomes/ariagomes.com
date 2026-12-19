// Adapted from @react-three/drei 10.7.9, core/Stars.js.
// Copyright (c) 2020 react-spring. MIT license in public/licenses/drei.txt.
import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  MathUtils,
  Vector3,
} from "three";
import type { SceneProps } from "./types";

const layers = [
  { count: 5500, size: 6, speed: 0.48 },
  { count: 1450, size: 10, speed: 0.96 },
  { count: 280, size: 16, speed: 1.46 },
];
const maxStars = 17;

function makeSky() {
  const count = layers.reduce((sum, l) => sum + l.count, 0);
  const position = new BufferAttribute(new Float32Array(count * 3), 3);
  const color = new BufferAttribute(new Float32Array(count * 3), 3);
  const size = new BufferAttribute(new Float32Array(count), 1);
  const speed = new BufferAttribute(new Float32Array(count), 1);
  const glow = new BufferAttribute(new Float32Array(count), 1).setUsage(
    DynamicDrawUsage,
  );
  const point = new Vector3(),
    tint = new Color();
  let index = 0;
  for (const layer of layers) {
    let radius = 465 + 120;
    for (let i = 0; i < layer.count; i++, index++) {
      radius -= (120 / layer.count) * Math.random();
      // Drei used w=0.5. Double the radius instead so ordinary line and
      // point shaders project the same positions, including during parallax.
      point.setFromSphericalCoords(
        radius * 2,
        Math.acos(1 - 2 * Math.random()),
        Math.random() * Math.PI * 2,
      );
      position.setXYZ(index, point.x, point.y, point.z);
      tint.setHSL(i / layer.count, 0.26, 0.9);
      color.setXYZ(index, tint.r, tint.g, tint.b);
      size.setX(index, layer.size * (0.5 + 0.5 * Math.random()));
      speed.setX(index, layer.speed);
    }
  }
  const stars = new BufferGeometry();
  stars.setAttribute("position", position);
  stars.setAttribute("color", color);
  stars.setAttribute("size", size);
  stars.setAttribute("speed", speed);
  stars.setAttribute("glow", glow);
  const lines = new BufferGeometry();
  lines.setAttribute("position", position);
  lines.setAttribute("glow", glow);
  const edges = new BufferAttribute(
    new Uint16Array(2 * (maxStars - 1)),
    1,
  ).setUsage(DynamicDrawUsage);
  lines.setIndex(edges);
  lines.setDrawRange(0, 0);
  return { stars, lines, edges, position, size, glow, point };
}

type Candidate = {
  index: number;
  x: number;
  y: number;
  distance: number;
  rank: number;
};
const smooth = (n: number) => MathUtils.smoothstep(n, 0, 1);

export function Starfield({ state }: SceneProps) {
  const field = useRef<Group>(null!);
  const sky = useMemo(makeSky, []);
  const uniforms = useMemo(
    () => ({ time: { value: 0 }, pixel: { value: 1 } }),
    [],
  );
  useFrame(({ size: { width, height }, clock, gl }) => {
    const span = Math.max(width, height);
    const group = field.current;
    group.scale.set(span / 1280, span / 1280, 0.15);
    group.rotation.set(
      0.03 * state.mouse.y + 0.08 * state.progress,
      0.04 * state.mouse.x + 0.06 * Math.sin(0.14 * state.time),
      0.025 * state.progress,
    );
    uniforms.time.value = state.paused ? 0 : clock.elapsedTime;
    uniforms.pixel.value = gl.getPixelRatio();
    const { position, point, size, edges, lines, glow } = sky;
    if (lines.drawRange.count) {
      glow.array.fill(0);
      glow.needsUpdate = true;
      lines.setDrawRange(0, 0);
    }
    if (state.paused || !state.tracing || state.progress >= 0.65) return;

    // The orthographic view uses CSS pixels, with the origin in the center.
    group.updateWorldMatrix(true, false);
    const x = state.mouse.x * width,
      y = state.mouse.y * height;
    const reach = MathUtils.clamp(width * 0.13, 94, 160);
    const nearby: Candidate[] = [];
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(group.matrixWorld);
      const dx = point.x - x,
        dy = point.y - y;
      const distance = dx * dx + dy * dy;
      if (
        distance >= reach * reach ||
        Math.abs(point.x) > width / 2 ||
        Math.abs(point.y) > height / 2
      )
        continue;
      // Prefer brighter stars without restricting the path to a single layer.
      nearby.push({
        index: i,
        x: point.x,
        y: point.y,
        distance,
        rank: distance / (4 + size.getX(i)),
      });
    }
    nearby.sort((a, b) => a.rank - b.rank);
    const chosen: Candidate[] = [];
    let used = 0;
    for (const a of nearby) {
      let closest: Candidate | undefined;
      let min = Infinity;
      for (const b of chosen) {
        const d = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
        if (d < min) {
          min = d;
          closest = b;
        }
      }
      if (min < (reach * 0.14) ** 2) continue;
      chosen.push(a);
      if (closest && min < reach * reach * 0.45) {
        edges.setX(used++, a.index);
        edges.setX(used++, closest.index);
        for (const v of [a, closest]) {
          glow.setX(
            v.index,
            (1 - smooth(v.distance / (reach * reach))) *
              (1 - smooth(state.progress / 0.65)),
          );
        }
      }
      if (chosen.length === maxStars) break;
    }
    lines.setDrawRange(0, used);
    edges.needsUpdate = glow.needsUpdate = true;
  });
  return (
    <group ref={field} position={[0, 0, -230]} renderOrder={-10}>
      <points geometry={sky.stars} frustumCulled={false}>
        <shaderMaterial
          uniforms={uniforms}
          vertexColors
          transparent
          blending={AdditiveBlending}
          depthWrite={false}
          vertexShader={`
          uniform float time,pixel;
          attribute float size,speed,glow;
          varying float light,diameter,extent;
          varying vec3 tint;
          void main(){
            vec4 p=modelViewMatrix*vec4(position,1.);
            gl_Position=projectionMatrix*p;
            diameter=max(1.,size*(60./-p.z)*(3.+sin(time*speed+100.)));
            extent=glow>0.?max(diameter,22.*pixel):diameter;
            gl_PointSize=extent;
            tint=color;
            light=glow;
          }`}
          fragmentShader={`
          varying float light,diameter,extent;
          varying vec3 tint;
          void main(){
            vec2 q=abs(gl_PointCoord-.5);
            float r=length(q);
            float opacity=1./(1.+exp(16.*(r*extent/diameter-.25)));
            float flare=exp(-min(q.x,q.y)*74.)*exp(-r*6.)+.46*exp(-r*9.);
            gl_FragColor=vec4(tint,opacity);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            gl_FragColor.a+=light*flare;
          }`}
        />
      </points>
      <lineSegments geometry={sky.lines} frustumCulled={false}>
        <shaderMaterial
          transparent
          blending={AdditiveBlending}
          depthWrite={false}
          vertexShader={`attribute float glow; varying float light;
          void main(){light=glow;gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));}`}
          fragmentShader={`varying float light;
          void main(){gl_FragColor=vec4(.72,.85,1.,.56*light);}`}
        />
      </lineSegments>
    </group>
  );
}
