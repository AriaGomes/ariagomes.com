import type { Group } from "three";
import type { SceneProps, ShaderMesh } from "./types";
import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, MathUtils, PlaneGeometry, Vector3 } from "three";

// A tapered ribbon swept along the astronaut's recent path.
const steps = 32;
export function Wake({
  state,
  target,
}: SceneProps & { target: React.RefObject<Group> }) {
  const ref = useRef<ShaderMesh>(null!);
  const geometry = useMemo(() => new PlaneGeometry(1, 1, 1, steps), []);
  const path = useMemo(
    () => Array.from({ length: steps + 1 }, () => new Vector3()),
    [],
  );
  const reset = useRef(true);
  useFrame((_, dt) => {
    const mesh = ref.current;
    const head = target.current.position;
    if (!state.flight.initialized || state.paused || state.progress > 0.03) {
      reset.current = true;
      mesh.visible = false;
      return;
    }
    if (reset.current) {
      path.forEach((p) => p.copy(head));
      reset.current = false;
    }
    const alpha = 1 - Math.exp(-dt * 70);
    for (let i = steps; i > 0; i--) path[i].lerp(path[i - 1], alpha);
    path[0].copy(head);
    const length = path[steps].distanceTo(head);
    mesh.visible = length > 16;
    if (!mesh.visible) return;
    mesh.material.uniforms.brightness.value = MathUtils.smoothstep(
      length,
      16,
      90,
    );
    const pos = geometry.attributes.position;
    for (let i = 0; i <= steps; i++) {
      const a = path[Math.max(0, i - 1)],
        b = path[Math.min(i + 1, steps)];
      const p = path[i],
        dx = b.x - a.x,
        dy = b.y - a.y;
      const w = (-15 * (1 - i / steps)) / Math.max(0.01, Math.hypot(dx, dy));
      pos.setXYZ(2 * i, p.x - dy * w, p.y + dx * w, -60);
      pos.setXYZ(2 * i + 1, p.x + dy * w, p.y - dx * w, -60);
    }
    pos.needsUpdate = true;
  });
  return (
    <mesh ref={ref} geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        transparent
        depthTest={false}
        depthWrite={false}
        blending={AdditiveBlending}
        uniforms={{ brightness: { value: 0 } }}
        vertexShader={`varying vec2 st;
        void main(){ st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
        fragmentShader={`varying vec2 st; uniform float brightness;
        void main(){
          float d=abs(st.x-.5);
          float strength=exp(-d*10.)*.52+exp(-d*63.);
          gl_FragColor=vec4(mix(vec3(.58,.15,1.),vec3(.27,.87,1.),st.y),strength*st.y*brightness);
        }`}
      />
    </mesh>
  );
}
