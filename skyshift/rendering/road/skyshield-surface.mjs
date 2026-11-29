// Track-space telemetry: one existing road material, no geometry or lights.
export function skyshieldLevel(value){
 return Number.isFinite(value)?Math.max(0,Math.min(100,value)):0;
}
// Ordered density threshold. Every column has exactly 4/8 active cells at
// 50%, with nested activation as charge increases. No per-frame randomness.
export function skyshieldCellRank(column,row){
 const mod8=n=>((n%8)+8)%8;
 return (mod8(row*5+column*3)+(mod8(column*3+row*2)+.5)/8)/8;
}
// Match the existing clean race HUD's physical m/s -> rounded km/h.
export function surfaceSpeedKmh(metersPerSecond){
 return Number.isFinite(metersPerSecond)?Math.min(9999,Math.max(0,Math.round(metersPerSecond*3.6))):0;
}
export const SURFACE_SPEED_SCALE_KMH=540;
export function surfaceSpeedLabelCoordinates(u,ds){
 // Text up points outward (positive u); the baseline faces inward.
 return [-(ds+1.5)/2.65,(u-.5)*1.85];
}
// Beauty alpha is otherwise opaque for the deck. Only the existing blur
// pass consumes this tag; never tag when that pass is disabled.
export const TELEMETRY_ALPHA_TAG=.125;
const declarations=`
#ifdef SKYSHIELD_REFINED
uniform vec3 uSkyshieldAccent;
uniform float uSkyshieldImpact;
float skyshieldCellRank(vec2 center){
 float column=floor(center.x+.001);
 float row=floor(center.y/.8660254+.5);
 return (mod(row*5.0+column*3.0,8.0)+(mod(column*3.0+row*2.0,8.0)+.5)/8.0)/8.0;
}
#endif
uniform float uSkyshieldArc,uSkyshieldLap,uSkyshieldVisible,uSkyshieldLeft,uSkyshieldRight;
#ifdef SKYSHIELD_SHARP
uniform float uSkyshieldBlurTag;
float skyshieldMask(vec2 track){
 float ds=mod(track.x-uSkyshieldArc+uSkyshieldLap*.5,uSkyshieldLap)-uSkyshieldLap*.5;
 float l=abs(track.y);
 return uSkyshieldVisible*step(4.27,l)*step(l,8.53)*step(-12.0,ds)*step(ds,22.0);
}
#endif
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
#ifdef SKYSHIELD_DUAL
uniform float uSurfaceSpeedKmh;
// Glyph strokes for the small km/h suffix, in the same track-space plane.
float surfaceStroke(vec2 p,vec2 a,vec2 b,float w,float aa){
 vec2 d=b-a;
 float t=clamp(dot(p-a,d)/dot(d,d),0.0,1.0);
 return 1.0-smoothstep(w-aa,w+aa,length(p-a-t*d));
}
float surfaceSpeedUnit(vec2 p,float aa){
 float v=0.0;
 // k
 v=max(v,surfaceStroke(p,vec2(-.86,-.18),vec2(-.86,.24),.029,aa));
 v=max(v,surfaceStroke(p,vec2(-.86,-.04),vec2(-.64,.15),.029,aa));
 v=max(v,surfaceStroke(p,vec2(-.76,.04),vec2(-.62,-.18),.029,aa));
 // m
 v=max(v,surfaceStroke(p,vec2(-.48,-.18),vec2(-.48,.13),.029,aa));
 v=max(v,surfaceStroke(p,vec2(-.48,.13),vec2(-.30,.13),.029,aa));
 v=max(v,surfaceStroke(p,vec2(-.30,.13),vec2(-.30,-.18),.029,aa));
 v=max(v,surfaceStroke(p,vec2(-.30,.13),vec2(-.12,.13),.029,aa));
 v=max(v,surfaceStroke(p,vec2(-.12,.13),vec2(-.12,-.18),.029,aa));
 // /
 v=max(v,surfaceStroke(p,vec2(.02,-.20),vec2(.24,.22),.029,aa));
 // h
 v=max(v,surfaceStroke(p,vec2(.39,-.18),vec2(.39,.24),.029,aa));
 v=max(v,surfaceStroke(p,vec2(.39,.13),vec2(.62,.13),.029,aa));
 return max(v,surfaceStroke(p,vec2(.62,.13),vec2(.62,-.18),.029,aa));
}
vec3 surfaceSpeedBand(float u,float ds,vec3 original,float window,float edge,vec2 footprint){
 vec3 accent=max(uSkyshieldAccent,vec3(0.0));
 accent/=max(.001,max(accent.r,max(accent.g,accent.b)));
 vec3 front=mix(vec3(.045,.65,.79),accent,.50);
 vec3 rear=mix(accent,vec3(.50,.07,.29),.25);
 float speed=uSurfaceSpeedKmh;
 float ratio=clamp(speed/${SURFACE_SPEED_SCALE_KMH.toFixed(1)},0.0,1.0);
 // Long, flat cross-track segments on both sides of the number. The
 // nearest segment lights first; no boost chevrons or collision targets.
 float ahead=step(4.5,ds);
 float behind=step(ds,-7.5);
 float distanceFromLabel=ahead>0.5?ds-4.5:-7.5-ds;
 float segment=distanceFromLabel/1.65;
 float idx=floor(max(0.0,segment));
 float count=ahead>0.5?10.0:3.0;
 float rank=(idx+.5)/count;
 float enabled=step(rank,ratio);
 float halfLength=.27;
 #ifdef SKYSHIELD_SHARP
 float segmentAA=clamp(footprint.x/1.65*.65,.018,.22);
 #else
 float segmentAA=clamp(fwidth(segment)*.65,.018,.22);
 #endif
 float bar=1.0-smoothstep(halfLength-segmentAA,halfLength+segmentAA,abs(fract(segment)-.5));
 #ifdef SKYSHIELD_SHARP
 float sideAA=clamp(footprint.y*.6,.012,.12);
 #else
 float sideAA=clamp(fwidth(u)*.6,.012,.12);
 #endif
 float taper=.32-.06*clamp(idx/count,0.0,1.0);
 bar*=1.0-smoothstep(taper-sideAA,taper+sideAA,abs(u-.5));
 bar*=max(ahead,behind)*(1.0-step(count,idx));
 vec3 bandColor=ahead>0.5?front:rear;
 vec3 inactive=vec3(.009,.015,.022);
 vec3 band=mix(inactive,bandColor*(.18+.10*ratio),enabled);
 vec3 result=mix(original,original*.82+band,bar*.92);
 // 90-degree orientation: baseline and km/h are nearest the craft,
 // rather than the camera. Digits run longitudinally along the road.
 vec2 q=vec2(-(ds+1.5)/2.65,(u-.5)*1.85);
 #ifdef SKYSHIELD_SHARP
 float aa=clamp(max(footprint.x/2.65,footprint.y*1.85)*.5,.014,.11);
 // No seven-segment or unit strokes outside the actual label.
 if(abs(q.x)>1.63+aa||abs(q.y)>.78+aa)return mix(original,result,window*edge);
 #else
 float aa=clamp(max(fwidth(q.x),fwidth(q.y))*.5,.014,.11);
 #endif
 float plate=skyshieldBox(q,vec2(1.63,.78),aa);
 float frame=max(0.0,plate-skyshieldBox(q,vec2(1.57,.73),aa));
 float digits=0.0;
 float places=speed>=1000.0?4.0:speed>=100.0?3.0:speed>=10.0?2.0:1.0;
 for(int i=0;i<4;i++){
  float n=float(i);
  if(n<places){
   float power=n<.5?1.0:n<1.5?10.0:n<2.5?100.0:1000.0;
   float x=(places*.5-.5-n)*.68;
   #ifdef SKYSHIELD_SHARP
   if(abs(q.x-x)<=.295+aa&&abs(q.y-.19)<=.435+aa)
   #endif
   digits=max(digits,skyshieldDigit(vec2(q.x-x,q.y-.19),mod(floor(speed/power),10.0),aa));
  }
 }
 #ifdef SKYSHIELD_SHARP
 float unit=0.0;
 if(abs(q.x)<=.90+aa&&abs((q.y+.49)*1.35)<=.28+aa)unit=surfaceSpeedUnit(vec2(q.x,(q.y+.49)*1.35),aa);
 #else
 float unit=surfaceSpeedUnit(vec2(q.x,(q.y+.49)*1.35),aa);
 #endif
 #ifdef SKYSHIELD_SHARP
 vec3 ink=vec3(.90);
 #else
 vec3 ink=mix(vec3(.74,.87,.96),front,.23);
 #endif
 vec3 display=original*.58+vec3(.009,.013,.020)+ink*(digits*.95+unit*.55)+rear*frame*.12;
 result=mix(result,display,plate);
 return mix(original,result,window*edge);
}
#endif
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
 vec2 footprint=vec2(0.0);
 #ifdef SKYSHIELD_SHARP
 // Derivatives must be evaluated before non-uniform control flow.
 footprint=vec2(fwidth(track.x),fwidth(track.y)/4.26);
 if(uSkyshieldVisible<.5||u<=0.0||u>=1.0||ds<=-12.0||ds>=22.0)return original;
 #endif
 float level=track.y<0.0?uSkyshieldLeft:uSkyshieldRight;
 // Soft longitudinal envelope follows interpolated track progress, not hull yaw/lateral motion.
 #ifdef SKYSHIELD_REFINED
 float window=smoothstep(-12.0,-8.0,ds)*(1.0-smoothstep(11.0,22.0,ds))*uSkyshieldVisible;
 #else
 float window= smoothstep(-24.0,-17.0,ds)*(1.0-smoothstep(42.0,65.0,ds))*uSkyshieldVisible;
 #endif
 float edge=smoothstep(0.0,.025,u)*(1.0-smoothstep(.975,1.0,u));
 #ifdef SKYSHIELD_DUAL
 if(track.y>0.0)return surfaceSpeedBand(u,ds,original,window,edge,footprint);
 #endif
 vec2 p=vec2(u*5.0+.5,ds/1.05);
 vec2 h=skyshieldHex(p);
 float dist=max(abs(h.x),dot(abs(h),vec2(.5,.8660254)));
 #ifdef SKYSHIELD_SHARP
 float aa=clamp(max(footprint.y*5.0,footprint.x/1.05)*.65,.015,.25);
 #else
 float aa=clamp(max(fwidth(p.x),fwidth(p.y))*.65,.015,.25);
 #endif
 float cell=1.0-smoothstep(.445-aa,.445+aa,dist);
 float core=1.0-smoothstep(.36-aa,.36+aa,dist);
 #ifdef SKYSHIELD_REFINED
 // Rank the hex CENTER, not the current pixel. This prevents half-lit
 // cells and keeps the pattern stable in the player-relative grid.
 vec2 center=p-h;
 float fill=step(skyshieldCellRank(center),level*.01);
 float fullCell=step(.95,center.x)*step(center.x,5.05);
 cell*=fullCell;
 // Dark glass core, brighter fine rim, and controlled palette response.
 float rim=max(0.0,cell-core*fullCell);
 vec3 accent=max(uSkyshieldAccent,vec3(0.0));
 accent/=max(.001,max(accent.r,max(accent.g,accent.b)));
 vec3 healthy=mix(vec3(.045,.65,.79),accent,.66);
 vec3 energy=level>30.0?healthy:level>15.0?vec3(.95,.39,.035):vec3(.95,.045,.055);
 energy=mix(energy,vec3(.92,.08,.065),uSkyshieldImpact*.34);
 // Reduce the active interior energy approximately 60-70% relative to 0.30.5.
 // Unlit cells retain a subtle, almost black outline.
 vec3 cells=mix(vec3(.007,.013,.019)*cell+vec3(.015,.026,.034)*rim,
  energy*(.19*cell+.10*rim+.055*core*fullCell),fill);
 float label=smoothstep(-4.4,-3.9,ds)*(1.0-smoothstep(-.1,.4,ds));
 float x=track.y<0.0?1.0-u:u;
 vec2 q=vec2((x-.5)*5.5,(ds+2.0)/2.2);
 #else
 float fill=smoothstep(u-.028,u+.028,level*.01);
 fill*=step(.001,level);
 vec3 energy=level>30.0?vec3(.025,.70,.84):level>15.0?vec3(.95,.39,.035):vec3(.95,.045,.055);
 vec3 cells=mix(vec3(.015,.035,.047),energy*(.47+core*.48),fill)*cell;
 float label=smoothstep(-13.0,-12.5,ds)*(1.0-smoothstep(-8.1,-7.6,ds));
 float x=track.y<0.0?1.0-u:u;
 vec2 q=vec2((x-.5)*4.0,(ds+10.3)/3.2);
 #endif
 #ifdef SKYSHIELD_SHARP
 float digitAA=clamp(max(footprint.y*5.5,footprint.x/2.2)*.45,.018,.12);
 if(label<=0.0||abs(q.x+.17)>2.12+digitAA||abs(q.y)>.62+digitAA)
  return mix(original,mix(original,original*.82+cells,cell*.86),window*edge);
 #else
 float digitAA=clamp(max(fwidth(q.x),fwidth(q.y))*.45,.018,.12);
 #endif
 float value=floor(level+.5),digits=0.0;
 if(value>=100.0)digits=max(digits,skyshieldDigit(q-vec2(-1.25,0.),1.0,digitAA));
 if(value>=10.0)digits=max(digits,skyshieldDigit(q-vec2(-.55,0.),mod(floor(value/10.0),10.0),digitAA));
 digits=max(digits,skyshieldDigit(q-vec2(.15,0.),mod(value,10.0),digitAA));
 vec2 pc=q-vec2(.94,0.);
 float percent;
 // Diagonal slash, plus two tiny circular dots.
 percent=max(skyshieldBox(vec2(pc.x*.707-pc.y*.707,pc.x*.707+pc.y*.707),vec2(.045,.38),digitAA),max(1.0-smoothstep(.09,.09+digitAA,length(pc-vec2(-.19,.25))),1.0-smoothstep(.09,.09+digitAA,length(pc-vec2(.19,-.25)))));
 float border=skyshieldBox(q,vec2(1.88,.62),digitAA)-skyshieldBox(q,vec2(1.82,.57),digitAA);
 #ifdef SKYSHIELD_REFINED
 // Compact shield glyph, to the left of the reserved three-digit readout.
 vec2 sg=(q-vec2(-1.88,0.))*1.65;
 float shape=max(max(abs(sg.x)-.27,sg.y-.30),-sg.y+abs(sg.x)*.75-.36);
 float glyph=1.0-smoothstep(.025,.025+digitAA,abs(shape));
 float plate=skyshieldBox(q+vec2(.17,0.),vec2(2.12,.62),digitAA)*label;
 // Fine rim rather than a full bright plate. Preserve the surrounding road.
 vec3 result=mix(original,original*.82+cells,cell*.86);
 #ifdef SKYSHIELD_SHARP
 vec3 labelColor=vec3(.009,.015,.021)+vec3(.90)*max(digits,percent)+energy*(glyph*.69+border*.095);
 #else
 vec3 labelColor=vec3(.009,.015,.021)+energy*(max(max(digits,percent),glyph)*.69+border*.095);
 #endif
 result=mix(result,original*.60+labelColor,plate);
 return mix(original,result,window*edge);
 #else
 vec3 labelColor=vec3(.015,.035,.047)+energy*(max(digits,percent)*1.25+border*.28);
 // Keep original PBR shading/reflections beneath the low-profile cell inlay.
 vec3 result=mix(original,original*.70+cells,cell*.86);
 result=mix(result,original*.40+labelColor,label);
 return mix(original,result,window*edge);
 #endif
}
`;
export function patchSkyshieldSurface(fragment,{refined=false,dual=false,sharp=false}={}){
 if(sharp&&!dual)throw Error("Sharp telemetry requires dual surface");
 if(dual&&!refined)throw Error("Dual telemetry requires refined surface");
 const common="#include <common>",opaque="#include <opaque_fragment>";
 if(!fragment.includes(common)||!fragment.includes(opaque)||!fragment.includes("vTrackCoord"))
  throw Error("Skyshield requires the shared premium road shader");
 return fragment.replace(common,common+"\n"+(refined?"#define SKYSHIELD_REFINED\n":"")+(dual?"#define SKYSHIELD_DUAL\n":"")+(sharp?"#define SKYSHIELD_SHARP\n":"")+declarations)
  .replace(opaque,"outgoingLight = skyshieldSurface(vTrackCoord, outgoingLight);\n"+opaque+
   (sharp?"\nif(uSkyshieldBlurTag>.5 && skyshieldMask(vTrackCoord)>.5) gl_FragColor.a = "+TELEMETRY_ALPHA_TAG.toFixed(3)+";":""));
}
export function installSkyshieldSurface(material,lap,{refined=false,dual=false,sharp=false}={}){
 if(sharp&&!dual)throw Error("Sharp telemetry requires dual surface");
 if(dual&&!refined)throw Error("Dual telemetry requires refined surface");
 if(!material||!Number.isFinite(lap)||lap<=0)throw Error("Invalid shared Skyshield road");
 const uniforms={uSkyshieldArc:{value:0},uSkyshieldLap:{value:lap},uSkyshieldVisible:{value:0},
  uSkyshieldLeft:{value:100},uSkyshieldRight:{value:100}};
 if(refined){
  uniforms.uSkyshieldAccent={value:[.045,.65,.79]};
  uniforms.uSkyshieldImpact={value:0};
 }
 if(dual)uniforms.uSurfaceSpeedKmh={value:0};
 if(sharp)uniforms.uSkyshieldBlurTag={value:0};
 let variant=sharp?"sharp":"legacy";
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey;
 let compiled=0,preview=null,previousLevel=null,speedPreview=null;
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  if(variant!=="off"){
   Object.assign(shader.uniforms,uniforms);
   shader.fragmentShader=patchSkyshieldSurface(shader.fragmentShader,{refined,dual,sharp:variant==="sharp"});
   compiled++;
  }
 };
 material.customProgramCacheKey=function(){return key.call(this)+(variant==="off"?"":variant==="sharp"?"|sharp-telemetry-03061":dual?"|dual-surface-0306":refined?"|integrated-skyshield-03051":"|integrated-skyshield-0305");};
 material.needsUpdate=true;
 return {
  update(s,left,right,visible,accent=null,dt=0,speed=0){
   if(dual)uniforms.uSurfaceSpeedKmh.value=surfaceSpeedKmh(speedPreview??speed);
   uniforms.uSkyshieldArc.value=Number.isFinite(s)?((s%lap)+lap)%lap:0;
   uniforms.uSkyshieldLeft.value=skyshieldLevel(preview??left);
   uniforms.uSkyshieldRight.value=skyshieldLevel(preview??right);
   uniforms.uSkyshieldVisible.value=visible?1:0;
   if(refined){
    const value=skyshieldLevel(Math.min(left,right));
    const impact=uniforms.uSkyshieldImpact;
    impact.value=Math.max(0,impact.value-Math.max(0,Number.isFinite(dt)?dt:0)*4.5);
    if(!visible){previousLevel=null;impact.value=0;}
    else{
     if(previousLevel!==null&&value<previousLevel&&preview===null)impact.value=1;
     previousLevel=value;
    }
    if(accent&&Number.isFinite(accent.r)&&Number.isFinite(accent.g)&&Number.isFinite(accent.b)){
     const rgb=uniforms.uSkyshieldAccent.value;
     rgb[0]=accent.r;rgb[1]=accent.g;rgb[2]=accent.b;
    }
   }
  },
  setPreview(value){preview=value==null?null:skyshieldLevel(value);},
  setSpeedPreview(value){speedPreview=value==null?null:value;},
  setBlurTag(enabled){if(sharp)uniforms.uSkyshieldBlurTag.value=enabled&&variant==="sharp"?1:0;},
  // Only called from the explicit QA fixed-pose benchmark.
  setBenchmarkVariant(next){if(!sharp||!["off","legacy","sharp"].includes(next))throw Error("Invalid telemetry benchmark variant");if(variant!==next){variant=next;material.needsUpdate=true;}},
  stats(){return {compiled,visible:!!uniforms.uSkyshieldVisible.value,arc:uniforms.uSkyshieldArc.value,lap,
   left:uniforms.uSkyshieldLeft.value,right:uniforms.uSkyshieldRight.value,
   ...(refined?{refined:true,windowMeters:34,accent:uniforms.uSkyshieldAccent.value.slice(),impact:uniforms.uSkyshieldImpact.value}:{}),
   ...(dual?{dual:true,rightMetric:"speed",speedKmh:uniforms.uSurfaceSpeedKmh.value,speedScaleKmh:SURFACE_SPEED_SCALE_KMH,labelBaseline:"inward"}:{}),
   ...(sharp?{sharp:true,variant,whiteShieldReadout:true,blurTag:uniforms.uSkyshieldBlurTag.value,localShaderBounds:true}:{})};}
 };
}
