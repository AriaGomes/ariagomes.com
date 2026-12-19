import type { SceneProps, ShaderMesh } from "./types";
import React, { useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { TextureLoader, Vector2, MathUtils } from "three";
import { vertex } from "./gravity";

// Sample an equirectangular land mask on an orthographic sphere. Project
// route endpoints with the inverse transform so they stay fixed to the land.
const fragment = `
varying vec2 st;
uniform vec2 size;
uniform float time,turn,fade,signal,selected,power;
uniform sampler2D land;
const float PI=3.14159265;
const float tilt=.28;
float hash(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
vec3 city(float lon,float lat){
 float a=radians(lon)-turn,b=radians(lat);
 float y=sin(b),z=cos(a)*cos(b);
 return vec3(sin(a)*cos(b),y*cos(tilt)+z*sin(tilt),z*cos(tilt)-y*sin(tilt));
}
vec3 route(vec2 p,vec3 a,vec3 b,float lift,float id,float radius){
 float vis=smoothstep(-.03,.18,min(a.z,b.z));
 if(vis<.01)return vec3(0.);
 float phase=fract(time*.21+id*.41);
 float dx=b.x-a.x;
 if(abs(dx)<.001)return vec3(0.);
 float x=clamp((p.x-a.x)/dx,0.,1.);
 vec2 curve=mix(a.xy,b.xy,x);
 curve.y+=lift*4.*x*(1.-x);
 float dist=length(p-curve)*radius;
 float node=min(length(p-a.xy),length(p-b.xy))*radius;
 float boost=max(power,signal*(1.-smoothstep(.1,.4,abs(mod(id,3.)-selected))));
 float tail=exp(-abs(x-phase)*17.);
 float glow=exp(-dist*.79)*(.55+tail+boost)+exp(-dist*.22)*tail*.42;
 glow+=exp(-node*.15)*.65+exp(-node*.75)*3.;
 glow+=exp(-abs(node-5.-8.*phase)*.9)*(1.-phase)*.63;
 return mix(vec3(.48,.65,1.),vec3(.34,1.,.96),boost)*vis*glow*(1.+boost);
}
void main(){
 float radius=max(size.x*.76,size.y*.43);
 vec2 p=(st*size-vec2(.5*size.x,.39*size.y-radius))/radius;
 float r=length(p);
 float edge=(r-1.)*radius;
 float sun=exp(-abs(p.x)*6.);
 vec3 color=vec3(0.);
 float alpha=0.;
 if(r<1.){
  vec3 n=vec3(p,sqrt(1.-r*r));
  float y=n.y*cos(tilt)-n.z*sin(tilt);
  float z=n.z*cos(tilt)+n.y*sin(tilt);
  vec2 uv=vec2(fract(.5+(atan(n.x,z)+turn)/(2.*PI)),.5+asin(y)/PI);
  float coast=texture2D(land,uv).r;
  float horizon=pow(r,8.);
  vec2 grid=vec2(680.,340.);
  vec2 cell=floor(uv*grid);
  float light=hash(cell);
  float dotMask=1.-smoothstep(.11,.31,length(fract(uv*grid)-.5));
  float flicker=.84+.16*sin(time*2.+light*61.);
  vec3 night=vec3(.009,.01,.046)+vec3(.018,.036,.11)*horizon;
  vec3 terrain=vec3(.078,.065,.21)+vec3(.36,.5,.9)*dotMask*(.33+light*.65);
  terrain+=vec3(.7,.84,1.)*pow(light,16.)*flicker*dotMask;
  color=night+terrain*coast;
  vec2 lines=abs(fract(uv*vec2(36.,18.)+.5)-.5);
  color+=vec3(.04,.05,.12)*(1.-smoothstep(.001,.014,min(lines.x,lines.y)));
  alpha=1.;
 }
 vec3 air=mix(vec3(.32,.12,1.),vec3(.06,.65,1.),sun+signal*.15);
 color+=air*(.5*exp(-abs(edge)/23.)+.3*exp(-abs(edge)/76.))*(.6+sun+power*.65);
 color+=vec3(.55,.72,1.)*exp(-abs(edge)/4.)*(.74+sun);
 color+=vec3(.72,.88,1.)*exp(-abs(edge)/1.3);
 color+=vec3(.65,.8,1.)*exp(-length(vec2(p.x*radius*.32,edge))/27.)*(.98+.12*sin(time));
 vec3 west=city(-122.,38.),central=city(-87.,42.),east=city(-74.,41.);
 vec3 paris=city(2.,49.),london=city(-.1,51.5),madrid=city(-3.7,40.);
 color+=route(p,west,east,.13,0.,radius);
 color+=route(p,central,london,.206,1.,radius);
 color+=route(p,east,madrid,.115,2.,radius);
 color+=route(p,paris,city(30.,50.),.10,3.,radius);
 color+=route(p,west,city(-99.,19.),.06,4.,radius);
 color+=route(p,madrid,city(31.,30.),.18,5.,radius);
 color+=route(p,city(77.,29.),city(139.,36.),.2,0.,radius);
 color+=route(p,city(116.,40.),city(151.,-33.),.24,1.,radius);
 color+=route(p,city(28.,41.),city(77.,29.),.13,2.,radius);
 float shade=1.-.79*(1.-smoothstep(.01,.22,st.y));
 gl_FragColor=vec4(color*shade,alpha)*fade;
}`;
export function Earth({ state }: SceneProps) {
  const mesh = useRef<ShaderMesh>(null!);
  const land = useLoader(TextureLoader, "/land.png");
  const uniforms = useMemo(
    () => ({
      land: { value: land },
      size: { value: new Vector2() },
      turn: { value: 0 },
      time: { value: 0 },
      fade: { value: 0 },
      signal: { value: 0 },
      power: { value: 0 },
      selected: { value: 0 },
    }),
    [land],
  );
  useFrame(({ size }, dt) => {
    const globe = mesh.current;
    const fade = MathUtils.smoothstep(state.progress, 2.57, 3);
    globe.visible = fade > 0;
    if (!globe.visible) return;
    const u = globe.material.uniforms;
    u.size.value.set(size.width, size.height);
    u.fade.value = fade;
    u.time.value = state.time;
    u.power.value = state.intensity;
    u.turn.value =
      -0.74 +
      state.longitude +
      0.1 * Math.sin(state.time * 0.19) -
      0.09 * state.mouse.x;
    u.signal.value = state.paused
      ? state.channel === -1
        ? 0
        : 1
      : MathUtils.damp(u.signal.value, state.channel === -1 ? 0 : 1, 8, dt);
    if (state.channel !== -1) u.selected.value = state.channel;
  });
  return (
    <mesh ref={mesh} frustumCulled={false} renderOrder={4}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        premultipliedAlpha
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}
