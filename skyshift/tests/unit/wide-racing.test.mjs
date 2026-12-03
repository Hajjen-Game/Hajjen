import test from "node:test";
import assert from "node:assert/strict";
import {wideRacingDesign,WIDE_RACING_PROFILE,wideInlayPolicy,wideBloomBase,wideGentleGradeRanges,WIDE_INLAY_MAX_GRADE} from "../../tunnel/wide-racing-profile.mjs";
import {selectWideInlayPlan,WIDE_INLAY_MIN_SPACING,buildTwinHexData,selectWideGuideSpans,buildWideGuideData} from "../../tunnel/art/twin-hex.mjs";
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
