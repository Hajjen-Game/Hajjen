// Studio transfer of the actual 0.30.5 Skyshield surface shader.
// The staggered lattice below is verbatim from rendering/road/skyshield-surface.mjs.
// Keep the road shader unchanged. Adapt its nested distance masks to luminous rims.
export const SKYSHIELD_HEX_GLSL=`
vec2 skyshieldHex(vec2 p){
 // Two staggered sublattices make a continuous hex grid.
 vec2 period=vec2(1.0,1.7320508);
 vec2 a=mod(p+period*.5,period)-period*.5;
 vec2 b=mod(p,period)-period*.5;
 return dot(a,a)<dot(b,b)?a:b;
}
`;
// Concept 6 only: lift local HDR energy, not the global bloom/gain.
// The existing .52 m core remains unchanged. Halo is a distinct broad,
// low-energy surface envelope. Parameters are shared with geometry/tests.
// Road shield: p=(u*5+.5,ds/1.05), u spans 4.26m; outer cell edge .445.
// Keep that silhouette and spacing, scale by 3 for the wall, never copy charge fill.
export const SHIELD_WALL_HEX=Object.freeze({scale:3,acrossPitch:4.26/5*3,alongPitch:1.05*3,edge:.445,hollow:true});
export const ARCH_GLOW=Object.freeze({haloWidth:3.20,sigma:.74,coreEnergy:2.20,hotEnergy:3.60,hotWhiteMix:.57,rimEnergy:.42,haloEnergy:.78});
// Wide-only chromatic finish; bounded LINEAR RGB energy, not extra light sources.
export const CHROMATIC_SATIN=Object.freeze({wallTint:.022,roofTint:.018,floorTint:.009,frontEnergy:.044,afterglowEnergy:.013,frontCore:5,frontFalloff:24,trailStart:-65,trailPeak:-12,sourcePulseGain:.12});
// Racing opt-in only: richer body color, unchanged wave and light sources.
export const RICH_CHROMATIC_0352=Object.freeze({
 version:"0.35.2",wallTint:.036,roofTint:.030,floorTint:.014,tunnelSaturation:1.40,
 roofSecondaryMix:.58,wallSecondaryMix:.12,localWashGain:1.10
});
export const CHROMATIC_SATIN_GLSL=`
vec3 chromaticSatinHue(vec3 color){
 vec3 c=max(color,vec3(0.0));
 return c/max(.001,max(c.r,max(c.g,c.b)));
}
float chromaticSatinPulse(float signedDistance,float waveEnabled){
 return waveEnabled*(1.0-smoothstep(${CHROMATIC_SATIN.frontCore.toFixed(1)},${CHROMATIC_SATIN.frontFalloff.toFixed(1)},abs(signedDistance)));
}
float chromaticSatinTrail(float signedDistance,float waveEnabled){
 return waveEnabled*smoothstep(${CHROMATIC_SATIN.trailStart.toFixed(1)},${CHROMATIC_SATIN.trailPeak.toFixed(1)},signedDistance)*(1.0-smoothstep(${CHROMATIC_SATIN.trailPeak.toFixed(1)},0.0,signedDistance));
}
`;
export const STUDIO_INLAY_GLSL=SKYSHIELD_HEX_GLSL+CHROMATIC_SATIN_GLSL+`
vec3 studioChroma(vec3 rgb,float gain){return max(vec3(0.0),mix(vec3(dot(rgb,vec3(.2126,.7152,.0722))),rgb,gain));}
vec3 studioEnergy(vec3 tint){
 vec3 e=max(tint,vec3(0.0));
 return vec3(.018)+.94*e/max(.001,max(e.r,max(e.g,e.b)));
}
// Pixel footprint coverage for a thin line. When the footprint becomes
// larger than the pattern, blend toward its bounded average energy.
float studioCoverage(float d,float w,float a){
 return clamp((min(d+a,w)-max(d-a,-w))/max(2.0*a,.00001),0.0,1.0);
}
// One resolved HDR stroke response, shared by hex rims and Wide seam accents.
vec3 studioHexStroke(float edge,float footprint,vec3 tint){
 float aa=clamp(footprint*.5,.0025,.50);
 float lod=smoothstep(.12,.70,footprint);
 float hot=mix(studioCoverage(edge,.013,aa),.052,lod);
 float rim=mix(studioCoverage(edge,.031,aa),.124,lod);
 float halo=mix(exp(-pow(edge/.090,2.0)),.22,lod);
 vec3 e=studioEnergy(tint);
 vec3 glass=vec3(.004,.006,.011)+e*(.012+.105*halo*uTwinHalo);
 return glass+uTwinCore*(e*(.47*rim+.48*hot)*2.65+mix(e,vec3(1.0),.48)*hot*1.35)+e*.29*halo*uTwinHalo;
}
vec3 studioHexInlay(vec2 p,vec3 tint){
 vec2 h=skyshieldHex(p);
 float dist=max(abs(h.x),dot(abs(h),vec2(.5,.8660254)));
 float footprint=max(fwidth(p.x),fwidth(p.y));
 float edge=max(0.0,.5-dist);
 return studioHexStroke(edge,footprint,tint);
}
// Separate shield-shaped cells, dark centers, same luminous contour response.
vec3 studioShieldWallHex(vec2 p,vec3 tint){
 vec2 h=skyshieldHex(p);
 float dist=max(abs(h.x),dot(abs(h),vec2(.5,.8660254)));
 float footprint=max(fwidth(p.x),fwidth(p.y));
 float edge=abs(dist-${SHIELD_WALL_HEX.edge.toFixed(3)});
 // Keep the gap between adjacent cells legible; the core/halo controls stay live.
 return studioHexStroke(edge,footprint,tint);
}
// x is distance from segment end in source metres; y is signed distance
// from the groove center in the same pitch units as the hex edge.
vec3 studioGuideInlay(vec2 p,vec3 tint){
 return studioHexStroke(abs(p.y),fwidth(p.y),tint)*smoothstep(0.0,.80,p.x);
}
// The same source-space core width and phase, on every side/crown facet.
// Preserve color in the rim, concentrate enough HDR luminance in the
// narrow hot center to drive existing bloom even for saturated magenta.
vec3 studioHexGlass(vec2 p,vec3 tint){
 vec2 h=skyshieldHex(p);float dist=max(abs(h.x),dot(abs(h),vec2(.5,.8660254)));
 float resolved=1.0-smoothstep(.12,.70,max(fwidth(p.x),fwidth(p.y)));
 float inner=1.0-smoothstep(.37,.49,dist);
 float glass=exp(-pow(abs(h.y+.16)/.23,2.0));
 return studioEnergy(tint)*(.008+.037*glass*inner)*resolved;
}
vec3 studioArchInlay(float s,vec3 tint,float hybrid){
 float aa=max(fwidth(s)*.5,.0025);
 float core=studioCoverage(s,.26,aa);
 float hot=studioCoverage(s,.12,aa);
 float rim=studioCoverage(s,.40,aa);
 float halfHalo=${(ARCH_GLOW.haloWidth/2).toFixed(2)};
 float halo=exp(-pow(abs(s)/${ARCH_GLOW.sigma.toFixed(2)},2.0))*studioCoverage(s,halfHalo,aa)*(1.0-smoothstep(halfHalo-.35,halfHalo,abs(s)));
 vec3 e=studioEnergy(tint);
 vec3 originalHot=mix(e,vec3(1.0),${ARCH_GLOW.hotWhiteMix.toFixed(2)})*${ARCH_GLOW.hotEnergy.toFixed(2)}*hot;
 vec3 hybridHot=mix(e,vec3(1.0),.46)*3.95*hot;
 return uTwinCore*(e*(${ARCH_GLOW.coreEnergy.toFixed(2)}*core+${ARCH_GLOW.rimEnergy.toFixed(2)}*rim)+mix(originalHot,hybridHot,hybrid))+e*${ARCH_GLOW.haloEnergy.toFixed(2)}*halo*uTwinHalo;
}
// Five separate forward-slanted strokes, same coverage-based HDR inlay
// treatment as hex. Use continuous phase derivatives before fract.
vec3 studioSlashInlay(vec2 p,vec3 tint){
 float q=5.0*(p.x-.10)/.80-.65*(p.y-.5);
 float aa=clamp(fwidth(q)*.5,.0025,.50);
 float d=fract(q)-.5;
 float region=smoothstep(0.0,.12,q)*(1.0-smoothstep(4.88,5.0,q));
 float ends=smoothstep(.12,.22,p.y)*(1.0-smoothstep(.78,.88,p.y));
 float lod=smoothstep(.25,1.0,fwidth(q));
 float hot=mix(studioCoverage(d,.035,aa),.07,lod);
 float rim=mix(studioCoverage(d,.085,aa),.17,lod);
 float halo=mix(exp(-pow(d/.16,2.0)),.28,lod);
 vec3 e=studioEnergy(tint);
 return vec3(.004,.006,.011)+region*ends*(uTwinCore*(e*rim*.85+mix(e,vec3(1.0),.24)*hot*1.65)+uTwinHalo*e*halo*.24);
}
vec3 studioLinearInlay(vec2 p,vec3 tint,float strength){
 // Separate axis derivatives: a foreshortened segment should not
 // make the whole thin transverse light blurry.
 vec2 q=abs(p-.5);
 vec2 aa=clamp(fwidth(p)*.5,vec2(.0025),vec2(1.0));
 vec2 cell=vec2(studioCoverage(q.x,.46,aa.x),studioCoverage(q.y,.46,aa.y));
 vec2 core=vec2(studioCoverage(q.x,.32,aa.x),studioCoverage(q.y,.40,aa.y));
 float halo=exp(-pow(q.y/.37,2.0))*cell.x;
 vec3 e=studioEnergy(tint);
 return vec3(.004,.007,.012)+uTwinCore*(e*.52*cell.x*cell.y*strength+mix(e,vec3(1.0),.28)*core.x*core.y*strength*.85)+e*.24*halo*strength*uTwinHalo;
}
`;
// CPU reference for the same two staggered lattices (test periodicity and bounds).
export function hexDistance(x,y){
 const mod=(a,b)=>((a%b)+b)%b,py=1.7320508;
 const a=[mod(x+.5,1)-.5,mod(y+py*.5,py)-py*.5],b=[mod(x,1)-.5,mod(y,py)-py*.5];
 const h=a[0]**2+a[1]**2<b[0]**2+b[1]**2?a:b;
 return Math.max(Math.abs(h[0]),Math.abs(h[0])*.5+Math.abs(h[1])*.8660254);
}

 // Reference for the resolved source center (linear HDR, before grade/bloom).
 export function resolvedArchCenter(tint,gain=1,hybrid=false){
  const max=Math.max(.001,...tint);
  const white=hybrid?.46:ARCH_GLOW.hotWhiteMix,hot=hybrid?3.95:ARCH_GLOW.hotEnergy;
  return tint.map(v=>{const e=.018+.94*Math.max(v,0)/max;return gain*(e*(ARCH_GLOW.coreEnergy+ARCH_GLOW.rimEnergy+ARCH_GLOW.haloEnergy)+(e*(1-white)+white)*hot);});
 }
