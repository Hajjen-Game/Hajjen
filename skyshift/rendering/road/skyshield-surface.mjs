// Track-space telemetry: one existing road material, no geometry or lights.
export function skyshieldLevel(value){
 return Number.isFinite(value)?Math.max(0,Math.min(100,value)):0;
}
const declarations=`
uniform float uSkyshieldArc,uSkyshieldLap,uSkyshieldVisible,uSkyshieldLeft,uSkyshieldRight;
float skyshieldBox(vec2 p,vec2 size,float aa){
 vec2 d=abs(p)-size;
 return 1.0-smoothstep(-aa,aa,max(d.x,d.y));
}
float skyshieldDigit(vec2 p,float digit,float aa){
 // Seven-segment numeric display, bit order a,b,c,d,e,f,g.
 float m=digit<.5?63.0:digit<1.5?6.0:digit<2.5?91.0:digit<3.5?79.0:digit<4.5?102.0:digit<5.5?109.0:digit<6.5?125.0:digit<7.5?7.0:digit<8.5?127.0:111.0;
 float v=0.0;
 v=max(v,mod(floor(m/1.0),2.0)*skyshieldBox(p-vec2(0.,.39),vec2(.24,.045),aa));
 v=max(v,mod(floor(m/2.0),2.0)*skyshieldBox(p-vec2(.25,.20),vec2(.045,.15),aa));
 v=max(v,mod(floor(m/4.0),2.0)*skyshieldBox(p-vec2(.25,-.20),vec2(.045,.15),aa));
 v=max(v,mod(floor(m/8.0),2.0)*skyshieldBox(p-vec2(0.,-.39),vec2(.24,.045),aa));
 v=max(v,mod(floor(m/16.0),2.0)*skyshieldBox(p-vec2(-.25,-.20),vec2(.045,.15),aa));
 v=max(v,mod(floor(m/32.0),2.0)*skyshieldBox(p-vec2(-.25,.20),vec2(.045,.15),aa));
 return max(v,mod(floor(m/64.0),2.0)*skyshieldBox(p,vec2(.24,.045),aa));
}
vec2 skyshieldHex(vec2 p){
 // Two staggered sublattices make a continuous hex grid.
 vec2 period=vec2(1.0,1.7320508);
 vec2 a=mod(p+period*.5,period)-period*.5;
 vec2 b=mod(p,period)-period*.5;
 return dot(a,a)<dot(b,b)?a:b;
}
vec3 skyshieldSurface(vec2 track,vec3 original){
 float lateral=abs(track.y);
 float ds=mod(track.x-uSkyshieldArc+uSkyshieldLap*.5,uSkyshieldLap)-uSkyshieldLap*.5;
 float u=(lateral-4.27)/4.26;
 float level=track.y<0.0?uSkyshieldLeft:uSkyshieldRight;
 // Soft longitudinal envelope follows interpolated track progress, not hull yaw/lateral motion.
 float window= smoothstep(-24.0,-17.0,ds)*(1.0-smoothstep(42.0,65.0,ds))*uSkyshieldVisible;
 float edge=smoothstep(0.0,.025,u)*(1.0-smoothstep(.975,1.0,u));
 vec2 p=vec2(u*5.0+.5,ds/1.05);
 vec2 h=skyshieldHex(p);
 float dist=max(abs(h.x),dot(abs(h),vec2(.5,.8660254)));
 float aa=clamp(max(fwidth(p.x),fwidth(p.y))*.65,.015,.25);
 float cell=1.0-smoothstep(.445-aa,.445+aa,dist);
 float core=1.0-smoothstep(.36-aa,.36+aa,dist);
 float fill=smoothstep(u-.028,u+.028,level*.01);
 fill*=step(.001,level);
 vec3 energy=level>30.0?vec3(.025,.70,.84):level>15.0?vec3(.95,.39,.035):vec3(.95,.045,.055);
 vec3 cells=mix(vec3(.015,.035,.047),energy*(.47+core*.48),fill)*cell;
 float label=smoothstep(-13.0,-12.5,ds)*(1.0-smoothstep(-8.1,-7.6,ds));
 float x=track.y<0.0?1.0-u:u;
 vec2 q=vec2((x-.5)*4.0,(ds+10.3)/3.2);
 float value=floor(level+.5),digits=0.0;
 float digitAA=clamp(max(fwidth(q.x),fwidth(q.y))*.45,.018,.12);
 if(value>=100.0)digits=max(digits,skyshieldDigit(q-vec2(-1.25,0.),1.0,digitAA));
 if(value>=10.0)digits=max(digits,skyshieldDigit(q-vec2(-.55,0.),mod(floor(value/10.0),10.0),digitAA));
 digits=max(digits,skyshieldDigit(q-vec2(.15,0.),mod(value,10.0),digitAA));
 vec2 pc=q-vec2(.94,0.);
 float percent=max(skyshieldBox(pc,vec2(.042,.32),digitAA),0.0);
 // Diagonal slash, plus two tiny circular dots.
 percent=max(skyshieldBox(vec2(pc.x*.707-pc.y*.707,pc.x*.707+pc.y*.707),vec2(.045,.38),digitAA),max(1.0-smoothstep(.09,.09+digitAA,length(pc-vec2(-.19,.25))),1.0-smoothstep(.09,.09+digitAA,length(pc-vec2(.19,-.25)))));
 float border=skyshieldBox(q,vec2(1.88,.62),digitAA)-skyshieldBox(q,vec2(1.82,.57),digitAA);
 vec3 labelColor=vec3(.015,.035,.047)+energy*(max(digits,percent)*1.25+border*.28);
 // Keep original PBR shading/reflections beneath the low-profile cell inlay.
 vec3 result=mix(original,original*.70+cells,cell*.86);
 result=mix(result,original*.40+labelColor,label);
 return mix(original,result,window*edge);
}
`;
export function patchSkyshieldSurface(fragment){
 const common="#include <common>",opaque="#include <opaque_fragment>";
 if(!fragment.includes(common)||!fragment.includes(opaque)||!fragment.includes("vTrackCoord"))
  throw Error("Skyshield requires the shared premium road shader");
 return fragment.replace(common,common+"\n"+declarations)
  .replace(opaque,"outgoingLight = skyshieldSurface(vTrackCoord, outgoingLight);\n"+opaque);
}
export function installSkyshieldSurface(material,lap){
 if(!material||!Number.isFinite(lap)||lap<=0)throw Error("Invalid shared Skyshield road");
 const uniforms={uSkyshieldArc:{value:0},uSkyshieldLap:{value:lap},uSkyshieldVisible:{value:0},
  uSkyshieldLeft:{value:100},uSkyshieldRight:{value:100}};
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey;
 let compiled=0,preview=null;
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  Object.assign(shader.uniforms,uniforms);
  shader.fragmentShader=patchSkyshieldSurface(shader.fragmentShader);
  compiled++;
 };
 material.customProgramCacheKey=function(){return key.call(this)+"|integrated-skyshield-0305";};
 material.needsUpdate=true;
 return {
  update(s,left,right,visible){
   uniforms.uSkyshieldArc.value=Number.isFinite(s)?((s%lap)+lap)%lap:0;
   uniforms.uSkyshieldLeft.value=skyshieldLevel(preview??left);
   uniforms.uSkyshieldRight.value=skyshieldLevel(preview??right);
   uniforms.uSkyshieldVisible.value=visible?1:0;
  },
  setPreview(value){preview=value==null?null:skyshieldLevel(value);},
  stats(){return {compiled,visible:!!uniforms.uSkyshieldVisible.value,arc:uniforms.uSkyshieldArc.value,lap,
   left:uniforms.uSkyshieldLeft.value,right:uniforms.uSkyshieldRight.value};}
 };
}
