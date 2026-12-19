// The plane uses screen coordinates so its horizon and the HTML share a focal point.
export const vertex = `
varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
export const fragment = `
varying vec2 st;
uniform vec2 size,center;
uniform float radius,time,tilt,strength,side,detail;
float hash(vec2 v){
 vec3 p=fract(v.xyx*vec3(.1031,.103,.0973));
 p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float noise(vec2 v){
 vec2 i=floor(v),f=fract(v);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float gas(vec2 v){
 return .45*noise(v)+.28*noise(v*2.13)+.18*noise(v*5.41)+.09*noise(v*12.2);
}
float glow(float x,float width){return width/(abs(x)+width);}
void main(){
 vec2 p=(st*size-center)/radius;
 p=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*p;
 float r=length(p),x=abs(p.x);

 float y=p.y+.11*exp(-.18*x*x);
 float reach=exp(-.35*x);
 float h=abs(y)/(.68+x*.26);
 float arc=length(vec2(p.x,(p.y+.05)*(p.y>0.?1.:1.18)));
 float edge=arc-1.;
 float cloud=gas(vec2(p.x*.85-time*.25,y*4.+sin(p.x*.8+time*.1)));
 // Skip four noise octaves wherever the exponential falloff is below 0.00005.
 float lens=0.,disk=0.;
 if(abs(edge-.095)<2.){
   float angle=atan(p.y,p.x);
   lens=gas(vec2(angle*3.-time*.5,edge*42.+sin(angle*5.+time*.4)*.65));
 }
 if(h<1.) disk=gas(vec2(p.x*1.7-time*sign(y+.001),h*95.+sin(p.x+time)*.8));
 float light=0.;
 float fade=smoothstep(.93,1.01,arc);
 float wrap=(.38+smoothstep(-.8,.6,p.y)*.75);
 light+=wrap*(1.16*glow(edge,.023)+.43*glow(edge-.09,.086))*fade;
 light+=wrap*pow(lens,2.)*exp(-abs(edge-.095)*5.)*2.55*fade;
 light+=.7*glow(edge-.066,.004)*fade;
 light+=.19*glow(edge+.049,.007);
 light+=.33*glow(edge-.194,.008)*fade;
 light+=pow(cloud,2.)*exp(-abs(edge)*.96)*fade*.9;
 float strands=pow(disk,2.)*4.1;
 light+=reach*(strands*exp(-h*10.)+1.65*glow(h,.017)+.54*glow(h-.055,.009));
 light+=reach*exp(-h*2.)*cloud*.55;
 light+=.16*exp(-abs(y)*1.8)*reach;
 light*=1.+strength*.48;
 light*=mix(.11+.89*smoothstep(.49,.69,st.x),1.,1.-side);
 light*=mix(.48+.52*exp(-h*44.),1.,fade);
 light*=1.-.28*wrap*fade*exp(-abs(edge-.07)*7.);
 vec3 plasma=mix(vec3(.12,.42,1.),vec3(.57,.16,.98),smoothstep(-3.,1.,p.x));
 plasma=mix(plasma,vec3(1.,.32,.14),smoothstep(.6,3.,p.x+strength*1.6));
 vec3 col=plasma*light;
 col+=vec3(.44,.43,.36)*light*light;
 col+=vec3(.19,.36,.48)*pow(max(0.,light-.5),2.);
 col*=vec3(1.+.13*sin(p.x),1.,1.);
 float alpha=max((1.-fade)*.99,min(1.,light*.43));
 gl_FragColor=vec4(col+vec3(.007,.004,.025)*alpha,alpha)*(1.-detail);
}`;
export const dustVertex = `
uniform vec2 size,center,cursor;
uniform float radius,time,tilt,strength,scrollPhase,dpr,detail;
uniform vec3 sources[5];
varying float intensity;
void main(){
 vec3 seed=position;
 float t=fract(seed.x-time*(.038+seed.z*.056)-scrollPhase);
 float a=seed.y*6.283+2.8*log(t+.12);
 float dist=radius*(.75+t*t*5.8);
 vec2 local=vec2(cos(a),sin(a)*(.17+seed.z*seed.z*.9))*dist;
 vec2 pt=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*local;
 vec2 diff=pt+center-cursor;
 pt+=diff*exp(-dot(diff,diff)/18000.)*.6;
 intensity=smoothstep(.75,1.15,length(pt)/radius)*smoothstep(0.,.23,t)*(1.-smoothstep(.8,1.,t))*(.36+seed.x*.8);
 // As a row falls inward, peel motes off its path into the disk.
 if(seed.z<.26){
   vec3 source=sources[int(seed.x*4.9999)];
   float trail=fract(seed.y+time*.6);
   vec2 delta=source.xy-center;
   vec2 tangent=vec2(-delta.y,delta.x);
   pt=delta*(1.-trail)+tangent*sin(trail*3.14159)*(.1+seed.z*1.8);
   pt+=vec2(sin(seed.y*720.),cos(seed.x*190.))*radius*(.08+.25*trail);
   intensity=source.z*(1.-trail)*smoothstep(.78,1.,length(pt)/radius);
 }
 gl_Position=vec4((pt+center)/size*2.-1.,0.,1.);
 intensity*=1.-detail;
 gl_PointSize=dpr*(1.4+3.8*pow(seed.x,8.)+strength*2.);
}`;
export const dustFragment = `
varying float intensity;
void main(){
 float f=length(gl_PointCoord-.5);
 gl_FragColor=vec4(.78,.69,1.,intensity*(1.-smoothstep(.03,.5,f)));
}`;
