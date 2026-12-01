// Regression: Skyline's original 0.26.5 source-gated shader chain and
// NEON VAULT's independently selectable 0.27.x route must BOTH survive.
// Prior 0.22.0 test incorrectly required two identical Skyline URL paths.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../../"+p,import.meta.url),"utf8");

test("Skyline's published source build remains aligned with HUD/audit/links",()=>{
 const game=read("./game-v0210.mjs"),html=read("./index.html");
 const boot=read("./boot-v0210.js");
 const version=boot.match(/game-v0210\.mjs\?v=(0\.26\.\d+)/)?.[1];
 assert.ok(version,"the original Skyline 0.26.x PBR shader gate must be retained");
 assert.ok(html.includes("boot-v0210.js?v="+version));
 assert.ok(html.includes("SKYLINE CIRCUIT · "+version));
 assert.match(game,/const SKYSHIFT_BUILD_VERSION=new URL\(/);
 assert.match(game,/querySelector\("script\[data-game-module\]"\)/);
 assert.match(game,/topbarTrack\.textContent=ACTIVE_TRACK_0160\.name\+" · "\+SKYSHIFT_BUILD_VERSION/);
 // 0.29.2 records the selected Vault release, while historical Skyline
 // keeps its original source-build version. Require both branches.
 assert.match(game,/game:"SKYSHIFT",version:VAULT_COMPACT_ACTIVE\?VAULT_JUMP_VERSION:SKYSHIFT_BUILD_VERSION/);
 assert.match(game,/buildVersion:SKYSHIFT_BUILD_VERSION/);
 // Copied/share links retain the actual boot source build version.
 assert.equal((game.match(/searchParams\.set\("v",SKYSHIFT_BUILD_VERSION\)/g)||[]).length,1);
 assert.doesNotMatch(game,/topbarTrack\.textContent[^\n]*0\.21\.2\.5/);
});

test("Neon Vault menu resolves the live production catalog while source QA keeps its baseline",async()=>{
 const game=read("./game-v0210.mjs"),html=read("./index.html");
 const {PRODUCTION_TRACK,PRODUCTION_RELEASE_NAME,productionRouteUrl}=await import("../../tracks/shared/production-catalog.mjs");
 assert.match(game,/uri\.searchParams\.set\("v",selected==="vault"\?PRODUCTION_TRACK\.version:SKYSHIFT_BUILD_VERSION\)/);
 assert.equal(PRODUCTION_TRACK.id,"vault");
 assert.match(PRODUCTION_TRACK.version,/^0\.(?:27|28)\.\d+(?:\.\d+)?$/);
 assert.ok(PRODUCTION_RELEASE_NAME.length>0);
 const route=new URL(productionRouteUrl("https://example.test/skyshift/?track=skyline&v=0.26.5&startupAudit=1"));
 assert.equal(route.searchParams.get("track"),"vault");
 assert.equal(route.searchParams.get("v"),PRODUCTION_TRACK.version);
 assert.equal(route.searchParams.get("startupAudit"),"1");
 assert.match(html,/Startup Stability & Shared Resource Deduplication · 0\.28\.9\.7/);
 // The generated production title and menu are validated by verify-build.mjs.
 assert.match(html,/<option value="vault">03 · NEON VAULT/);
 assert.match(game,/const vaultMaterialParityEnabled=fullTunnelFoundationEnabled/);
 assert.match(game,/vaultMaterialComparison:"\?vaultMaterial=classic"/);
});

test("0.29.2 explicit endurance route retains correct version and rollback",async()=>{
 const {productionRouteUrl,PRODUCTION_TRACK}=await import("../../tracks/shared/production-catalog.mjs");
 const base="https://example.test/skyshift/";
 for(const version of ["0.29.0","0.29.1","0.29.2","0.29.3","0.29.3.1","0.29.4","0.29.4.1","0.29.4.2","0.29.5","0.29.5.1","0.29.5.2","0.29.6","0.29.7","0.29.8","0.29.8.1","0.29.8.2","0.30.1","0.30.2","0.30.3","0.30.4","0.30.4.1","0.30.5","0.30.5.1","0.30.6","0.30.6.1","0.30.7","0.30.7.1","0.30.8"]){
  const route=new URL(productionRouteUrl(base+"?track=vault&v="+version));
  assert.equal(route.searchParams.get("v"),version);
  assert.equal(route.searchParams.get("vaultJump"),"1");
 }
 const rollback=new URL(productionRouteUrl(base+"?track=vault&v=0.29.2&vaultJump=0"));
 assert.equal(rollback.searchParams.get("v"),PRODUCTION_TRACK.version);
});

import {COLOR_WAVE_PALETTES,LEGACY_ZONE_PALETTES,colorWaveEnabled,zoneRolePair,roleWaveMix} from '../../core/zone-wave.mjs';
test('Color Wave 1.0: nine distinct aligned roles and explicit rollback',()=>{
 assert.equal(COLOR_WAVE_PALETTES.length,9);
 assert.deepEqual(COLOR_WAVE_PALETTES.map(p=>p.id),LEGACY_ZONE_PALETTES.map(p=>p.id));
 for(const role of ['primary','secondary','highlight']){
  assert.equal(new Set(COLOR_WAVE_PALETTES.map(p=>p[role])).size,9);
  for(let i=0;i<9;i++){
   const w={shaderBaseStage:i,activeCount:1,fronts:[3400]};
   assert.equal(zoneRolePair(w,role,true).from,COLOR_WAVE_PALETTES[i][role]);
   assert.equal(roleWaveMix(0,w),.5);assert.equal(roleWaveMix(3300,w),1);assert.equal(roleWaveMix(100,w),0);
  }
 }
 assert.equal(colorWaveEnabled('?track=vault&v=0.29.6'),true);
 assert.equal(colorWaveEnabled('?track=vault&v=0.29.7'),true);
 assert.equal(colorWaveEnabled('?track=vault&v=0.29.8'),true);
 assert.equal(colorWaveEnabled('?track=vault&v=0.29.8.1'),true);
 assert.equal(colorWaveEnabled('?track=vault&v=0.29.8.2'),true);
 assert.equal(colorWaveEnabled('?track=vault&v=0.29.7&colorWave=classic'),false);
 assert.equal(colorWaveEnabled('?track=vault&v=0.29.6&colorWave=classic'),false);
 assert.equal(colorWaveEnabled('?track=vault&v=0.29.5.2'),false);
});

test("Rift alias selects a separate course, Vault switch clears only the course, rollback remains available",async()=>{
 const {productionRouteUrl,selectProductionCourse,hyperRecordConfig,isRiftCourse}=await import("../../tracks/shared/production-catalog.mjs");
 const r=new URL(productionRouteUrl("https://example.test/skyshift/?track=rift&groundClearance=classic"));
 assert.equal(r.searchParams.get("track"),"vault");assert.equal(r.searchParams.get("course"),"rift");assert.equal(r.searchParams.get("v"),"0.30.8");assert.equal(r.searchParams.get("groundClearance"),"classic");assert.ok(isRiftCourse(r.search));
 const v=new URL(productionRouteUrl(selectProductionCourse(r.href,"vault")));
 assert.equal(v.searchParams.get("course"),null);assert.equal(v.searchParams.get("v"),"0.30.8");assert.equal(v.searchParams.get("groundClearance"),"classic");
 const historic=new URL(productionRouteUrl("https://example.test/skyshift/?track=rift&v=0.30.0"));
 assert.equal(historic.searchParams.get("v"),"0.30.0");assert.ok(isRiftCourse(historic.search));
 assert.equal(colorWaveEnabled("?track=vault&v=0.30.1"),true);
 assert.equal(colorWaveEnabled("?track=vault&v=0.30.2"),true);
 assert.equal(colorWaveEnabled("?track=vault&v=0.30.3"),true);
 assert.equal(new URL(productionRouteUrl("https://example.test/skyshift/?track=rift&v=0.30.2")).searchParams.get("v"),"0.30.2");
 assert.equal(new URL(productionRouteUrl("https://example.test/skyshift/?track=rift&v=0.30.1")).searchParams.get("v"),"0.30.1");
 assert.notEqual(hyperRecordConfig({trackRevision:"x"},true).storageKey,hyperRecordConfig({trackRevision:"x"},false).storageKey);
});

// Pinned independent pre-maintenance version matrix, not derived from new catalog.
test("0.30.3 maintenance: exact shipped feature profiles and route gates",async()=>{
 const {JUMP_RELEASES,SHARED_FLIGHT_RELEASE,jumpReleaseAtLeast,productionRouteUrl}=await import("../../tracks/shared/production-catalog.mjs");
 const {vaultMegaJumpEnabled,vaultJumpPolishEnabled,vaultHyperVelocityEnabled}=await import("../../tracks/vault/vault-mega-jump.mjs");
 const expected=["0.29.0","0.29.1","0.29.2","0.29.3","0.29.3.1","0.29.4","0.29.4.1","0.29.4.2","0.29.5","0.29.5.1","0.29.5.2","0.29.6","0.29.7","0.29.8","0.29.8.1","0.29.8.2","0.30.0","0.30.1","0.30.2","0.30.3","0.30.4","0.30.4.1","0.30.5","0.30.5.1","0.30.6","0.30.6.1","0.30.7","0.30.7.1","0.30.8"];
 assert.deepEqual(JUMP_RELEASES,expected);assert.equal(SHARED_FLIGHT_RELEASE,"0.30.8");
 for(const first of expected)for(const version of [...expected,null,"0.29.9","0.30.9","1.0.0","0.29.04","0.30.3.1"]){
  assert.equal(jumpReleaseAtLeast(version,first),expected.includes(version)&&expected.indexOf(version)>=expected.indexOf(first),first+"/"+version);
 }
 assert.equal(jumpReleaseAtLeast("0.30.3","unknown"),false);
 for(const v of expected){
  const vault="?track=vault&v="+v,rift=vault+"&course=rift";
  const vaultExpected=v!=="0.30.0";
  assert.equal(vaultMegaJumpEnabled(vault),vaultExpected,vault);
  assert.equal(vaultJumpPolishEnabled(vault),vaultExpected&&v!=="0.29.0");
  assert.equal(vaultHyperVelocityEnabled(vault),vaultExpected&&expected.indexOf(v)>=expected.indexOf("0.29.7"));
  assert.equal(vaultMegaJumpEnabled(rift),true);
  assert.equal(vaultMegaJumpEnabled(vault+"&vaultJump=0"),false);
  assert.equal(vaultMegaJumpEnabled(vault+"&sharedTunnel=classic"),false);
  assert.equal(colorWaveEnabled(vault),expected.indexOf(v)>=expected.indexOf("0.29.6"));
  if(expected.indexOf(v)>=expected.indexOf("0.30.0"))assert.equal(new URL(productionRouteUrl("https://example.test/skyshift/?track=rift&v="+v)).searchParams.get("v"),v);
 }
 assert.equal(vaultMegaJumpEnabled("?track=vault&v=0.28.9.11&vaultJump=1"),true);
 assert.equal(vaultMegaJumpEnabled("?track=vault&v=0.30.9&vaultJump=1"),false);
 // Classic synchronous boot retains a literal allowlist without a startup import.
 const boot=read("./boot-v0210.js");
 const literal=boot.match(/const deferred=[^\n]*?(\["0\.29\.8"[^\n]*?\])\.includes\(q\.get\("v"\)\)/);
 assert.ok(literal);assert.deepEqual(JSON.parse(literal[1]),expected.slice(expected.indexOf("0.29.8")));
});

import {shieldArcValue,createShieldArcs} from "../../ui/race-hud.mjs";
test("0.30.4 shield arcs are mirrored bottom-anchored meters with projection fallback",()=>{
 const element=()=>({attributes:{},dataset:{},style:{},children:[],classes:new Set(),setAttribute(k,v){this.attributes[k]=v;},appendChild(c){this.children.push(c);},remove(){this.removed=true;}});
 const decorate=e=>{e.classList={toggle:(k,on)=>on?e.classes.add(k):e.classes.delete(k),remove:k=>e.classes.delete(k)};return e;};
 const hud=decorate(element()),arcs=createShieldArcs({document:{createElementNS:()=>decorate(element())},hud});
 arcs.resize(780,360);const projection={x:0,y:-.3,z:.5};
 for(const value of [100,65,30,0]){arcs.frame(projection,value,true);assert.equal(arcs.stats().value,value);assert.ok(hud.classes.has("shield-arcs-live"));const svg=hud.children[0];assert.equal(svg.attributes["aria-valuenow"],String(value));for(const path of [svg.children[1],svg.children[3]]){assert.equal(path.attributes["stroke-dasharray"],value+" 100");assert.equal(path.style.visibility,value?"visible":"hidden");assert.match(path.attributes.d,/^M \d+ 90 Q \d+ 50 \d+ 10$/);}}
 const before=arcs.stats().transform;arcs.frame({...projection,x:.1},50,true);assert.notEqual(arcs.stats().transform,before);
 arcs.frame({...projection,z:2},50,true);assert.equal(arcs.stats().visible,false);assert.ok(!hud.classes.has("shield-arcs-live"));
 arcs.frame(projection,50,true);arcs.hide();assert.equal(arcs.stats().visible,false);arcs.dispose();assert.equal(hud.children[0].removed,true);
 assert.equal(shieldArcValue(-10),0);assert.equal(shieldArcValue(110),100);assert.equal(shieldArcValue(NaN),0);
});

 test("0.30.4.1 fixed shield arcs only reposition on viewport resize",()=>{
 const element=()=>({attributes:{},dataset:{},style:{},children:[],classes:new Set(),setAttribute(k,v){this.attributes[k]=v;},appendChild(c){this.children.push(c);},remove(){this.removed=true;}});
 const decorate=e=>{e.classList={toggle:(k,on)=>on?e.classes.add(k):e.classes.delete(k),remove:k=>e.classes.delete(k)};return e;};
 const hud=decorate(element()),arcs=createShieldArcs({document:{createElementNS:()=>decorate(element())},hud,fixed:true});
 for(const [w,h] of [[780,360],[1280,720],[360,780]]){
  arcs.resize(w,h);const size=Math.min(320,h*.43,w*.46);assert.equal(arcs.stats().size,size);
  const position="translate3d("+Math.round(w*.5-size*.5)+"px,"+Math.round(h*.67-size*.25)+"px,0)";
  for(const [pose,value] of [[{x:0,y:-.3,z:.5},100],[{x:.8,y:.7,z:.9},65],[{x:2,y:-2,z:5},25],[null,0]]){
   arcs.frame(pose,value,true);assert.equal(arcs.stats().visible,true);assert.equal(arcs.stats().transform,position);assert.equal(arcs.stats().value,value);
   assert.ok(hud.classes.has("shield-arcs-live"));const svg=hud.children[0];assert.equal(svg.attributes["aria-valuenow"],String(value));
   assert.equal(svg.children[1].attributes.d,"M 30 90 Q 0 50 30 10");assert.equal(svg.children[3].attributes.d,"M 170 90 Q 200 50 170 10");
   for(const path of [svg.children[1],svg.children[3]]){assert.equal(path.attributes["stroke-dasharray"],value+" 100");assert.equal(path.style.visibility,value?"visible":"hidden");}
  }
  arcs.hide();assert.equal(arcs.stats().visible,false);assert.ok(!hud.classes.has("shield-arcs-live"));
 }
 arcs.dispose();assert.equal(hud.children[0].removed,true);
});

import {installSkyshieldSurface,patchSkyshieldSurface,skyshieldLevel,skyshieldCellRank,surfaceSpeedKmh,surfaceSpeedLabelCoordinates,SURFACE_SPEED_SCALE_KMH} from "../../rendering/road/skyshield-surface.mjs";
test("0.30.5 shared road shield: independent levels, lap seam, preview and chained shader",()=>{
 const material={onBeforeCompile(shader){shader.fragmentShader+="\n// prior";},customProgramCacheKey(){return "road";}};
 const surface=installSkyshieldSurface(material,3400);
 const shader={uniforms:{},fragmentShader:"#include <common>\nvarying vec2 vTrackCoord;\n#include <opaque_fragment>"};
 material.onBeforeCompile(shader);
 assert.match(shader.fragmentShader,/skyshieldSurface\(vTrackCoord, outgoingLight\)/);
 assert.match(shader.fragmentShader,/\/\/ prior/);
 assert.equal(material.customProgramCacheKey(),"road|integrated-skyshield-0305");
 surface.update(3401,52,75,true);
 assert.deepEqual(surface.stats(),{compiled:1,visible:true,arc:1,lap:3400,left:52,right:75});
 surface.update(-1,0,100,false);assert.equal(surface.stats().arc,3399);assert.equal(surface.stats().visible,false);
 surface.setPreview(25);surface.update(5,100,100,true);assert.equal(surface.stats().left,25);assert.equal(surface.stats().right,25);
 surface.setPreview(null);surface.update(5,100,80,true);assert.equal(surface.stats().right,80);
 assert.equal(skyshieldLevel(-1),0);assert.equal(skyshieldLevel(NaN),0);assert.equal(skyshieldLevel(110),100);
 assert.throws(()=>patchSkyshieldSurface("bad"));
});

test("0.30.5.1 whole-cell nested density, compact window, palette and impact",()=>{
 for(let col=0;col<6;col++){
  const ranks=Array.from({length:8},(_,row)=>skyshieldCellRank(col,row));
  assert.equal(new Set(ranks).size,8);
  for(const [level,count] of [[0,0],[25,2],[50,4],[75,6],[100,8]])
   assert.equal(ranks.filter(rank=>rank<=level/100).length,count);
  for(let row=0;row<8;row++){
   assert.equal(skyshieldCellRank(col,row),skyshieldCellRank(col,row+8));
   assert.ok(skyshieldCellRank(col,row)>0&&skyshieldCellRank(col,row)<1);
  }
 }
 const material={onBeforeCompile(){},customProgramCacheKey(){return "road";}};
 const surface=installSkyshieldSurface(material,3400,{refined:true});
 const shader={uniforms:{},fragmentShader:"#include <common>\nvarying vec2 vTrackCoord;\n#include <opaque_fragment>"};
 material.onBeforeCompile(shader);
 assert.match(shader.fragmentShader,/#define SKYSHIELD_REFINED/);
 assert.match(shader.fragmentShader,/float fill=step\(skyshieldCellRank\(center\),level\*\.01\)/);
 assert.match(shader.fragmentShader,/smoothstep\(-12\.0,-8\.0,ds\)/);
 assert.equal(material.customProgramCacheKey(),"road|integrated-skyshield-03051");
 surface.update(3399,100,100,true,{r:.1,g:.2,b:.3},.016);
 surface.update(3401,50,50,true,{r:.2,g:.1,b:.8},.016);
 const proof=surface.stats();assert.equal(proof.arc,1);assert.equal(proof.left,50);assert.equal(proof.right,50);
 assert.equal(proof.windowMeters,34);assert.deepEqual(proof.accent,[.2,.1,.8]);assert.equal(proof.impact,1);
 surface.update(3402,50,50,true,null,.3);assert.equal(surface.stats().impact,0);
 surface.setPreview(25);surface.update(3403,50,50,true);assert.equal(surface.stats().impact,0);assert.equal(surface.stats().left,25);
 surface.setPreview(null);surface.update(3404,50,50,false);assert.equal(surface.stats().visible,false);
 assert.equal(surface.stats().impact,0);
});

test("0.30.6 dual telemetry: independent actual speed, orientation and explicit shader comparison",()=>{
 const material={onBeforeCompile(){},customProgramCacheKey(){return "road";}};
 const surface=installSkyshieldSurface(material,3400,{refined:true,dual:true});
 const shader={uniforms:{},fragmentShader:"#include <common>\nvarying vec2 vTrackCoord;\n#include <opaque_fragment>"};
 material.onBeforeCompile(shader);
 assert.match(shader.fragmentShader,/#define SKYSHIELD_DUAL/);
 assert.match(shader.fragmentShader,/if\(track.y>0.0\)return surfaceSpeedBand/);
 assert.match(shader.fragmentShader,/vec2 q=vec2\(-\(ds\+1.5\)\/2.65,\(u-.5\)\*1.85\)/);
 assert.match(shader.fragmentShader,/float ahead=step\(4.5,ds\)/);
 assert.match(shader.fragmentShader,/float behind=step\(ds,-7.5\)/);
 assert.equal(material.customProgramCacheKey(),"road|dual-surface-0306");
 assert.equal(SURFACE_SPEED_SCALE_KMH,540);
 assert.ok(surfaceSpeedLabelCoordinates(1,0)[1]>surfaceSpeedLabelCoordinates(0,0)[1]);
 assert.ok(surfaceSpeedLabelCoordinates(.5,-2)[0]>surfaceSpeedLabelCoordinates(.5,2)[0]);
 assert.equal(surfaceSpeedKmh(240/3.6),240);assert.equal(surfaceSpeedKmh(105),378);assert.equal(surfaceSpeedKmh(0),0);assert.equal(surfaceSpeedKmh(NaN),0);
 surface.update(3401,76,76,true,null,.016,240/3.6);
 assert.equal(surface.stats().arc,1);assert.equal(surface.stats().left,76);assert.equal(surface.stats().speedKmh,240);
 surface.setPreview(25);surface.update(3402,76,76,true,null,.016,105);
 assert.equal(surface.stats().left,25);assert.equal(surface.stats().speedKmh,378);
 surface.setSpeedPreview(500/3.6);surface.update(3403,76,76,true,null,.016,105);
 assert.equal(surface.stats().left,25);assert.equal(surface.stats().speedKmh,500);
 surface.setPreview(null);surface.setSpeedPreview(null);surface.update(3404,76,76,false,null,0,105);
 assert.equal(surface.stats().left,76);assert.equal(surface.stats().speedKmh,378);assert.equal(surface.stats().visible,false);
 assert.equal(surface.stats().labelBaseline,"inward");assert.equal(surface.stats().rightMetric,"speed");
 assert.throws(()=>installSkyshieldSurface(material,3400,{dual:true}));
 assert.doesNotMatch(patchSkyshieldSurface("#include <common>\nvarying vec2 vTrackCoord;\n#include <opaque_fragment>",{refined:true}),/#define SKYSHIELD_DUAL/);
});

test("0.30.6.1: local pixel gates, white digits, alpha tag and exact comparison variants",()=>{
 const material={onBeforeCompile(shader){shader.fragmentShader+="\n// prior";},customProgramCacheKey(){return "road";}};
 const surface=installSkyshieldSurface(material,3400,{refined:true,dual:true,sharp:true});
 const compile=()=>{const shader={uniforms:{},fragmentShader:"#include <common>\nvarying vec2 vTrackCoord;\n#include <opaque_fragment>"};material.onBeforeCompile(shader);return shader;};
 const shader=compile();
 assert.match(shader.fragmentShader,/#define SKYSHIELD_SHARP/);
 assert.ok(shader.fragmentShader.indexOf("footprint=vec2(fwidth(track.x)")<shader.fragmentShader.indexOf("if(uSkyshieldVisible<.5"));
 assert.match(shader.fragmentShader,/if\(uSkyshieldVisible<\.5\|\|u<=0\.0\|\|u>=1\.0\|\|ds<=-12\.0\|\|ds>=22\.0\)return original/);
 assert.match(shader.fragmentShader,/vec3\(\.90\)\*max\(digits,percent\)/);
 assert.match(shader.fragmentShader,/gl_FragColor\.a = 0\.125/);
 assert.equal(material.customProgramCacheKey(),"road|sharp-telemetry-03061");
 surface.setBlurTag(true);assert.equal(shader.uniforms.uSkyshieldBlurTag.value,1);
 surface.setBlurTag(false);assert.equal(shader.uniforms.uSkyshieldBlurTag.value,0);
 surface.setBenchmarkVariant("legacy");assert.equal(material.customProgramCacheKey(),"road|dual-surface-0306");assert.doesNotMatch(compile().fragmentShader,/#define SKYSHIELD_SHARP/);
 surface.setBenchmarkVariant("off");assert.equal(material.customProgramCacheKey(),"road");assert.doesNotMatch(compile().fragmentShader,/skyshieldSurface/);
 surface.setBenchmarkVariant("sharp");assert.match(compile().fragmentShader,/#define SKYSHIELD_SHARP/);
});

import {recordRailSpeedTrace} from "../../flight/rail-speed-trace.mjs";
test("rail diagnostic reports contact minimum and 99% recovery without changing actual speed",()=>{
 const st={railContactDiagnostics:[{}],railSpeedTrace:null,currentSpeed:123};
 const step=(contacted,started,actual,reference=100,before=100)=>recordRailSpeedTrace(st,{contacted,started,dt:1/120,before,actual,reference});
 step(true,true,99);step(true,false,92);step(false,false,91.5);step(false,false,98);step(false,false,99);
 const row=st.railContactDiagnostics[0];
 assert.equal(row.speedBeforeKmh,360);assert.equal(row.minimumContactKmh,331.2);
 assert.equal(row.minimumUntilRecoveryKmh,329.4);assert.equal(row.contactSeconds,.017);
 assert.equal(row.recoverySeconds,.025);assert.equal(row.recoveryStatus,"recovered");assert.equal(row.peakRailPenaltyPercent,8.5);
 assert.equal(st.currentSpeed,123);assert.equal(st.railSpeedTrace,null);
 st.railContactDiagnostics.push({});step(true,true,97);step(false,false,97);
 const interrupted=st.railSpeedTrace;st.railContactDiagnostics.push({});step(true,true,95);
 assert.equal(interrupted.recoveryStatus,"next-contact");assert.equal(interrupted.recoverySeconds,null);
 step(false,false,79.5,80);assert.equal(st.railSpeedTrace,null);
});

test("accepted Soft Satin is the default for new production entries, old links keep Classic",async()=>{
 const {CURRENT_VISUAL_PROFILE,productionRouteUrl,selectProductionCourse}=await import("../../tracks/shared/production-catalog.mjs");
 const {satinComfortMode0310,zoneGeometryEnabled0311,sourceClarityEnabled03111}=await import("../../rendering/cinematic-satin-comfort-v0310.mjs");
 const base="https://example.test/skyshift/";
 assert.equal(CURRENT_VISUAL_PROFILE.version,"0.30.10.1");
 for(const q of ["","?track=vault","?track=rift","?track=vault&course=rift"]){
  const route=new URL(productionRouteUrl(base+q));
  assert.equal(route.searchParams.get("v"),"0.30.8");
  assert.equal(route.searchParams.get("vaultJump"),"1");
  assert.equal(satinComfortMode0310(route.search),"soft-satin");
  assert.equal(route.searchParams.get("course"),q.includes("rift")?"rift":null);
  assert.equal(zoneGeometryEnabled0311(route.search),false);
  assert.equal(sourceClarityEnabled03111(route.search),false);
  assert.equal(productionRouteUrl(route.href),route.href);
  for(const id of ["vault","rift"])assert.equal(satinComfortMode0310(new URL(selectProductionCourse(route.href,id)).search),"soft-satin");
 }
 for(const track of ["vault","rift"]){
  const old=new URL(productionRouteUrl(base+"?track="+track+"&v=0.30.8"));
  assert.equal(satinComfortMode0310(old.search),"classic");
  for(const id of ["vault","rift"])assert.equal(satinComfortMode0310(new URL(selectProductionCourse(old.href,id)).search),"classic");
  for(const mode of ["classic","satin","soft-satin"]){
   const explicit=new URL(productionRouteUrl(base+"?track="+track+"&visualComfort="+mode));
   assert.equal(satinComfortMode0310(explicit.search),mode);
  }
  for(const key of ["zoneGeometry","sourceClarity"]){
   const explicit=new URL(productionRouteUrl(base+"?track="+track+"&v=0.30.8&visualComfort=soft-satin&"+key+"=1"));
   assert.equal(explicit.searchParams.get(key),"1");
  }
 }
 const old=new URL(productionRouteUrl(base+"?track=vault&v=0.28.9.11"));
 assert.equal(old.searchParams.get("v"),"0.28.9.11");
 assert.equal(satinComfortMode0310(old.search),"classic");
 assert.equal(satinComfortMode0310(new URL(selectProductionCourse(old.href,"rift")).search),"soft-satin");
 assert.equal(new URL(productionRouteUrl(base+"?track=vault&vaultJump=0")).searchParams.get("v"),"0.28.9.11");
});
