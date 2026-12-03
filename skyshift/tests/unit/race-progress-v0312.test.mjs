import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {safeVaultRecovery0312} from "../../flight/safe-jump-recovery-v0312.mjs";
import {pilotRating0312,recordPilotMedal0312,readPilotMedal0312} from "../../core/pilot-medals-v0312.mjs";
import {productionRouteUrl,raceProgressEnabled0312,hyperRecordConfig} from "../../tracks/shared/production-catalog.mjs";
test("new ordinary entry chooses 0.30.12, pinned old links unchanged; records isolated",()=>{
 const base="https://example.invalid/skyshift/";
 for(const path of ["","?track=vault","?track=rift"])assert.equal(raceProgressEnabled0312(new URL(productionRouteUrl(base+path)).search),true);
 assert.equal(raceProgressEnabled0312(new URL(productionRouteUrl(base+"?track=vault&v=0.30.8&visualComfort=soft-satin")).search),false);
 assert.notEqual(hyperRecordConfig({trackRevision:"x"},false,true).storageKey,hyperRecordConfig({trackRevision:"x"},false).storageKey);
 assert.notEqual(hyperRecordConfig({trackRevision:"x"},false,true).storageKey,hyperRecordConfig({trackRevision:"x"},true,true).storageKey);
});
test("pilot medals independent of time, course and previous best",()=>{
 for(const [shield,rating] of [[100,"gold"],[80,"gold"],[79.99,"silver"],[50,"silver"],[49.99,"bronze"],[20,"bronze"],[19.99,"clear"]])assert.equal(pilotRating0312(shield,true),rating);
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 assert.equal(recordPilotMedal0312(storage,false,{won:true,laps:3,shield:85}).medal,"gold");
 assert.equal(recordPilotMedal0312(storage,false,{won:true,laps:3,shield:30}).medal,"bronze");
 assert.equal(readPilotMedal0312(storage,false).shield,85);
 assert.equal(recordPilotMedal0312(storage,true,{won:false,laps:2,shield:100}).medal,null);
 assert.equal(readPilotMedal0312(storage,true),null);
 assert.equal(recordPilotMedal0312(storage,true,{won:true,laps:3,shield:10}).medal,"clear");
 assert.equal(readPilotMedal0312(storage,true).shield,10);
 assert.equal(recordPilotMedal0312(null,false,{won:true,laps:3,shield:100}).saved,false);
});
test("recovery respects lap, actual solid road and never moves forward",()=>{
 for(const lap of [0,1,2])for(const speed of [60,85,105]){
  const offset=lap*3400,start=offset+1136,end=offset+1190.4,crashS=start+20;
  const onRoad=(s)=>s<start||s>=end;
  const s=safeVaultRecovery0312({crashS,checkpoint:offset+1020,lapLength:3400,raceLength:10200,jump:{start:1136,end:1190.4},cruiseSpeed:speed,maxCruiseSpeed:105,onRoad});
  assert.ok(start-s>=2.2*105-1e-8);assert.ok(s>=offset+5&&s<crashS&&onRoad(s));
 }
});
for(const course of ["vault","rift"])test("real fixed-step launch and Vault failed-hop recovery "+course,()=>{
 const code=`
 globalThis.location={search:"?track=vault&v=0.30.8&vaultJump=1&gameplay=0.30.12"+(${JSON.stringify(course)}==="rift"?"&course=rift":"")};
 const assert=(await import("node:assert/strict")).default;
 const route=await import("./skyshift/tracks/trials/trial-v0165.mjs");
 const dt=1/120,st=route.newFlightState();
 assert.equal(st.currentSpeed,0);assert.equal(st.zoneCruiseSpeed,0);
 let speed200=null;
 for(let i=0;i<360;i++){
  route.stepFlight(st,dt,{steer:0,grip:false});
  if(i===0)assert.ok(st.currentSpeed>0&&st.currentSpeed<2);
  if(speed200===null&&st.currentSpeed*3.6>=200)speed200=(i+1)*dt;
 }
 assert.ok(speed200>=1.5&&speed200<=3,JSON.stringify({speed200,speed:st.currentSpeed}));
 assert.equal(st.falls,0);
 if(${JSON.stringify(course)}==="vault"){
  for(const lap of [0,2])for(const stage of [0,8]){
   const j=route.GAPS[0],s=lap*3400+j.start+10,p=route.positionAt(s,0),speed=route.speedAt(s,stage);
   const f=route.newFlightState();
   Object.assign(f,{s,worldX:p.x,worldZ:p.z,lateral:0,heading:route.headingAt(s),y:route.surfaceHeightAt(s)-route.TRIAL.fallDepth-3,vy:-5,grounded:false,zoneCruiseSpeed:speed,currentSpeed:speed,zoneSpeedStage:stage,lap:lap+1,lapsCompleted:lap,checkpoint:lap*3400+1020,checkpointsPassed:lap*10+3});
   const result=route.stepFlight(f,dt,{steer:0,grip:false});
   assert.equal(result.crashed,true);assert.equal(f.shield,80);assert.equal(f.falls,1);
   assert.equal(f.lapsCompleted,lap);assert.equal(f.checkpointsPassed,lap*10+3);assert.equal(f.grounded,true);
   assert.ok(route.onRoad(f.s,0));assert.ok(lap*3400+j.start-f.s>=230.99);assert.equal(f.lateral,0);
   assert.equal(f.currentSpeed,f.zoneCruiseSpeed);
  }
 }
 console.log("0312 launch seconds to 200",speed200);
 `;
 const run=spawnSync(process.execPath,["--input-type=module","-e",code],{cwd:new URL("../../../",import.meta.url).pathname,encoding:"utf8",timeout:25000});
 assert.equal(run.status,0,run.stderr);console.log(run.stdout);
});

// The live log showed prearmed GRIP losing 93.5% yaw before the lip.
for(const course of ["vault","rift"])test("current "+course+" keeps ground GRIP through jump approach and retains air trick yaw gate",()=>{
 const code=`
 globalThis.location={search:"?track=vault&v=0.30.8&vaultJump=1&gameplay=0.30.12"+(${JSON.stringify(course)}==="rift"?"&course=rift":"")};
 const assert=(await import("node:assert/strict")).default,route=await import("./skyshift/tracks/trials/trial-v0165.mjs");
 const dt=1/120,j=route.GAPS[0],T=route.TRIAL;
 assert.equal(T.groundedGripSteering,true);
 for(const lap of [0,2])for(const side of [-1,1]){
  const s=lap*3400+j.start-30,speed=lap?96.3:60;
  const make=(arc,grounded,grip)=>{
   const f=route.newFlightState(),lateral=side*(route.guardrailLateralLimit(arc)-.1),p=route.positionAt(arc,lateral);
   Object.assign(f,{s:arc,worldX:p.x,worldZ:p.z,lateral,heading:route.headingAt(arc)+side*.105,y:route.surfaceHeightAt(arc,lateral)+T.hoverHeight+(grounded?0:4),vy:grounded?0:8,grounded,currentSpeed:speed,zoneCruiseSpeed:speed,zoneSpeedStage:lap?5:0,lap:lap+1,lapsCompleted:lap,gripIntensity:grip?1:0});
   return f;
  };
  const steer=-side*.74,normal=make(s,true,false),grip=make(s,true,true);
  route.stepFlight(normal,dt,{steer,grip:false});route.stepFlight(grip,dt,{steer,grip:true});
  const k=1-Math.exp(-dt*T.turnResponse),expected=route.shapeSteer(steer)*T.maxYawRate*route.yawAuthorityAt(speed,grip.gripIntensity)*k;
  assert.ok(Math.abs(grip.yawRate-expected)<1e-8,JSON.stringify({actual:grip.yawRate,expected}));
  assert.ok(Math.abs(grip.yawRate)>Math.abs(normal.yawRate));assert.ok(grip.gripPreArmTicks>0);assert.equal(grip.gripYawSuppressedTicks,0);
  const air=make(lap*3400+j.start+2,false,true);air.trickLaunchLap=lap+1;air.lastJumpLap=lap+1;
  route.stepFlight(air,dt,{steer,grip:true});
  const airExpected=route.shapeSteer(steer)*T.maxYawRate*route.yawAuthorityAt(speed,air.gripIntensity)*k*route.AIR_TRICKS.yawAuthorityWhileTricking;
  assert.ok(Math.abs(air.yawRate-airExpected)<1e-8);assert.equal(air.gripYawSuppressedTicks,1);
 }
 `;
 const run=spawnSync(process.execPath,["--input-type=module","-e",code],{cwd:new URL("../../../",import.meta.url).pathname,encoding:"utf8",timeout:25000});assert.equal(run.status,0,run.stderr);
});
