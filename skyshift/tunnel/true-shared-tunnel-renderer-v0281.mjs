import {installColorWaveEmitter} from "./color-wave-emitter.mjs";
import {installEmissiveTunnel0309} from "./emissive-tunnel-experiment-v0309.mjs";
import {installTrueEmissiveRebuild03091} from "./true-emissive-tunnel-rebuild-v03091.mjs";
// SKYSHIFT 0.28.1 — True Shared Tunnel Renderer.
// Reuse the ACTUAL approved Skyline material/geometry/light installer on
// banked sections of any course. No separately sculpted Vault look-alike.
// The original 368m source is authored once and parameterized by the
// positionAt adapter. Road, rails, ship, GRIP and flight data are untouched.
import {installPremiumMetalSurfaceLibrary}
 from "../rendering/premium-metal-surface-v0262.mjs";
import {vaultSpatialWaveEnabled0285,installVaultSpatialWaveModule0285}
 from "./vault-spatial-wave-parity-v0285.mjs";
import {reflectionStabilityEnabled0286,installReflectionStability0286}
 from "./reflection-stability-strips-v0286.mjs";
import {archFootRelease0287,installArchFootAssembly0287}
 from "./arch-foot-light-assembly-v0287.mjs";
import {precisionNeonEnabled0288,installPrecisionNeon0288}
 from "./precision-neon-response-v0288.mjs";
import {cinematicMetalEnabled0289,installCinematicTunnel0289}
 from "../rendering/cinematic-metal-neon-v0289.mjs";
import {installUnifiedMetalLighting02641}
 from "../rendering/unified-metal-light-response-v02641.mjs";
import {wrapFinishShader02642}
 from "../rendering/reflection-cohesion-v02642.mjs";
import {wrapFixtureMaterial02643}
 from "../rendering/unified-fixture-transport-v02643.mjs";
import {wrapShader0265}
 from "./true-rail-wall-response-v0265.mjs";
import {createLowerEdgeSources02632,createConnectedFootBands02632}
 from "./edge-source-floor-bands-v02632.mjs";
import {coveWaveEnabled02895,installWaveCoupledCove02895}
 from "./road-spill-wave-coves-v02895.mjs";
import {archOpticsEnabled02893,installArchSourceOptics02893}
 from "./premium-arch-optics-v02893.mjs";
import {ceilingFixtureEnabled02892,installCeilingFixtureCohesion02892}
 from "./ceiling-fixture-cohesion-v02892.mjs";
import {straightParityEnabled02891,buildVaultStraightEmitters02891,
 vaultStraightRanges02891} from "./shared-straight-edge-parity-v02891.mjs";

export const TRUE_SHARED_RENDERER_0281=Object.freeze({
 version:"0.28.1",id:"skyline-original-renderer",
 reference:"Skyline 0.26.5",sourceLength:368,
 renderer:"installPremiumMetalSurfaceLibrary",
 sharedGeometry:true,sharedFixtureGeometry:true,sharedShaders:true,
 sharedAtlasGenerator:true,independentTrackSampler:true,
 changesRoad:false,changesRails:false,changesShip:false,
 changesFlight:false,changesGrip:false,addsColliders:0,
 comparison:"?trueSharedRenderer=classic"
});

const isFinitePositive=x=>Number.isFinite(x)&&x>0;
// Balanced source modules avoid a tiny last sliver, while preserving the
// original 368m authored profile, emitter positions, structural cutouts,
// materials and GGX shader pipeline INSIDE each module.
export function planTrueSharedTunnel0281(length,{sourceMeters=368}={}){
 if(!isFinitePositive(length)||!isFinitePositive(sourceMeters))
  throw Error("0.28.1 finite source and course length required");
 const count=Math.ceil(length/sourceMeters);
 if(count>512)throw Error("0.28.1 unreasonable module budget");
 const meters=length/count;
 return Object.freeze(Array.from({length:count},(_,index)=>
  Object.freeze({index,start:index*meters,
   end:index===count-1?length:(index+1)*meters,
   meters:index===count-1?length-index*meters:meters,
   sourceMeters,scale:meters/sourceMeters})
 ));
}

 // EF05: same source modules for explicit disjoint intervals. The gap is
 // never filled by an implicit renderer, and the global arc stays intact.
export function planConfiguredTunnelModules0281(trackLength,sections){
 if(!isFinitePositive(trackLength)||!Array.isArray(sections))
  throw Error("EF05 finite track length and explicit tunnel sections required");
 const sorted=[...sections].sort((a,b)=>a.start-b.start),modules=[];
 let previous=0;
 for(const section of sorted){
  const {start,end}=section;
  if(!Number.isFinite(start)||!Number.isFinite(end)||start<previous||
   end<=start||end>trackLength)throw Error("EF05 invalid or overlapping tunnel sections");
  for(const local of planTrueSharedTunnel0281(end-start)){
   modules.push(Object.freeze({...local,index:modules.length,
    start:start+local.start,end:local.end===end-start?end:start+local.end}));
   if(modules.length>512)throw Error("EF05 unreasonable combined module budget");
  }
  previous=end;
 }
 return Object.freeze(modules);
}
const policyKeys=Object.freeze(["spatialWave","stableStrips","archFeet",
 "precisionNeon","cinematicMetal","straightOnly","ceilingFixtures",
 "premiumArch","waveCove","fastFrames"]);
export function validateSharedTunnelPolicy(policy,trackLength){
 if(!policy||!policyKeys.every(k=>typeof policy[k]==="boolean"))
  throw Error("EF05 explicit tunnel feature policy required");
 if(policy.straightOnly&&!Array.isArray(policy.straightRanges))
  throw Error("EF05 explicit straight ranges required");
 const ranges=policy.straightRanges??[];
 if(!Array.isArray(ranges)||ranges.some(r=>!Number.isFinite(r.from)||
  !Number.isFinite(r.to)||r.from<0||r.to<=r.from||r.to>trackLength))
  throw Error("EF05 straight range outside track");
 return Object.freeze({...Object.fromEntries(policyKeys.map(k=>[k,policy[k]])),
  upperWallStability:policy.upperWallStability===true,
  straightRanges:Object.freeze(ranges.map(r=>Object.freeze({...r})))});
}
// Historical release and URL selection stays at the compatibility boundary.
// The actual source assembly below consumes only the resolved feature policy.
function legacyTunnelPolicy0281(lowMemory){
 const straightOnly=straightParityEnabled02891();
 return {spatialWave:vaultSpatialWaveEnabled0285(),
  stableStrips:reflectionStabilityEnabled0286(),archFeet:archFootRelease0287(),
  precisionNeon:precisionNeonEnabled0288(),cinematicMetal:cinematicMetalEnabled0289(),
  straightOnly,ceilingFixtures:ceilingFixtureEnabled02892(),
  premiumArch:archOpticsEnabled02893(),waveCove:coveWaveEnabled02895(),
  fastFrames:!lowMemory&&startupSamplerEnabled02897(),
  straightRanges:straightOnly?vaultStraightRanges02891():[]};
}

export function adaptSourcePosition0281(positionAt,module){
 if(typeof positionAt!=="function"||!module||
  !isFinitePositive(module.sourceMeters)||!isFinitePositive(module.meters))
  throw Error("0.28.1 requires a banked track sampler and valid module");
 return (s,lateral,height)=>{
  if(!Number.isFinite(s)||s<-.00001||s>module.sourceMeters+.00001)
   throw Error("0.28.1 source distance outside module");
  // Transforms original art-local metres to this course's own arc.
  // A track may bank, twist and turn freely; no mesh-space shortcuts.
  const arc=module.start+Math.max(0,Math.min(module.sourceMeters,s))*
   module.meters/module.sourceMeters;
  return positionAt(arc,lateral,height);
 };
}
// 0.28.9.7: A banked road positionAt(s,side,height) is affine in
// side/height for any FIXED arc s. Original high-resolution Skyline panels,
// arches, ribs, cores and PBR source data repeatedly sample dozens of
// transverse points at exactly the same s. The full Vault calls the expensive
// route pose/bank/normal evaluator for every one of those vertices TEN times.
// Compute a (center,right,up) frame only ONCE per longitudinal sample,
// then reconstruct the exact same world XYZ algebraically. No simplification
// of panel geometry, positions, curves, shaders or road/flight/GRIP.
// The cache is capped and CLEARed after EACH module, avoiding resident
// 3400m frame arrays. `?startupSampler=classic` bypasses it.
export function createSourceFrameSampler02897(positionAt,{
 maxFrames=8192
}={}){
 if(typeof positionAt!=="function"||
  !Number.isInteger(maxFrames)||maxFrames<16)
  throw Error("0.28.9.7 invalid original source frame cache");
 const frames=new Map();
 let poseCalculations=0,frameHits=0,calls=0,clears=0;
 const sample=(s,lateral=0,height=0)=>{
  calls++;
  if(!Number.isFinite(s+lateral+height))
   return positionAt(s,lateral,height);
  let frame=frames.get(s);
  if(!frame){
   // 3 genuine samples reconstruct the full tangent/normal basis at s.
   const p0=positionAt(s,0,0),
    pX=positionAt(s,1,0),pH=positionAt(s,0,1);
   poseCalculations+=3;
   frame={
    x:p0.x,y:p0.y,z:p0.z,
    rx:pX.x-p0.x,ry:pX.y-p0.y,rz:pX.z-p0.z,
    hx:pH.x-p0.x,hy:pH.y-p0.y,hz:pH.z-p0.z
   };
   if(frames.size>=maxFrames){frames.clear();clears++;}
   frames.set(s,frame);
  }else frameHits++;
  return {
   x:frame.x+lateral*frame.rx+height*frame.hx,
   y:frame.y+lateral*frame.ry+height*frame.hy,
   z:frame.z+lateral*frame.rz+height*frame.hz
  };
 };
 sample.stats=()=>({calls,poseCalculations,frameHits,
  framesResident:frames.size,clears,maxFrames,
  substitutedEvaluations:Math.max(0,calls-poseCalculations)});
 sample.clear=()=>frames.clear();
 return sample;
}
export function startupSamplerEnabled02897(search=
 typeof location!=="undefined"?location.search:""){
 const p=new URLSearchParams(search||"");
 if(p.get("track")!=="vault"||
  p.get("startupSampler")==="classic")return false;
 const parts=/^(\d+)\.(\d+)\.(\d+)(?:\.(\d+))?$/.exec(p.get("v")||"");
 if(!parts)return false;
 const [maj,min,patch,sub]=parts.slice(1).map(x=>Number(x||0));
 return maj>0||min>28||(min===28&&(patch>9||(patch===9&&sub>=7)));
}
// Apply the unchanged original Skyline 0.26.4.2/0.26.4.3/0.26.5
// FINISH functions to its actual 0.26.2 mesh/shader objects. The rest
// of those releases modifies Skyline's road/rails and is NOT duplicated
// on Vault: the existing racing deck and collision rails stay independent.
export function finishOriginalSourceMaterials0281(THREE,section,lowMemory,
 positionAt,{module=null,straightOnly=false,straightRanges=null}={}){
 const group=section.getObjectByName("SKYSHIFT · Tunnel Megastructure 0.21.1");
 if(!group)throw Error("0.28.1 original 0.21.1 tunnel source absent");
 const physical=["panel",...(!lowMemory?["rib"]:[])].map(role=>({
  role,mesh:group.children.find(x=>x.name===
   "SKYSHIFT 0.26.0 P2 / true physical "+role)
 }));
 const substrate=["panel","rib","shell",...(!lowMemory?["conduit"]:[])]
  .map(role=>({role,mesh:group.children.find(x=>x.name==="Tunnel / "+({
   panel:"HARDSURFACE_PANELS",rib:"CURVED_RIBS",
   shell:"CLOSED_SHELL",conduit:"STRUCTURAL_CONDUITS"
  })[role])}));
 if([...physical,...substrate].some(x=>!x.mesh?.material))
  throw Error("0.28.1 original Skyline shader targets missing");
 const reflection={value:1},transport={value:1},wall={value:1};
 const undo=[],added=[];
 try{
  for(const {mesh} of physical)
   undo.push(wrapFinishShader02642(mesh.material,reflection,"metal",lowMemory));
  for(const {role,mesh} of [...physical.map(x=>({...x,type:"physical"})),
   ...substrate.map(x=>({...x,type:"substrate"}))])
   undo.push(wrapFixtureMaterial02643(mesh.material,transport,
    physical.some(p=>p.mesh===mesh)?"physical":"substrate",
    {role,mobile:lowMemory}));
  for(const {role,mesh} of physical)
   undo.push(wrapShader0265(mesh.material,wall,"wall",
    {role,mobile:lowMemory}));
  for(const {role,mesh} of substrate)
   undo.push(wrapShader0265(mesh.material,wall,"substrate",
    {role,mobile:lowMemory}));
  // The original Skyline 0.26.3.2 artist-authored connected amber
  // arch feet and short lower cyan inlays also follow this SAME
  // banked source position adapter. New courses do not redraw them.
  const floor=createConnectedFootBands02632(THREE,positionAt,lowMemory,false);
  const foot=new THREE.Mesh(floor.geometry,new THREE.MeshBasicMaterial({
   vertexColors:true,side:THREE.DoubleSide,toneMapped:false,
   transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
   opacity:.86,polygonOffset:true,polygonOffsetFactor:-1,
   polygonOffsetUnits:-1
  }));
  foot.name="SKYSHIFT 0.28.1 / original joined amber arch feet";
  foot.frustumCulled=true;foot.renderOrder=3;
  section.add(foot);added.push(foot);
  // 0.28.9.1 uses the corrected 0.26.3.3 straight classifier,
  // but in Vault WORLD metres rather than the repeated 368m Skyline art.
  // Legacy 0.28.9 retains its exact original 0.26.3.2 emitter geometry.
  const edge=straightOnly?
   buildVaultStraightEmitters02891(THREE,positionAt,module,{
    lowMemory,ranges:straightRanges
   }):createLowerEdgeSources02632(THREE,positionAt,lowMemory);
  const emitter=new THREE.Mesh(edge.geometry,new THREE.MeshBasicMaterial({
   vertexColors:true,side:THREE.DoubleSide,toneMapped:false,depthWrite:true
  }));
  emitter.name=straightOnly?
   "SKYSHIFT 0.28.9.1 / native straight ONLY cyan edge inlays":
   "SKYSHIFT 0.28.1 / original short cyan edge inlays";
  emitter.frustumCulled=true;emitter.renderOrder=2;
  section.add(emitter);added.push(emitter);
  return {active:true,footBands:floor.bands,lowEdgeSegments:edge.segments,
   physicalMaterials:physical.length,substrateMaterials:substrate.length,
   dispose(){
    for(const item of added){
     item.removeFromParent();item.geometry.dispose();item.material.dispose();
    }
    for(const restore of undo.reverse())restore();
   }};
 }catch(error){
  for(const item of added){
   item.removeFromParent();item.geometry?.dispose();item.material?.dispose();
  }
  for(const restore of undo.reverse())restore();
  throw error;
 }
}
const inactive=reason=>Object.freeze({active:false,
 stats:()=>({active:false,version:"0.28.1",reason}),
 updateWave(){},dispose(){}});
// Retain historical comparison scenes and explicit QA frame toggles.
export function omitLegacyRoadResponseEF05(search,clean){
 const q=new URLSearchParams(search||"");
 // The approved clean production path applies to both the EF08 baseline and its new release.
 if(!clean||q.get("track")!=="vault")return false;
 const release=/^(\d+)\.(\d+)\.(\d+)(?:\.(\d+))?$/.exec(q.get("v")||"");
 if(!release)return false;
 const [a,b,c,d]=release.slice(1).map(x=>Number(x||0));
 if(!(a>0||b>28||(b===28&&(c>9||(c===9&&d>=7)))))return false;
 if(q.get("roadLayers")==="classic"||q.has("archLegacyRoad"))return false;
 // Read-only startup metrics and deterministic teleport do not toggle the
 // old road layer; exercise production allocation in real browser CI.
 for(const key of q.keys())if(/(?:Smoke|FrameProof|Audit)$/i.test(key)&&
  !["startupAudit","trackRepairSmoke"].includes(key))return false;
 return true;
}
export function installTrueSharedTunnelRenderer0281(THREE,world,{
 track,positionAt,trackLength,lowMemory=false,enabled=false,omitLegacyRoadResponse=false
}={}){
 if(!enabled||track!=="vault")return inactive("inactive");
 return installConfiguredSharedTunnel(THREE,world,{track,positionAt,trackLength,
  lowMemory,omitLegacyRoadResponse,sections:[{start:0,end:trackLength}],
  policy:legacyTunnelPolicy0281(lowMemory)});
}
export function installConfiguredSharedTunnel(THREE,world,{
 track,positionAt,trackLength,sections,policy,lowMemory=false,omitLegacyRoadResponse=false,emissiveMode="classic",zoneGeometry=false,sourceClarity=false
}={}){
 const modules=planConfiguredTunnelModules0281(trackLength,sections);
 const style=validateSharedTunnelPolicy(policy,trackLength);
 if(!modules.length)return inactive("no authored tunnel sections");
 if(!THREE?.Group||!world?.add||typeof positionAt!=="function")
  throw Error("0.28.1 needs original Three/world/banked track sampler");
 const root=new THREE.Group();
 root.name="SKYSHIFT · TRUE shared Skyline tunnel 0.28.1";
 const installed=[];
 const spatialWave0285=style.spatialWave;
 const stableStrips0286=style.stableStrips;
 const archFeet0287=style.archFeet;
 const precisionNeon0288=style.precisionNeon;
 const cinematicMetal0289=style.cinematicMetal;
 const straightOnly02891=style.straightOnly;
 const ceilingFixtures02892=style.ceilingFixtures;
 const premiumArch02893=style.premiumArch;
 const waveCove02895=style.waveCove;
 const fastFrames02897=!lowMemory&&style.fastFrames;
 const startupModuleMetrics02897=[];
 const straightRanges02891=straightOnly02891?style.straightRanges:null;
 // The original Skyline renderer owns EVERY panel, rib, bay, cove and
 // source-local metallic shader. Do not call the 0.27.x Vault pipeline here.
 try{
  for(const module of modules){
   const startedAt=performance.now();
   const directSource=adaptSourcePosition0281(positionAt,module);
   const frameSampler=fastFrames02897?
    createSourceFrameSampler02897(directSource):directSource;
   const section=new THREE.Group();
   section.name="SKYLINE SOURCE / Vault "+module.index;
   root.add(section);
   // The shared tunnel source owns only tunnel art. The actual road
   // material is owned by its optical consumer, never a detached facade.
   const item={source:null,section,module,metal:null,finish:null,
    wave:null,stability:null,archFoot:null,precision:null,cinematic:null,
    ceiling:null,archOptics:null,waveCove:null};
   installed.push(item);
   const source=installPremiumMetalSurfaceLibrary(THREE,section,{
    track:"skyline",positionAt:frameSampler,
    lowMemory,omitLegacyRoadResponse,tunnelOnly:true,vaultHeightClassic:false,zoneGeometry
   });
   item.source=source;
   const result=source.stats?.()??{};
   if(!result.premiumMetal0262Enabled||
    !result.localReflections0261Enabled||!result.trueMetal0260P2NativeGGX||
    !result.structuralEnabled)
    throw Error("source renderer failed in section "+module.index+
     ": "+JSON.stringify({status:result.status,
      premium:result.premiumMetal0262Status,
      reflections:result.localReflections0261Status,
      physical:result.trueMetal0260P2Status,dualTone:result.dualTone0260Status,
      microMetal:result.microMetal0251Status,darkMetal:result.darkMetal0250Status,
      craftsmanship:result.surfaceCraft0241Status,unified:result.unifiedTunnel0233Status,
      structural:result.structuralStatus}));
   const metal=installUnifiedMetalLighting02641(THREE,section,source,{
    enabled:true,lowMemory
   });
   item.metal=metal;
   if(!metal.active)
    throw Error("source unified metallic response failed in section "+module.index);
   item.finish=finishOriginalSourceMaterials0281(THREE,section,
    lowMemory,frameSampler,{
     module,straightOnly:straightOnly02891,
     straightRanges:straightRanges02891
    });
   // Replace, never overlay, the 0.28.1 foot geometry on VAULT 0.28.7.
   // Same source profile and banked arc as every original portal;
   // one graphite mounting batch and the existing amber emitter mesh.
   item.archFoot=installArchFootAssembly0287(THREE,section,
    frameSampler,{
     enabled:archFeet0287,lowMemory
    });
   if(archFeet0287&&!item.archFoot.active)
    throw Error("0.28.7 original corner fixture unavailable: "+module.index);
   // Only on 0.28.5: remap authored local source wave to world arc.
   item.wave=installVaultSpatialWaveModule0285(THREE,section,module,{
    trackLength,enabled:spatialWave0285
   });
   // Deliberately LAST: wrap the actual 0.26.x and 0.28.5 shader chain.
   // The single source installer owns every module, no separate Vault art.
   item.stability=installReflectionStability0286(section,{
    enabled:stableStrips0286,lowMemory
   });
   if(stableStrips0286&&!item.stability.active)
    throw Error("0.28.6 original luminous materials unavailable in module "+
     module.index+": "+item.stability.stats().reason);
   // Finish AFTER 0.28.6: preserve the actual Skyline GGX and
   // 0.28.7 physical L. No new source geometry or postprocess pass.
   item.precision=installPrecisionNeon0288(section,{
    enabled:precisionNeon0288,lowMemory
   });
   if(precisionNeon0288&&!item.precision.active)
    throw Error("0.28.8 original neon response missing in module "+
     module.index+": "+item.precision.stats().reason);
   // 0.28.9 must install after 0.28.8, but REMAIN at strength zero
   // while 0.28.4 PMREM captures its ORIGINAL scene. The game enables
   // the cinematic grade only after the authentic PMREM capture finishes.
   item.cinematic=installCinematicTunnel0289(section,{
    enabled:cinematicMetal0289,lowMemory,contrast:false,strips:false,
    upperWallStability:style.upperWallStability
   });
   if(cinematicMetal0289&&!item.cinematic.active)
    throw Error("0.28.9 original metal shader unavailable in module "+
     module.index+": "+item.cinematic.stats().reason);
   // 0.28.9.2: replace old cyan/orange ceiling marks IN their original
   // source mesh. These upper-wall and wall-panel joints follow the same
   // banked 368m Skyline authoring, remapped to Vault global zone-wave arc.
   item.ceiling=installCeilingFixtureCohesion02892(THREE,section,
    frameSampler,module,{
     enabled:ceilingFixtures02892,lowMemory,trackLength,emissiveMode,zoneGeometry,sourceClarity
    });
   if(ceilingFixtures02892&&!item.ceiling.active)
    throw Error("0.28.9.2 seam fixtures unavailable in module "+module.index);
   // 0.28.9.3: original arch and halo meshes, shared in all ten source
   // modules. Upgrades the curve emitters only, leaving wall guides intact.
   item.archOptics=installArchSourceOptics02893(THREE,section,{
    enabled:premiumArch02893,lowMemory,sourceClarity
   });
   if(premiumArch02893&&!item.archOptics.active)
    throw Error("0.28.9.3 source arch optics failed "+module.index);
   // 0.28.9.5: original dual-tone cold substrate and 0.26.0/1 native
   // GGX cyan sources track the exact global wave, no new tunnel geometry.
   item.waveCove=installWaveCoupledCove02895(THREE,section,module,{
    enabled:waveCove02895,lowMemory,trackLength
   });
   if(waveCove02895&&!item.waveCove.active)
    throw Error("0.28.9.5 real wave-linked cove response unavailable "+module.index);
   startupModuleMetrics02897.push({
    index:module.index,ms:Math.round((performance.now()-startedAt)*10)/10,
    sampler:fastFrames02897?frameSampler.stats():null
   });
   item.colorWave=[
    installColorWaveEmitter(THREE,section.children.find(x=>x.name.includes("native straight ONLY cyan edge inlays")),module,"secondary",trackLength),
    installColorWaveEmitter(THREE,section.children.find(x=>x.name==="SKYSHIFT 0.28.1 / original joined amber arch feet"),module,"highlight",trackLength)
   ].filter(Boolean);
   item.emissive=emissiveMode==="rebuild"?installTrueEmissiveRebuild03091(THREE,section,frameSampler,module,{trackLength,lowMemory}):installEmissiveTunnel0309(section,{mode:emissiveMode,lowMemory});
   frameSampler.clear?.();
  }
  world.add(root);
 }catch(error){
  for(const item of installed.reverse()){
   item.emissive?.dispose?.();
   item.colorWave?.forEach(x=>x.dispose());
   item.waveCove?.dispose?.();
   item.archOptics?.dispose?.();
   item.ceiling?.dispose?.();
   item.cinematic?.dispose?.();
   item.precision?.dispose?.();
   item.stability?.dispose?.();
   item.archFoot?.dispose?.();
   item.wave?.dispose?.();
   item.finish?.dispose?.();
   item.metal?.dispose?.();
   item.source?.dispose?.();
  }
  root.removeFromParent();
  // The caller falls back to the complete original Vault renderer,
  // never leaving a partial or overlaid shared scene visible.
  console.warn("SKYSHIFT 0.28.1 original renderer fallback",error);
  return inactive("original renderer not ready: "+String(error?.message||error));
 }
 let disposed=false;
 return Object.freeze({
  active:true,modules,policy:style,root,
  colorWaveStats:()=>installed.flatMap(x=>(x.colorWave??[]).map(y=>y.stats())),
  zoneGeometryStats:()=>({active:zoneGeometry,sourceClarity,modules:installed.map(item=>({plates:item.source.stats().structuralPlates,triangles:item.source.stats().structureTriangles,panelVertices:item.source.stats().surfaceCraft0241Vertices,craftsmanship:item.source.stats().surfaceCraft0241GeometryDetail,fixture:item.ceiling?.stats?.(),arch:item.archOptics?.stats?.()}))}),
  emissiveExperimentStats:()=>({mode:emissiveMode,modules:installed.map(x=>x.emissive?.stats?.())}),
  updateWave(wave){for(const item of installed){
   item.source.updateWave?.(wave);
   item.ceiling?.updateWave?.(wave);
   item.waveCove?.updateWave?.(wave);
   item.colorWave?.forEach(x=>x.updateWave(wave));
   item.emissive?.updateWave?.(wave);
  }},
  setReflectionComparison(value){
   for(const item of installed)item.stability?.setComparison?.(value);
  },
  setArchFootComparison(value){
   for(const item of installed)item.archFoot?.setComparison?.(value);
  },
  setPrecisionNeonComparison(value){
   for(const item of installed)item.precision?.setComparison?.(value);
  },
  setWaveCoveComparison(value){
   for(const item of installed)item.waveCove?.setComparison?.(value);
  },
  setArchOpticsComparison(value){
   for(const item of installed)item.archOptics?.setComparison?.(value);
  },
  setCinematicMetalComparison(values){
   for(const item of installed)item.cinematic?.setComparison?.(values);
  },
  stats(){return {
   active:true,version:"0.28.1",track,
   trueSharedSource:"Skyline 0.26.5 real installer",
   actualRenderer:TRUE_SHARED_RENDERER_0281.renderer,
   originalGeometryAndFixtureAuthoring:true,
   commonGGX:true,commonMetalAndLocalResponse:true,
   sourceModules:modules.length,coverageMeters:modules.reduce((n,m)=>n+m.meters,0),
   startupFrameOptimization02897:{
    active:fastFrames02897,
    moduleMetrics:startupModuleMetrics02897,
    physicalRouteCalls:startupModuleMetrics02897.reduce((n,x)=>
     n+(x.sampler?.poseCalculations??0),0),
    avoidedRouteCalls:startupModuleMetrics02897.reduce((n,x)=>
     n+(x.sampler?.substitutedEvaluations??0),0),
    frameBuffersRetained:0,originalArtPreserved:true,
    geometryAndGameplayUnchanged:true
   },
   moduleMeters:modules[0]?.meters??0,lowMemory:!!lowMemory,
   detachedRoadMaterials:0,legacyRoadResponseOmitted:!!omitLegacyRoadResponse,
   omittedLegacyRoadBatches:omitLegacyRoadResponse&&!lowMemory?installed.length:0,
   physicalModules:installed.filter(x=>
    x.source.stats?.().trueMetal0260P2NativeGGX).length,
   commonResponseModules:installed.filter(x=>x.metal.active).length,
   authentic0265WallModules:installed.filter(x=>x.finish?.active).length,
   archFootAssembly0287:{
    active:archFeet0287,
    sourceModules:installed.filter(x=>x.archFoot?.active).length,
    sourceFixtures:installed.reduce((n,x)=>n+
     (x.archFoot?.stats?.().fixtures||0),0),
    verticalQuads:installed.reduce((n,x)=>n+
     (x.archFoot?.stats?.().verticalLightQuads||0),0),
    horizontalQuads:installed.reduce((n,x)=>n+
     (x.archFoot?.stats?.().horizontalLightQuads||0),0),
    mountedSourceBatches:installed.filter(x=>
     x.archFoot?.stats?.().darkBaseStructuralBatches===1).length,
    duplicateFootMeshes:0,lightsAdded:0,collidersAdded:0,
    sourceProfileReused:true,gripUnchanged:true,pmremUnchanged:true,
    lowMemory:!!lowMemory
   },
   cinematicMetal0289:{
    active:cinematicMetal0289,
    sourceModules:installed.filter(x=>x.cinematic?.active).length,
    physicalCoats:installed.reduce((n,x)=>n+(x.cinematic?.stats?.().nativePhysicalCoats||0),0),
    substrates:installed.reduce((n,x)=>n+(x.cinematic?.stats?.().nativeSubstrates||0),0),
    strength:installed[0]?.cinematic?.stats?.().strength??{contrast:0,strips:0},
    addedLights:0,addedMeshes:0,addedTextures:0,
    addedRenderPasses:0,addedBRDFSamples:0,
    originalGGX:true,originalPMREM:true,original0286:true,
    original0287:true,original0288:true,lowMemory:!!lowMemory,
    originalPhysicsUntouched:true,originalGripUntouched:true
   },
   precisionNeon0288:{
    active:precisionNeon0288,
    sourceModules:installed.filter(x=>x.precision?.active).length,
    physicalCoats:installed.reduce((n,x)=>n+(x.precision?.stats?.().coats||0),0),
    cyanSources:installed.filter(x=>x.precision?.stats?.().realCove===1).length,
    archFootSources:installed.filter(x=>x.precision?.stats?.().realArchFoot===1).length,
    strength:installed[0]?.precision?.stats?.().strength??0,
    addedLights:0,addedMeshes:0,addedTextures:0,
    addedRenderPasses:0,addedReflectionSamples:0,
    originalGGX:true,originalPMREM:true,originalArchFoot0287:true,
    lowMemory:!!lowMemory,roadUntouched:true,shipUntouched:true,
    boostUntouched:true,gripUntouched:true,physicsUntouched:true
   },
   stableLuminous0286:{
    active:stableStrips0286,
    sourceModules:installed.filter(x=>x.stability?.active).length,
    physicalCoats:installed.reduce((n,x)=>
     n+(x.stability?.stats?.().physicalCoats||0),0),
    coveBatches:installed.filter(x=>
     x.stability?.stats?.().coveEmitterMaterials===1).length,
    amberFootBatches:installed.filter(x=>
     x.stability?.stats?.().amberFootMaterials===1).length,
    strength:installed[0]?.stability?.stats?.().strength??0,
    lowMemory:!!lowMemory,originalFixturePositions:true,
    originalPMREMKept:true,originalGGXKept:true,
    addedDrawCalls:0,addedLights:0,addedRenderPasses:0
   },
   sharedWave0285:{
    active:spatialWave0285,
    sourceModules:installed.filter(x=>x.wave?.active).length,
    patchedMaterials:installed.reduce((n,x)=>n+(x.wave?.materials||0),0),
    modules:spatialWave0285?installed.map(x=>x.wave?.stats?.()):[],
    exactSource:"zone-wave-v060 global front",circuitMeters:trackLength,
    localFixtureShadersPreserved:true
   },
   originalAmberFootBands:installed.reduce((n,x)=>n+(x.finish?.footBands||0),0),
   originalShortCyanInlays:installed.reduce((n,x)=>n+(x.finish?.lowEdgeSegments||0),0),
   waveCoupledWallCoves02895:{
    active:waveCove02895,
    modules:installed.filter(item=>item.waveCove?.active).length,
    physicalCoats:installed.reduce((n,item)=>n+
     (item.waveCove?.stats?.().physicalGGX??0),0),
    substrates:installed.reduce((n,item)=>n+
     (item.waveCove?.stats?.().substrates??0),0),
    sample:installed[0]?.waveCove?.stats?.()??null,
    originalSkylineSource:true,sharedSourcePipeline:true,
    changedDrawCalls:0,originalPhysics:true
   },
   premiumArchOptics02893:{
    active:premiumArch02893,
    sourceModules:installed.filter(x=>x.archOptics?.active).length,
    originalArches:installed.reduce((n,x)=>n+
     (x.archOptics?.stats?.().originalArchSegments||0),0),
    haloFeathered:installed.filter(x=>x.archOptics?.stats?.().haloFeathered).length,
    source:installed[0]?.archOptics?.stats?.()??null,
    sourceMeshReused:true,roadAndPhysicsUntouched:true,
    noNewDrawCalls:true,oldWallGuidesUntouched:true
   },
   ceilingFixtureCohesion02892:{
    active:ceilingFixtures02892,
    sourceModules:installed.filter(x=>x.ceiling?.active).length,
    cyanStrips:installed.reduce((n,x)=>n+(x.ceiling?.stats?.().cyanStrips||0),0),
    warmStrips:installed.reduce((n,x)=>n+(x.ceiling?.stats?.().warmStrips||0),0),
    removedTAccents:installed.reduce((n,x)=>n+
     (x.ceiling?.stats?.().removedTAccents||0),0),
    source:installed[0]?.ceiling?.stats?.()??null,
    noNewMeshes:true,noDynamicLights:true,noNewPasses:true,
    zoneFrontShared:true,originalSkylineIntact:true,physicsUntouched:true
   },
   straightOnlyCyan02891:{active:straightOnly02891,
    sourceModules:installed.length,
    litSegments:installed.reduce((n,x)=>n+(x.finish?.lowEdgeSegments||0),0),
    straightRanges:straightRanges02891?.map(x=>({from:x.from,to:x.to,id:x.id}))??[],
    bendClearanceMeters:straightOnly02891?12:0,
    originalAmberFootBandsUntouched:true,
    originalSourceMaterialsUntouched:true,curveInlaysRemoved:straightOnly02891},
   originalTrackUntouched:true,originalPhysicsUntouched:true,
   originalShipUntouched:true,originalGripUntouched:true,
   legacyVaultRendererUsed:false
  };},
  dispose(){
   if(disposed)return;disposed=true;
   for(const item of installed.reverse()){
    item.emissive?.dispose?.();
   item.colorWave?.forEach(x=>x.dispose());
   item.waveCove?.dispose?.();
    item.archOptics?.dispose?.();
    item.ceiling?.dispose?.();
    item.cinematic?.dispose?.();
    item.precision?.dispose?.();
    item.stability?.dispose?.();
    item.archFoot?.dispose?.();
    item.wave?.dispose?.();
    item.finish?.dispose?.();item.metal?.dispose?.();
    item.source?.dispose?.();
   }
   root.removeFromParent();
  }
 });
}
