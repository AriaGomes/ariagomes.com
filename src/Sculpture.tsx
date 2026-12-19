import type { SceneProps, ShaderPoints } from "./types";
import { spectra } from "./palette";
import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector2, MathUtils, AdditiveBlending, Color, Path } from "three";

const count = 5600;
// Each point has four destinations. Sampling outlines more densely keeps silhouettes legible.
function targets() {
  const clouds: number[][] = [[], [], [], []];
  const tau = Math.PI * 2;
  const bubble = new Path();
  bubble.moveTo(-0.69, -0.38);
  bubble.bezierCurveTo(-1.48, 0.53, -0.22, 1.22, 0.56, 0.78);
  bubble.bezierCurveTo(1.48, 0.28, 0.84, -0.92, -0.21, -0.65);
  bubble.lineTo(-0.84, -0.9);
  bubble.closePath();
  const bolt = new Path();
  bolt.moveTo(0.23, 0.62);
  for (const [x, y] of [
    [-0.39, 0.04],
    [-0.08, 0.04],
    [-0.22, -0.42],
    [0.39, 0.19],
    [0.08, 0.19],
    [0.23, 0.62],
  ])
    bolt.lineTo(x, y);
  const cloud = new Path();
  cloud.moveTo(-0.64, -0.32);
  cloud.bezierCurveTo(-1.19, -0.31, -1.16, 0.33, -0.65, 0.35);
  cloud.bezierCurveTo(-0.55, 1.06, 0.47, 1.1, 0.58, 0.38);
  cloud.bezierCurveTo(1.14, 0.48, 1.25, -0.32, 0.65, -0.32);
  cloud.closePath();
  for (let i = 0; i < count; i++) {
    const a = (i * tau) / count,
      b = Math.random() * tau;
    const r = 0.61 + 0.25 * Math.cos(a * 3);
    clouds[0].push(
      (r + 0.144 * Math.cos(b)) * Math.cos(2 * a),
      (r + 0.144 * Math.cos(b)) * Math.sin(2 * a),
      0.32 * Math.sin(a * 3) + 0.144 * Math.sin(b),
    );
    const page = i % 2,
      u = Math.random() * 2 - 1,
      v = Math.random() * 2 - 1;
    let x = u * 0.56,
      y = v * 0.72;
    if (Math.random() < 0.58) {
      if (i % 8 < 4) x = 0.56 * Math.sign(u);
      else y = 0.72 * Math.sign(v);
    } else if (i % 6 < 4) {
      x = u * 0.39;
      y = 0.43 - 0.16 * (i % 6);
    }
    clouds[1].push(
      x + page * 0.21 - 0.1,
      y - page * 0.22 + 0.1,
      page * 0.37 - 0.16,
    );
    // Chat bubble with a raised lightning bolt.
    const inside = i % 3 === 0;
    const chat = (inside ? bolt : bubble).getPointAt(Math.random());
    clouds[2].push(
      chat.x + u * 0.012,
      chat.y + v * 0.012,
      (inside ? 0.19 : 0) + 0.15 * Math.sin(b),
    );

    // A cloud at the far end of a curved, ribbed tunnel.
    if (i % 5 < 2) {
      const edge = cloud.getPointAt(Math.random());
      clouds[3].push(
        edge.x * 0.9 + u * 0.01,
        edge.y * 0.9 + 0.05 + v * 0.01,
        -0.48 + Math.sin(b) * 0.08,
      );
    } else {
      const rib = i % 5 !== 2;
      const t = rib ? Math.floor(Math.random() * 9) / 8 : Math.random();
      const angle = rib ? b : (tau * (i % 16)) / 16;
      const radius = 0.13 + 0.29 * t;
      clouds[3].push(
        0.22 * Math.sin(t * Math.PI) + radius * Math.cos(angle),
        0.05 - 0.58 * t + radius * Math.sin(angle),
        -0.46 + 1.12 * t,
      );
    }
  }
  return clouds.map((c) => new Float32Array(c));
}
export function Sculpture({ state }: SceneProps) {
  const shape = useRef<ShaderPoints>(null!);
  const targetTint = useMemo(() => new Color(spectra[0]), []);
  const clouds = useMemo(targets, []);
  const positions = useMemo(() => clouds[0].slice(), [clouds]);
  const morph = useRef({ project: 0, remaining: 0 });
  const colors = useMemo(
    () => Float32Array.from({ length: count }, () => Math.random()),
    [],
  );
  const uniforms = useMemo(
    () => ({
      tint: { value: new Color() },
      t: { value: 0 },
      dpr: { value: 1 },
      fade: { value: 1 },
      focus: { value: new Vector2() },
      size: { value: new Vector2() },
      scan: { value: 0 },
    }),
    [],
  );
  useFrame(({ size: { width: w, height: h }, gl }, dt) => {
    const obj = shape.current;
    const mobile = w / h < 0.95;
    const exit = MathUtils.smoothstep(Math.abs(state.progress - 1), 0, 0.62);
    const scale = 1 - exit;
    obj.visible = scale > 0.001;
    if (!obj.visible) return;
    const size = mobile
      ? Math.min(h * (h < 730 || w > h * 0.73 ? 0.093 : 0.11), w * 0.29)
      : Math.min(w * 0.19, h * 0.27);
    obj.scale.setScalar(size * scale);
    obj.position.set(
      MathUtils.lerp(w * (mobile ? 0 : 0.224), state.cx - w / 2, exit),
      MathUtils.lerp(h * (mobile ? 0.2 : 0.01), h / 2 - state.cy, exit),
      0,
    );
    const dest = clouds[state.project];
    const lerp = state.paused ? 1 : 1 - Math.exp(-dt * 5.5);
    // Rotation and shimmer run independently of the point buffer.
    if (morph.current.project !== state.project) {
      morph.current.project = state.project;
      morph.current.remaining = 1;
    }
    if (morph.current.remaining > 0) {
      morph.current.remaining *= 1 - lerp;
      if (morph.current.remaining < 0.0001) {
        morph.current.remaining = 0;
        positions.set(dest);
      } else {
        for (let i = 0; i < positions.length; i++)
          positions[i] += (dest[i] - positions[i]) * lerp;
      }
      obj.geometry.attributes.position.needsUpdate = true;
    }
    const time = state.time;
    obj.rotation.set(
      state.rx + 0.16 * Math.sin(time * 0.52),
      state.ry +
        (state.project === 0 ? time * 0.23 : 0.27 * Math.sin(time * 0.61)),
      exit * 4 + 0.065 * Math.sin(time * 0.46),
    );
    const m = obj.material;
    m.uniforms.t.value = time;
    m.uniforms.focus.value.set(state.mouse.x * w, state.mouse.y * h);
    m.uniforms.size.value.set(w, h);
    m.uniforms.scan.value = state.paused
      ? 0
      : MathUtils.damp(m.uniforms.scan.value, state.scanning ? 1 : 0, 10, dt);
    m.uniforms.dpr.value = gl.getPixelRatio();
    m.uniforms.fade.value = scale * (1 + state.intensity * 0.75);
    m.uniforms.tint.value.lerp(targetTint.set(spectra[state.project]), lerp);
  });
  return (
    <points ref={shape} frustumCulled={false} renderOrder={3}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-seed" args={[colors, 1]} />
      </bufferGeometry>
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        uniforms={uniforms}
        vertexShader={`attribute float seed;uniform float t,dpr,scan; uniform vec2 focus,size; varying float intensity;
 void main(){intensity=.44+.68*seed+.17*sin(t*2.+seed*51.);
 vec3 p=position+.009*vec3(sin(t+seed*73.),cos(t+seed*133.),0.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 vec2 delta=gl_Position.xy*size*.5-focus;
 float radius=clamp(size.x*.08,42.,110.);
 float field=scan*exp(-dot(delta,delta)/(radius*radius*.45));
 gl_Position.xy+=2.*(delta+vec2(-delta.y,delta.x)*.65)*field/size;
 intensity+=field*.68;
 gl_PointSize=(2.1+seed*3.2+field*2.)*dpr;}`}
        fragmentShader={`varying float intensity; uniform float fade;uniform vec3 tint;
 void main(){gl_FragColor=vec4(tint+vec3(.14),intensity*fade*(1.-smoothstep(.04,.5,length(gl_PointCoord-.5))));}`}
      />
    </points>
  );
}
