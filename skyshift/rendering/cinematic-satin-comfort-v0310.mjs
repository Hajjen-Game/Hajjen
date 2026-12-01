// 0.30.10 opt-in visual comfort profile, layered over Classic only.
export const SATIN_0310=Object.freeze({
 version:"0.30.10",tunnelRoughness:.69,tunnelMetalness:.68,tunnelDirectSpecular:.65,
 tunnelPmrem:.68,roadRoughness:.51,roadMetalness:.86,roadDirectSpecular:.72,
 roadIndirectSpecular:.76,tunnelSaturation:1.22,roadSaturation:1.12,
 sourceSaturation:1.20,bloomStrength:.83,bloomRadius:1.08,bloomThreshold:1.05
});
// Soft Satin is an independent profile relative to Classic, not cumulative.
export const SOFT_SATIN_03101=Object.freeze({
 ...SATIN_0310,version:"0.30.10.1",tunnelRoughness:.80,tunnelMetalness:.50,
 tunnelDirectSpecular:.45,tunnelPmrem:.48,roadRoughness:.61,roadMetalness:.76,
 roadDirectSpecular:.55,roadIndirectSpecular:.62,bloomStrength:.72,
 bloomRadius:1.12,bloomThreshold:1.08,clearcoatRoughness:.78,highlightCompression:.25
});
export function satinComfortMode0310(search=""){
 const q=new URLSearchParams(search),mode=q.get("visualComfort");
 if(q.get("v")!=="0.30.8"||!["vault","rift"].includes(q.get("track"))||["neon","hybrid","rebuild"].includes(q.get("emissiveTunnel")))return "classic";
 return ["satin","soft-satin"].includes(mode)?mode:"classic";
}
export function satinComfortEnabled0310(search=""){return satinComfortMode0310(search)!=="classic";}
// The architecture experiment is strictly layered on the accepted Soft Satin.
export function zoneGeometryEnabled0311(search=""){
 return satinComfortMode0310(search)==="soft-satin"&&new URLSearchParams(search).get("zoneGeometry")==="1";
}
// A final source-only refinement: never inherit the rejected broad-panel geometry.
export function sourceClarityEnabled03111(search=""){
 return satinComfortMode0310(search)==="soft-satin"&&!zoneGeometryEnabled0311(search)&&new URLSearchParams(search).get("sourceClarity")==="1";
}
function profileFor(mode){
 if(mode==="satin")return SATIN_0310;
 if(mode==="soft-satin")return SOFT_SATIN_03101;
 throw Error("invalid satin comfort profile "+mode);
}
const PHYSICAL="#include <lights_physical_fragment>",OUT="#include <opaque_fragment>";
const SPEC="vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;";
const num=x=>x.toFixed(3);
function exact(s,anchor,code){
 if(s.split(anchor).length!==2)throw Error("0.30.10 native shader anchor missing/ambiguous: "+anchor);
 return s.replace(anchor,code);
}
function chroma(name,gain){
 return "float satinLuma"+name+"=dot("+name+",vec3(.2126,.7152,.0722));\n"+name+"=max(vec3(0.0),mix(vec3(satinLuma"+name+"),"+name+","+num(gain)+"));";
}
export function patchSatin0310(fragment,kind,mode="satin",profileOverride=null){
 const p=profileOverride??profileFor(mode);
 if(kind==="source")return exact(fragment,OUT,chroma("outgoingLight",p.sourceSaturation)+"\n"+OUT);
 if(!["tunnel","road"].includes(kind))throw Error("invalid satin role");
 const tunnel=kind==="tunnel",rough=tunnel?p.tunnelRoughness:p.roadRoughness,metal=tunnel?p.tunnelMetalness:p.roadMetalness;
 let f=exact(fragment,PHYSICAL,"roughnessFactor=max(roughnessFactor,"+num(rough)+");\nmetalnessFactor*="+num(metal)+";\n"+PHYSICAL);
 // After all actual finite-source BRDF contributions, before native total
 // specular and outgoing radiance. Keep diffuse energy and emission; the
 // later Skyshield / wave crest / guide compositing is not replaced.
 const lines=[
 "reflectedLight.directSpecular*="+num(tunnel?p.tunnelDirectSpecular:p.roadDirectSpecular)+";",
 ...(tunnel?[]:["reflectedLight.indirectSpecular*="+num(p.roadIndirectSpecular)+";"]),
 "#ifdef USE_CLEARCOAT",
 "clearcoatSpecularDirect*="+num(tunnel?p.tunnelDirectSpecular:p.roadDirectSpecular)+";",
 "#endif",
 SPEC,
 chroma("totalDiffuse",tunnel?p.tunnelSaturation:p.roadSaturation),
 chroma("totalSpecular",tunnel?p.tunnelSaturation:p.roadSaturation),
 // Soft-only highlight shoulder; preserve diffuse and emitted radiance.
 ...(tunnel&&p.highlightCompression?["float softSatinPeak=max(totalSpecular.r,max(totalSpecular.g,totalSpecular.b));","totalSpecular/=1.0+"+num(p.highlightCompression)+"*max(softSatinPeak-.20,0.0);"]:[])
 ];
 return exact(f,SPEC,lines.join("\n"));
}
export function installSatinComfort0310({enabled=false,mode="satin",tunnel,road,pmrem,pipeline,profileOverride=null}={}){
 if(!enabled)return {active:false,stats:()=>({active:false,mode:"classic"}),dispose(){}};
 if(!tunnel?.root?.traverse||!road?.isMeshStandardMaterial||!pmrem?.active||!pipeline?.bloom)throw Error("0.30.10 existing shared optics required");
 const p=profileOverride??profileFor(mode),bloom=pipeline.bloom,oldBloom={strength:bloom.strength,radius:bloom.radius,threshold:bloom.threshold};
 const seen=new Set(),entries=[],undo=[];
 const counts={tunnel:0,road:0,source:0},compiled={tunnel:0,road:0,source:0};
 function add(m,kind){if(!m||seen.has(m))return;seen.add(m);entries.push({m,kind});counts[kind]++;}
 tunnel.root.traverse(obj=>{
  if(!obj.isMesh)return;
  const m=obj.material,n=obj.name||"";
  if(n.startsWith("SKYSHIFT 0.26.0 P2 / true physical ")&&m?.isMeshPhysicalMaterial)add(m,"tunnel");
  else if(m?.isMeshBasicMaterial&&(/Tunnel \/ (INTEGRATED_LIGHT|HALO)$|stable cyan cove emitters|original joined amber arch feet|native straight ONLY cyan edge inlays/.test(n)))add(m,"source");
 });
 add(road,"road");
 if(!counts.tunnel||!counts.source)throw Error("0.30.10 original native coats and emitters not found");
 let disposed=false;
 try{
  for(const {m,kind} of entries){
   const before=m.onBeforeCompile,key=m.customProgramCacheKey,oldClear=m.clearcoatRoughness;
   m.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer);
    shader.fragmentShader=patchSatin0310(shader.fragmentShader,kind,mode,profileOverride);compiled[kind]++;
   };
   m.customProgramCacheKey=function(){return key.call(this)+"|cinematic-satin-"+(mode==="soft-satin"?"03101":"0310")+"-"+kind+(profileOverride?"|studio-"+JSON.stringify(profileOverride):"");};
   if(kind==="tunnel"&&Number.isFinite(oldClear))m.clearcoatRoughness=Math.max(oldClear,p.clearcoatRoughness??.65);
   m.needsUpdate=true;
   undo.push(()=>{m.onBeforeCompile=before;m.customProgramCacheKey=key;if(Number.isFinite(oldClear))m.clearcoatRoughness=oldClear;m.needsUpdate=true;});
  }
  pmrem.setTunnelComfort(p.tunnelPmrem);undo.push(()=>pmrem.setTunnelComfort(1));
  bloom.strength=oldBloom.strength*p.bloomStrength;
  bloom.radius=Math.min(1,oldBloom.radius*p.bloomRadius);
  bloom.threshold=oldBloom.threshold*p.bloomThreshold;
  undo.push(()=>Object.assign(bloom,oldBloom));
 }catch(e){for(const f of undo.reverse())f();throw e;}
 return {active:true,stats:()=>({active:true,mode,version:p.version,profile:p,counts:{...counts},compiled:{...compiled},
  bloomBefore:oldBloom,bloom:{strength:bloom.strength,radius:bloom.radius,threshold:bloom.threshold},
  pmrem:pmrem.stats(),addedPasses:0,addedLights:0,addedMeshes:0}),dispose(){if(disposed)return;disposed=true;for(const f of undo.reverse())f();}};
}
