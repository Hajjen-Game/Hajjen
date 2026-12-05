// 0.32.0 / 0.33.0 presentation adapter: one physical front and same materials.
// Installed after the final Wide shader composition, before race rendering.
import {CINEMATIC_WAVE_0320 as P,cinematicWaveTrailMeters} from "../core/zone-wave.mjs";
const COMMON="#include <common>",COLOR="#include <color_fragment>",OUT="#include <opaque_fragment>",PHYSICAL="#include <lights_physical_fragment>";
// A single localized cross-section in real global track metres. No temporal
// oscillator, displacement, screen-space distortion or second front.
export const MATERIAL_WAVE_0330=Object.freeze({
 version:"0.33.0",crestCore:2.5,crestFalloff:11,shoulderFalloff:25,
 troughCenter:18,troughWidth:13,wakeCenter:-19,wakeWidth:23,
 surfaceWhite:.19,surfaceShoulder:.045,troughDarkening:.14,wakeTint:.055,
 roughnessDrop:.24,sourceWhiteMix:.58,sourceGain:.20
});
const P33=MATERIAL_WAVE_0330;
export const COMFORT_WAVE_0357=Object.freeze({
 version:"0.35.7",whiteScale:.18,whiteWidthScale:1.5,crestCore:1.2,crestFalloff:6,
 surfaceWhite:.07,surfaceShoulder:.032,wakeTint:.072,
 troughDarkening:.08,roughnessDrop:.06,sourceWhiteMix:.18,sourceGain:.08
});
const P57=COMFORT_WAVE_0357;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export function materialWaveEnvelope0330(d,active=1){
 const a=active?1:0;
 return {crest:a*(1-smooth(P33.crestCore,P33.crestFalloff,Math.abs(d))),
  shoulder:a*(1-smooth(P33.crestFalloff,P33.shoulderFalloff,Math.abs(d))),
  trough:a*(1-smooth(0,P33.troughWidth,Math.abs(d-P33.troughCenter))),
  wake:a*(1-smooth(0,P33.wakeWidth,Math.abs(d-P33.wakeCenter)))};
}
const g=k=>P33[k].toFixed(3);
const PROPAGATION_GLSL=`
uniform float uCW0330Propagation;
vec4 cw33Envelope(float d,float waveEnabled){
 if(uCW0330Propagation<.5||waveEnabled<.5||d< -42.0||d>31.0)return vec4(0.0);
 return uCW0330Propagation*clamp(waveEnabled,0.0,1.0)*vec4(
  1.0-smoothstep(${g("crestCore")},${g("crestFalloff")},abs(d)),
  1.0-smoothstep(${g("crestFalloff")},${g("shoulderFalloff")},abs(d)),
  1.0-smoothstep(0.0,${g("troughWidth")},abs(d-${g("troughCenter")})),
  1.0-smoothstep(0.0,${g("wakeWidth")},abs(d-(${g("wakeCenter")}))));
}
float cw33Distance(float s,float front,float lap){
 return mod(s-front+.5*lap,lap)-.5*lap;
}
vec3 cw33Hue(vec3 c){return c/max(.001,max(c.r,max(c.g,c.b)));}
`;
// Explicit material ownership, not a generic white overlay on every object.
// Use the exact source's existing front and global arc. The road/rail
// crest uses unperturbed arc for alignment across the whole cross-section.
export function patchMaterialWave0330(fragment,name="",comfort=false){
 let kind=null,dist,active,tint,mask="1.0";
 const has=(...tokens)=>tokens.every(t=>fragment.includes(t));
 if(name==="Studio 1.3 / Broad satin panels"&&has("vTwinArc","uTwinFront","uTwinActive","uTwinPrimaryTo")){
  kind="wall";dist="cw33Distance(vTwinArc,uTwinFront,uTwinLap)";active="uTwinActive";tint="uTwinPrimaryTo";
 }else if(name==="Zone Ribbon · integrated PBR racing deck"&&has("vTrackCoord","uZoneFront1","uZoneActiveCount","uZone1Accent")){
  kind="road";dist="cw33Distance(vTrackCoord.x,uZoneFront1,uCircuitLength)";active="step(.5,uZoneActiveCount)";tint="uZone1Accent";
 }else if(name==="Tunnel / CLOSED_SHELL"&&has("vRebirthTrack","uRebirthActive","vaultSignedWave0285","vNeonLocalSection","uRebirthNext")){
  kind="shoulder";dist="vaultSignedWave0285(vRebirthTrack,uRebirthFront)";active="uRebirthActive";tint="uRebirthNext";
  mask="(1.0-smoothstep(.7,3.0,vNeonLocalSection.y))*smoothstep(11.5,12.5,abs(vNeonLocalSection.x))";
 }else if(/^Studio (?:1\.3(?:\.5)? \/|Wide \/)/.test(name)&&has("vTwinArc","uTwinFront","uTwinActive")){
  kind="inlay";dist="cw33Distance(vTwinArc,uTwinFront,uTwinLap)";active="uTwinActive";
 }else if(has("vCWArc","uCWFront","uCWActive","uCWStart","uCWScale","uCWLap")){
  kind="emitter";dist="cw33Distance(uCWStart+vCWArc*uCWScale,uCWFront,uCWLap)";active="uCWActive";
 }else if(has("vF92Arc","uF92Front","uF92Active","uF92Start","uF92Scale","uF92Lap")){
  kind="fixture";dist="cw33Distance(uF92Start+vF92Arc*uF92Scale,uF92Front,uF92Lap)";active="uF92Active";
 }else if(has("vRailCoord","uRailFront1","uZoneActiveCount","uCircuitLength")&&fragment.includes("rail1Mix")){
  kind="rail";dist="cw33Distance(vRailCoord.x,uRailFront1,uCircuitLength)";active="step(.5,uZoneActiveCount)";
 }
 if(!kind)return {source:fragment,kind:null,roughness:false};
 if(!has(COMMON,COLOR,OUT))throw Error("Material wave missing shader anchor: "+kind);
 const q=k=>comfort?"mix("+g(k)+","+P57[k].toFixed(3)+",uCW0357Soft)":g(k);
 const propagationGLSL=comfort?PROPAGATION_GLSL.replace("uniform float uCW0330Propagation;","uniform float uCW0330Propagation,uCW0357Soft;")
  .replace("smoothstep("+g("crestCore")+","+g("crestFalloff")+",abs(d))","smoothstep("+q("crestCore")+","+q("crestFalloff")+",abs(d))"):PROPAGATION_GLSL;
 let source=fragment.replace(COMMON,COMMON+"\n"+propagationGLSL)
  .replace(COLOR,COLOR+"\nvec4 cw33Wave=cw33Envelope("+dist+","+active+");\n");
 const surface=["wall","road","shoulder"].includes(kind);
 let roughness=false;
 if(surface&&(kind==="wall"||kind==="road")&&source.includes(PHYSICAL)){
  source=source.replace(PHYSICAL,"roughnessFactor=mix(roughnessFactor,max(.36,roughnessFactor-"+q("roughnessDrop")+"),max(cw33Wave.x,.65*cw33Wave.w));\n"+PHYSICAL);
  roughness=true;
 }
 if(kind==="wall"){
  // Also change the existing analytic satin highlight width, not just GGX.
  source=source.replace("mix(8.0,1.3,uTwinRough)","mix(8.0,1.3,clamp(uTwinRough-"+(comfort?q("roughnessDrop"):".24")+"*max(cw33Wave.x,.65*cw33Wave.w),0.0,1.0))")
   .replace("mix(12.0,3.0,uTwinRough)","mix(12.0,3.0,clamp(uTwinRough-"+(comfort?q("roughnessDrop"):".24")+"*max(cw33Wave.x,.65*cw33Wave.w),0.0,1.0))");
 }
 const effect=surface?
  "float cw33Mask="+mask+";\n"+
  "float cw33Facing=.35+.65*pow(1.0-clamp(abs(dot(normal,normalize(vViewPosition))),0.0,1.0),2.0);\n"+
  "outgoingLight*=1.0-"+q("troughDarkening")+"*cw33Wave.z*cw33Mask;\n"+
  (comfort?"outgoingLight+=cw33Mask*(vec3(.92,.97,1.0)*"+q("surfaceWhite")+"*cw33Wave.x+mix(vec3(.92,.97,1.0),cw33Hue("+tint+"),uCW0357Soft)*"+q("surfaceShoulder")+"*cw33Wave.y+cw33Hue("+tint+")*"+q("wakeTint")+"*cw33Wave.w*cw33Facing);":"outgoingLight+=cw33Mask*(vec3(.92,.97,1.0)*("+g("surfaceWhite")+"*cw33Wave.x+"+g("surfaceShoulder")+"*cw33Wave.y)+cw33Hue("+tint+")*"+g("wakeTint")+"*cw33Wave.w*cw33Facing);"):
  "float cw33Peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));\n"+
  "float cw33Stroke=smoothstep(.12,.75,cw33Peak);\n"+
  "outgoingLight=mix(outgoingLight,vec3(cw33Peak),"+q("sourceWhiteMix")+"*cw33Wave.x*cw33Stroke)*(1.0+"+q("sourceGain")+"*cw33Wave.x*cw33Stroke);";
 // The shell can be a nonphysical material: do not require a normal varying.
 source=source.replace(OUT,"if(max(max(cw33Wave.x,cw33Wave.y),max(cw33Wave.z,cw33Wave.w))>0.0){\n"+(kind==="shoulder"?effect.replace(/float cw33Facing=[^;]+;/,"float cw33Facing=.65;"):effect)+"\n}\n"+OUT);
 return {source,kind,roughness};
}
const DECL=`
uniform float uCW0320Lead,uCW0320Trail,uCW0320White,uCW0320Pulse;
float cw0320Feather(float d){
 return smoothstep(-1.0,1.0,d/(d<0.0?uCW0320Trail:uCW0320Lead));
}
`;
const ROLES=Object.freeze({
 twin:"uTwinFront",emitter:"uCWFront",native:"uTunnelFront",substrate:"uRebirthFront",
 road:"wave1Color",rail:"rail1Mix",archRoad:"uA93Front",ceiling:"uF92Front",
 ceilingRoad:"uU94Front",spillRoad:"uS95Front",spillWall:"uW95Front"
});
export function patchCinematicWave0320(fragment,comfort=false){
 let source=fragment,feathers=0,white=0,pulses=0;
 // The old shader owners keep their source-local/global arc contracts,
 // including the road's antipodal seam helper. Replace only feather width.
 source=source.replace(/smoothstep\(\s*-66(?:\.0+)?\s*,\s*66(?:\.0+)?\s*,\s*/g,()=>{feathers++;return "cw0320Feather(";});
 const patchBody=(name,fn)=>{
  const pattern=new RegExp("(float "+name+"\\([^)]*\\)\\s*\\{)([^}]*)(\\})");
  source=source.replace(pattern,(_,start,body,end)=>start+fn(body)+end);
 };
 // Only the moving white crest/filaments, never permanent guide/boost cores.
 for(const name of ["spectralWhiteCore","spectralWhiteBloom","spectralFilaments"])
  patchBody(name,body=>{white++;
   if(comfort)body=body.replace(/\bsignedDistance\b/g,"(signedDistance*uCW0357WhiteWidth)");
   return body.replace(/return\s+([^;]+);/g,"return uCW0320White*($1);");});
 for(const name of ["chromaticSatinPulse","chromaticSatinTrail"])
  patchBody(name,body=>{pulses++;return body.replace(/\bsignedDistance\b/g,"(signedDistance*uCW0320Pulse)");});
 if(!feathers&&!white&&!pulses)return {source:fragment,feathers,white,pulses,roles:[]};
 if(!source.includes(COMMON))throw Error("Cinematic wave requires shared material common anchor");
 source=source.replace(COMMON,COMMON+"\n"+DECL+(comfort?"\nuniform float uCW0357WhiteWidth;":""));
 const roles=Object.entries(ROLES).filter(([,token])=>fragment.includes(token)).map(([role])=>role);
 return {source,feathers,white,pulses,roles};
}
export function installCinematicWave0320(THREE,root,{comfort=false}={}){
 const uniforms={uCW0320Lead:{value:P.leadingMeters},uCW0320Trail:{value:P.minTrailingMeters},
  uCW0320White:{value:comfort?P57.whiteScale:P.whiteScale},uCW0320Pulse:{value:P.pulseDistanceScale},uCW0330Propagation:{value:1},uCW0357WhiteWidth:{value:comfort?P57.whiteWidthScale:1},uCW0357Soft:{value:comfort?1:0}};
 const seen=new Set(),restores=[],compiled=new Map();
 let trail=P.minTrailingMeters,enabled=true,propagation=true,rebalance=comfort,disposed=false;
 function apply(){
  uniforms.uCW0320Lead.value=enabled?P.leadingMeters:66;
  uniforms.uCW0320Trail.value=enabled?trail:66;
  uniforms.uCW0320White.value=enabled?(rebalance?P57.whiteScale:P.whiteScale):1;
  uniforms.uCW0357WhiteWidth.value=enabled&&rebalance?P57.whiteWidthScale:1;
  uniforms.uCW0357Soft.value=enabled&&rebalance?1:0;
  uniforms.uCW0320Pulse.value=enabled?P.pulseDistanceScale:1;
  uniforms.uCW0330Propagation.value=enabled&&propagation?1:0;
 }
 function update(wave,speed){
  if(wave?.activeCount>0){
   const stage=wave.shaderBaseStage;
   if(wave.visualWaveStage!==stage||!Number.isFinite(wave.visualWaveTrailMeters)){
    wave.visualWaveStage=stage;wave.visualWaveTrailMeters=cinematicWaveTrailMeters(speed);
   }
   trail=wave.visualWaveTrailMeters;
  }else trail=P.minTrailingMeters;
  apply();
 }
 try{
  root.traverse(node=>{
   if(!node.isMesh)return;
   for(const material of Array.isArray(node.material)?node.material:[node.material]){
    if(!material||seen.has(material))continue;seen.add(material);
    const before=material.onBeforeCompile,key=material.customProgramCacheKey;
    // The existing wave owners all use native shader hooks. Do not wrap
    // unrelated default materials, including the Manta's unmodified glass.
    if(typeof before!=="function"||before===THREE.Material.prototype.onBeforeCompile)continue;
    const baseKey=key.call(material);
    material.onBeforeCompile=function(shader,renderer){
     before.call(this,shader,renderer);
     const patch=patchCinematicWave0320(shader.fragmentShader,comfort);
     const wave=patchMaterialWave0330(patch.source,node.name,comfort);
     if(!patch.feathers&&!patch.white&&!patch.pulses&&!wave.kind)return;
     shader.fragmentShader=wave.source;Object.assign(shader.uniforms,uniforms);
     compiled.set(material,{roles:patch.roles,feathers:patch.feathers,white:patch.white,pulses:patch.pulses,kind:wave.kind,roughness:wave.roughness});
    };
    material.customProgramCacheKey=()=>baseKey+(comfort?"-cinematic-wave-0357-":"-cinematic-wave-0330-")+node.name;
    material.needsUpdate=true;
    restores.push(()=>{material.onBeforeCompile=before;material.customProgramCacheKey=key;material.needsUpdate=true;});
   }
  });
 }catch(error){for(const restore of restores.reverse())restore();throw error;}
 return {update,setRebalance(value){rebalance=comfort&&Boolean(value);apply();},setComparison(value){enabled=Boolean(value);apply();},setPropagation(value){propagation=Boolean(value);apply();},stats(){
  const roles={},propagationRoles={},totals={feathers:0,white:0,pulses:0};let roughnessMaterials=0;
  for(const entry of compiled.values()){for(const role of entry.roles)roles[role]=(roles[role]??0)+1;
   for(const k of Object.keys(totals))totals[k]+=entry[k];
   if(entry.kind)propagationRoles[entry.kind]=(propagationRoles[entry.kind]??0)+1;
   if(entry.roughness)roughnessMaterials++;}
  return {version:P.version,propagationVersion:P33.version,propagation:uniforms.uCW0330Propagation.value,propagationRoles,roughnessMaterials,profile:P33,comfortVersion:comfort?P57.version:null,comfort:uniforms.uCW0357Soft.value,comfortProfile:comfort?P57:null,whiteWidthScale:uniforms.uCW0357WhiteWidth.value,enabled,lead:uniforms.uCW0320Lead.value,trail:uniforms.uCW0320Trail.value,whiteScale:uniforms.uCW0320White.value,pulseDistanceScale:uniforms.uCW0320Pulse.value,compiledMaterials:compiled.size,roles,...totals,addedPasses:0,addedLights:0};
 },dispose(){if(disposed)return;disposed=true;for(const restore of restores.reverse())restore();compiled.clear();seen.clear();}};
}
