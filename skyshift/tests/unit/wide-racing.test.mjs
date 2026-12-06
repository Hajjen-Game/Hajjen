import test from "node:test";
import assert from "node:assert/strict";
import {wideRacingDesign,WIDE_RACING_PROFILE,wideInlayPolicy,wideBloomBase,wideGentleGradeRanges,WIDE_INLAY_MAX_GRADE} from "../../tunnel/wide-racing-profile.mjs";
import {wideFootMountIndices0353,halfPortalIndices,selectWideInlayPlan,WIDE_INLAY_MIN_SPACING,buildTwinHexData,selectWideGuideSpans,buildWideGuideData} from "../../tunnel/art/twin-hex.mjs";
import {planTrueSharedTunnel0281} from "../../tunnel/true-shared-tunnel-renderer-v0281.mjs";
import {VAULT_SECTIONS_0270,VAULT_ELEVATION_KEYS_0270} from "../../tracks/vault/full-tunnel-layout-v0270.mjs";
import {VAULT_MEGA_JUMP} from "../../tracks/vault/vault-mega-jump.mjs";
import {vaultStraightRanges02891} from "../../tunnel/shared-straight-edge-parity-v02891.mjs";
import {wideVaultPreviewEnabled,productionRouteUrl,selectProductionCourse,hyperRecordConfig} from "../../tracks/shared/production-catalog.mjs";
import {recordPilotMedal0312,readPilotMedal0312} from "../../core/pilot-medals-v0312.mjs";
import {defaultDesign,selectConcept,normalizeDesign} from "../../studio/design.mjs";
const url="https://example.invalid/skyshift/",query="?track=vault&v=0.30.8&vaultJump=1&gameplay=0.30.12&visualComfort=soft-satin&tunnelStyle=wide";
test("owner profile is exact, cloned, shared by Studio and racing",()=>{
 const d=wideRacingDesign();assert.deepEqual(d.wide,{width:120,height:85,flat:30});
 assert.equal(d.archCadence,"half");assert.equal(d.slashPanels,true);assert.equal(d.sourceGain,1);
 assert.equal(d.material.roadRoughness,.84);
 assert.equal(d.lights.guide,true);assert.equal(WIDE_RACING_PROFILE.lights.guide,true);
 assert.deepEqual(Object.keys(d.lights).filter(k=>!d.lights[k]),["roof","wall","practical","roofBounce","coveBounce","other"]);
 const studio=defaultDesign();selectConcept(studio,"wide-vault");Object.assign(studio,d);
 const normalized=normalizeDesign(studio);for(const k of ["wide","lights","material","archCadence","slashPanels","sourceGain"])assert.deepEqual(normalized[k],d[k]);
 d.lights.guide=false;assert.equal(WIDE_RACING_PROFILE.lights.guide,true);
 d.material.roadRoughness=.1;assert.equal(WIDE_RACING_PROFILE.material.roadRoughness,.84);
 assert.deepEqual(wideBloomBase(true),{strength:.44,radius:.21,threshold:1.38});
});
test("Wide is explicit Vault-only with separate ghost and medals",()=>{
 assert.ok(wideVaultPreviewEnabled(new URL(productionRouteUrl(url+query)).search));
 assert.ok(!wideVaultPreviewEnabled(new URL(productionRouteUrl(url)).search));
 assert.ok(!wideVaultPreviewEnabled(new URL(productionRouteUrl(url+"?track=rift")).search));
 assert.ok(!wideVaultPreviewEnabled(query+"&course=rift"));
 assert.ok(!wideVaultPreviewEnabled(new URL(selectProductionCourse(url+query,"vault")).search));
 assert.ok(!wideVaultPreviewEnabled(new URL(selectProductionCourse(url+query,"rift")).search));
 const keys=[hyperRecordConfig({trackRevision:"x"},false,true),hyperRecordConfig({trackRevision:"x"},true,true),hyperRecordConfig({trackRevision:"x"},false,true,true)];
 assert.equal(new Set(keys.map(k=>k.storageKey)).size,3);
 assert.notEqual(keys[0].trackRevision,keys[2].trackRevision);
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
 recordPilotMedal0312(storage,false,{won:true,laps:3,shield:85});
 recordPilotMedal0312(storage,"wide",{won:true,laps:3,shield:30});
 assert.equal(readPilotMedal0312(storage,false).shield,85);
 assert.equal(readPilotMedal0312(storage,"wide").shield,30);
 assert.equal(readPilotMedal0312(storage,true),null);
});
test("real full-lap inlay schedule stays sparse and clear across module joins",()=>{
 let cursor=0;const segments=VAULT_SECTIONS_0270.map(([id,length,angle])=>{const start=cursor;cursor+=length;return {id,start,end:cursor,type:angle?"turn":"straight"};});
 const policy=wideInlayPolicy(vaultStraightRanges02891(segments),VAULT_ELEVATION_KEYS_0270,VAULT_MEGA_JUMP);
 const modules=planTrueSharedTunnel0281(3400),plan=selectWideInlayPlan(modules,policy);
 assert.equal(modules.length,10);assert.equal(plan.size,10);assert.equal(plan.get(0).length,3);assert.equal(plan.get(1020).length,0);
 let count=0,last=-Infinity,side=1,left=0,right=0;
 for(const m of modules){const selected=plan.get(m.start),toTrack=s=>m.start+s*m.scale;
  for(const b of selected){const a=toTrack(b.span[0]-.15)-6,z=toTrack(b.span[1]+.15)+6;
   assert.ok(policy.straightRanges.some(r=>a>=r.from&&z<=r.to));assert.ok(policy.flatRanges.some(r=>a>=r.from&&z<=r.to));
   assert.ok(!policy.excludedRanges.some(r=>a<r.to&&z>r.from));assert.ok(toTrack(b.portal)-last>=WIDE_INLAY_MIN_SPACING*m.scale-1e-8);
   assert.equal(b.hexSide,-side);side=b.hexSide;
   if(side<0)left++;else right++;
   last=toTrack(b.portal);count++;
  }
  const geo=buildTwinHexData((s,x,y)=>({x,y,z:s}),{hybrid:true,wide:true,half:true,slash:true,wideBays:selected});
  assert.equal(geo.fields,selected.length);assert.equal(geo.slashFields,selected.length);
  for(const b of selected){
   const vertices=geo.hex.arc.map((s,i)=>({s,i})).filter(v=>v.s>=b.span[0]&&v.s<=b.span[1]);
   assert.ok(vertices.some(({i})=>geo.hex.c[i*3+1]===0&&Math.sign(geo.hex.p[i*3])===b.hexSide));
   assert.ok(vertices.some(({i})=>geo.hex.c[i*3+1]===1&&Math.sign(geo.hex.p[i*3])===-b.hexSide));
   assert.ok(vertices.every(({i})=>Math.sign(geo.hex.p[i*3])===(geo.hex.c[i*3+1]===1?-b.hexSide:b.hexSide)));
  }
 }
 const before=selectWideInlayPlan(modules,wideInlayPolicy(vaultStraightRanges02891(segments),VAULT_ELEVATION_KEYS_0270,VAULT_MEGA_JUMP,{maxGrade:0,minSpacing:112}));
 assert.equal([...before.values()].flat().length,7);
 assert.equal(count,14);assert.equal(left,7);assert.equal(right,7);assert.equal(side,1);assert.ok(3400+modules[0].start-last>WIDE_INLAY_MIN_SPACING*modules[0].scale);
});

test("gentle-grade windows bound the real quintic slope in both directions",()=>{
 assert.equal(WIDE_INLAY_MAX_GRADE,.02);
 const keys=[[0,0],[100,4],[200,0],[300,0]],ranges=wideGentleGradeRanges(keys);
 const grade=s=>{const i=Math.min(2,Math.floor(s/100)),t=(s-i*100)/100;return Math.abs((keys[i+1][1]-keys[i][1])/100*30*t*t*(1-t)*(1-t));};
 assert.ok(ranges.some(r=>r.from===0));assert.ok(ranges.some(r=>r.to===300));
 for(let s=0;s<=300;s+=.25)assert.equal(ranges.some(r=>s>=r.from&&s<=r.to),grade(s)<=WIDE_INLAY_MAX_GRADE+1e-12);
 assert.deepEqual(wideGentleGradeRanges(keys,0),[{from:200,to:300}]);
});

import {spawnSync} from "node:child_process";
test("actual Vault wall guide geometry: exact half-lap cadence, no accent overlap or jump intrusion",()=>{
 const code=`
 globalThis.location={search:"?track=vault&v=0.30.8&vaultJump=1&gameplay=0.30.12&tunnelStyle=wide"};
 const assert=(await import("node:assert/strict")).default;
 const route=await import("./skyshift/tracks/trials/trial-v0165.mjs");
 const {VAULT_ELEVATION_KEYS_0270}=await import("./skyshift/tracks/vault/full-tunnel-layout-v0270.mjs");
 const {VAULT_MEGA_JUMP}=await import("./skyshift/tracks/vault/vault-mega-jump.mjs");
 const {wideInlayPolicy}=await import("./skyshift/tunnel/wide-racing-profile.mjs");
 const {vaultStraightRanges02891}=await import("./skyshift/tunnel/shared-straight-edge-parity-v02891.mjs");
 const {planTrueSharedTunnel0281,adaptSourcePosition0281}=await import("./skyshift/tunnel/true-shared-tunnel-renderer-v0281.mjs");
 const {selectWideInlayPlan,selectWideGuideSpans,selectWideGuidePlan,wideGuideDeviation,GUIDE_MAX_CHORD_DEVIATION,GUIDE_ACCENT_CLEARANCE,buildWideGuideData}=await import("./skyshift/tunnel/art/twin-hex.mjs");
 const policy=wideInlayPolicy(vaultStraightRanges02891(),VAULT_ELEVATION_KEYS_0270,VAULT_MEGA_JUMP),modules=planTrueSharedTunnel0281(3400),plan=selectWideInlayPlan(modules,policy);
 const guidePlan=selectWideGuidePlan(modules,policy,plan,route.positionAt);
 const candidates=[],retained=[];let total=0,curved=0;const counts=[],eligibleCounts=[];
 for(const m of modules){
  const sample=adaptSourcePosition0281(route.positionAt,m),bays=plan.get(m.start),eligible=selectWideGuideSpans(m,policy,bays,sample),selected=guidePlan.get(m.start),spans=selected.spans;
  assert.equal(selected.eligibleCount,eligible.length);eligibleCounts.push(eligible.length);
  candidates.push(...eligible.map(g=>({module:m.start,...g})));retained.push(...spans.map(g=>({module:m.start,...g})));
  counts.push(spans.length);total+=spans.length;
  for(const {start,end} of spans){
   const from=m.start+start*m.scale-2,to=m.start+end*m.scale+2;
   assert.ok(policy.guideGradeRanges.some(r=>from>=r.from&&to<=r.to));
   assert.ok(!policy.excludedRanges.some(r=>from<r.to&&to>r.from));
   assert.ok(!bays.some(b=>start<b.span[1]+GUIDE_ACCENT_CLEARANCE&&end>b.span[0]-GUIDE_ACCENT_CLEARANCE));
   assert.ok(wideGuideDeviation(sample,start,end)<=GUIDE_MAX_CHORD_DEVIATION);
   if(!policy.straightRanges.some(r=>from>=r.from&&to<=r.to))curved++;
  }
  assert.equal(buildWideGuideData(sample,spans).p.length>0,spans.length>0);
 }
 assert.deepEqual(eligibleCounts,[5,6,6,1,7,5,6,6,5,7]);
 assert.equal(candidates.length,54);assert.equal(total,27);assert.ok(curved>0);
 assert.deepEqual(counts,[3,3,3,0,4,2,3,3,3,3]);
 assert.deepEqual(retained,candidates.filter((_,i)=>i%2===0));
 assert.deepEqual([...selectWideGuidePlan([...modules].reverse(),policy,plan,route.positionAt)],[...guidePlan]);
 assert.equal(plan.get(0).length,3);assert.equal([...plan.values()].flat().length,14);
 console.log("03152 guide cadence",JSON.stringify({eligible:candidates.length,total,curved,counts}));
 `;
 const run=spawnSync(process.execPath,["--input-type=module","-e",code],{cwd:new URL("../../../",import.meta.url).pathname,encoding:"utf8",timeout:25000});assert.equal(run.status,0,run.stderr);console.log(run.stdout);
});


import {WIDE_ROAD_0350,WIDE_ROAD_0353} from "../../tracks/shared/production-catalog.mjs";
import {wideRoadShoulderOffset0350} from "../../tunnel/art/wide-vault.mjs";
import {wideChevronMask0350,patchWideRoad0350,installWideRoad0350,WIDE_READABILITY_0351,widePaintCoordinate0351,patchWideReadability0351,WIDE_FINISH_0352,widePaintCoordinate0352,patchWideFinish0352,WIDE_TELEMETRY_0353,widePaintCoordinate0353,chevronColorPair0353,patchWideTelemetry0353} from "../../rendering/road/wide-road-0350.mjs";
import {patchPremiumShaders} from "../../rendering/road/premium-track-v0160.mjs";
import {patchSkyshieldSurface} from "../../rendering/road/skyshield-surface.mjs";
test("0.35.0 sparse forward chevrons repeat every twenty metres and yield to physical boost",()=>{
 const p=WIDE_ROAD_0350;
 assert.equal(p.widthMeters,27.84);assert.ok(Math.abs(p.baseWidthMeters*p.scale-p.widthMeters)<1e-10);
 assert.equal(3400%p.chevronPitchMeters,0);
 for(const s of [10,30,50,3390,3410,-10]){
  assert.equal(wideChevronMask0350(s,0),1);
  assert.equal(wideChevronMask0350(s,0,1),0);
  assert.equal(wideChevronMask0350(s+5,0),0);
  assert.equal(wideChevronMask0350(s,1.1),0);
  for(const x of [-.7,.7]){
   assert.ok(wideChevronMask0350(s-p.chevronSlope*Math.abs(x),x)>.99);
   assert.equal(wideChevronMask0350(s+p.chevronSlope*Math.abs(x),x),0);
  }
 }
 const extra=(p.widthMeters-p.baseWidthMeters)/2;
 assert.ok(Math.abs(wideRoadShoulderOffset0350(12.25,.075,extra)-extra)<1e-10);
 assert.equal(wideRoadShoulderOffset0350(-12.25,.075,extra),-extra);
 for(const [x,y] of [[0,0],[22,0],[12.25,4],[12.25,30]])assert.equal(wideRoadShoulderOffset0350(x,y,extra),0);
 for(let x=10.5;x<22;x+=.05){
  assert.ok(x+.05+wideRoadShoulderOffset0350(x+.05,.1,extra)>x+wideRoadShoulderOffset0350(x,.1,extra));
 }
});
test("0.35.0 modifies original premium road shader and remaps sharp telemetry without changing real boost coordinates",()=>{
 const base=patchPremiumShaders("#include <common>\n#include <begin_vertex>","#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>\n#include <opaque_fragment>");
 const original=patchSkyshieldSurface(base.fragmentShader,{refined:true,dual:true,sharp:true});
 const source=patchWideRoad0350(original);
 assert.match(source,/float trackL = vTrackCoord\.y;/);
 assert.match(source,/float absL = abs\(trackL\)\/1\.2000;/);
 assert.match(source,/skyshieldSurface\(vec2\(vTrackCoord\.x,vTrackCoord\.y\/1\.2000\), outgoingLight\)/);
 assert.match(source,/skyshieldMask\(vec2\(vTrackCoord\.x,vTrackCoord\.y\/1\.2000\)\)/);
 assert.match(source,/wideArrow0350=wideChevron0350\(trackS,trackL\)\*\(1\.0-smoothstep\(0\.0,\.1,padCoverage\)\)/);
 assert.ok(source.indexOf("road=mix(road,wideArrowTint0350")<source.indexOf("float crestEnergy"));
 assert.match(source,/totalEmissiveRadiance \+= wideArrowTint0350\*wideArrow0350/);
 assert.doesNotMatch(original,/wideChevron0350/);
 const m={onBeforeCompile(shader){shader.fragmentShader=original;},customProgramCacheKey(){return "old";}};
 const before=m.onBeforeCompile,key=m.customProgramCacheKey,ctrl=installWideRoad0350(m),shader={};
 m.onBeforeCompile(shader);assert.equal(shader.fragmentShader,source);
 assert.equal(ctrl.stats().compiled,1);assert.equal(ctrl.stats().addedTriangles,0);
 ctrl.dispose();assert.equal(m.onBeforeCompile,before);assert.equal(m.customProgramCacheKey,key);
});
test("0.35.3 real authoritative route, rail and collision share width; regular Vault preserves original width",()=>{
 const code = [
 'globalThis.location={search:process.argv[1]};',
 'const assert=(await import("node:assert/strict")).default;',
 'const r=await import("./skyshift/tracks/trials/trial-v0165.mjs");',
 'const {sampleAeroProfile,AERO_PROFILE}=await import("./skyshift/tracks/barriers/aero-barrier-v0165.mjs");',
 'const {premiumTrackCoordinates}=await import("./skyshift/rendering/road/premium-track-v0160.mjs");',
 'const w=Number(process.argv[2]);',
 'for(const s of [0,30,235,847,1085,1698,3399]){',
 ' assert.ok(Math.abs(r.widthAt(s)-w)<1e-9);',
 ' const width=r.widthAt(s);assert.ok(Math.abs(r.guardrailLateralLimit(s)-(width/2-r.GUARDRAIL.collisionMargin))<1e-9);',
 ' const expected=r.positionAt(s,width/2+AERO_PROFILE[0][0],AERO_PROFILE[0][1]);const actual=sampleAeroProfile(s,1)[0];',
 ' assert.ok(Math.hypot(expected.x-actual.x,expected.y-actual.y,expected.z-actual.z)<1e-8);',
 '}',
 'const deck=premiumTrackCoordinates({TRIAL:r.TRIAL,positionAt:r.positionAt,widthAt:r.widthAt,gapAt:r.gapAt});',
 'assert.ok(Math.abs(deck.coords[(deck.data.cols-1)*2+1]-deck.coords[1]-w)<1e-9);'
 ].join("\n");
 const cwd=new URL("../../../",import.meta.url).pathname;
 for(const [search,width] of [[query,31.32],[query.replace("&tunnelStyle=wide",""),23.2]]){
  const run=spawnSync(process.execPath,["--input-type=module","-e",code,search,String(width)],{cwd,encoding:"utf8",timeout:25000});
  assert.equal(run.status,0,run.stderr);
 }
 const old=hyperRecordConfig({trackRevision:"x"},false,true,true);
 assert.match(old.storageKey,/0353$/);assert.match(old.trackRevision,/0353$/);
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
 recordPilotMedal0312(storage,"wide",{won:true,laps:3,shield:85});
 recordPilotMedal0312(storage,"wide-0350",{won:true,laps:3,shield:30});
 assert.equal(readPilotMedal0312(storage,"wide").shield,85);
 recordPilotMedal0312(storage,"wide-0353",{won:true,laps:3,shield:65});
 assert.equal(readPilotMedal0312(storage,"wide-0353").shield,65);
 assert.equal(readPilotMedal0312(storage,"wide-0350").shield,30);
});


test("0.35.1 widens the clean racing core without changing deck width, arrow pitch or physical boost coordinates",()=>{
 const r=WIDE_READABILITY_0351,p=WIDE_ROAD_0350;
 assert.equal(r.halfWidth,p.widthMeters/2);
 assert.equal(2*r.innerGuide,12.8);
 assert.ok(Math.abs(r.innerGuide/(4*p.scale)-4/3)<1e-12);
 for(const [x,y] of [[0,0],[6.4,4],[11.6,8.8],[13.92,11.6]]){
  assert.ok(Math.abs(widePaintCoordinate0351(x)-y)<1e-9);
  assert.ok(Math.abs(widePaintCoordinate0351(-x)+y)<1e-9);
 }
 for(let x=-13.92;x<13.9;x+=.02){
  assert.ok(widePaintCoordinate0351(x+.01)>widePaintCoordinate0351(x));
  assert.equal(widePaintCoordinate0351(x,false),x/p.scale);
 }
 assert.equal(p.chevronPitchMeters,20);assert.equal(p.chevronHalfWidthMeters,.95);
 // Instrument intervals stay between inner and outer guides, with no
 // overlap on the centerline or the physical deck boundary.
 const telemetryMin=r.innerGuide+(4.27-4)*(r.outerGuide-r.innerGuide)/4.8;
 const telemetryMax=r.innerGuide+(8.53-4)*(r.outerGuide-r.innerGuide)/4.8;
 assert.ok(telemetryMin>r.innerGuide&&telemetryMax<r.outerGuide);
 assert.ok(r.outerGuide<r.halfWidth);
});
test("0.35.1 maps guide, telemetry and sharp alpha identically, preserves real boost and wave coordinates",()=>{
 const base=patchPremiumShaders("#include <common>\n#include <begin_vertex>","#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>\n#include <opaque_fragment>");
 const original=patchSkyshieldSurface(base.fragmentShader,{refined:true,dual:true,sharp:true});
 const source=patchWideReadability0351(original);
 assert.match(source,/float trackL = vTrackCoord\.y;/);
 assert.match(source,/float absL = abs\(widePaint0351\(trackL\)\);/);
 assert.match(source,/trackStripe\(abs\(widePaint0351\(vTrackCoord\.y\)\), 4\.0/);
 assert.match(source,/skyshieldSurface\(vec2\(vTrackCoord\.x,widePaint0351\(vTrackCoord\.y\)\), outgoingLight\)/);
 assert.match(source,/skyshieldMask\(vec2\(vTrackCoord\.x,widePaint0351\(vTrackCoord\.y\)\)\)/);
 assert.match(source,/spectralWaveOffset\(trackS,trackL,uZoneTime\)/);
 assert.match(source,/wideChevron0350\(trackS,trackL\)\*\(1\.0-smoothstep\(0\.0,\.1,padCoverage\)\)/);
 assert.match(source,/mix\(wideArrowTint0350\*\.32,wideCore0351\*0\.8500,uWideReadability0351\)/);
 assert.match(source,/wideNoPad0351=1\.0-smoothstep\(0\.0,\.1,padCoverage\)/);
 assert.ok(source.indexOf("road+=uWideReadability0351")<source.indexOf("float crestEnergy"));
 const m={onBeforeCompile(shader){shader.fragmentShader=original;},customProgramCacheKey(){return "old";}};
 const before=m.onBeforeCompile,key=m.customProgramCacheKey,ctrl=installWideRoad0350(m,{readability:true}),shader={uniforms:{}};
 m.onBeforeCompile(shader);assert.equal(shader.fragmentShader,source);
 assert.equal(ctrl.stats().centerWidth,12.8);assert.equal(ctrl.stats().readability,1);
 ctrl.setReadability(false);assert.equal(shader.uniforms.uWideReadability0351.value,0);assert.equal(ctrl.stats().centerWidth,9.6);
 ctrl.setReadability(true);assert.equal(shader.uniforms.uWideReadability0351.value,1);
 ctrl.dispose();assert.equal(m.onBeforeCompile,before);assert.equal(m.customProgramCacheKey,key);
});


import {CHROMATIC_SATIN,RICH_CHROMATIC_0352} from "../../tunnel/art/emissive-inlay.mjs";
test("0.35.2 retains physical course and sparse arrow rhythm, with wider visual center and monotone instrument mapping",()=>{
 const f=WIDE_FINISH_0352,p=WIDE_ROAD_0350,r=WIDE_READABILITY_0351;
 assert.equal(f.halfWidth,p.widthMeters/2);assert.equal(f.innerGuide*2,15.6);
 assert.ok(f.innerGuide>r.innerGuide&&f.outerGuide>r.outerGuide&&f.outerGuide<f.halfWidth);
 for(const [x,y] of [[0,0],[7.8,4],[12.2,8.8],[13.92,11.6]]){
  assert.ok(Math.abs(widePaintCoordinate0352(x)-y)<1e-9);
  assert.ok(Math.abs(widePaintCoordinate0352(-x)+y)<1e-9);
 }
 for(let x=-13.92;x<13.9;x+=.02){
  assert.ok(widePaintCoordinate0352(x+.01)>widePaintCoordinate0352(x));
  assert.equal(widePaintCoordinate0352(x,false),widePaintCoordinate0351(x));
 }
 assert.equal(p.chevronPitchMeters,20);assert.equal(p.chevronHalfWidthMeters,.95);
 assert.ok(f.arrowEmission>r.arrowEmission&&f.arrowWhiteMix<r.arrowWhiteMix);
 const base=patchPremiumShaders("#include <common>\n#include <begin_vertex>","#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>\n#include <opaque_fragment>");
 const original=patchSkyshieldSurface(base.fragmentShader,{refined:true,dual:true,sharp:true});
 const source=patchWideFinish0352(original);
 assert.match(source,/mix\(x,finalX,uWideFinish0352\)/);
 assert.match(source,/float finish0352=uWideReadability0351\*uWideFinish0352;/);
 assert.match(source,/skyshieldSurface\(vec2\(vTrackCoord\.x,widePaint0351\(vTrackCoord\.y\)\), outgoingLight\)/);
 assert.match(source,/skyshieldMask\(vec2\(vTrackCoord\.x,widePaint0351\(vTrackCoord\.y\)\)\)/);
 assert.match(source,/spectralWaveOffset\(trackS,trackL,uZoneTime\)/);
 assert.match(source,/wideSpill0352\*wideNoPad0351\*finish0352/);
 assert.ok(source.indexOf("road+=wideHue0351*0.0260")<source.indexOf("float crestEnergy"));
 const m={onBeforeCompile(shader){shader.fragmentShader=original;},customProgramCacheKey(){return "old";}};
 const before=m.onBeforeCompile,key=m.customProgramCacheKey,ctrl=installWideRoad0350(m,{readability:true,finish:true}),shader={uniforms:{}};
 m.onBeforeCompile(shader);assert.equal(shader.fragmentShader,source);
 assert.equal(ctrl.stats().centerWidth,15.6);assert.equal(ctrl.stats().finish,1);
 ctrl.setFinish(false);assert.equal(shader.uniforms.uWideFinish0352.value,0);assert.equal(ctrl.stats().centerWidth,12.8);
 ctrl.setReadability(false);assert.equal(ctrl.stats().centerWidth,9.6);
 ctrl.setReadability(true);ctrl.setFinish(true);assert.equal(ctrl.stats().centerWidth,15.6);
 ctrl.dispose();assert.equal(m.onBeforeCompile,before);assert.equal(m.customProgramCacheKey,key);
});
test("0.35.2 rich body calibration is bounded and does not replace the original wave or Studio calibration",()=>{
 const r=RICH_CHROMATIC_0352,c=CHROMATIC_SATIN;
 assert.equal(c.wallTint,.022);assert.equal(c.roofTint,.018);assert.equal(c.floorTint,.009);
 assert.equal(r.wallTint,.036);assert.equal(r.roofTint,.030);assert.equal(r.floorTint,.014);
 assert.ok(r.floorTint<r.roofTint&&r.roofTint<r.wallTint&&r.wallTint<.05);
 assert.equal(r.tunnelSaturation,1.4);assert.ok(r.roofSecondaryMix<.82&&r.wallSecondaryMix<.18);
 assert.ok(r.localWashGain<=1.1);assert.equal(c.frontEnergy,.044);assert.equal(c.afterglowEnergy,.013);
 assert.equal(wideRacingDesign().material.tunnelSaturation,1.12);
});


import {TUNNEL_PORTALS_0211} from "../../tunnel/tunnel-megastructure-v0211.mjs";
import {zoneRolePair,COLOR_WAVE_PALETTES} from "../../core/zone-wave.mjs";
test("0.35.3 removes only floor mounting triangles while preserving upright and half-portal cadence",()=>{
 const count=TUNNEL_PORTALS_0211.length*24;
 const original=Array.from(halfPortalIndices(count)),trimmed=Array.from(wideFootMountIndices0353(count));
 assert.equal(trimmed.length,original.length/2);
 assert.deepEqual(trimmed,original.filter(i=>i%12>=6));
 assert.throws(()=>wideFootMountIndices0353(count+6));
});
test("0.35.3 wider deck restores telemetry without sacrificing the approved center width",()=>{
 const p=WIDE_ROAD_0353,t=WIDE_TELEMETRY_0353;
 assert.equal(p.widthMeters,31.32);assert.ok(Math.abs(p.baseWidthMeters*p.scale-p.widthMeters)<1e-10);
 assert.equal(t.innerGuide,7.8);assert.ok(Math.abs(t.outerGuide-t.innerGuide-6)<1e-10);
 for(const [x,y] of [[0,0],[7.8,4],[13.8,8.8],[15.66,11.6]]){
  assert.ok(Math.abs(widePaintCoordinate0353(x)-y)<1e-10);
  assert.ok(Math.abs(widePaintCoordinate0353(-x)+y)<1e-10);
 }
 for(let x=-15.66;x<15.64;x+=.02)assert.ok(widePaintCoordinate0353(x+.01)>widePaintCoordinate0353(x));
 const extra=(p.widthMeters-p.baseWidthMeters)/2;
 assert.ok(Math.abs(wideRoadShoulderOffset0350(12.25,.075,extra)-extra)<1e-10);
 for(let x=10.5;x<22;x+=.05)assert.ok(x+.05+wideRoadShoulderOffset0350(x+.05,.1,extra)>x+wideRoadShoulderOffset0350(x,.1,extra));
 assert.equal(p.chevronPitchMeters,20);assert.equal(p.chevronHalfWidthMeters,.95);
});
test("0.35.3 chevrons inherit the exact wall hex highlight role in every zone and moving front",()=>{
 for(let stage=0;stage<COLOR_WAVE_PALETTES.length;stage++)for(const activeCount of [0,1]){
  const wave={shaderBaseStage:stage,activeCount,fronts:[3392,-10000,-10000]};
  assert.deepEqual(chevronColorPair0353(wave),zoneRolePair(wave,"highlight",true));
  assert.equal(chevronColorPair0353(wave).from,COLOR_WAVE_PALETTES[stage].highlight);
 }
 const base=patchPremiumShaders("#include <common>\n#include <begin_vertex>","#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>\n#include <opaque_fragment>");
 const original=patchSkyshieldSurface(base.fragmentShader,{refined:true,dual:true,sharp:true});
 const source=patchWideTelemetry0353(original);
 assert.match(source,/wideHexSigned0353=mod\(trackS-uWideHexFront0353\+\.5\*uCircuitLength,uCircuitLength\)-\.5\*uCircuitLength/);
 assert.match(source,/wideHexMix0353=uWideHexActive0353\*\(1\.0-smoothstep\(-66\.0,66\.0,wideHexSigned0353\)\)/);
 assert.match(source,/mix\(uWideHexFrom0353,uWideHexTo0353,wideHexMix0353\)/);
 assert.match(source,/skyshieldSurface\(vec2\(vTrackCoord\.x,widePaint0351\(vTrackCoord\.y\)\), outgoingLight\)/);
 assert.match(source,/skyshieldMask\(vec2\(vTrackCoord\.x,widePaint0351\(vTrackCoord\.y\)\)\)/);
 assert.match(source,/spectralWaveOffset\(trackS,trackL,uZoneTime\)/);
 class Color{setHex(v){this.hex=v;}getHex(){return this.hex;}}
 const m={onBeforeCompile(shader){shader.fragmentShader=original;},customProgramCacheKey(){return "old";}};
 const ctrl=installWideRoad0350(m,{readability:true,finish:true,rebalance:true,THREE:{Color}}),shader={uniforms:{}};
 const wave={shaderBaseStage:6,activeCount:1,fronts:[45,-10000,-10000]};
 ctrl.updateWave(wave);m.onBeforeCompile(shader);assert.equal(shader.fragmentShader,source);
 assert.equal(ctrl.stats().hexFrom,0x27e9db);assert.equal(ctrl.stats().hexTo,COLOR_WAVE_PALETTES[7].highlight);
 assert.equal(ctrl.stats().hexFront,45);assert.equal(ctrl.stats().hexActive,1);
 assert.equal(ctrl.stats().width,31.32);assert.equal(ctrl.stats().centerWidth,15.6);
 ctrl.dispose();
});

import {wideFootEmitterIndices0354} from "../../tunnel/art/twin-hex.mjs";
import {WIDE_EDGE_SPILL_0354,wideEdgeSpill0354} from "../../rendering/road/wide-road-0350.mjs";
test("0.35.4 removes only the redundant rectangular foot spill grid, retaining core and narrow halo",()=>{
 for(const [perSide,keep] of [[84,21],[37,17]]){
  const count=TUNNEL_PORTALS_0211.length*2*6*perSide;
  const old=Array.from(halfPortalIndices(count)),next=Array.from(wideFootEmitterIndices0354(count));
  assert.deepEqual(next,old.filter(i=>Math.floor(i/6)%perSide<keep));
  assert.equal(next.length,old.length*keep/perSide);
 }
 assert.throws(()=>wideFootEmitterIndices0354(12));
});
test("0.35.4 edge light peak follows the true deck edge without lighting telemetry center",()=>{
 const e=WIDE_EDGE_SPILL_0354;
 assert.ok(Math.abs(e.edgeCenter-(31.32/2-1.2))<1e-10);
 assert.equal(wideEdgeSpill0354(e.edgeCenter),1);
 assert.equal(wideEdgeSpill0354(-e.edgeCenter),1);
 assert.ok(wideEdgeSpill0354(10.8)<.02);
 assert.equal(e.frameHex,0xffbc67);
 // Exercise shader patch with the real chain anchors, including when
 // the Node test URL has disabled the native boost implementation.
 const base=patchPremiumShaders("#include <common>\n#include <begin_vertex>","#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>\n#include <opaque_fragment>");
 const original=patchSkyshieldSurface(base.fragmentShader,{refined:true,dual:true,sharp:true});
 const source=patchWideTelemetry0353(original+"\nfloat s95RoadSide=abs(vTrackCoord.y);\nfloat s95Across=exp(-pow((s95RoadSide-10.4)/3.05,2.0));\nroad=mix(road,zoneBoost,clamp(boostArrows*.97+\n    vaultHalo0283*.23+vaultRim0283*.58,0.0,1.0));\nzoneBoost*(boostArrows*.90+vaultHalo0283*.46+vaultRim0283*.21+padCoverage*.035);");
 assert.match(source,/s95RoadSide-14\.4600/);
 assert.ok(source.includes("road=mix(road,widePadFrame0354,vaultRim0283*.58)"));
 assert.ok(source.includes("widePadFrame0354*vaultRim0283*.21"));
});

import {WIDE_ROAD_LANGUAGE_0355,wideChevronMask0355,patchWideRoadLanguage0355} from "../../rendering/road/wide-road-0350.mjs";
test("0.35.5 larger arrow paint repeats seamlessly and stays clear of telemetry and boost",()=>{
 const l=WIDE_ROAD_LANGUAGE_0355;
 assert.equal(l.pitch,13.6);assert.ok(Math.abs(3400/l.pitch-250)<1e-10);
 assert.equal(2*l.halfWidth,2.8);assert.ok(l.halfWidth<WIDE_TELEMETRY_0353.innerGuide/3);
 assert.ok(l.stroke>WIDE_READABILITY_0351.arrowStroke);
 const s=l.pitch/2;
 for(const x of [-1.25,0,1.25]){
  assert.ok(wideChevronMask0355(s-WIDE_ROAD_0350.chevronSlope*Math.abs(x),x)>.99);
  assert.equal(wideChevronMask0355(s-WIDE_ROAD_0350.chevronSlope*Math.abs(x),x,1),0);
 }
 assert.equal(wideChevronMask0355(s,1.6),0);
 assert.equal(wideChevronMask0355(s+l.pitch/2,0),0);
 assert.ok(Math.abs(wideChevronMask0355(s+3400,0)-wideChevronMask0355(s,0))<1e-9);
});
test("0.35.5 modifies only localized arrow mask and energy with identical hex wave and matte optics",()=>{
 const base=patchPremiumShaders("#include <common>\n#include <begin_vertex>","#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>\n#include <opaque_fragment>");
 const original=patchSkyshieldSurface(base.fragmentShader,{refined:true,dual:true,sharp:true});
 const prior=patchWideTelemetry0353(original),next=patchWideRoadLanguage0355(original);
 for(const line of prior.split("\n").filter(l=>/wideHex|wideCore0351=|s95|widePadFrame0354|skyshieldSurface\(|skyshieldMask\(|wideSpill0352|spectralWaveOffset\(/.test(l)))assert.ok(next.includes(line),"changed preserved shader line: "+line);
 assert.ok(next.includes("pitch0355=mix(20.0000,13.6000,language0355)"));
 assert.ok(next.includes("halfWidth0355=mix(0.9500,1.4000,language0355)"));
 assert.ok(next.includes("mix(1.0400,1.2400,uWideRoadLanguage0355)"));
 assert.ok(next.includes("wideArrow0350*mix(.68,0.8200,uWideRoadLanguage0355*finish0352)"));
 assert.ok(next.includes("wideChevron0350(trackS,trackL)*(1.0-smoothstep(0.0,.1,padCoverage))"));
 class Color{setHex(v){this.hex=v;}getHex(){return this.hex;}}
 const m={onBeforeCompile(shader){shader.fragmentShader=original;},customProgramCacheKey(){return "old";}};
 const ctrl=installWideRoad0350(m,{readability:true,finish:true,rebalance:true,roadLanguage:true,THREE:{Color}}),shader={uniforms:{}};
 const wave={shaderBaseStage:6,activeCount:1,fronts:[45,-10000,-10000]};
 ctrl.updateWave(wave);m.onBeforeCompile(shader);assert.equal(shader.fragmentShader,next);
 const current=ctrl.stats();assert.equal(current.version,"0.35.5");assert.equal(current.chevronWidth,2.8);assert.equal(current.chevronPitch,13.6);assert.equal(current.chevronEmission,1.24);
 ctrl.setRoadLanguage(false);assert.equal(shader.uniforms.uWideRoadLanguage0355.value,0);assert.equal(ctrl.stats().chevronPitch,20);assert.equal(ctrl.stats().chevronWidth,1.9);assert.equal(ctrl.stats().hexFrom,current.hexFrom);assert.equal(ctrl.stats().hexTo,current.hexTo);
 ctrl.setRoadLanguage(true);assert.equal(ctrl.stats().roadLanguage,1);
 ctrl.setFinish(false);assert.equal(ctrl.stats().roadLanguage,0);ctrl.setFinish(true);assert.equal(ctrl.stats().roadLanguage,1);
 ctrl.dispose();
});

import {WIDE_CADENCE_0356,wideChevronMask0356,patchWideCadence0356} from "../../rendering/road/wide-road-0350.mjs";
import {wideRibFootIndices0356,wideArchFootPoint0356,alignWideFootEmitter0356,ARCH_PROFILE,HALF_ARCH_PORTALS} from "../../tunnel/art/twin-hex.mjs";
import {tunnelProfilePoint0211} from "../../tunnel/tunnel-megastructure-v0211.mjs";
test("0.35.6 keeps every other 0.35.5 arrow at exactly the old phase and size",()=>{
 const c=WIDE_CADENCE_0356,l=WIDE_ROAD_LANGUAGE_0355;
 assert.equal(c.pitch,27.2);assert.equal(c.halfWidth,l.halfWidth);assert.equal(c.stroke,l.stroke);assert.equal(c.emission,l.emission);
 for(let i=0;i<250;i++){
  const s=l.pitch*.5+i*l.pitch;
  assert.ok(wideChevronMask0355(s,0)>.99);
  assert.equal(wideChevronMask0356(s,0),i%2===0?1:0);
  assert.equal(wideChevronMask0356(s,0,1),0);
 }
 assert.equal(wideChevronMask0356(l.pitch*.5+3400,0),1);
});
test("0.35.6 boost rim and glyph share the exact moving highlight source",()=>{
 const base=patchPremiumShaders("#include <common>\n#include <begin_vertex>","#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>\n#include <opaque_fragment>");
 const original=patchSkyshieldSurface(base.fragmentShader,{refined:true,dual:true,sharp:true});
 const source=patchWideCadence0356(original+"\nroad=mix(road,zoneBoost,clamp(boostArrows*.97+\n    vaultHalo0283*.23+vaultRim0283*.58,0.0,1.0));\nzoneBoost*(boostArrows*.90+vaultHalo0283*.46+vaultRim0283*.21+padCoverage*.035);");
 assert.ok(source.includes("pitch0355=mix(20.0000,27.2000,language0355)"));
 assert.ok(source.includes("mod(s+6.8000*language0355,pitch0355)"));
 assert.ok(source.indexOf("vec3 wideHex0353=")<source.indexOf("zoneBoost=mix(zoneBoost,wideHex0353,"));
 assert.ok(source.indexOf("zoneBoost=mix(zoneBoost,wideHex0353,")<source.indexOf("float padCoverage ="));
 assert.ok(source.includes("vec3 widePadFrame0354=mix(vec3(1.0,.503,.136),zoneBoost,"));
 assert.ok(source.includes("widePadFrame0354*vaultRim0283*.21"));
});
test("0.35.6 actual rib tips removed and both memory profiles use the arch endpoint and tangent",()=>{
 const count=TUNNEL_PORTALS_0211.length*372,idx=wideRibFootIndices0356(count);
 assert.equal(idx.length,HALF_ARCH_PORTALS.length*360);
 assert.deepEqual(Array.from(idx),Array.from(halfPortalIndices(count)).filter(i=>i%372>=6&&i%372<366));
 for(const [perSide,vertical] of [[84,9],[37,5]]){
  const n=TUNNEL_PORTALS_0211.length*2*6*perSide,points=new Map();
  const a=alignWideFootEmitter0356(n,(s,x,y)=>({x,y,z:s}),(i,v)=>points.set(i,v));
  assert.equal(a.vertices,TUNNEL_PORTALS_0211.length*2*(vertical+12)*6);assert.equal(points.size,a.vertices);
  for(const [pi,portal] of TUNNEL_PORTALS_0211.entries())for(const [si,side] of [-1,1].entries()){
   const start=(pi*2+si)*perSide*6,top=points.get(start+(vertical-1)*6+1);
   const [x,y]=tunnelProfilePoint0211(side<0?5:25,top.z);
   assert.ok(Math.abs(top.x-(x-Math.sign(x)*ARCH_PROFILE.inset))<1e-8);
   assert.ok(Math.abs(top.y-y)<1e-8);
   assert.ok(Math.abs(a.stations[start+(vertical-1)*6+1]-top.z)<.0001);
   const tip=points.get(start+(vertical+7)*6+1),[tx,ty]=wideArchFootPoint0356(tip.z,side,3);
   assert.ok(Math.hypot(tip.x-tx,tip.y-ty)<1e-8);
  }
 }
});

import {WIDE_EDGE_RESTORE_0357,wideEdgeSpill0357,patchWideEdgeRestore0357} from "../../rendering/road/wide-road-0350.mjs";
import {COMFORT_WAVE_0357,MATERIAL_WAVE_0330,patchMaterialWave0330,patchCinematicWave0320} from "../../tunnel/cinematic-color-wave.mjs";
import {SPECTRAL_FRONT_GLSL,CINEMATIC_WAVE_0320} from "../../core/zone-wave.mjs";
test("0.35.7 local edge spill uses physical support instead of the obsolete road cutoff",()=>{
 const s=WIDE_EDGE_RESTORE_0357;
 assert.ok(Math.abs(s.center-14.46)<1e-8);assert.equal(s.radius,3.05);
 assert.equal(wideEdgeSpill0357(s.center),s.gain);
 assert.equal(wideEdgeSpill0357(-s.center),s.gain);
 assert.ok(wideEdgeSpill0357(11.5)>.4);assert.equal(wideEdgeSpill0357(8.8),0);
 for(let i=0;i<4;i++){const a=[1,1,1,1];a[i]=0;assert.equal(wideEdgeSpill0357(s.center,...a),0);}
 const base=patchPremiumShaders("#include <common>\n#include <begin_vertex>","#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>\n#include <opaque_fragment>");
 const original=patchSkyshieldSurface(base.fragmentShader,{refined:true,dual:true,sharp:true});
 const fixture=original+"\nfloat r263Keep=r263Tunnel*r263Guides*(1.0-smoothstep(10.75,11.75,abs(vTrackCoord.y)));\nfloat s95RoadSide=abs(vTrackCoord.y);\nfloat s95Across=exp(-pow((s95RoadSide-10.4)/3.05,2.0));\nfloat s95Energy=uS95Strength*s95Shape*s95Across*s95Safe;\nfloat s95Finish=s95Energy*s95GuideSafe*r263Keep;";
 const patched=patchWideEdgeRestore0357(fixture);
 assert.ok(patched.includes("r263Keep=r263Tunnel*r263Guides*(1.0-smoothstep(10.75,11.75,abs(vTrackCoord.y)))"));
 assert.ok(patched.includes("s95WideKeep0357=r263Tunnel*smoothstep(8.8000,10.5000,s95RoadSide)*1.2000"));
 assert.ok(patched.includes("s95Energy*s95GuideSafe*mix(r263Keep,s95WideKeep0357,uWideEdgeRestore0357)"));
 assert.ok(patched.includes("s95Shape*s95Across*s95Safe"));
 assert.ok(patched.includes("mix(1.7500,3.0500,uWideEdgeRestore0357)"));
});
test("0.35.7 narrower white crest, colored shoulder and wake, no palette or static roughness changes",()=>{
 const p=COMFORT_WAVE_0357,o=MATERIAL_WAVE_0330;
 assert.ok(p.whiteScale<CINEMATIC_WAVE_0320.whiteScale&&p.whiteWidthScale>1);
 assert.ok(p.surfaceWhite<o.surfaceWhite/2&&p.sourceWhiteMix<o.sourceWhiteMix/2);
 assert.ok(p.crestFalloff<o.crestFalloff&&p.wakeTint>o.wakeTint&&p.roughnessDrop<o.roughnessDrop);
 const base="#include <common>\n"+SPECTRAL_FRONT_GLSL+"\n#include <color_fragment>\nfloat wave1Color=1.0-smoothstep(-66.0,66.0,d);\n// vTrackCoord uZoneFront1 uZoneActiveCount uZone1Accent\n#include <lights_physical_fragment>\n#include <opaque_fragment>";
 const old=patchCinematicWave0320(base),next=patchCinematicWave0320(base,true);
 assert.equal(old.white,next.white);assert.equal(old.feathers,next.feathers);
 assert.ok(next.source.includes("abs((signedDistance*uCW0357WhiteWidth))"));
 assert.ok(next.source.includes("cw0320Feather(d)"));
 const wave=patchMaterialWave0330(next.source,"Zone Ribbon · integrated PBR racing deck",true);
 assert.equal(wave.kind,"road");assert.equal(wave.roughness,true);
 for(const token of ["mix(0.190,0.070,uCW0357Soft)","mix(vec3(.92,.97,1.0),cw33Hue(uZone1Accent),uCW0357Soft)","mix(0.055,0.072,uCW0357Soft)","mix(0.240,0.060,uCW0357Soft)"])assert.ok(wave.source.includes(token),token);
 assert.ok(!patchMaterialWave0330(old.source,"Zone Ribbon · integrated PBR racing deck").source.includes("uCW0357Soft"));
});

import {HYPER_GATE_0360,buildHyperGate0360,hyperGateLabel0360} from "../../tunnel/art/hyper-gate.mjs";
test("0.36.0 Hyper Gate follows the closed banked course with three safe arches and true finish line",()=>{
 const lap=3400,positions=[];
 const data=buildHyperGate0360({lap,wide:WIDE_RACING_PROFILE.wide,extraRoadHalfWidth:(31.32-23.2)/2,widthAt:()=>31.32,
  positionAt:(s,x,y)=>{assert.ok(s>=0&&s<lap);positions.push(s);return {x,y,z:s};}});
 assert.deepEqual(data.rings.map(r=>r.station),[3369,3381,3393]);
 assert.ok(data.rings.every(r=>r.minFoot>16.31&&r.maxY>20));
 assert.ok(data.localPoints.every(p=>Number.isFinite(p.x+p.y)));
 assert.equal(data.line.station,0);assert.equal(data.line.rows,2);assert.equal(data.line.columns,16);assert.equal(data.line.litCells,16);
 // Two rows meet exactly at the seam. Their outside edges are at
 // +/- half the configured depth, not an arbitrary metre from the seam.
 const half=HYPER_GATE_0360.lineDepth/2;
 const hasStation=(values,target)=>values.some(s=>Math.abs(s-target)<1e-8);
 assert.ok(hasStation(positions,lap-half)&&hasStation(positions,0)&&hasStation(positions,half));
 for(const b of data.batches.filter(b=>/threshold|dark checker/.test(b.name))){
  const stations=b.positions.filter((_,i)=>i%3===2);
  assert.ok(hasStation(stations,lap-half)&&hasStation(stations,0)&&hasStation(stations,half));
  assert.ok(stations.every(s=>[lap-half,0,half].some(t=>Math.abs(s-t)<1e-8)));
 }
 assert.equal(data.batches.find(b=>b.name.includes("threshold")).positions.length/18,16);
 assert.ok(data.sign.bottom>15&&data.sign.top>data.sign.bottom);
 assert.ok(data.batches.every(b=>b.positions.length%9===0&&b.positions.every(Number.isFinite)));
 assert.ok(data.batches.reduce((n,b)=>n+b.positions.length/9,0)<6000);
});
test("0.36.0 integrated display announces the approaching lap without modifying flight state",()=>{
 const cases=[[null,"START"],[{s:0,lapsCompleted:0},"START"],[{s:3300,lapsCompleted:0},"LAP 2"],[{s:6700,lapsCompleted:1},"FINAL LAP"],[{s:10100,lapsCompleted:2},"FINISH"],[{s:10200,lapsCompleted:3,finished:true},"FINISH"]];
 for(const [flight,label] of cases){const before=JSON.stringify(flight);assert.equal(hyperGateLabel0360(flight),label);assert.equal(JSON.stringify(flight),before);}
 assert.equal(HYPER_GATE_0360.bodyRoughness,.76);
});

import {HYPER_GATE_0361,hyperGateChecker0361,patchHyperGateFinish0361} from "../../tunnel/art/hyper-gate.mjs";
test("0.36.1 hero ring and sign are larger, race envelope remains clear, checker is painted not overlaid",()=>{
 const old=HYPER_GATE_0360,next=HYPER_GATE_0361;
 const data=buildHyperGate0360({lap:3400,wide:WIDE_RACING_PROFILE.wide,extraRoadHalfWidth:(31.32-23.2)/2,widthAt:()=>31.32,positionAt:(s,x,y)=>({x,y,z:s})},next);
 assert.deepEqual(data.rings.map(r=>r.station),[3369,3380,3391]);
 assert.ok(data.rings.every((r,i)=>r.width>old.widths[i]&&r.minFoot>16.31&&r.maxY>20));
 assert.ok(data.sign.width>old.signWidth&&data.sign.bottom>12&&data.sign.top-data.sign.bottom>old.signHeight);
 assert.equal(next.signBrand,false);assert.ok(next.signFont>101);assert.equal(data.line.integrated,true);assert.equal(data.line.litCells,24);assert.equal(data.line.station,0);
 assert.equal(data.batches.length,7);assert.ok(data.batches.every(b=>b.positions.length%9===0&&b.positions.every(Number.isFinite)));
 assert.ok(data.batches.reduce((n,b)=>n+b.positions.length/9,0)<6000);
 const half=31.32/2-.5,cell=2*half/16;
 for(let row=0;row<3;row++)for(let col=0;col<16;col++){
  const s=-3.3+(row+.5)*2.2,x=-half+(col+.5)*cell;
  assert.equal(hyperGateChecker0361(s,x),(row+col)%2===0?1:0);
  assert.equal(hyperGateChecker0361(s+3400,x),hyperGateChecker0361(s,x));
 }
 assert.equal(hyperGateChecker0361(4,0),null);assert.equal(hyperGateChecker0361(0,16),null);
 const src=patchHyperGateFinish0361("#include <common>\nvarying vec2 vTrackCoord;\n#include <opaque_fragment>",3400,31.32);
 assert.ok(src.includes("mod(vTrackCoord.x+1700.00000,3400.00000)-1700.00000"));
 assert.ok(src.includes("fwidth(hgSin)")&&src.includes("outgoingLight=mix(outgoingLight"));
 assert.ok(!src.includes("roughnessFactor")&&!src.includes("transformed"));
});

import {FINISH_ARCHITECTURE_0362,finishArchitecturePlan0362,finishCrown0362} from "../../tunnel/art/twin-hex.mjs";
test("0.36.2 native collar reuses retained arch slots and fits the actual roof profile",()=>{
 const modules=planTrueSharedTunnel0281(3400),p=FINISH_ARCHITECTURE_0362;
 const plans=modules.map(m=>finishArchitecturePlan0362(m,3400));
 assert.deepEqual(plans.slice(1,-1),Array.from({length:8},()=>[]));
 assert.equal(plans[0][0].portal,0);assert.equal(plans[0][0].from,0);
 assert.equal(plans.at(-1)[0].portal,324);assert.equal(plans.at(-1)[1].to,368);
 assert.ok(HALF_ARCH_PORTALS.includes(p.entryPortal)&&HALF_ARCH_PORTALS.includes(p.exitPortal));
 const c=finishCrown0362();assert.ok(c.front<c.back&&c.sign.s<c.front&&c.front-c.sign.s<.1);
 assert.ok(c.sign.bottom>15&&c.sign.top>c.sign.bottom);
 const [left,ly]=c.top(c.front,12),[right,ry]=c.top(c.front,18);
 assert.ok(left<-c.sign.width/2&&right>c.sign.width/2);
 assert.ok(ly>c.bottom&&ry>c.bottom);
 // For every roof profile sample crossing the sign's horizontal extent,
 // the actual fascia must continue above its lettering.
 for(let u=12;u<=18;u+=.05){const [x,y]=c.top(c.front,u);if(Math.abs(x)<=c.sign.width/2)assert.ok(y>c.sign.top);}
 const sample=(s,x,y)=>({x,y,z:s});
 const old=buildTwinHexData(sample,{wide:true,hybrid:true,half:true,slash:true});
 const next=buildTwinHexData(sample,{wide:true,hybrid:true,half:true,slash:true,finishBands:plans.at(-1)});
 assert.deepEqual(next.arch,old.arch);assert.ok(next.finishVertices>0&&next.finishVertices<10000);
 assert.equal(next.panels.p.length/3,next.panels.arc.length);
 assert.ok(next.panels.p.every(Number.isFinite));
 assert.ok(next.panels.local.some((x,i)=>i%2===1&&Math.abs(x-c.front)<1e-8));
});

import {FINISH_ARCHITECTURE_0363,finishArchitecturePlan0363,finishCrown0363,finishCollarDepth0363,finishChannelSplit0363} from "../../tunnel/art/twin-hex.mjs";
test("0.36.3 twin recessed channels share the native rib, fade into the original feet, and mount the lower dark display",()=>{
 const profile=FINISH_ARCHITECTURE_0363,modules=planTrueSharedTunnel0281(3400),plans=modules.map(m=>finishArchitecturePlan0363(m,3400)),band=plans.at(-1)[0];
 assert.deepEqual(plans.slice(1,-1),Array.from({length:8},()=>[]));
 assert.equal(band.portal,324);assert.ok(band.refined&&band.hero);assert.ok(band.to-band.from>FINISH_ARCHITECTURE_0362.bandBefore+FINISH_ARCHITECTURE_0362.bandAfter);
 const center=band.portal+ARCH_PROFILE.centerOffset;
 assert.equal(finishChannelSplit0363(5),0);assert.equal(finishChannelSplit0363(25),0);assert.equal(finishChannelSplit0363(15),1);
 for(const u of [8,12,15,18,22]){
  const a=finishCollarDepth0363(center-profile.channelOffset,u,band),b=finishCollarDepth0363(center+profile.channelOffset,u,band),ridge=finishCollarDepth0363(center,u,band);
  assert.ok(a<.3&&b<.3&&ridge>.8,"real recessed channels must flank a structural ridge");
 }
 for(const u of [5,25])assert.equal(finishCollarDepth0363(center,u,band),profile.baseDepth);
 assert.equal(finishCollarDepth0363(band.from,15,band),profile.baseDepth);
 assert.equal(finishCollarDepth0363(band.to,15,band),profile.baseDepth);
 const c=finishCrown0363(),old=finishCrown0362();
 assert.ok(c.sign.bottom>15&&c.sign.top<old.sign.top&&c.sign.bottom<old.sign.bottom&&c.sign.width>old.sign.width);
 assert.ok(c.sign.bottom>=c.bottom+.7&&c.back-c.front>old.back-old.front);
 for(let u=12;u<=18;u+=.05){const [x,y]=c.top(c.front,u);if(Math.abs(x)<=c.sign.width/2)assert.ok(y>c.sign.top);}
 const sample=(s,x,y)=>({x,y,z:s});
 const before=buildTwinHexData(sample,{wide:true,hybrid:true,half:true,slash:true,finishBands:finishArchitecturePlan0362(modules.at(-1),3400)});
 const after=buildTwinHexData(sample,{wide:true,hybrid:true,half:true,slash:true,finishBands:plans.at(-1)});
 assert.deepEqual(after.arch,before.arch);assert.ok(after.finishVertices>0&&after.finishVertices<18000);
 assert.ok(after.panels.c.some((x,i)=>i%3===0&&x===profile.bodyTag));
 assert.ok(after.panels.c.some((x,i)=>i%3===0&&x===profile.crownTag));
 assert.equal(after.panels.p.length/3,after.panels.arc.length);assert.ok(after.panels.p.every(Number.isFinite));
});

import {FINISH_ARCHITECTURE_0364,finishArchitecturePlan0364,finishCollarDepth0364,finishChannelFrame0364,finishArchSpan0364} from "../../tunnel/art/twin-hex.mjs";
test("0.36.4 both existing portals have separated channels and a continuous approach-facing crown",()=>{
 const profile=FINISH_ARCHITECTURE_0364,modules=planTrueSharedTunnel0281(3400),plans=modules.map(m=>finishArchitecturePlan0364(m,3400)),entry=plans.at(-1)[0],exit=plans[0][0];
 assert.deepEqual(plans.slice(1,-1),Array.from({length:8},()=>[]));
 assert.equal(entry.portal,324);assert.equal(exit.portal,0);assert.ok(entry.detailed&&exit.detailed&&!exit.hero);
 assert.ok(profile.channelOffset>FINISH_ARCHITECTURE_0363.channelOffset);
 for(const band of [entry,exit]){
  for(const u of [8,12,15,18,22]){
   const f=finishChannelFrame0364(u,band),span=finishArchSpan0364(u,band);
   assert.ok(Math.abs(f.secondary-f.main-2.1)<1e-8);
   assert.ok(span.a<=f.main-.26&&span.b>=f.secondary+.26);
   assert.ok(finishCollarDepth0364(f.main,u,band)<.5&&finishCollarDepth0364(f.secondary,u,band)<.5);
   assert.ok(finishCollarDepth0364(f.center,u,band)>.8);
  }
  for(const u of [5,25]){
   const f=finishChannelFrame0364(u,band);assert.equal(f.split,0);assert.equal(f.main,f.secondary);assert.equal(f.center,band.portal+ARCH_PROFILE.centerOffset);
  }
 }
 const c=finishCrown0363();
 for(let u=12;u<=18;u+=.25){
  const f=finishChannelFrame0364(u,entry);
  assert.ok(f.secondary+.26<c.front,"both light cores must pass in front of the crown face");
 }
 const sample=(s,x,y)=>({x,y,z:s});
 for(const [mod,band] of [[modules.at(-1),entry],[modules[0],exit]]){
  const old=buildTwinHexData(sample,{wide:true,hybrid:true,half:true,slash:true,finishBands:finishArchitecturePlan0363(mod,3400)});
  const next=buildTwinHexData(sample,{wide:true,hybrid:true,half:true,slash:true,finishBands:finishArchitecturePlan0364(mod,3400)});
  assert.equal(next.arch.p.length,old.arch.p.length);
  const per=next.arch.p.length/TUNNEL_PORTALS_0211.length,idx=TUNNEL_PORTALS_0211.indexOf(band.portal);
  assert.notDeepEqual(next.arch.p.slice(idx*per,(idx+1)*per),old.arch.p.slice(idx*per,(idx+1)*per));
  for(let i=0;i<TUNNEL_PORTALS_0211.length;i++)if(i!==idx)assert.deepEqual(next.arch.p.slice(i*per,(i+1)*per),old.arch.p.slice(i*per,(i+1)*per));
  const tag=next.arch.c.filter((x,i)=>i%3===0&&x===2).length;assert.equal(tag,per/3);
  assert.equal(next.panels.p.length/3,next.panels.arc.length);assert.ok(next.panels.p.every(Number.isFinite));
  assert.ok(next.finishVertices>0&&next.finishVertices<24000);
 }
});

import {FINISH_ARCHITECTURE_0365,finishArchitecturePlan0365,finishChannelFrame0365,finishCollarDepth0365,finishRibbonPoint0365,finishArchIndices0365} from "../../tunnel/art/twin-hex.mjs";
test("0.36.5 separate native glow ribbons clear the collar, retain feet and preserve variable half cadence",()=>{
 const profile=FINISH_ARCHITECTURE_0365,modules=planTrueSharedTunnel0281(3400),plans=modules.map(m=>finishArchitecturePlan0365(m,3400));
 assert.deepEqual(plans.slice(1,-1),Array.from({length:8},()=>[]));
 const sample=(s,x,y)=>({x,y,z:s});
 for(const [mod,band] of [[modules.at(-1),plans.at(-1)[0]],[modules[0],plans[0][0]]]){
  const old=buildTwinHexData(sample,{wide:true,hybrid:true,half:true,slash:true,finishBands:finishArchitecturePlan0364(mod,3400)});
  const next=buildTwinHexData(sample,{wide:true,hybrid:true,half:true,slash:true,finishBands:finishArchitecturePlan0365(mod,3400)});
  assert.equal(next.archRanges.length,TUNNEL_PORTALS_0211.length);
  assert.deepEqual(next.finishRibbons.map(r=>r.channel),["main","secondary"]);
  assert.ok(next.finishRibbons.every(r=>r.count>336&&r.count<6000&&r.count%3===0));
  const indices=Array.from(finishArchIndices0365(next.archRanges));
  assert.equal(indices.length,next.archRanges.filter(a=>HALF_ARCH_PORTALS.includes(a.portal)).reduce((n,a)=>n+a.count,0));
  for(const a of next.archRanges){
   assert.equal(indices.filter(i=>i>=a.start&&i<a.start+a.count).length,HALF_ARCH_PORTALS.includes(a.portal)?a.count:0);
   if(a.portal!==band.portal){
    const b=old.archRanges.find(b=>b.portal===a.portal);
    assert.deepEqual(next.arch.p.slice(a.start*3,(a.start+a.count)*3),old.arch.p.slice(b.start*3,(b.start+b.count)*3));
   }
  }
  for(const ribbon of next.finishRibbons){
   for(let i=ribbon.start;i<ribbon.start+ribbon.count;i++){
    assert.equal(next.arch.c[i*3],ribbon.tag);assert.ok(Math.abs(next.arch.uv[i*2])<=1.600001);
    assert.ok(next.arch.arc[i]>=0&&next.arch.arc[i]<=368);
   }
  }
  for(let u=5;u<=25;u+=.25){
   const f=finishChannelFrame0365(u,band);
   for(const channel of ["main","secondary"])for(const d of [-.26,0,.26]){
    const q=finishRibbonPoint0365(u,d,channel,band);
    assert.ok(Number.isFinite(q.x+q.y+q.s));
    if(f.split===1){
     assert.ok(profile.collarDepth+profile.lensClearance-finishCollarDepth0365(q.s,u,band)>=profile.lensClearance-1e-8);
     assert.ok(Math.abs(q.distance-d)<1e-8);
    }
   }
   if(u===5||u===25){
    assert.equal(f.split,0);assert.equal(f.main,f.secondary);assert.equal(f.center,band.portal+ARCH_PROFILE.centerOffset);
    const q=finishRibbonPoint0365(u,0,"main",band),[x,y]=wideArchFootPoint0356(q.s,u===5?-1:1,5);
    assert.ok(Math.abs(q.x-x)<1e-8&&Math.abs(q.y-y)<1e-8);
   }
  }
  assert.ok(next.panels.p.every(Number.isFinite)&&next.arch.p.every(Number.isFinite));
  assert.equal(next.arch.p.length/3,next.arch.arc.length);
  assert.ok(next.finishVertices<24000);
 }
 const c=finishCrown0363();
 for(let u=12;u<=18;u+=.25)assert.ok(finishChannelFrame0365(u,plans.at(-1)[0]).secondary+.26<c.front);
});
