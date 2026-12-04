// Studio adapter: reuse the accepted production Satin shader patch once,
// replacing its baked calibration literals with stable uniform references.
// No modifications to shared renderer/material modules.
import {patchSatin0310,SOFT_SATIN_03101} from "../../rendering/cinematic-satin-comfort-v0310.mjs";
const keys=["tunnelRoughness","tunnelMetalness","tunnelDirectSpecular","tunnelSaturation","roadRoughness","roadMetalness","roadDirectSpecular","roadIndirectSpecular","roadSaturation","sourceSaturation","highlightCompression"];
const uniform=k=>"uLab"+k[0].toUpperCase()+k.slice(1);
const sentinel=Object.fromEntries(keys.map((k,i)=>[k,91+(i+1)/1000]));
const common="#include <common>";
// The production edge-only road explicitly zeros indirect specular inside
// the tunnel. Reuse its existing, locally supported edge-spill lobe rather
// than introducing an unrelated environment map or brightening the deck.
// Broad (.46) and directional (.54 Fresnel) terms are now independently
// adjustable. The scale preserves the pre-Lab default for each profile.
export const roadBounceScale=(hybrid=false)=>hybrid?.64/.70:SOFT_SATIN_03101.roadDirectSpecular/SOFT_SATIN_03101.roadIndirectSpecular;
export function patchStudioRoadBounce(fragment){
 const anchor=/reflectedLight\.directSpecular\+=s95Tint\*s95Finish\*(0\.13|0\.19)\*\(0\.46\+0\.54\*r263Fresnel\);/g;
 const matches=[...fragment.matchAll(anchor)];
 if(matches.length!==1)throw Error("Studio road bounce source anchor missing/ambiguous");
 const energy=matches[0][1];
 return fragment.replace(anchor,
  "reflectedLight.directSpecular+=s95Tint*s95Finish*"+energy+"*0.54*r263Fresnel;\n"+
  "reflectedLight.indirectSpecular+=s95Tint*s95Finish*"+energy+"*0.46*uLabRoadBounceScale;");
}
export function patchLiveMaterial(fragment,kind){
 let f=patchSatin0310(kind==="road"?patchStudioRoadBounce(fragment):fragment,kind,"soft-satin",sentinel);
 const used=keys.filter(k=>f.includes(sentinel[k].toFixed(3)));
 for(const k of used)f=f.replaceAll(sentinel[k].toFixed(3),uniform(k));
 if(!used.length||!f.includes(common))throw Error("Studio live material shader anchors missing");
 return f.replace(common,common+"\n"+used.map(k=>"uniform float "+uniform(k)+";").join("\n")+(kind==="road"?"\nuniform float uLabRoadBounceScale;":""));
}
export function installLiveMaterial({tunnel,road,pmrem,pipeline}){
 const base={strength:pipeline.bloom.strength,radius:pipeline.bloom.radius,threshold:pipeline.bloom.threshold};
 const U=Object.fromEntries(keys.map(k=>[uniform(k),{value:SOFT_SATIN_03101[k]}]));
 U.uLabRoadBounceScale={value:roadBounceScale()};
 const seen=new Set(),undo=[],coats=[],counts={tunnel:0,road:0,source:0},compiled={tunnel:0,road:0,source:0};
 let profile={...SOFT_SATIN_03101},classic=false;
 function add(m,kind){
  if(!m||seen.has(m))return;seen.add(m);counts[kind]++;
  const before=m.onBeforeCompile,key=m.customProgramCacheKey,clear=m.clearcoatRoughness;
  m.onBeforeCompile=function(shader,renderer){before.call(this,shader,renderer);shader.fragmentShader=patchLiveMaterial(shader.fragmentShader,kind);Object.assign(shader.uniforms,U);compiled[kind]++;};
  m.customProgramCacheKey=function(){return key.call(this)+"|studio-live-material-1310b-"+kind;};m.needsUpdate=true;
  if(kind==="tunnel"&&Number.isFinite(clear))coats.push({m,clear});
  undo.push(()=>{m.onBeforeCompile=before;m.customProgramCacheKey=key;if(Number.isFinite(clear))m.clearcoatRoughness=clear;m.needsUpdate=true;});
 }
 tunnel.root.traverse(o=>{
  if(!o.isMesh)return;const m=o.material,n=o.name||"";
  if(n.startsWith("SKYSHIFT 0.26.0 P2 / true physical ")&&m?.isMeshPhysicalMaterial)add(m,"tunnel");
  else if(m?.isMeshBasicMaterial&&(/Tunnel \/ (INTEGRATED_LIGHT|HALO)$|stable cyan cove emitters|original joined amber arch feet|native straight ONLY cyan edge inlays/.test(n)))add(m,"source");
 });
 add(road,"road");
 if(!counts.tunnel||!counts.source||!counts.road)throw Error("Studio live material native targets missing");
 function apply(p,off=false,hybrid=false){
  U.uLabRoadBounceScale.value=off?1:roadBounceScale(hybrid);
  profile={...p};classic=off;
  for(const k of keys)U[uniform(k)].value=off?(k.endsWith("Roughness")||k==="highlightCompression"?0:1):p[k];
  for(const {m,clear} of coats)m.clearcoatRoughness=off?clear:Math.max(clear,p.clearcoatRoughness??.65);
  pmrem.setTunnelComfort(off?1:p.tunnelPmrem);
  Object.assign(pipeline.bloom,{strength:base.strength*(off?1:p.bloomStrength),radius:Math.min(1,base.radius*(off?1:p.bloomRadius)),threshold:base.threshold*(off?1:p.bloomThreshold)});
 }
 return {apply,setTunnelSaturation(value){if(!Number.isFinite(value)||value<.5||value>1.8)throw Error("Invalid tunnel saturation");profile.tunnelSaturation=value;U.uLabTunnelSaturation.value=value;},stats:()=>({active:!classic,mode:classic?"classic":"soft-satin",profile:{...profile},counts:{...counts},compiled:{...compiled},uniforms:Object.fromEntries(Object.entries(U).map(([k,v])=>[k,v.value])),bloomBefore:{...base},bloom:{strength:pipeline.bloom.strength,radius:pipeline.bloom.radius,threshold:pipeline.bloom.threshold},pmrem:pmrem.stats(),addedPasses:0,addedLights:0,addedMeshes:0}),dispose(){for(const f of undo.reverse())f();pmrem.setTunnelComfort(1);Object.assign(pipeline.bloom,base);}};
}
