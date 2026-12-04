import test from "node:test";import assert from "node:assert/strict";
import {defaultDesign,normalizeDesign,materialProfile,readDesign,saveDesign,STORAGE_KEY,LIGHT_ROLES,SOURCE_ROLES,isolatedDesign} from "../../studio/design.mjs";
import {SOFT_SATIN_03101} from "../../rendering/cinematic-satin-comfort-v0310.mjs";
test("Studio profile defaults match approved Soft Satin exactly and bounds untrusted exports",()=>{
 assert.deepEqual(materialProfile(defaultDesign()),SOFT_SATIN_03101);
 const p=normalizeDesign({zone:200,section:"unknown",sourceGain:-2,lights:{roof:false,arch:"off"},material:{tunnelRoughness:8,tunnelPmrem:-1,bloomStrength:NaN}});
 assert.equal(p.section,"entry");assert.equal(p.zone,8);assert.equal(p.sourceGain,0);assert.equal(p.lights.roof,false);assert.equal(p.lights.arch,true);assert.equal(p.material.tunnelRoughness,1);assert.equal(p.material.tunnelPmrem,0);assert.equal(p.material.bloomStrength,SOFT_SATIN_03101.bloomStrength);
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};assert.equal(saveDesign(storage,p),true);assert.deepEqual(readDesign(storage),p);assert.deepEqual([...store.keys()],[STORAGE_KEY]);assert.equal(saveDesign(null,p),false);assert.equal(SOURCE_ROLES.length,8);assert.ok(LIGHT_ROLES.length>20);
});

test("1.1 isolates transiently without rewriting saved designs and migrates arch switches",()=>{
 const d=normalizeDesign({schema:1,lights:{arch:false,roof:false}});assert.equal(d.lights.crown,false);assert.equal(d.lights.roofBounce,true);assert.equal(d.schema,5);assert.equal(d.studio,"1.3.25");assert.equal(d.concept,"original");assert.deepEqual(d.layout,{openRoof:false,hexWall:false});
 const before=JSON.stringify(d),off=isolatedDesign(d,"off"),solo=isolatedDesign(d,"crown");assert.ok(Object.values(off.lights).every(v=>!v));assert.deepEqual(Object.keys(solo.lights).filter(k=>solo.lights[k]),["crown"]);assert.equal(JSON.stringify(d),before);assert.throws(()=>isolatedDesign(d,"unknown"));
});

import {nearestFacet,makePanelIndices,HEX_SPAN,roofRows} from "../../studio/layout.mjs";
import {sampleStructuralFacet} from "../../tunnel/structural-tunnel-v0213.mjs";
test("layout options migrate safely and keep isolation transient",()=>{
 const d=normalizeDesign({layout:{openRoof:true,hexWall:"yes"}});assert.deepEqual(d.layout,{openRoof:true,hexWall:false});assert.deepEqual(isolatedDesign(d,"off").layout,d.layout);
});
test("panel triangle filtering is intrinsic, bounded and reversible by index",()=>{
 const tris=[[13,50],[16,80],[7,165],[7,80],[8,165],[14,50]];
 const coords=tris.flatMap(([j,s])=>[.15,.5,.85].map(t=>sampleStructuralFacet(s,j,t,.35)));
 const a={count:coords.length,getX:i=>coords[i][1],getY:i=>coords[i][2]},s={count:coords.length,getX:i=>coords[i][0]};
 for(let i=0;i<tris.length;i++){const [j,arc]=tris[i];const [,x,y]=coords[i*3+1];assert.equal(nearestFacet(arc,x,y),j);}
 const index=makePanelIndices(a,s,roofRows(false),true,true);assert.equal(index.roofRemoved,2);assert.equal(index.hexRemoved,1);assert.deepEqual(Array.from(index.indices),[9,10,11,12,13,14,15,16,17]);
 assert.ok(HEX_SPAN[0]<165&&HEX_SPAN[1]>165);assert.equal(roofRows(true).length,2);
});

import {buildTwinHexData,HEX_RADIUS,CONCEPT_HEX_SPAN} from "../../studio/twin-hex.mjs";
test("concept selection migrates and survives isolation and export",()=>{
 const d=normalizeDesign({concept:"twin-hex",layout:{openRoof:true,hexWall:true}});assert.equal(d.concept,"twin-hex");assert.equal(isolatedDesign(d,"off").concept,d.concept);assert.equal(normalizeDesign({concept:"unknown"}).concept,"original");
});
test("Twin Hex uses bounded batched surface data, two mirrored large fields and a crown",()=>{
 const data=buildTwinHexData((s,x,y)=>({x,y,z:s}));
 assert.ok(HEX_RADIUS>=1.8);assert.ok(CONCEPT_HEX_SPAN[1]-CONCEPT_HEX_SPAN[0]>20&&CONCEPT_HEX_SPAN[1]-CONCEPT_HEX_SPAN[0]<30);
 assert.equal(data.fields,2);assert.ok(data.cellsPerSide>=5&&data.cellsPerSide<=28);assert.ok(data.spineSegments>=9);
 for(const a of [data.panels,data.spine,data.hex,data.arch]){assert.ok(a.p.length>0&&a.p.length%9===0);assert.equal(a.p.length,a.c.length);assert.equal(a.p.length/3,a.arc.length);assert.equal(a.uv.length,a.arc.length*2);assert.equal(a.local.length,a.arc.length*2);assert.ok(a.local.every(Number.isFinite));assert.ok(a.uv.every(Number.isFinite));assert.ok(a.p.every(Number.isFinite));assert.ok(a.arc.every(x=>x>=0&&x<=368));}
 assert.ok(data.hex.p.some((x,i)=>i%3===0&&x< -20));assert.ok(data.hex.p.some((x,i)=>i%3===0&&x>20));
});

import {selectConcept,CONCEPT_OFF,CONCEPT_GAIN,CONCEPT_MATERIAL} from "../../studio/design.mjs";
test("1.3.1 curated preset, migration, persistence and exact original optics restoration",()=>{
 const d=normalizeDesign({lights:{wall:false,roof:true},sourceGain:1.25,material:{tunnelRoughness:.65}});
 const old=JSON.stringify({lights:d.lights,sourceGain:d.sourceGain,material:d.material});
 selectConcept(d,"twin-hex");for(const k of CONCEPT_OFF)assert.equal(d.lights[k],false,k);
 for(const k of ["arch","crown","edge","foot","roadArch","roadSpill","conceptSurface","conceptSpine","conceptHex","roadBase","roadEmission","bloom"])assert.equal(d.lights[k],true,k);
 assert.equal(d.sourceGain,CONCEPT_GAIN);assert.equal(d.material.bloomStrength,CONCEPT_MATERIAL.bloomStrength);
 d.lights.guide=true;d.sourceGain=.91;
 const saved=normalizeDesign(JSON.parse(JSON.stringify(d)));assert.deepEqual(saved,d);assert.equal(isolatedDesign(saved,"off").originalOptics.sourceGain,1.25);
 selectConcept(saved,"original");assert.equal(JSON.stringify({lights:saved.lights,sourceGain:saved.sourceGain,material:saved.material}),old);
 const migrated=normalizeDesign({schema:4,concept:"twin-hex",sourceGain:1.1});assert.equal(migrated.lights.guide,false);assert.equal(migrated.originalOptics.sourceGain,1.1);
 selectConcept(migrated,"twin-hex",{reset:true});assert.equal(migrated.originalOptics.sourceGain,1.1);
});

import {hexDistance,SKYSHIELD_HEX_GLSL,STUDIO_INLAY_GLSL} from "../../studio/emissive-inlay.mjs";
import {readFileSync} from "node:fs";
test("Studio uses actual Skyshield lattice and derivative AA, with a continuous hex material surface",()=>{
 const road=readFileSync(new URL("../../rendering/road/skyshield-surface.mjs",import.meta.url),"utf8");
 assert.ok(road.includes(SKYSHIELD_HEX_GLSL.trim()));
 assert.ok(STUDIO_INLAY_GLSL.includes("fwidth(p.x)"));assert.ok(STUDIO_INLAY_GLSL.includes(".47*rim+.48*hot"));
 assert.ok(Math.abs(hexDistance(0,0))<1e-12);assert.ok(Math.abs(hexDistance(.5,0)-.5)<1e-6);
 for(let x=-1.1;x<1.1;x+=.13)for(let y=-1.1;y<1.1;y+=.17){
  assert.ok(Math.abs(hexDistance(x,y)-hexDistance(x+1,y+1.7320508))<1e-6);
  assert.ok(hexDistance(x,y)<=.500001);
 }
 const data=buildTwinHexData((s,x,y)=>({x,y,z:s}));assert.ok(data.hex.p.length/9<3000);
 assert.ok(data.hex.uv.some(v=>v<0)&&data.hex.uv.some(v=>v>1));
});

import {satinSpillWeights,LIGHT_HIERARCHY} from "../../studio/twin-hex.mjs";
test("1.3.3 local spill follows the actual source bays, not uniform ambient",()=>{
 const near=satinSpillWeights(156.6,10),far=satinSpillWeights(177,10);
 assert.ok(near.arch>far.arch*3);
 assert.ok(satinSpillWeights(177,15).spine>satinSpillWeights(177,7).spine);
 assert.ok(satinSpillWeights(177,8).hex>satinSpillWeights(100,8).hex*10);
 for(let s=0;s<=368;s+=2)for(let f=0;f<=30;f++){
  const w=satinSpillWeights(s,f);
  assert.ok(Object.values(w).every(v=>Number.isFinite(v)&&v>=0&&v<.2));
  if(f<15&&s<=325)assert.ok(Math.abs(w.hex-satinSpillWeights(s+42,30-f).hex)<1e-10);
 }
 assert.ok(LIGHT_HIERARCHY.spineGain>LIGHT_HIERARCHY.sideGain);
 assert.ok(STUDIO_INLAY_GLSL.includes("float edge=max(0.0,.5-dist)"));
 assert.ok(STUDIO_INLAY_GLSL.includes("vec2 aa=clamp(fwidth(p)"));
});

import {previewPixelRatio} from "../../studio/preview-quality.mjs";
import {PANEL_DEPTH,RIGHT_HEX_SPAN} from "../../studio/twin-hex.mjs";
test("Studio 1.3.4 bounded higher DPI and recessed staggered inlays",()=>{
 assert.equal(previewPixelRatio(3,360,400,true),1.5);
 assert.equal(previewPixelRatio(3,360,400,false),2);
 assert.equal(previewPixelRatio(1,360,400,false),1);
 for(const low of [false,true]){const r=previewPixelRatio(3,1920,1080,low);assert.ok(r*r*1920*1080<=(low?850000:1600000)+.001);}
 assert.ok(PANEL_DEPTH.back<PANEL_DEPTH.hex&&PANEL_DEPTH.hex<PANEL_DEPTH.face&&PANEL_DEPTH.edge<PANEL_DEPTH.face);
 assert.equal(RIGHT_HEX_SPAN[0]-CONCEPT_HEX_SPAN[0],42);
 const data=buildTwinHexData((s,x,y)=>({x,y,z:s}));
 for(let i=0;i<data.hex.arc.length;i++){const span=data.hex.p[i*3]<0?CONCEPT_HEX_SPAN:RIGHT_HEX_SPAN;assert.ok(data.hex.arc[i]>=span[0]&&data.hex.arc[i]<=span[1]);}
 assert.ok(data.panels.p.length/9<50000);
 assert.ok(STUDIO_INLAY_GLSL.includes("studioCoverage"));assert.ok(STUDIO_INLAY_GLSL.includes("smoothstep(.12,.70,footprint)"));
});

import {ARCH_PROFILE} from "../../studio/twin-hex.mjs";
import {ARCH_FOOT_0287} from "../../tunnel/arch-foot-light-assembly-v0287.mjs";
import {TUNNEL_PROFILE_0211,TUNNEL_PORTALS_0211,tunnelProfilePoint0211} from "../../tunnel/tunnel-megastructure-v0211.mjs";
test("1.3.5 continuous source width matches upright foot without replacing its palette or geometry",()=>{
 assert.equal(ARCH_PROFILE.coreWidth,ARCH_FOOT_0287.longitudinalEmitterWidth);
 assert.equal(ARCH_PROFILE.coreWidth,.52);
 assert.equal(ARCH_PROFILE.haloWidth,ARCH_GLOW.haloWidth);assert.equal(ARCH_PROFILE.haloWidth,3.20);
 const a=buildTwinHexData((s,x,y)=>({x,y,z:s})).arch;
 assert.equal(a.arc.length,TUNNEL_PORTALS_0211.length*20*6);
 let side=0,crown=0;
 for(let i=0;i<a.arc.length;i+=6){
  const kind=a.uv[i*2+1];
  if(kind===1)crown++;else side++;
  for(let j=0;j<6;j++)assert.equal(a.uv[(i+j)*2+1],kind);
  assert.ok(Math.max(...a.arc.slice(i,i+6))-Math.min(...a.arc.slice(i,i+6))<=ARCH_PROFILE.haloWidth+1e-8);
 }
 assert.equal(crown,TUNNEL_PORTALS_0211.length*6);assert.equal(side,TUNNEL_PORTALS_0211.length*14);
 assert.ok(STUDIO_INLAY_GLSL.includes("studioCoverage(s,.26,aa)"));
 assert.ok(PANEL_DEPTH.face-PANEL_DEPTH.hex>.30);
});

import {ARCH_GLOW,resolvedArchCenter} from "../../studio/emissive-inlay.mjs";
test("1.3.6 local HDR core drives the existing bloom threshold without widening the core or lifting mid-bay ambient",()=>{
 // Approximate saturated colors in linear RGB: test worst-case channel
 // colors against the existing low/high Studio bloom multiplier 1.08.
 for(const tint of [[1,0,0],[0,0,1],[1,0,1],[0,1,1],[0,1,0]]){
  const c=resolvedArchCenter(tint,CONCEPT_GAIN);
  const luma=c[0]*.2126+c[1]*.7152+c[2]*.0722;
  assert.ok(luma>1.38*CONCEPT_MATERIAL.bloomThreshold,JSON.stringify({tint,c,luma}));
  assert.ok(c.every(v=>Number.isFinite(v)&&v>=0&&v<6));
 }
 assert.equal(ARCH_PROFILE.coreWidth,.52);
 assert.equal(ARCH_PROFILE.haloWidth,3.20);
 assert.ok(satinSpillWeights(158,10).arch>satinSpillWeights(177,10).arch*10);
 assert.ok(satinSpillWeights(177,10).arch<.005);
 assert.ok(PANEL_DEPTH.face-PANEL_DEPTH.hex>=.40);
 assert.ok(STUDIO_INLAY_GLSL.includes("halfHalo=1.60"));
 assert.ok(STUDIO_INLAY_GLSL.includes("3.60*hot"));
});

import {clampSpeed,previewMeters,advancePreview,MAX_PREVIEW_KMH,previewDelta} from "../../studio/velocity-lab.mjs";
test("Studio 1.3.7 preview uses real speed units, bounded delta and safe loop",()=>{
 assert.equal(MAX_PREVIEW_KMH,1200);assert.equal(clampSpeed(-20),0);assert.equal(clampSpeed(2000),1200);
 assert.equal(previewMeters(360,.1),10);assert.equal(previewMeters(360,2),10);
 assert.deepEqual(advancePreview(20,360,.1,12,100),{station:30,wrapped:false});
 assert.deepEqual(advancePreview(95,360,.1,12,100),{station:12,wrapped:true});
 assert.ok(previewMeters(1200,previewDelta(1200,1))<=18.000001);assert.equal(previewDelta(360,1),.1);
 assert.equal(HEX_RADIUS,2.40);assert.equal(ARCH_PROFILE.coreWidth,.52);
});

import {hybridPreset,HYBRID_MATERIAL,HYBRID_ROAD} from "../../studio/design.mjs";
import {HYBRID_DEPTH} from "../../studio/twin-hex.mjs";
test("Studio 1.3.8 three profiles preserve their own optics, position-independent palette and saved edits",()=>{
 const d=defaultDesign();d.zone=7;d.sourceGain=1.15;
 selectConcept(d,"twin-hex");d.material.tunnelRoughness=.77;
 selectConcept(d,"hybrid-satin");assert.equal(d.zone,7);assert.equal(d.sourceGain,CONCEPT_GAIN);
 assert.equal(d.material.tunnelRoughness,HYBRID_MATERIAL.tunnelRoughness);assert.equal(d.lights.pmrem,true);assert.equal(d.lights.roadNative,true);
 d.material.tunnelRoughness=.63;
 selectConcept(d,"twin-hex");assert.equal(d.material.tunnelRoughness,.77);assert.equal(d.lights.pmrem,false);
 selectConcept(d,"original");assert.equal(d.sourceGain,1.15);
 const saved=normalizeDesign(JSON.parse(JSON.stringify(d)));assert.deepEqual(saved,d);
 selectConcept(saved,"hybrid-satin");assert.equal(saved.material.tunnelRoughness,.63);
 selectConcept(saved,"hybrid-satin",{reset:true});assert.equal(saved.material.tunnelRoughness,hybridPreset().material.tunnelRoughness);
 selectConcept(saved,"twin-hex");assert.equal(saved.material.tunnelRoughness,.77);
 assert.equal(isolatedDesign(saved,"off").variantOptics["hybrid-satin"].lights.pmrem,true);
 assert.ok(Object.values(HYBRID_ROAD).every(v=>v>0&&v<=1));
});
test("Hybrid reuses the same source layout and only changes panel relief",()=>{
 const sample=(s,x,y)=>({x,y,z:s}),c=buildTwinHexData(sample),h=buildTwinHexData(sample,{hybrid:true});
 for(const k of ["hex","arch","spine"])assert.deepEqual(c[k],h[k],k);
 assert.ok(h.panels.p.length>c.panels.p.length&&h.panels.p.length/9<100000);
 assert.ok(h.panels.p.every(Number.isFinite));
 assert.ok(HYBRID_DEPTH.face>PANEL_DEPTH.face&&HYBRID_DEPTH.edge===PANEL_DEPTH.edge);
});

test("Hybrid chromatic core retains HDR bloom energy while the original expression remains",()=>{
 assert.ok(STUDIO_INLAY_GLSL.includes("3.60*hot"));assert.ok(STUDIO_INLAY_GLSL.includes("3.95*hot"));
 for(const tint of [[1,0,0],[0,0,1],[1,0,1],[0,1,1],[0,1,0]]){
  const c=resolvedArchCenter(tint,CONCEPT_GAIN,true);
  assert.ok(c[0]*.2126+c[1]*.7152+c[2]*.0722>1.38*CONCEPT_MATERIAL.bloomThreshold);
  assert.ok(c.every(v=>Number.isFinite(v)&&v>=0&&v<6));
 }
});

import {WIDE_DEFAULT,normalizeWide,widePoint,createWideFrameLookup} from "../../studio/wide-vault.mjs";
test("Wide Vault nominal width, crown, road anchors, symmetry and chamber protection",()=>{
 assert.deepEqual(normalizeWide({width:200,height:1,flat:-1}),{width:120,height:85,flat:0});
 assert.deepEqual(normalizeWide({}),WIDE_DEFAULT);
 const p=WIDE_DEFAULT;
 for(const x of [-12.2,0,12.2])assert.deepEqual(widePoint(x,.8,p),[x,.8]);
 const [x,y]=widePoint(26.5,6.4,p);assert.ok(Math.abs(x-29.15)<1e-9);
 const crown=widePoint(0,34.15,p)[1];assert.ok(crown<30&&crown>29);
 assert.deepEqual(widePoint(-26.5,6.4,p),[-x,y]);
 assert.ok(widePoint(13.55,29.5,p)[1]>widePoint(13.55,29.5,{...p,flat:0})[1]);
 for(const x of [-26,0,26])for(const y of [0,5,30,55])assert.deepEqual(widePoint(x,y,p,0),[x,y]);
 assert.deepEqual(widePoint(20,25,{width:100,height:100,flat:0}),[20,25]);
 const sample=(s,x,y)=>({x:100+x*.8-y*.6,y:x*.6+y*.8,z:s});
 const lookup=createWideFrameLookup(sample,{start:20,end:360,meters:340,sourceMeters:368});
 const f=lookup.frame(120),v=sample(120,25,11),local=lookup.local(f,v.x,v.y,v.z);
 assert.ok(Math.abs(local[0]-25)<1e-8&&Math.abs(local[1]-11)<1e-8);
});
test("Wide profile optics and form survive switching and save migration",()=>{
 const d=defaultDesign();selectConcept(d,"hybrid-satin");d.material.tunnelRoughness=.63;
 selectConcept(d,"wide-vault");d.wide.width=117;d.material.tunnelRoughness=.71;
 selectConcept(d,"hybrid-satin");assert.equal(d.material.tunnelRoughness,.63);
 const saved=normalizeDesign(JSON.parse(JSON.stringify(d)));selectConcept(saved,"wide-vault");
 assert.equal(saved.wide.width,117);assert.equal(saved.material.tunnelRoughness,.71);assert.equal(saved.lights.pmrem,true);
});

import {patchLiveMaterial,patchStudioRoadBounce,roadBounceScale} from "../../studio/live-material.mjs";
import {applyWideReference,MATERIAL_FIELDS,HYBRID_ROAD_MATERIAL} from "../../studio/design.mjs";
test("Live Material Lab uses stable uniforms in the actual native Satin patch",()=>{
 const fragment="#include <common>\n#include <lights_physical_fragment>\nvec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;\n#include <opaque_fragment>";
 for(const [role,names] of [["tunnel",["TunnelRoughness","TunnelMetalness","TunnelDirectSpecular","TunnelSaturation"]],["road",["RoadRoughness","RoadMetalness","RoadDirectSpecular","RoadIndirectSpecular","RoadSaturation"]],["source",["SourceSaturation"]]]){
  const input=role==="road"?fragment.replace("vec3 totalSpecular =","reflectedLight.directSpecular+=s95Tint*s95Finish*0.19*(0.46+0.54*r263Fresnel);\nvec3 totalSpecular ="):fragment;
  const f=patchLiveMaterial(input,role);for(const name of names)assert.ok(f.includes("uniform float uLab"+name+";"),name);assert.doesNotMatch(f,/91\.0\d\d/);
 }
});
test("Wide reference restores exact owner active settings and new controls migrate independently",()=>{
 const d=defaultDesign();d.material.roadMetalness=.23;applyWideReference(d);
 assert.deepEqual(d.wide,{width:120,height:85,flat:30});assert.equal(d.zone,7);assert.equal(d.sourceGain,1.2);assert.equal(d.lights.roofBounce,false);assert.equal(d.lights.roadArch,true);
 assert.equal(d.material.neonCore,1);assert.equal(d.material.roadRoughness,.55);
 const old=JSON.parse(JSON.stringify(d));for(const k of [...Object.keys(HYBRID_ROAD_MATERIAL),"roadSaturation","neonCore","neonHalo"])delete old.material[k];
 assert.equal(normalizeDesign(old).material.roadRoughness,.55);
 d.material.neonHalo=.25;d.material.roadMetalness=.41;selectConcept(d,"original");assert.equal(d.material.roadMetalness,.23);
 selectConcept(d,"wide-vault");assert.equal(d.material.neonHalo,.25);assert.equal(d.material.roadMetalness,.41);
 assert.ok(Object.keys(MATERIAL_FIELDS).every(k=>Number.isFinite(d.material[k])));
 assert.deepEqual(normalizeDesign(JSON.parse(JSON.stringify(d))),d);
});

test("Studio indirect road response preserves default edge spill and separates actual broad and directional contributions",()=>{
 for(const energy of ["0.13","0.19"]){
  const before="reflectedLight.directSpecular+=s95Tint*s95Finish*"+energy+"*(0.46+0.54*r263Fresnel);";
  const f=patchStudioRoadBounce(before);
  assert.ok(f.includes("directSpecular+=s95Tint*s95Finish*"+energy+"*0.54*r263Fresnel;"));
  assert.ok(f.includes("indirectSpecular+=s95Tint*s95Finish*"+energy+"*0.46*uLabRoadBounceScale;"));
  assert.throws(()=>patchStudioRoadBounce(before+before),/ambiguous/);
 }
 assert.throws(()=>patchStudioRoadBounce(""),/missing/);
 for(const [hybrid,direct,indirect] of [[false,.55,.62],[true,.64,.70]]){
  for(const fresnel of [0,.5,1]){
   const old=direct*(.46+.54*fresnel);
   const next=direct*.54*fresnel+indirect*.46*roadBounceScale(hybrid);
   assert.ok(Math.abs(old-next)<1e-12);
  }
 }
});

import {SEAM_LIGHT,seamPanelBounds} from "../../studio/twin-hex.mjs";
test("Integrated side strips sit in both actual panel gaps, preserve lengths and avoid face occlusion",()=>{
 assert.deepEqual(SEAM_LIGHT.facets,[11,19]);
 assert.ok(SEAM_LIGHT.stripHalf<SEAM_LIGHT.gapHalf);
 assert.ok(SEAM_LIGHT.depth>HYBRID_DEPTH.shoulder&&SEAM_LIGHT.depth<HYBRID_DEPTH.face);
 assert.equal(seamPanelBounds(9,11)[1],11-SEAM_LIGHT.gapHalf);
 assert.equal(seamPanelBounds(11,14)[0],11+SEAM_LIGHT.gapHalf);
 assert.equal(seamPanelBounds(16,19)[1],19-SEAM_LIGHT.gapHalf);
 assert.equal(seamPanelBounds(19,21)[0],19+SEAM_LIGHT.gapHalf);
 for(const hybrid of [false,true]){
  const data=buildTwinHexData((s,x,y)=>({x,y,z:s}),{hybrid});
  assert.ok(data.seamSpans.length>=12&&data.seamSpans.length%2===0);
  assert.ok(data.seamSpans.some(x=>Math.abs(x.end-x.start-11.6)<1e-6));
  assert.ok(data.seamSpans.every(x=>x.end>x.start&&x.end-x.start<=11.60001));
  for(let i=0;i<data.panels.local.length;i+=2){
   const f=data.panels.local[i];assert.ok(SEAM_LIGHT.facets.every(u=>Math.abs(f-u)>=SEAM_LIGHT.gapHalf-1e-6),"Panel encroaches seam");
  }
  for(const span of data.seamSpans){
   const verts=data.spine.local.filter((v,i,a)=>i%2===0&&Math.abs(v-span.u)<=SEAM_LIGHT.stripHalf+1e-6&&a[i+1]>=span.start-1e-6&&a[i+1]<=span.end+1e-6);
   assert.ok(verts.length>=12);
  }
 }
});

import {OBSIDIAN_PROFILE,OBSIDIAN_STYLE,obsidianPoint,buildObsidianData} from "../../studio/obsidian-vault.mjs";
import {obsidianPreset,OBSIDIAN_UNAVAILABLE} from "../../studio/design.mjs";
test("Obsidian has an actual mirrored flat polygonal roof, continuous road shoulders and independent recessed strips",()=>{
 assert.equal(OBSIDIAN_PROFILE[0][1],-12.25);assert.equal(OBSIDIAN_PROFILE.at(-1)[1],12.25);
 for(let i=0;i<OBSIDIAN_PROFILE.length;i++){
  const a=OBSIDIAN_PROFILE[i],b=OBSIDIAN_PROFILE.at(-1-i);assert.ok(Math.abs(a[1]+b[1])<1e-9);assert.equal(a[2],b[2]);
 }
 for(const f of [4,5])for(const t of [0,.25,.5,1])assert.equal(obsidianPoint(f,t)[1],25);
 assert.equal(OBSIDIAN_STYLE.flatRoofWidth,34);
 const data=buildObsidianData((s,x,y)=>({x,y,z:s}));assert.equal(data.fixtures.length,64);assert.equal(data.fixtures.filter(f=>f.white).length,32);
 assert.ok(data.shellQuads>2000);assert.ok(data.panels.p.length/9<50000);
 for(const a of [data.panels,data.spine,data.arch]){assert.ok(a.p.length>0&&a.p.length%9===0);assert.ok(a.p.every(Number.isFinite));assert.equal(a.arc.length,a.p.length/3);assert.equal(a.local.length,a.arc.length*2);}
 assert.ok(data.fixtures.every(f=>f.end-f.start>15&&f.lo>0&&f.hi<1));
 assert.ok(OBSIDIAN_STYLE.fixtureDepth>OBSIDIAN_STYLE.face);
});
test("Obsidian settings persist independently from all prior profiles and respect unavailable native roles",()=>{
 const d=defaultDesign();selectConcept(d,"wide-vault");d.wide.width=120;d.material.tunnelRoughness=.73;
 selectConcept(d,"obsidian-vault");assert.equal(d.lights.arch,false);assert.equal(d.lights.crown,false);assert.equal(d.lights.conceptSpine,true);assert.ok(OBSIDIAN_UNAVAILABLE.every(k=>!d.lights[k]));
 d.material.tunnelRoughness=.31;selectConcept(d,"wide-vault");assert.equal(d.wide.width,120);assert.equal(d.material.tunnelRoughness,.73);
 const saved=normalizeDesign(JSON.parse(JSON.stringify(d)));selectConcept(saved,"obsidian-vault");assert.equal(saved.material.tunnelRoughness,.31);
 selectConcept(saved,"obsidian-vault",{reset:true});assert.equal(saved.material.tunnelRoughness,obsidianPreset().material.tunnelRoughness);
 assert.equal(saved.variantOptics["wide-vault"].material.tunnelRoughness,.73);
});

import {HALF_ARCH_PORTALS,halfArchIndices,halfPortalIndices,SLASH_SPANS,SLASH_PROFILE} from "../../studio/twin-hex.mjs";
import {widePreset} from "../../studio/design.mjs";
test("Reduced cadence retains alternating complete arch strips and their matched analytic wash",()=>{
 assert.deepEqual(HALF_ARCH_PORTALS,TUNNEL_PORTALS_0211.filter((_,i)=>i%2===0));
 for(const size of [24,120,156,1002]){const n=size*TUNNEL_PORTALS_0211.length,indices=halfPortalIndices(n);assert.equal(indices.length,n/2);for(const i of indices)assert.equal(Math.floor(i/size)%2,0);}
 assert.throws(()=>halfPortalIndices(17));
 const idx=halfArchIndices();assert.equal(idx.length,HALF_ARCH_PORTALS.length*120);
 for(let i=0;i<idx.length;i++)assert.equal(Math.floor(idx[i]/120)%2,0);
 assert.ok(satinSpillWeights(43.08,10,true).arch<satinSpillWeights(43.08,10).arch*.01);
 assert.equal(satinSpillWeights(81.08,10,true).arch,satinSpillWeights(81.08,10).arch);
});
test("Slash windows are separately tagged recessed lower-wall fields, with the old hex and arch intact",()=>{
 const sample=(s,x,y)=>({x,y,z:s}),normal=buildTwinHexData(sample,{hybrid:true}),extra=buildTwinHexData(sample,{hybrid:true,slash:true});
 assert.deepEqual(SLASH_SPANS.left,[207,231.5]);assert.deepEqual(SLASH_SPANS.right,[165,189.5]);
 const half=buildTwinHexData(sample,{hybrid:true,slash:true,half:true});assert.deepEqual(half.hex,extra.hex);assert.deepEqual(half.spine,extra.spine);assert.ok(half.panels.p.length>extra.panels.p.length);
 assert.equal(extra.slashFields,2);assert.equal(SLASH_PROFILE.count,5);assert.deepEqual(extra.arch,normal.arch);assert.deepEqual(extra.spine,normal.spine);
 assert.deepEqual(extra.hex.p.slice(0,normal.hex.p.length),normal.hex.p);
 let left=0,right=0;for(let i=normal.hex.arc.length;i<extra.hex.arc.length;i++){
  assert.equal(extra.hex.c[i*3+1],1);const side=extra.hex.p[i*3]<0?"left":"right",span=SLASH_SPANS[side];assert.ok(extra.hex.arc[i]>=span[0]&&extra.hex.arc[i]<=span[1]);
  const f=extra.hex.local[i*2];if(side==="left"){left++;assert.ok(f>5&&f<7);}else{right++;assert.ok(f>23&&f<25);}
 }
 assert.ok(left&&right);assert.ok(extra.panels.p.length/9<50000);assert.ok(SLASH_PROFILE.back<SLASH_PROFILE.depth&&SLASH_PROFILE.depth<SLASH_PROFILE.face);
 assert.ok(STUDIO_INLAY_GLSL.includes("studioSlashInlay"));
});
test("Wide cadence and slash layout migrate, persist and never affect Obsidian or original",()=>{
 const d=defaultDesign();selectConcept(d,"wide-vault");assert.equal(d.archCadence,"half");assert.equal(d.slashPanels,true);assert.equal(d.lights.conceptSlash,true);
 const old=JSON.parse(JSON.stringify(d));delete old.archCadence;delete old.slashPanels;delete old.lights.conceptSlash;assert.equal(normalizeDesign(old).archCadence,"half");assert.equal(normalizeDesign(old).lights.conceptSlash,true);
 d.archCadence="full";d.lights.conceptSlash=false;selectConcept(d,"obsidian-vault");assert.equal(d.archCadence,"full");assert.equal(d.slashPanels,false);assert.equal(d.lights.conceptSlash,false);
 const saved=normalizeDesign(JSON.parse(JSON.stringify(d)));selectConcept(saved,"wide-vault");assert.equal(saved.archCadence,"full");assert.equal(saved.slashPanels,true);assert.equal(saved.lights.conceptSlash,false);
 selectConcept(saved,"wide-vault",{reset:true});assert.equal(saved.archCadence,widePreset().archCadence);assert.equal(saved.lights.conceptSlash,true);
 applyWideReference(saved);assert.equal(saved.archCadence,"full");assert.equal(saved.slashPanels,false);assert.equal(saved.lights.conceptSlash,false);
});

import {WIDE_INLAY_BAYS,selectWideInlayBays,WIDE_INLAY_MIN_SPACING} from "../../studio/twin-hex.mjs";
test("Wide emits sparse original-size opposite inlays only inside level straights",()=>{
 const sample=(s,x,y)=>({x,y,z:s}),module={start:0,meters:340,sourceMeters:368};
 const policy={straightRanges:[{from:0,to:223}],flatRanges:[{from:0,to:235}]};
 const wideBays=selectWideInlayBays(module,policy);
 assert.equal(WIDE_INLAY_BAYS.length,9);assert.equal(wideBays.length,3);
 assert.deepEqual(wideBays.map(b=>b.hexSide),[-1,1,-1]);
 assert.deepEqual(selectWideInlayBays(module,{...policy,firstHexSide:1}).map(b=>b.hexSide),[1,-1,1]);
 assert.ok(wideBays.slice(1).every((b,i)=>b.portal-wideBays[i].portal>=WIDE_INLAY_MIN_SPACING));
 for(const b of wideBays){
  assert.ok(b.span[0]===b.portal+9&&b.span[1]===b.portal+33.5);
  assert.ok(b.span[0]*340/368-6>=0&&b.span[1]*340/368+6<=223);
 }
 assert.deepEqual(selectWideInlayBays(module,{...policy,flatRanges:[]}),[]);
 assert.deepEqual(selectWideInlayBays(module,{...policy,straightRanges:[]}),[]);
 assert.deepEqual(selectWideInlayBays(module,{...policy,excludedRanges:[{from:0,to:235}]}),[]);
 assert.deepEqual(selectWideInlayBays({...module,start:340},policy),[]);
 const full=buildTwinHexData(sample,{hybrid:true,wide:true,slash:true,wideBays});
 const half=buildTwinHexData(sample,{hybrid:true,wide:true,slash:true,half:true,wideBays});
 const noSlash=buildTwinHexData(sample,{hybrid:true,wide:true,half:true,wideBays});
 const empty=buildTwinHexData(sample,{hybrid:true,wide:true,slash:true,wideBays:[]});
 const original=buildTwinHexData(sample,{hybrid:true});
 assert.equal(full.fields,3);assert.equal(full.slashFields,3);assert.equal(empty.hex.p.length,0);
 assert.deepEqual(half.hex,full.hex);
 // 0.31.7 intentionally changes the upper arch and spine geometry, but
 // changing the inlay allocation or half cadence must not alter either
 // full source batch. Cadence is applied with the existing portal indices.
 for(const variant of [half,noSlash,empty]){
  assert.deepEqual(variant.arch,full.arch);
  assert.deepEqual(variant.spine,full.spine);
  assert.deepEqual(variant.seamSpans,full.seamSpans);
 }
 assert.deepEqual(full.seamSpans,original.seamSpans);
 assert.equal(full.spineSegments,original.spineSegments);
 assert.equal(full.arch.arc.length,TUNNEL_PORTALS_0211.length*(20+12*3)*6);
 // Narrow spine inserts can already fit inside a single refined interval;
 // require unchanged station coverage and UV extents, not a larger count.
 const extent=(d,stride,axis)=>{let lo=Infinity,hi=-Infinity;for(let i=axis;i<d.length;i+=stride){lo=Math.min(lo,d[i]);hi=Math.max(hi,d[i]);}return [lo,hi];};
 for(const [k,stride] of [["local",2],["uv",2],["arc",1]])for(let axis=0;axis<stride;axis++)assert.deepEqual(extent(full.spine[k],stride,axis),extent(original.spine[k],stride,axis));
 assert.notDeepEqual(full.spine.p,original.spine.p);
 // Exact lower arch vertices (including all attributes) remain present.
 const archVertex=(d,i)=>[d.arc[i],...d.local.slice(i*2,i*2+2),...d.p.slice(i*3,i*3+3),...d.uv.slice(i*2,i*2+2),...d.c.slice(i*3,i*3+3)];
 const lower=(d,i)=>d.local[i*2]<=9||d.local[i*2]>=21;
 const retained=new Set(full.arch.arc.flatMap((_,i)=>lower(full.arch,i)?[JSON.stringify(archVertex(full.arch,i))]:[]));
 for(let i=0;i<original.arch.arc.length;i++)if(lower(original.arch,i))assert.ok(retained.has(JSON.stringify(archVertex(original.arch,i))),"Original lower arch vertex changed");
 assert.equal(noSlash.fields,3);assert.equal(noSlash.slashFields,0);assert.deepEqual(noSlash.hex.p,full.hex.p.slice(0,noSlash.hex.p.length));
 const seen=new Map(wideBays.map(b=>[b.portal,[0,0]]));
 for(let i=0;i<full.hex.arc.length;i++){
  const s=full.hex.arc[i],u=full.hex.local[i*2],tag=full.hex.c[i*3+1];
  const b=wideBays.find(({span:[a,z]})=>s>=a+1-1e-8&&s<=z-1+1e-8);assert.ok(b);
  const side=tag?-b.hexSide:b.hexSide;const lo=tag?(side<0?5:23):(side<0?7:21);
  assert.ok(u>lo&&u<lo+2);seen.get(b.portal)[tag]++;
 }
 assert.ok([...seen.values()].every(([hex,slash])=>hex>0&&slash>0));
 assert.ok(full.hex.p.length/9<7500);assert.ok(full.panels.p.length/9<75000);
});

import {WIDE_GUIDE_SEAM} from "../../studio/wide-vault.mjs";
import {wideGuideSpans,buildWideGuideData} from "../../studio/twin-hex.mjs";
test("Wide guide remains inside the lower groove, with quiet intervals around every native portal",()=>{
 assert.deepEqual(WIDE_GUIDE_SEAM.facets,[7,23]);
 assert.equal(seamPanelBounds(5,7,true)[1],6.9);
 assert.equal(seamPanelBounds(7,9,true)[0],7.1);
 assert.equal(seamPanelBounds(21,23,true)[1],22.9);
 assert.equal(seamPanelBounds(23,25,true)[0],23.1);
 assert.equal(seamPanelBounds(5,7)[1],6.965);
 const spans=wideGuideSpans();
 assert.equal(spans.length,9);assert.ok(spans.every(s=>s.end-s.start===18));
 assert.ok(spans.reduce((sum,s)=>sum+s.end-s.start,0)<368*.5);
 for(const s of spans)for(const p of TUNNEL_PORTALS_0211)assert.ok(p<=s.start-4||p>=s.end+4);
 const sample=(s,x,y)=>({x,y,z:s}),guide=buildWideGuideData(sample);
 assert.deepEqual(guide.spans,spans);
 assert.ok(guide.p.length>0&&guide.p.length/9<1000);
 assert.equal(guide.arc.length,guide.p.length/3);
 for(let i=0;i<guide.arc.length;i++){
  const u=guide.local[i*2],station=guide.arc[i];
  assert.ok(WIDE_GUIDE_SEAM.facets.some(f=>Math.abs(u-f)<=WIDE_GUIDE_SEAM.stripHalf+1e-8));
  assert.ok(spans.some(s=>station>=s.start&&station<=s.end));
  assert.ok(guide.uv[i*2]>=0);
 }
 const geo=buildTwinHexData(sample,{hybrid:true,wide:true,half:true,slash:true,wideBays:WIDE_INLAY_BAYS.slice(0,2)});
 for(let i=0;i<geo.panels.local.length;i+=2)assert.ok(WIDE_GUIDE_SEAM.facets.every(u=>Math.abs(geo.panels.local[i]-u)>=WIDE_GUIDE_SEAM.gapHalf-1e-6),"Wide panel/reveal intrudes guide groove");
 assert.ok(STUDIO_INLAY_GLSL.includes("return studioHexStroke(edge,footprint,tint)"));
 assert.ok(STUDIO_INLAY_GLSL.includes("studioHexStroke(abs(p.y),fwidth(p.y),tint)"));
});

import {SHIELD_WALL_HEX} from "../../studio/emissive-inlay.mjs";
import {selectWideGuideSpans} from "../../studio/twin-hex.mjs";
import {readFileSync as readShieldSource} from "node:fs";
test("Wide wall cells inherit road shield pitch ratio and separate hollow contour; other inlays stay intact",()=>{
 const road=readShieldSource(new URL("../../rendering/road/skyshield-surface.mjs",import.meta.url),"utf8");
 assert.ok(road.includes("vec2 p=vec2(u*5.0+.5,ds/1.05)"));
 assert.ok(road.includes("float u=(lateral-4.27)/4.26;"));
 assert.ok(road.includes("smoothstep(.445-aa,.445+aa,dist)"));
 assert.equal(SHIELD_WALL_HEX.hollow,true);assert.equal(SHIELD_WALL_HEX.edge,.445);
 assert.equal(SHIELD_WALL_HEX.acrossPitch,4.26/5*3);assert.equal(SHIELD_WALL_HEX.alongPitch,1.05*3);
 // GLSL generator uses toFixed(3), including the leading zero.
 assert.ok(STUDIO_INLAY_GLSL.includes("float edge=abs(dist-0.445);"));
 assert.ok(.5-SHIELD_WALL_HEX.edge>.031,"adjacent cell bright rims must not touch");
 assert.ok(SHIELD_WALL_HEX.edge>.09,"center stays outside luminous halo");
 const sample=(s,x,y)=>({x,y,z:s}),bays=[WIDE_INLAY_BAYS[0]],base=buildTwinHexData(sample,{hybrid:true,wide:true,wideBays:bays}),full=buildTwinHexData(sample,{hybrid:true,wide:true,slash:true,wideBays:bays});
 assert.deepEqual(full.hex.uv.slice(0,base.hex.uv.length),base.hex.uv);
 for(let i=0;i<base.hex.arc.length;i++)assert.ok(Math.abs(base.hex.uv[2*i+1]-(base.hex.arc[i]-(bays[0].span[0]+bays[0].span[1])/2)/SHIELD_WALL_HEX.alongPitch)<1e-8);
});
import {wideGuideDeviation,GUIDE_MAX_CHORD_DEVIATION,GUIDE_ACCENT_CLEARANCE} from "../../studio/twin-hex.mjs";
test("Wide guide accepts gentle curves, rejects actual bends, jump and paired accent overlap",()=>{
 const module={start:0,meters:368,sourceMeters:368};
 const policy={straightRanges:[],flatRanges:[],guideGradeRanges:[{from:0,to:100},{from:140,to:368}],excludedRanges:[{from:200,to:270}]};
 const sample=(s,x,y)=>({x,y,z:s}),bays=[{span:[51,75.5]}];
 const spans=selectWideGuideSpans(module,policy,bays,sample);
 assert.ok(spans.length>0&&spans.length<wideGuideSpans().length);
 for(const {start,end} of spans){
  assert.equal(end-start,18);
  assert.ok(policy.guideGradeRanges.some(r=>start-2>=r.from&&end+2<=r.to));
  assert.ok(!policy.excludedRanges.some(r=>start-2<r.to&&end+2>r.from));
  assert.ok(!bays.some(b=>start<b.span[1]+GUIDE_ACCENT_CLEARANCE&&end>b.span[0]-GUIDE_ACCENT_CLEARANCE));
  assert.ok(wideGuideDeviation(sample,start,end)<=GUIDE_MAX_CHORD_DEVIATION);
 }
 assert.deepEqual(selectWideGuideSpans(module,{...policy,guideGradeRanges:[]},[],sample),[]);
 assert.deepEqual(selectWideGuideSpans(module,policy,[],undefined),[]);
 const curve=(s,x,y)=>({x:x+2*Math.sin(s*Math.PI/18),y,z:s});
 assert.ok(wideGuideDeviation(curve,12,30)>GUIDE_MAX_CHORD_DEVIATION);
 assert.ok(!selectWideGuideSpans(module,policy,[],curve).some(s=>s.start===12));
 const empty=buildWideGuideData(sample,[]);assert.equal(empty.p.length,0);
 const geo=buildWideGuideData(sample,spans);
 assert.ok(geo.arc.every(s=>spans.some(r=>s>=r.start&&s<=r.end)));
});

import {selectWideGuidePlan} from "../../studio/twin-hex.mjs";
test("Calm guide cadence carries parity across empty sections and leaves odd lap seam clear",()=>{
 const modules=[0,368,736].map(start=>({start,meters:368,sourceMeters:368}));
 const policy={guideGradeRanges:[{from:0,to:1104}],excludedRanges:[{from:368,to:736}]};
 const inlayPlan=new Map(modules.map(m=>[m.start,[]]));
 const sample=(s,x,y)=>({x,y,z:s});
 const plan=selectWideGuidePlan(modules,policy,inlayPlan,sample);
 const eligible=modules.flatMap(m=>selectWideGuideSpans(m,policy,[],(s,x,y)=>sample(m.start+s,x,y)).map(g=>({module:m.start,...g})));
 const actual=[...plan].flatMap(([module,p])=>p.spans.map(g=>({module,...g})));
 assert.equal(plan.get(368).eligibleCount,0);assert.equal(plan.get(368).spans.length,0);
 assert.equal(eligible.length,18);assert.equal(actual.length,9);
 assert.deepEqual(actual,eligible.filter((_,i)=>i%2===0));
 const odd=selectWideGuidePlan([modules[0]],policy,inlayPlan,sample);
 assert.equal(odd.get(0).eligibleCount,9);assert.equal(odd.get(0).spans.length,4);
 assert.deepEqual(odd.get(0).spans,wideGuideSpans().filter((_,i)=>i<8&&i%2===0));
 assert.throws(()=>selectWideGuidePlan(modules,policy,new Map(),sample));
});

import {CHROMATIC_SATIN,CHROMATIC_SATIN_GLSL} from "../../studio/emissive-inlay.mjs";
import {COLOR_WAVE_PALETTES,zoneRolePair,roleWaveMix} from "../../core/zone-wave.mjs";
test("Chromatic Satin keeps Inferno palette and uses one bounded spatial wave",()=>{
 const p=COLOR_WAVE_PALETTES[6];assert.deepEqual([p.primary,p.secondary,p.highlight],[0xff583d,0xffbd35,0x27e9db]);
 const c=CHROMATIC_SATIN;assert.ok(c.floorTint<c.roofTint&&c.roofTint<c.wallTint&&c.wallTint<.03);
 assert.ok(c.frontEnergy+c.afterglowEnergy+c.wallTint<.1&&c.sourcePulseGain<=.12);
 assert.ok(c.frontCore<c.frontFalloff&&c.frontFalloff<66&&c.trailStart===-65&&c.trailPeak===-12);
 const wave={shaderBaseStage:5,activeCount:1,fronts:[3405]};
 assert.equal(zoneRolePair(wave,"primary",true).to,p.primary);
 assert.equal(roleWaveMix(5,wave,3400),.5);assert.equal(roleWaveMix(3405,wave,3400),.5);
 assert.equal(roleWaveMix(100,wave,3400),0);assert.equal(roleWaveMix(3300,wave,3400),1);
 assert.ok(CHROMATIC_SATIN_GLSL.includes("waveEnabled*(1.0-smoothstep(5.0,24.0,abs(signedDistance)))"));
 assert.ok(CHROMATIC_SATIN_GLSL.includes("waveEnabled*smoothstep(-65.0,-12.0,signedDistance)"));
 assert.ok(STUDIO_INLAY_GLSL.includes(CHROMATIC_SATIN_GLSL));
});

test("Chromatic Satin GLSL avoids reserved active identifier before WebGL build",()=>{
 assert.doesNotMatch(CHROMATIC_SATIN_GLSL,/\bactive\b/);
 assert.match(CHROMATIC_SATIN_GLSL,/chromaticSatinPulse\(float signedDistance,float waveEnabled\)/);
 assert.match(CHROMATIC_SATIN_GLSL,/chromaticSatinTrail\(float signedDistance,float waveEnabled\)/);
});

import {SMOOTH_VAULT,linearVaultProfile,smoothVaultProfile,smoothVaultFacetSteps,smoothVaultRibData} from "../../studio/wide-vault.mjs";
test("Smooth Vault preserves lower wall, width, symmetry and gently rounds upper corner tangents",()=>{
 for(const s of [0,84,184,368]){
  for(let u=0;u<=30;u+=.25){
   const p=smoothVaultProfile(s,u),q=smoothVaultProfile(s,30-u),old=linearVaultProfile(s,u);
   assert.ok(p.every(Number.isFinite));assert.ok(Math.abs(p[0]+q[0])<1e-8&&Math.abs(p[1]-q[1])<1e-8);
   assert.ok(Math.hypot(p[0]-old[0],p[1]-old[1])<.6);
   if(u<=9.5||u>=20.5)assert.ok(Math.hypot(p[0]-old[0],p[1]-old[1])<1e-8);
  }
  for(let u=10;u<=20;u+=.5){
   const a=smoothVaultProfile(s,u-.0001),b=smoothVaultProfile(s,u),c=smoothVaultProfile(s,u+.0001);
   assert.ok(Math.hypot((b[0]-a[0])-(c[0]-b[0]),(b[1]-a[1])-(c[1]-b[1]))<1e-6);
  }
 }
 assert.equal(smoothVaultFacetSteps(7,true),1);assert.equal(smoothVaultFacetSteps(11,true),4);
 const sample=(s,x,y)=>({x,y,z:s}),old=buildTwinHexData(sample,{hybrid:true}),wide=buildTwinHexData(sample,{hybrid:true,wide:true,wideBays:[]});
 assert.equal(old.arch.arc.length,TUNNEL_PORTALS_0211.length*120);
 assert.equal(wide.arch.arc.length,TUNNEL_PORTALS_0211.length*(20+12*3)*6);
 assert.ok(wide.arch.p.every(Number.isFinite));
 assert.ok(wide.panels.p.length/9<75000);
 const angles=(data,corner)=>{
  const v=[];for(let i=0;i<data.arch.arc.length;i++){if(data.arch.arc[i]===data.arch.arc[0]&&Math.abs(data.arch.local[2*i]-corner)<=1)v.push([data.arch.local[2*i],data.arch.p[3*i],data.arch.p[3*i+1]]);}
  const points=[...new Map(v.map(p=>[p[0],p])).values()].sort((a,b)=>a[0]-b[0]);let max=0;
  for(let i=1;i<points.length-1;i++){const a=points[i-1],b=points[i],c=points[i+1];let ux=b[1]-a[1],uy=b[2]-a[2],vx=c[1]-b[1],vy=c[2]-b[2];max=Math.max(max,Math.acos(Math.max(-1,Math.min(1,(ux*vx+uy*vy)/(Math.hypot(ux,uy)*Math.hypot(vx,vy))))));}return max;
 };
 assert.ok(angles(wide,12)<angles(old,12));
});
test("Smooth Vault native rib refinement keeps source attributes and full/half portal grouping",()=>{
 const positions=[],stations=[],colors=[],facets=TUNNEL_PROFILE_0211.length-5;
 for(const start of TUNNEL_PORTALS_0211){const end=Math.min(start+2.1,368);for(let j=2;j<2+facets;j++)for(const [s,u] of [[start,j],[start,j+1],[end,j+1],[start,j],[end,j+1],[end,j]]){positions.push(...tunnelProfilePoint0211(u,s),s);stations.push(s);colors.push(.2,.3,.4);}}
 const attr=(array,itemSize)=>({array:Float32Array.from(array),itemSize,count:array.length/itemSize,getX(i){return this.array[i*itemSize];}});
 const data=smoothVaultRibData({index:null,attributes:{position:attr(positions,3),trackS:attr(stations,1),color:attr(colors,3)}},(s,x,y)=>({x,y,z:s}));
 const count=TUNNEL_PORTALS_0211.length*(facets+12*3)*6;
 assert.equal(data.trackS.length,count);assert.equal(data.position.length,count*3);assert.equal(data.color.length,count*3);assert.ok(data.position.every(Number.isFinite));
 assert.ok(data.color.every((v,i)=>Math.abs(v-colors[i%3])<1e-6));
 assert.equal(halfPortalIndices(count).length,count/2);
 assert.deepEqual(data.position.slice(0,6*3),Array.from(Float32Array.from(positions.slice(0,6*3))));
});


import {CINEMATIC_WAVE_0320,cinematicWaveTrailMeters,cinematicWaveMix,SPECTRAL_FRONT_GLSL} from "../../core/zone-wave.mjs";
import {patchCinematicWave0320,installCinematicWave0320,MATERIAL_WAVE_0330,materialWaveEnvelope0330,patchMaterialWave0330} from "../../tunnel/cinematic-color-wave.mjs";
test("cinematic feather bounds and launch-speed lock preserve physical crossing and lap seam",()=>{
 assert.equal(cinematicWaveTrailMeters(44),102);assert.equal(cinematicWaveTrailMeters(145),144);
 assert.equal(cinematicWaveTrailMeters(NaN),102);assert.equal(cinematicWaveTrailMeters(999),144);
 for(const speed of [44,70,100,145,200]){
  const trail=cinematicWaveTrailMeters(speed);
  assert.equal(cinematicWaveMix(-trail,trail),1);assert.equal(cinematicWaveMix(0,trail),.5);assert.equal(cinematicWaveMix(90,trail),0);
  assert.ok(cinematicWaveMix(-66,trail)<1&&cinematicWaveMix(66,trail)>0);
  const wave={activeCount:1,fronts:[3420],visualWaveTrailMeters:trail};
  for(let d=-trail;d<=90;d+=3){
   assert.ok(Math.abs(roleWaveMix(3420+d,wave)-cinematicWaveMix(d,trail))<1e-10);
   assert.ok(Math.abs(roleWaveMix(20+d,wave)-cinematicWaveMix(d,trail))<1e-10);
  }
  assert.equal(roleWaveMix(20,{...wave,activeCount:0}),0);
 }
 assert.ok(650+CINEMATIC_WAVE_0320.maxTrailingMeters<900);
 assert.equal(roleWaveMix(100,{activeCount:1,fronts:[100]}),.5);
 assert.equal(roleWaveMix(166,{activeCount:1,fronts:[100]}),0);
});
test("cinematic patch preserves coordinate expressions and non-wave white cores",()=>{
 const source="#include <common>\n"+SPECTRAL_FRONT_GLSL+CHROMATIC_SATIN_GLSL+
  "\nfloat twinMix=1.0-smoothstep(-66.0,66.0,twinSigned);float road=smoothstep(-66.0, 66.0,mod(s-uCWFront,lap));float permanentCore=1.0;";
 const p=patchCinematicWave0320(source);
 assert.equal(p.feathers,2);assert.equal(p.white,3);assert.equal(p.pulses,2);
 assert.match(p.source,/1\.0-cw0320Feather\(twinSigned\)/);
 assert.match(p.source,/cw0320Feather\(mod\(s-uCWFront,lap\)\)/);
 assert.match(p.source,/permanentCore=1\.0/);
 assert.match(p.source,/float spectralWhiteCore\(float signedDistance\)/);
 assert.match(p.source,/return uCW0320White\*\(1\.0-smoothstep\(0\.7,2\.9,abs\(signedDistance\)\)\);/);
 assert.match(p.source,/float chromaticSatinTrail\(float signedDistance,float waveEnabled\)/);
 assert.match(p.source,/signedDistance\*uCW0320Pulse/);
 assert.equal(patchCinematicWave0320("#include <common>\nfloat noWave=1.0;").source,"#include <common>\nfloat noWave=1.0;");
});
test("one shader controller shares uniforms, freezes width per front and restores existing hooks",()=>{
 class Material{onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}}
 const a=new Material(),b=new Material(),idle=new Material();
 const old=function(shader){shader.fragmentShader="#include <common>\nfloat wave1Color=1.0-smoothstep(-66.0,66.0,arc);";};
 a.onBeforeCompile=old;b.onBeforeCompile=old;
 const root={traverse(fn){for(const material of [a,b,a,idle])fn({isMesh:true,material});}};
 const ctrl=installCinematicWave0320({Material},root),wave={activeCount:1,shaderBaseStage:0,fronts:[100]};
 const s1={uniforms:{}},s2={uniforms:{}};a.onBeforeCompile(s1);b.onBeforeCompile(s2);
 assert.equal(s1.uniforms.uCW0320Trail,s2.uniforms.uCW0320Trail);
 assert.equal(ctrl.stats().compiledMaterials,2);
 ctrl.update(wave,44);assert.equal(ctrl.stats().trail,102);
 ctrl.update(wave,145);assert.equal(ctrl.stats().trail,102);
 wave.shaderBaseStage=1;ctrl.update(wave,145);assert.equal(ctrl.stats().trail,144);
 ctrl.setComparison(false);assert.equal(ctrl.stats().trail,66);assert.equal(ctrl.stats().whiteScale,1);
 ctrl.setComparison(true);assert.equal(ctrl.stats().trail,144);assert.equal(ctrl.stats().whiteScale,.44);
 ctrl.dispose();assert.equal(a.onBeforeCompile,old);assert.equal(b.onBeforeCompile,old);assert.equal(idle.onBeforeCompile,Material.prototype.onBeforeCompile);
});


test("0.33.0 wave is a bounded cross-section with leading trough and trailing material wake",()=>{
 const p=MATERIAL_WAVE_0330,env=materialWaveEnvelope0330;
 assert.equal(p.version,"0.33.0");
 assert.equal(env(0).crest,1);assert.equal(env(p.troughCenter).trough,1);assert.equal(env(p.wakeCenter).wake,1);
 for(const d of [-100,-42,31,100])assert.ok(Object.values(env(d)).every(v=>v===0));
 for(let d=-100;d<=100;d+=.25){
  assert.ok(Object.values(env(d)).every(v=>v>=0&&v<=1));
  assert.ok(Object.values(env(d,0)).every(v=>v===0));
 }
 assert.ok(p.surfaceWhite+p.surfaceShoulder<.25&&p.troughDarkening<.2&&p.roughnessDrop<.3);
});
test("0.33.0 material wave uses global front on deck and wall, physical roughness, not vertex displacement",()=>{
 const shader="#include <common>\n#include <color_fragment>\n#include <lights_physical_fragment>\n#include <opaque_fragment>";
 const road=patchMaterialWave0330(shader+"\nvTrackCoord uZoneFront1 uZoneActiveCount uZone1Accent uCircuitLength","Zone Ribbon · integrated PBR racing deck");
 assert.equal(road.kind,"road");assert.equal(road.roughness,true);
 assert.match(road.source,/cw33Distance\(vTrackCoord\.x,uZoneFront1,uCircuitLength\)/);
 assert.match(road.source,/roughnessFactor=mix\(roughnessFactor/);
 assert.match(road.source,/outgoingLight\+=cw33Mask/);
 const wall=patchMaterialWave0330(shader+"\nvTwinArc uTwinFront uTwinActive uTwinPrimaryTo uTwinLap mix(8.0,1.3,uTwinRough)","Studio 1.3 / Broad satin panels");
 assert.equal(wall.kind,"wall");assert.equal(wall.roughness,true);
 assert.match(wall.source,/cw33Distance\(vTwinArc,uTwinFront,uTwinLap\)/);
 assert.match(wall.source,/uTwinRough-.24\*max/);
 const shoulder=patchMaterialWave0330(shader+"\nvRebirthTrack uRebirthActive vaultSignedWave0285 vNeonLocalSection uRebirthNext uRebirthFront","Tunnel / CLOSED_SHELL");
 assert.equal(shoulder.kind,"shoulder");assert.equal(shoulder.roughness,false);
 assert.match(shoulder.source,/vaultSignedWave0285\(vRebirthTrack,uRebirthFront\)/);
 assert.doesNotMatch(shoulder.source,/dot\(normal/);
 const inlay=patchMaterialWave0330(shader+"\nvTwinArc uTwinFront uTwinActive uTwinLap","Studio 1.3.5 / Unified arch neon");
 assert.equal(inlay.kind,"inlay");assert.match(inlay.source,/cw33Stroke/);
 assert.equal(patchMaterialWave0330(shader,"Manta blade tip luminescence").source,shader);
 assert.equal(patchMaterialWave0330(shader,"Skyshield telemetry").kind,null);
 for(const result of [road,wall,shoulder,inlay])assert.doesNotMatch(result.source,/gl_Position|transformed\s*[+\-]=/);
});


import {SURFACE_RIPPLE_0331,rippleProfile0331,rippleDistance0331,rippleOffset0331,rippleArcAttribute0331,patchRippleVertex0331,installSurfaceRipple0331,SURFACE_RIPPLE_0340,SURFACE_RIPPLE_0341,rippleProfile0340,rippleClearance0340,rippleOffset0340,patchRippleNormals0340} from "../../tunnel/surface-ripple.mjs";
test("0.33.1 longitudinal ripple has a smooth crest and two troughs, wraps lap and stops when settled",()=>{
 const p=SURFACE_RIPPLE_0331,f=rippleProfile0331;
 assert.equal(f(0),1);assert.equal(f(25),-.32);assert.equal(f(-25),-.42);
 for(const d of [-100,-42,42,100])assert.equal(f(d),0);
 for(let d=-50;d<=50;d+=.25){assert.ok(f(d)>=-.42&&f(d)<=1);assert.equal(f(d,false),0);}
 for(const d of [-42,-25,-20,-8,0,8,20,25,42]){
  assert.ok(Math.abs((f(d+.001)-f(d))-(f(d)-f(d-.001)))<1e-6);
 }
 assert.equal(rippleDistance0331(5,3405,3400),0);
 assert.equal(rippleDistance0331(3395,5,3400),-10);
 assert.equal(rippleDistance0331(5,3395,3400),10);
 assert.ok(p.rise<1.05);
});
test("0.33.1 same affine deformation lifts road, contracts wall and lowers roof in banked frame",()=>{
 const r={x:1,y:0,z:0},u={x:0,y:1,z:0},frame={r,u};
 assert.deepEqual(rippleOffset0331(frame,0,0),[0,.45,0]);
 const left=rippleOffset0331(frame,-26,15),right=rippleOffset0331(frame,26,15);
 assert.ok(left[0]>1&&right[0]<-1&&left[0]===-right[0]);
 assert.ok(rippleOffset0331(frame,0,30)[1]<-1);
 const a=Math.PI/5,bank={r:{x:Math.cos(a),y:Math.sin(a),z:0},u:{x:-Math.sin(a),y:Math.cos(a),z:0}};
 const b=rippleOffset0331(bank,0,0);
 assert.ok(Math.abs(Math.hypot(...b)-.45)<1e-12&&b[0]<0);
 const shader="#include <common>\nvoid main(){\n#include <begin_vertex>\n#include <project_vertex>\n}";
 const out=patchRippleVertex0331(shader);
 assert.match(out,/attribute vec4 surfaceRipple0331/);
 assert.match(out,/transformed\+=ripple0331Offset\(\);/);
 assert.ok(out.indexOf("transformed+=")<out.indexOf("#include <project_vertex>"));
 assert.throws(()=>patchRippleVertex0331("void main(){}"));
});
test("0.33.1 render adapter preserves buffers, shares vertex attributes and restores original materials",()=>{
 class Attr{constructor(array,itemSize,normalized=false){this.array=array;this.itemSize=itemSize;this.normalized=normalized;this.count=array.length/itemSize;}getX(i){return this.array[i*this.itemSize];}getY(i){return this.array[i*this.itemSize+1];}getZ(i){return this.array[i*this.itemSize+2];}}
 class Material{onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}}
 const makeGeometry=(key,s,x,y)=>{
  const attrs={position:new Attr(Float32Array.from([x,y,s]),3)};
  attrs[key]=new Attr(Float32Array.from([s]),1);
  const box={expandByScalar(){},clone(){return {...this};}};
  const sphere={radius:1,clone(){return {...this};}};
  return {attrs,boundingBox:box,boundingSphere:sphere,getAttribute(k){return attrs[k];},setAttribute(k,v){attrs[k]=v;},deleteAttribute(k){delete attrs[k];}};
 };
 const identity={elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]};
 const mesh=(name,geometry,material=new Material())=>({name,geometry,material,isMesh:true,visible:true,matrixWorld:identity});
 const shared=makeGeometry("twinArc",30,0,30);
 const panel=mesh("Studio 1.3 / Broad satin panels",shared),shell=mesh("Tunnel / CLOSED_SHELL",makeGeometry("trackS",30,26,10));
 const arch=mesh("Studio 1.3.5 / Unified arch neon",shared),inlay=mesh("Studio 1.3 / Crown spine",makeGeometry("twinArc",30,10,25));
 const road=mesh("Zone Ribbon · integrated PBR racing deck",makeGeometry("aTrackCoord",30,0,0));
 const rail=mesh("Angular integrated aero-barrier body",makeGeometry("aBarrierArc",30,10,1));
 const other=mesh("Manta",makeGeometry("aTrackCoord",30,0,1));
 const section={traverse(fn){for(const x of [panel,shell,arch,inlay])fn(x);}};
 const tunnel={modules:[{start:0,end:100,meters:100,sourceMeters:100}],root:{children:[section],updateMatrixWorld(){}}};
 road.parent={children:[road,rail,other],updateMatrixWorld(){}};
 const before=road.geometry.getAttribute("position").array.slice(),old=road.material.onBeforeCompile;
 assert.equal(rippleArcAttribute0331(shell.geometry,tunnel.modules[0]).scale,1);
 const ctrl=installSurfaceRipple0331({BufferAttribute:Attr},{tunnel,positionAt:(s,x,y)=>({x,y,z:s}),lap:100,roadMesh:road});
 assert.equal(ctrl.stats().geometries,5);assert.equal(ctrl.stats().attributeBytes,40);
 assert.equal(shared.getAttribute("surfaceRipple0331").normalized,true);
 assert.equal(other.geometry.getAttribute("surfaceRipple0331"),undefined);
 assert.deepEqual(road.geometry.getAttribute("position").array,before);
 const vertex="#include <common>\n#include <begin_vertex>",s1={vertexShader:vertex,uniforms:{}},s2={vertexShader:vertex,uniforms:{}};
 road.material.onBeforeCompile(s1);panel.material.onBeforeCompile(s2);
 assert.equal(s1.uniforms.uRipple0331Active,s2.uniforms.uRipple0331Active);
 ctrl.update({activeCount:1,fronts:[130]});assert.equal(ctrl.stats().front,30);assert.equal(ctrl.stats().active,1);
 ctrl.update({activeCount:1,fronts:[130]},119);assert.equal(ctrl.stats().playerArc,19);
 assert.equal(ctrl.stats().version,"0.34.1");
 assert.equal(ctrl.stats().gain,2);assert.equal(s1.uniforms.uRipple0341Gain,s2.uniforms.uRipple0341Gain);
 assert.equal(ctrl.stats().maxShift,2*ctrl.stats().baseMaxShift);
 ctrl.setDoubleGain(false);assert.equal(s1.uniforms.uRipple0341Gain.value,1);
 ctrl.setDoubleGain(true);assert.equal(s1.uniforms.uRipple0341Gain.value,2);
 ctrl.setBaseline(true);assert.equal(ctrl.stats().baseline,true);assert.equal(s1.uniforms.uRipple0340Mode.value,0);
 ctrl.setBaseline(false);assert.equal(ctrl.stats().baseline,false);
 ctrl.setComparison(false);assert.equal(ctrl.stats().active,0);
 ctrl.setComparison(true);assert.equal(ctrl.stats().active,1);
 ctrl.update({activeCount:0,fronts:[-10000]});assert.equal(ctrl.stats().active,0);
 ctrl.dispose();assert.equal(road.material.onBeforeCompile,old);assert.equal(road.geometry.getAttribute("surfaceRipple0331"),undefined);
 assert.deepEqual(road.geometry.getAttribute("position").array,before);
});


test("0.34.0 amplification is directional, bounded, and has a distinct trailing echo",()=>{
 const p=SURFACE_RIPPLE_0340,f=rippleProfile0340;
 assert.equal(p.version,"0.34.0");assert.equal(f(0),1);
 assert.ok(f(-10)>f(10)+.5);
 assert.equal(f(20),-.48);assert.equal(f(-40),-.43);assert.equal(f(-62),.2);
 for(const d of [-100,-75,28,100])assert.equal(f(d),0);
 for(let d=-80;d<=40;d+=.25){
  assert.ok(f(d)>=-.49&&f(d)<=1);assert.equal(f(d,false),0);
 }
 for(const d of [-75,-62,-54,-40,-28,0,12,20,28]){
  assert.ok(Math.abs((f(d+.001)-f(d))-(f(d)-f(d-.001)))<1e-6);
 }
 assert.equal(rippleClearance0340(0),0);assert.equal(rippleClearance0340(9),0);
 assert.equal(rippleClearance0340(26),1);assert.equal(rippleClearance0340(-26),1);
 assert.ok(Math.abs(rippleClearance0340(17.5)-.5)<1e-12);
 const frame={r:{x:1,y:0,z:0},u:{x:0,y:1,z:0}};
 for(const [x,y] of [[0,0],[12,0],[26,15],[0,30],[0,55]]){
  const old=rippleOffset0331(frame,x,y),next=rippleOffset0340(frame,x,y);
  for(let i=0;i<3;i++)assert.ok(Math.abs(old[i]-next[i]*p.oldScale)<1e-10);
 }
 assert.equal(rippleOffset0340(frame,0,0)[1],1.08);
 assert.ok(rippleOffset0340(frame,26,15)[0]<-3);
});
test("0.34.0 normal correction follows displaced view tangent plane and preserves original authored normals in baseline",()=>{
 const vertex=patchRippleVertex0331("#include <common>\n#include <begin_vertex>",true);
 assert.match(vertex,/varying vec3 vRipple0340Delta/);
 assert.match(vertex,/vRipple0340Delta=mat3\(modelViewMatrix\)\*ripple0340Delta/);
 assert.match(vertex,/smoothstep\(9\.000,26\.000,abs\(ripple0340Distance\(s,uRipple0340Player\)\)\)/);
 const fragment=patchRippleNormals0340("#include <common>\n#include <normal_fragment_begin>\n#include <normal_fragment_maps>");
 assert.match(fragment,/dx=dFdx\(p\),dy=dFdy\(p\),ox=dx-dFdx\(delta\),oy=dy-dFdy\(delta\)/);
 assert.match(fragment,/if\(uRipple0331Active>.5&&uRipple0340Mode>.5\)/);
 assert.match(fragment,/normal=ripple0340Normal\(normal,-vViewPosition,vRipple0340Delta\)/);
 assert.ok(fragment.indexOf("normal=ripple0340Normal")<fragment.indexOf("#include <normal_fragment_maps>"));
 assert.throws(()=>patchRippleNormals0340("void main(){}"));
});


test("0.34.1 doubles only geometry amplitude with identical waveform and pilot clearance",()=>{
 const a=SURFACE_RIPPLE_0340,b=SURFACE_RIPPLE_0341;
 assert.equal(b.version,"0.34.1");assert.equal(b.gain,2);
 assert.equal(b.rise,2*a.rise);assert.equal(b.compression,2*a.compression);
 for(const k of Object.keys(a))if(!["version","rise","compression"].includes(k))assert.equal(b[k],a[k],k);
 const frame={r:{x:1,y:0,z:0},u:{x:0,y:1,z:0}};
 for(const [x,y] of [[0,0],[12,0],[26,15],[0,30],[0,55]]){
  const old=rippleOffset0340(frame,x,y,a),next=rippleOffset0340(frame,x,y,b);
  for(let i=0;i<3;i++)assert.ok(Math.abs(next[i]-2*old[i])<1e-10);
  for(const d of [-62,-40,-20,0,10,20,28])for(const pilot of [0,9,17.5,26,100]){
   const w=rippleProfile0340(d)*rippleClearance0340(pilot);
   for(let i=0;i<3;i++){
    const shift=next[i]*w;
    assert.ok(Math.abs(shift-2*old[i]*w)<1e-10);
    if(pilot<=9)assert.ok(shift===0);
   }
  }
 }
 const shader=patchRippleVertex0331("#include <common>\n#include <begin_vertex>");
 assert.match(shader,/wave\*=smoothstep\([^;]+\)\*uRipple0341Gain;/);
 assert.match(shader,/if\(uRipple0340Mode<.5\)\{/);
 assert.equal(b.packedRange,a.packedRange);
 // Even at maximum crest the cross-section stays positive (no inversion).
 assert.ok(1-b.compression>0.7);
});
