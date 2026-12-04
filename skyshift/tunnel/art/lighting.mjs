// Diagnostic layer wrappers on the actual mounted Studio materials only.
// No changes to the game renderer or the original fixture geometry.
import {SOURCE_ROLES,SUBSTRATE_ROLES,LIGHT_ROLES,isConcept} from "./design.mjs";
import {CHROMATIC_SATIN,CHROMATIC_SATIN_GLSL,RICH_CHROMATIC_0352} from "./emissive-inlay.mjs";
import {TUNNEL_PROFILE_0211,TUNNEL_PORTALS_0211} from "../tunnel-megastructure-v0211.mjs";
const COMMON="#include <common>",BEGIN="#include <begin_vertex>",OUT="#include <opaque_fragment>";
const u=k=>"uStudio"+k[0].toUpperCase()+k.slice(1);
const any=keys=>keys.map(u).join("+");
export function classifySource(mesh){
 const n=mesh.name??"",g=mesh.geometry;
 if(n==="Studio Wide / Harmonized seam guide")return "guide";
 if(n==="Studio 1.3 / Crown spine")return "conceptSpine";
 if(n==="Studio 1.3 / Twin hex cores")return "conceptHex";
 if(n==="Studio 1.3.5 / Unified arch neon")return "concept-arch";
 if(g?.getAttribute("fixtureWarm02892"))return "fixture";
 if(n==="Tunnel / INTEGRATED_LIGHT"&&g?.getAttribute("archCoreMask02893"))return "arch-guide";
 if(n==="Tunnel / HALO")return "arch-halo";
 if(n.includes("warm portal practicals"))return "practical";
 if(n.includes("native straight ONLY cyan edge inlays"))return "edge";
 if(n.includes("original joined amber arch feet"))return "foot";
 return null;
}
export function classifyLayer(mesh){
 const source=classifySource(mesh);if(source)return source;
 if(mesh.name==="Studio 1.3 / Broad satin panels")return "conceptSurface";
 if(mesh.name==="Zone Ribbon · integrated PBR racing deck")return "road";
 if(mesh.name?.startsWith("SKYSHIFT 0.26.0 P2 / true physical "))return "physical";
 if(/^Tunnel \/ (HARDSURFACE_PANELS|CURVED_RIBS|CLOSED_SHELL|STRUCTURAL_CONDUITS)$/.test(mesh.name??""))return "substrate";
 return "other";
}
// The original arch core is emitted in portal/facet order. Each original
// halo quad is subdivided into three quads by 0.28.9.3. Keep the actual mask
// even on banked/chamber geometry, rather than thresholding world Y.
export function crownMask(count,halo=false){
 const facets=TUNNEL_PROFILE_0211.length-12,stride=halo?18:6;
 const archCount=TUNNEL_PORTALS_0211.length*facets*stride;
 if(count<archCount||(halo&&count!==archCount))throw Error("Studio arch topology changed: "+count+"/"+archCount);
 const values=new Float32Array(count);
 for(let i=0;i<archCount;i++){
  const j=6+Math.floor(i/stride)%facets;
  if(j>=12&&j<=17)values[i]=1;
 }
 return values;
}
function exact(s,pattern,replace,what){
 if(!pattern.test(s))throw Error("Studio isolation anchor missing: "+what);
 return s.replace(pattern,replace);
}
// Gate real substrate source masks before the existing graphite + light
// calculation. These are legacy stylized shader layers, not a path tracer.
// The base layer includes the original neutral finish and unseparated relief.
export function patchSubstrateIsolation(fragment){
 let f=fragment;
 for(const [name,role] of [["m25Wall","wallBounce"],["m25Roof","roofBounce"],["m25Portal","portalBounce"],["d26UpperCove","coveBounce"]]){
  const pattern=new RegExp("(float "+name+"\\s*=\\s*[^;]+);");
  f=exact(f,pattern,"$1*"+u(role)+";",name);
 }
 f=exact(f,/float m25Wall=/, "m25Graphite*="+u("base")+";\nfloat m25Wall=","graphite");
 f=exact(f,/vec3 d26Graphite=/,"d26Micro*="+u("base")+";\nvec3 d26Graphite=","micro relief");
 // Suppress residual coupled material/atlas response in source-only mode.
 return f;
}
export function patchPhysicalIsolation(fragment){
 let taps=0;
 let f=fragment.replace(/RE_Direct\(pbrFixture0260,geometryPosition/g,match=>{
  const role=taps++===0?"coldGGX":"warmGGX";
  return "pbrFixture0260.color*="+u(role)+";\n"+match;
 });
 if(taps!==2)throw Error("Studio expected two native fixture taps, got "+taps);
 for(const [name,role] of [["l261Cool","coldGGX"],["l261Warm","warmGGX"]]){
  const anchor="RE_Direct("+name+",geometryPosition";
  if(!f.includes(anchor))throw Error("Studio native GGX tap missing: "+name);
  f=f.replaceAll(anchor,name+".color*="+u(role)+";\n"+anchor);
 }
 return f;
}
export function patchRoadIsolation(fragment){
 // Existing native road emissive and diffuse sums, before outgoing light.
 // The named GGX/reflection controllers are independently gated at source.
 const anchor=/vec3 outgoingLight\s*=\s*totalDiffuse\s*\+\s*totalSpecular\s*\+\s*totalEmissiveRadiance\s*;/;
 return exact(fragment,anchor,match=>"totalEmissiveRadiance*="+u("roadEmission")+";\ntotalDiffuse*="+u("roadBase")+";\n"+match,"road radiance");
}
export function installStudioLighting(THREE,root,design,module){
 const uniforms=Object.fromEntries([...LIGHT_ROLES.map(k=>[u(k),{value:1}]),["uStudioGain",{value:1}],["uStudioTwin",{value:0}],["uStudioHalf",{value:0}],["uStudioWideGuide",{value:0}],["uStudioRich0352",{value:0}]]);
 const materialUniforms={uLabNativeCore:{value:1},uLabNativeHalo:{value:1}};
 const counts=Object.fromEntries(LIGHT_ROLES.map(k=>[k,0])),compiled={},inventory=[];
 const entries=[],seen=new Map(),depthBias=[];
 root.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.geometry||!mesh.material)return;
  const role=classifyLayer(mesh),m=mesh.material;
  const source=classifySource(mesh);
  const roles=role==="fixture"?["roof","wall"]:role==="arch-guide"?["arch","crown","guide"]:(role==="arch-halo"||role==="concept-arch")?["arch","crown"]:role==="substrate"?SUBSTRATE_ROLES:role==="physical"?["coldGGX","warmGGX","pmrem"]:role==="road"?["roadBase","roadEmission","roadNative","roadArch","roadCeiling","roadSpill","roadCinematic"]:role==="conceptHex"?["conceptHex","conceptSlash"]:[role];
  for(const k of roles)counts[k]++;
  inventory.push({name:mesh.name,type:m.type,role,layers:[...roles],vertices:mesh.geometry.getAttribute("position")?.count??0,visible:mesh.visible});
  if(role==="arch-guide"||role==="arch-halo"){
   const g=mesh.geometry,values=crownMask(g.getAttribute("position").count,role==="arch-halo");
   g.setAttribute("studioCrown",new THREE.BufferAttribute(values,1));
   entries.push(()=>g.deleteAttribute("studioCrown"));
  }
  if(seen.has(m)){if(seen.get(m)!==role)throw Error("Studio shared material crosses different roles");return;}
  seen.set(m,role);
  if(role==="arch-guide"||role==="arch-halo"||role==="conceptSpine"||role==="conceptHex"||role==="concept-arch"||role==="guide"){
   const saved={polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits};
   depthBias.push({m,saved});entries.push(()=>Object.assign(m,saved));
  }
  const old=m.onBeforeCompile,key=m.customProgramCacheKey;
  const arch="mix(uStudioArch,uStudioCrown,vStudioCrown)";
  const mask=role==="fixture"?"mix(uStudioRoof,uStudioWall,vF92Warm)":role==="arch-guide"?"mix(uStudioGuide,"+arch+",vA93Shape)":role==="arch-halo"?arch:role==="concept-arch"?"mix(uStudioArch,uStudioCrown,vTwinUV.y)":role==="conceptHex"?"mix(uStudioConceptHex,uStudioConceptSlash,step(.5,twinW.g))":u(role);
  m.onBeforeCompile=function(shader,renderer){
   old.call(this,shader,renderer);
   if(!shader.fragmentShader.includes(OUT)||!shader.fragmentShader.includes(COMMON))throw Error("Studio source shader anchors unavailable: "+role);
   let f=shader.fragmentShader.replace(COMMON,COMMON+"\n"+Object.keys({...uniforms,...materialUniforms}).map(k=>"uniform float "+k+";").join("\n"));
   if(role==="arch-guide"||role==="arch-halo"){
    shader.vertexShader=shader.vertexShader.replace(COMMON,COMMON+"\nattribute float studioCrown;\nvarying float vStudioCrown;").replace(BEGIN,BEGIN+"\nvStudioCrown=studioCrown;");
    f=f.replace(COMMON,COMMON+"\nvarying float vStudioCrown;");
   }
   let output;
   if(source)output="float studioVisible="+mask+";\nif(studioVisible<.5||uStudioGain<.001)discard;\noutgoingLight*=uStudioGain;";
   else if(role==="substrate"){
    f=patchSubstrateIsolation(f);
    if(f.includes("varying float vRebirthTrack;")){
     const kept=TUNNEL_PORTALS_0211.filter((_,i)=>i%2===0).map(p=>"studioKept=min(studioKept,abs(vRebirthTrack-"+(p+1.08).toFixed(2)+"));").join("\n");
     const removed=TUNNEL_PORTALS_0211.filter((_,i)=>i%2===1).map(p=>"studioRemoved=min(studioRemoved,abs(vRebirthTrack-"+(p+1.08).toFixed(2)+"));").join("\n");
     f=exact(f,/(float m25Portal=[^;]+;)/,match=>match+"\nfloat studioKept=1000.0,studioRemoved=1000.0;\n"+kept+"\n"+removed+"\nm25Portal*=mix(1.0,1.0-smoothstep(-1.0,1.0,studioKept-studioRemoved),uStudioHalf);","half portal substrate");
    }
    output="if("+any(SUBSTRATE_ROLES)+"<.5)outgoingLight=vec3(0.0);";
   }else if(role==="physical"){
    f=patchPhysicalIsolation(f);
    output="if("+any(["coldGGX","warmGGX","pmrem"])+"<.5)outgoingLight=vec3(0.0);";
   }else if(role==="road"){
    f=patchRoadIsolation(f);
    if(module&&f.includes("float a93Window=clamp(vA93Window,0.0,1.0);")){
     const modules=Array.isArray(module)?module:[module];
     const dist=(i,name)=>modules.flatMap(m=>TUNNEL_PORTALS_0211.filter((_,j)=>j%2===i).map(p=>name+"=min("+name+",abs(vTrackCoord.x-"+(m.start+(p+.61)*m.meters/m.sourceMeters).toFixed(3)+"));")).join("\n");
     f=f.replace("float a93Window=clamp(vA93Window,0.0,1.0);","float a93Window=clamp(vA93Window,0.0,1.0);\nfloat studioRoadKept=10000.0,studioRoadRemoved=10000.0;\n"+dist(0,"studioRoadKept")+"\n"+dist(1,"studioRoadRemoved")+"\na93Window*=mix(1.0,1.0-smoothstep(-1.0,1.0,studioRoadKept-studioRoadRemoved),uStudioHalf);");
    }
    output="if("+any(roles)+"<.5)outgoingLight=vec3(0.0);";
   }else if(role==="conceptSurface")output="outgoingLight*=uStudioConceptSurface;";
   else output="outgoingLight*=uStudioOther;";
   // The new arch replaces (not overlays) the native narrow core and halo.
   // The original guide, foot and all their material/color code stay intact.
   if(role==="arch-guide")output+="\nif(uStudioTwin>.5&&vA93Shape>.5)discard;\nif(uStudioWideGuide>.5&&vA93Shape<.5)discard;";
   if(role==="arch-halo")output+="\nif(uStudioTwin>.5)discard;";
   // Reuse the native colored foot core/halo alpha and straight edge intensity.
   // Lift HDR radiance, not opacity or the underlying wave color assignment.
   if(role==="foot")output+="\nif(uStudioTwin>.5){float k=smoothstep(.42,.76,diffuseColor.a);float p=max(.001,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)));vec3 hue=outgoingLight/p;outgoingLight=outgoingLight*(1.0+.85*(1.0-k))*mix(uLabNativeHalo,uLabNativeCore,k)+k*(hue*2.35+mix(hue,vec3(1.0),.48)*2.70)*uStudioGain*uLabNativeCore;}";
   if(role==="edge")output+="\nif(uStudioTwin>.5){float p=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));float k=smoothstep(.12,.65,p);vec3 hue=outgoingLight/max(p,.001);outgoingLight=outgoingLight*1.38*mix(uLabNativeHalo,uLabNativeCore,k)+k*mix(hue,vec3(1.0),.24)*1.20*uStudioGain*uLabNativeCore;}";
   if(role==="substrate"&&mesh.name==="Tunnel / CLOSED_SHELL"){
    if(!f.includes("varying vec2 vNeonLocalSection;")||!f.includes("varying float vRebirthTrack;")||!f.includes("vec3 rebirthPalette()"))throw Error("Studio shoulder spill source coordinates missing");
    // Native source-space arc is already remapped by the shared 0.28.5
    // wave adapter. Only Wide's non-driving shoulders receive this finish.
    if(!f.includes("vaultSignedWave0285(vRebirthTrack,uRebirthFront)"))throw Error("Chromatic floor needs synchronized native wave coordinates");
    f=f.replace(COMMON,COMMON+"\n"+CHROMATIC_SATIN_GLSL);
    output+="\nif(uStudioWideGuide>.5&&uStudioBase>.5){float cSide=abs(vNeonLocalSection.x);float cFloor=(1.0-smoothstep(.7,3.0,vNeonLocalSection.y))*smoothstep(12.5,16.0,cSide);float cSigned=vaultSignedWave0285(vRebirthTrack,uRebirthFront);outgoingLight+=chromaticSatinHue(rebirthPalette())*cFloor*(mix("+CHROMATIC_SATIN.floorTint.toFixed(3)+","+RICH_CHROMATIC_0352.floorTint.toFixed(3)+",uStudioRich0352)+.40*("+CHROMATIC_SATIN.frontEnergy.toFixed(3)+"*chromaticSatinPulse(cSigned,uRebirthActive)+"+CHROMATIC_SATIN.afterglowEnergy.toFixed(3)+"*chromaticSatinTrail(cSigned,uRebirthActive)));}";
    compiled.chromaticFloor=(compiled.chromaticFloor??0)+1;
    const nearest=TUNNEL_PORTALS_0211.map((p,i)=>(i%2?"if(uStudioHalf<.5)":"")+"studioFootD=min(studioFootD,abs(vRebirthTrack-"+(p+.6).toFixed(2)+"));").join("\n");
    output+="\nif(uStudioTwin>.5&&uStudioRoadSpill>.5&&uStudioFoot>.5){float studioFootD=1000.0;\n"+nearest+"\nfloat side=abs(vNeonLocalSection.x);float floorMask=(1.0-smoothstep(.7,3.0,vNeonLocalSection.y))*smoothstep(12.5,16.0,side);float footPool=exp(-pow(studioFootD/4.7,2.0))*exp(-pow(abs(side-22.0)/4.2,2.0))*floorMask;vec3 floorTint=max(rebirthPalette(),vec3(0.0));floorTint/=max(.001,max(floorTint.r,max(floorTint.g,floorTint.b)));outgoingLight+=floorTint*footPool*.145*uStudioGain;}";
   }
   if(role==="arch-halo")output+="\noutgoingLight*=uLabNativeHalo;";
   if(["arch-guide","fixture","practical"].includes(role))output+="\noutgoingLight*=uLabNativeCore;";
   if(role==="foot"||role==="edge")output+="\nif(uStudioTwin<.5)outgoingLight*=mix(uLabNativeHalo,uLabNativeCore,smoothstep(.15,.80,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))));";
   shader.fragmentShader=f.replace(OUT,output+"\n"+OUT);
   Object.assign(shader.uniforms,uniforms,materialUniforms);compiled[role]=(compiled[role]??0)+1;
  };
  m.customProgramCacheKey=function(){return key.call(this)+"|studio-isolation-1324-"+role+(role==="road"&&module?"-"+(Array.isArray(module)?module:[module]).map(m=>m.start+":"+m.meters).join(","):"");};
  m.needsUpdate=true;entries.push(()=>{m.onBeforeCompile=old;m.customProgramCacheKey=key;m.needsUpdate=true;});
 });
 counts.bloom=1;counts.grade=1;
 function apply(d){
  for(const role of LIGHT_ROLES)uniforms[u(role)].value=d.lights[role]?1:0;
  uniforms.uStudioGain.value=d.sourceGain;materialUniforms.uLabNativeCore.value=d.material.neonCore;materialUniforms.uLabNativeHalo.value=d.material.neonHalo;
  uniforms.uStudioTwin.value=isConcept(d.concept)?1:0;
  uniforms.uStudioWideGuide.value=d.concept==="wide-vault"?1:0;
  uniforms.uStudioHalf.value=d.concept==="wide-vault"&&d.archCadence==="half"?1:0;
  for(const {m,saved} of depthBias)Object.assign(m,isConcept(d.concept)?{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}:saved);
 }
 apply(design);
 return {apply,setRichAtmosphere(on){uniforms.uStudioRich0352.value=on?1:0;},counts,inventory,stats:()=>({counts:{...counts},compiled:{...compiled},inventory,materialUniforms:Object.fromEntries(Object.entries(materialUniforms).map(([k,v])=>[k,v.value])),uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,v])=>[k,v.value]))}),dispose(){for(const f of entries.reverse())f();}};
}
// Ray inspection uses actual triangle attributes; it reports mesh candidates,
// not the shader's final pixel contribution (transparent layers may overlap).
export function hitLayer(hit){
 const mesh=hit.object,g=mesh.geometry,i=hit.face?.a,role=classifyLayer(mesh);
 const attr=k=>i===undefined?undefined:g.getAttribute(k)?.getX(i);
 if(role==="fixture")return attr("fixtureWarm02892")>.5?"wall":"roof";
 if(role==="arch-guide"&&attr("archCoreMask02893")<.5)return "guide";
 if(role==="arch-guide"||role==="arch-halo")return attr("studioCrown")>.5?"crown":"arch";
 if(role==="conceptHex"&&attr("color")!==undefined&&g.getAttribute("color").getY(i)>.5)return "conceptSlash";
 if(role==="concept-arch")return i!==undefined&&g.getAttribute("uv")?.getY(i)>.5?"crown":"arch";
 return role;
}
