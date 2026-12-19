import type { SceneProps, ShaderMesh } from "./types";
import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { terrain } from "./geometry";
import { MathUtils, Vector2 } from "three";

const terrainVertex = `
uniform vec2 look;
uniform float departure, relief;
varying vec3 land;
void main(){
  land=position;
  float z=position.z;
  vec2 offset=look*vec2(.055,.036)*(.3+z);
  vec2 screen=position.xy+offset;
  screen.y*=relief;
  screen.y-=departure*(.4+z*.33);
  gl_Position=vec4(2.*screen.x,2.*screen.y-1.,.12*(1.-z),1.);
}`;
const terrainFragment = `
varying vec3 land;
uniform float power;
uniform vec2 look;
void main(){
  vec3 pt=land*vec3(1.,.36,1.32);
  vec3 n=normalize(cross(dFdx(pt),dFdy(pt)));
  vec3 sun=normalize(vec3(look.x*.24-land.x,.64,-.22));
  float side=smoothstep(-.34,.46,land.x);
  vec3 tint=mix(vec3(.17,.44,1.),vec3(.91,.31,.61),side);
  float z=land.z;
  float light=pow(max(dot(n,sun),0.),2.);
  float rim=pow(max(0.,1.-abs(n.z)),3.);
  float haze=exp(-z*4.8);
  vec3 col=vec3(.012,.009,.045)+vec3(.12,.08,.21)*haze;
  col+=mix(tint,vec3(.86,.84,1.),.35)*(.44*light+.22*rim*light)*(.72+power);
  col+=tint*(.14+.31*power)*haze;
  col*=.13+.87*smoothstep(.07,.21,land.y);
  gl_FragColor=vec4(col,1.);
}`;

export function Moonscape({ state }: SceneProps) {
  const mesh = useRef<ShaderMesh>(null!);
  const { land } = React.use(terrain);
  const uniforms = useMemo(
    () => ({
      look: { value: new Vector2() },
      relief: { value: 1 },
      departure: { value: 0 },
      power: { value: 0 },
    }),
    [],
  );
  useFrame(({ size }) => {
    const m = mesh.current;
    m.visible = state.progress < 0.6;
    if (!m.visible) return;
    const u = m.material.uniforms;
    u.relief.value =
      0.68 + 0.25 * MathUtils.smoothstep(size.width / size.height, 0.5, 1.2);
    u.look.value.set(state.mouse.x, state.mouse.y);
    u.departure.value = MathUtils.smoothstep(state.progress, 0, 0.6);
    u.power.value = state.intensity;
  });
  return (
    <mesh ref={mesh} geometry={land} frustumCulled={false} renderOrder={-1}>
      <shaderMaterial
        transparent
        uniforms={uniforms}
        vertexShader={terrainVertex}
        fragmentShader={terrainFragment}
      />
    </mesh>
  );
}
