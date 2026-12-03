// 0.32.0 presentation adapter: same one physical front and same materials.
// Installed after the final Wide shader composition, before race rendering.
import {CINEMATIC_WAVE_0320 as P,cinematicWaveTrailMeters} from "../core/zone-wave.mjs";
const COMMON="#include <common>";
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
export function patchCinematicWave0320(fragment){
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
  patchBody(name,body=>{white++;return body.replace(/return\s+([^;]+);/g,"return uCW0320White*($1);");});
 for(const name of ["chromaticSatinPulse","chromaticSatinTrail"])
  patchBody(name,body=>{pulses++;return body.replace(/\bsignedDistance\b/g,"(signedDistance*uCW0320Pulse)");});
 if(!feathers&&!white&&!pulses)return {source:fragment,feathers,white,pulses,roles:[]};
 if(!source.includes(COMMON))throw Error("Cinematic wave requires shared material common anchor");
 source=source.replace(COMMON,COMMON+"\n"+DECL);
 const roles=Object.entries(ROLES).filter(([,token])=>fragment.includes(token)).map(([role])=>role);
 return {source,feathers,white,pulses,roles};
}
export function installCinematicWave0320(THREE,root){
 const uniforms={uCW0320Lead:{value:P.leadingMeters},uCW0320Trail:{value:P.minTrailingMeters},
  uCW0320White:{value:P.whiteScale},uCW0320Pulse:{value:P.pulseDistanceScale}};
 const seen=new Set(),restores=[],compiled=new Map();
 let trail=P.minTrailingMeters,enabled=true,disposed=false;
 function apply(){
  uniforms.uCW0320Lead.value=enabled?P.leadingMeters:66;
  uniforms.uCW0320Trail.value=enabled?trail:66;
  uniforms.uCW0320White.value=enabled?P.whiteScale:1;
  uniforms.uCW0320Pulse.value=enabled?P.pulseDistanceScale:1;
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
     const patch=patchCinematicWave0320(shader.fragmentShader);
     if(!patch.feathers&&!patch.white&&!patch.pulses)return;
     shader.fragmentShader=patch.source;Object.assign(shader.uniforms,uniforms);
     compiled.set(material,{roles:patch.roles,feathers:patch.feathers,white:patch.white,pulses:patch.pulses});
    };
    material.customProgramCacheKey=()=>baseKey+"-cinematic-wave-0320";
    material.needsUpdate=true;
    restores.push(()=>{material.onBeforeCompile=before;material.customProgramCacheKey=key;material.needsUpdate=true;});
   }
  });
 }catch(error){for(const restore of restores.reverse())restore();throw error;}
 return {update,setComparison(value){enabled=Boolean(value);apply();},stats(){
  const roles={},totals={feathers:0,white:0,pulses:0};
  for(const entry of compiled.values()){for(const role of entry.roles)roles[role]=(roles[role]??0)+1;
   for(const k of Object.keys(totals))totals[k]+=entry[k];}
  return {version:P.version,enabled,lead:uniforms.uCW0320Lead.value,trail:uniforms.uCW0320Trail.value,whiteScale:uniforms.uCW0320White.value,pulseDistanceScale:uniforms.uCW0320Pulse.value,compiledMaterials:compiled.size,roles,...totals,addedPasses:0,addedLights:0};
 },dispose(){if(disposed)return;disposed=true;for(const restore of restores.reverse())restore();compiled.clear();seen.clear();}};
}
