import type { ShaderMaterial } from "three";
import type { SceneProps } from "./types";
import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  Color,
  DataTexture,
  LinearFilter,
  MathUtils,
  RedFormat,
  RepeatWrapping,
  Vector2,
} from "three";
import { vertex } from "./gravity";

import { spectra, skillColors } from "./palette";
// Use a small repeating noise table. All the cloud structure comes from
// sampling across several scales, with a second flow bending the first.
function noiseMap() {
  const bytes = Uint8Array.from(
    { length: 256 * 256 },
    () => Math.random() * 256,
  );
  const texture = new DataTexture(bytes, 256, 256, RedFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
const sky = `
varying vec2 st;
uniform sampler2D noiseMap;
uniform vec2 size,mouse;
uniform vec3 tint,curtain;
uniform float longitude,signal;
uniform float t,home,phase;

float clouds(vec2 p) {
  mat2 turn=mat2(1.64,1.23,-1.23,1.64);
  float n=0., a=.48;
  for(int i=0;i<6;i++){
    n+=a*texture2D(noiseMap,p/256.).r;
    p=turn*p+7.2;
    a*=.54;
  }
  return n;
}
void main(){
  vec2 pos=st*size;
  vec2 p=(pos-size*.5)/max(size.x,size.y)+mouse*.017;
  float a=phase*.72+.4;
  p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
  vec2 q=p*vec2(3.,5.)+vec2(4.,t*.014);
  float billow=clouds(q);
  float filaments=clouds(q*2.1+vec2(billow*3.,billow*4.-t*.044));
  float band=abs(p.y+.22*sin(p.x*5.+phase)+.31*(billow-.5));
  float cloud=pow(max(0.,filaments-.24),2.)*exp(-band*6.);
  vec3 dust=mix(vec3(.06,.45,.98),tint,smoothstep(-.36,.22,p.x));
  vec3 col=dust*cloud*(1.12+.72*home);
  col+=tint*exp(-band*12.)*.045;
  // Fold a curtain of vertical rays above Earth's limb. Follow globe rotation.
  if(phase>2.55){
    float x=st.x-.5;
    float edge=.39-.5*x*x*size.x*size.x/(size.y*max(size.x*.76,size.y*.43));
    float fade=smoothstep(2.55,3.,phase)*smoothstep(.0,.19,abs(x));
    vec3 air=vec3(0.);
    for(int i=0;i<3;i++){
      float layer=float(i);
      float u=x*8.+sin(longitude+layer)*2.+t*.095+layer*4.;
      float wave=.052*sin(u*1.8)+.025*sin(3.6*u+t*.18);
      float y=st.y-edge-.11-layer*.052-wave;
      float ray=u+sin(u*2.+y*1.3)*.27+y*.36;
      float fibers=texture2D(noiseMap,vec2(ray*.44,.27)).r;
      float folds=.42+.37*sin(ray*9.)+.25*fibers;
      float shape=smoothstep(-.052,.014,y)*exp(-max(0.,y)*10.);
      vec3 c=mix(curtain,vec3(.48,.17,.99),smoothstep(.02,.18,y));
      air+=c*shape*(.19+.47*folds)*(.63+.37*fibers);
    }
    col+=air*fade*(.52+.45*signal);
  }
  gl_FragColor=vec4(col+vec3(.013,.009,.041),1.);
}`;

export function Aurora({ state }: SceneProps) {
  const material = useRef<ShaderMaterial>(null!);
  const uniforms = useMemo(
    () => ({
      noiseMap: { value: noiseMap() },
      size: { value: new Vector2() },
      mouse: { value: new Vector2() },
      tint: { value: new Color("#be79ff") },
      curtain: { value: new Color("#52ffde") },
      longitude: { value: 0 },
      signal: { value: 0 },
      t: { value: 0 },
      home: { value: 1 },
      phase: { value: 0 },
    }),
    [],
  );
  const target = useMemo(() => new Color(), []);
  useFrame(({ size: { width, height } }, delta) => {
    const u = material.current.uniforms;
    const { progress, mouse, paused } = state;
    const page = Math.round(progress);
    target.set(
      ["#de81ff", spectra[state.project], skillColors[state.skill], "#55dcff"][
        page
      ],
    );
    u.tint.value.lerp(target, paused ? 1 : 1 - Math.exp(-delta * 4));
    u.size.value.set(width, height);
    u.mouse.value.set(mouse.x, mouse.y);
    u.phase.value = progress;
    u.home.value = 1 - MathUtils.smoothstep(progress, 0, 1);
    u.t.value = state.time;
    if (progress > 2.55) {
      const speed = paused ? 1 : 1 - Math.exp(-delta * 6);
      const colors = ["#cb93ff", "#59caff", "#ffaf70"];
      u.curtain.value.lerp(
        target.set(colors[state.channel] ?? "#52ffde"),
        speed,
      );
      u.longitude.value = state.longitude;
      u.signal.value +=
        ((state.channel === -1 ? state.intensity : 1) - u.signal.value) * speed;
    }
  });
  return (
    <mesh frustumCulled={false} renderOrder={-20}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={vertex}
        fragmentShader={sky}
        transparent
        depthWrite={false}
        depthTest={false}
        blending={AdditiveBlending}
      />
    </mesh>
  );
}
