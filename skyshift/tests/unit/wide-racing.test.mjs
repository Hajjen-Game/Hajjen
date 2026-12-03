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
 let count=0,last=-Infinity,side=1,left=0,right=0;const guideCounts=[];
 for(const m of modules){const selected=plan.get(m.start),toTrack=s=>m.start+s*m.scale;
  for(const b of selected){const a=toTrack(b.span[0]-.15)-6,z=toTrack(b.span[1]+.15)+6;
   assert.ok(policy.straightRanges.some(r=>a>=r.from&&z<=r.to));assert.ok(policy.flatRanges.some(r=>a>=r.from&&z<=r.to));
   assert.ok(!policy.excludedRanges.some(r=>a<r.to&&z>r.from));assert.ok(toTrack(b.portal)-last>=WIDE_INLAY_MIN_SPACING*m.scale-1e-8);
   assert.equal(b.hexSide,-side);side=b.hexSide;
   if(side<0)left++;else right++;
   last=toTrack(b.portal);count++;
  }
  const guide=selectWideGuideSpans(m,policy);guideCounts.push(guide.length);
  for(const {start,end} of guide){const a=toTrack(start)-6,z=toTrack(end)+6;assert.ok(policy.straightRanges.some(r=>a>=r.from&&z<=r.to));assert.ok(policy.flatRanges.some(r=>a>=r.from&&z<=r.to));assert.ok(!policy.excludedRanges.some(r=>a<r.to&&z>r.from));}
  const guideGeo=buildWideGuideData((s,x,y)=>({x,y,z:s}),guide);assert.equal(guideGeo.p.length>0,guide.length>0);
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
 assert.equal(guideCounts[0],5);assert.equal(guideCounts[3],0);assert.ok(guideCounts.some(n=>n===0));assert.ok(guideCounts.reduce((a,b)=>a+b,0)<90);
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
