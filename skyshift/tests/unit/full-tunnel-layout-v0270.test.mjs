import test from "node:test";
import assert from "node:assert/strict";
import {VAULT_SECTIONS_0270,VAULT_ELEVATION_KEYS_0270,VAULT_SECTORS_0270,
 FULL_TUNNEL_LAYOUT_0270,validateVaultLayout0270}
 from "../../tracks/vault/full-tunnel-layout-v0270.mjs";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";

const read=x=>readFileSync(new URL("../../"+x,import.meta.url),"utf8");
function subTrack(track){
 const code=[
  "globalThis.location={search:'?track=REPLACE_TRACK&v=0.27.0'};",
  "const [sel,c,t]=await Promise.all([",
  "import('./skyshift/tracks/shared/track-selection-v0160.mjs'),",
  "import('./skyshift/tracks/shared/circuit-layout-v0160.mjs'),",
  "import('./skyshift/tracks/trials/trial-v0165.mjs')]);",
  "const {CIRCUIT,COURSE_SEGMENTS}=c;",
  "const {poseAt,headingAt,bankAt,elevationAudit,TRIAL,GAPS,GRIP_APEX,LOOP_CLOSURE_ERROR_METERS,widthAt}=t;",
  "const a=poseAt(0),b=poseAt(3400);",
  "const p={track:sel.ACTIVE_TRACK_0160.id,name:sel.ACTIVE_TRACK_0160.name,",
  "len:CIRCUIT.lapLength,race:TRIAL.raceLength,segments:COURSE_SEGMENTS.length,",
  "totalPlan:COURSE_SEGMENTS.reduce((s,x)=>s+x.length,0),",
  "start:[a.x,a.y,a.z],end:[b.x,b.y,b.z],yaw:headingAt(3400)-headingAt(0),",
  "bank:[bankAt(0),bankAt(3400)],height:elevationAudit(),",
  "closure:LOOP_CLOSURE_ERROR_METERS,gaps:GAPS.length,",
  "width:widthAt(900),apex:GRIP_APEX.id};",
  "console.log(JSON.stringify(p));"
 ].join("\n").replace("REPLACE_TRACK",track);
 const cmd=spawnSync(process.execPath,["--input-type=module","-e",code],
  {cwd:new URL("../../"+"../",import.meta.url).pathname,encoding:"utf8",timeout:25000});
 assert.equal(cmd.status,0,cmd.stderr?.slice(0,3000));
 return JSON.parse(cmd.stdout.trim().split("\n").at(-1));
}
test("0.27.0 authored mirrored C2 segments close 3400m loop analytically",()=>{
 const x=validateVaultLayout0270();
 assert.equal(x.length,3400);assert.equal(x.halfLength,1700);
 assert.ok(Math.abs(x.halfYaw-Math.PI)<1e-10);
 assert.ok(Math.abs(x.totalYaw-2*Math.PI)<1e-10);
 assert.equal(x.startsAtZero,true);assert.equal(x.closedElevation,true);
 assert.equal(x.nonnegativeHold,true);assert.equal(x.mirroredHalves,true);
 assert.equal(VAULT_SECTIONS_0270.length,16);
 assert.equal(VAULT_SECTIONS_0270.filter(x=>x[2]!==0).length,8);
 assert.equal(VAULT_ELEVATION_KEYS_0270[0][0],0);
 assert.equal(VAULT_SECTORS_0270.at(-1).end,3400);
 assert.equal(FULL_TUNNEL_LAYOUT_0270.tunnelMeters,3400);
 assert.equal(FULL_TUNNEL_LAYOUT_0270.raceMeters,10200);
});
test("runtime uses separate Vault geometry, same physics and closed race",()=>{
 const x=subTrack("vault");
 assert.equal(x.track,"vault");
 assert.equal(x.name,"NEON VAULT CIRCUIT");
 assert.equal(x.len,3400);assert.equal(x.race,10200);
 assert.equal(x.totalPlan,3400);assert.equal(x.segments,16);
 assert.ok(Math.abs(x.yaw-2*Math.PI)<1e-8);
 assert.ok(x.closure<.3,"raw C2 path closure correction "+x.closure);
 assert.ok(Math.hypot(x.end[0]-x.start[0],x.end[2]-x.start[2])<1e-9);
 assert.equal(x.end[1],x.start[1]);
 assert.equal(x.bank[0],0);assert.equal(x.bank[1],0);
 assert.equal(x.gaps,0);assert.equal(x.width,23.2);
 assert.equal(x.apex,"no-narrow-apex");
});
test("Skyline and Aurora retain original profiles and challenges",()=>{
 const a=subTrack("skyline"),b=subTrack("aurora");
 assert.equal(a.track,"skyline");assert.equal(b.track,"aurora");
 assert.equal(a.segments,15);assert.equal(b.segments,12);
 assert.equal(a.gaps,1);assert.equal(b.gaps,0);
 assert.equal(a.apex,"precision-grip-apex");
 assert.equal(b.apex,"no-narrow-apex");
 assert.ok(Math.abs(a.yaw-2*Math.PI)<1e-8);
 assert.ok(Math.abs(b.yaw-2*Math.PI)<1e-8);
});
test("0.27.0 menu/QA routes keep original 0.26.5 branch",()=>{
 const tr=read("./tracks/shared/track-selection-v0160.mjs"),
  g=read("./game-v0210.mjs"),h=read("./index.html");
 assert.match(tr,/id:"vault",name:"NEON VAULT CIRCUIT"/);
 assert.match(h,/<option value="vault">03 · NEON VAULT/);
 assert.match(g,/installFullTunnelCircuit0270/);
 assert.match(g,/fullTunnelFoundationEnabled=isVault\(\)/);
 assert.match(g,/__skyshiftFullTunnelProbe/);
 assert.match(g,/!isVault\(\)&&inShadowTunnel/);
 assert.match(g,/selected==="vault"\?PRODUCTION_TRACK\.version:SKYSHIFT_BUILD_VERSION/);
 const catalog=read("./tracks/shared/production-catalog.mjs");
 assert.match(catalog,/id:\x27vault\x27,version:\x270\.(?:27|28)\.\d+(?:\.\d+)?\x27/);
 assert.match(g,/compareBeforeRailWallResponse/);
 assert.match(read("./boot-v0210.js"),/game-v0210\.mjs\?v=0\.26\.5/);
});

test("Vault third bend: live deck shares full 23.2m width and every vertex with physics",()=>{
 const code=`
 globalThis.location={search:'?track=vault&v=0.28.9.11'};
 const assert=(await import('node:assert/strict')).default;
 const route=await import('./skyshift/tracks/trials/trial-v0165.mjs');
 const legacy=await import('./skyshift/tracks/trials/trial-v0160.mjs');
 const {premiumTrackCoordinates}=await import('./skyshift/rendering/road/premium-track-v0160.mjs');
 const {authoritativeDeckEnabled028911,PRODUCTION_TRACK}=await import('./skyshift/tracks/shared/production-catalog.mjs');
 assert.equal(authoritativeDeckEnabled028911('?track=vault&v='+PRODUCTION_TRACK.version),true);
 assert.equal(authoritativeDeckEnabled028911('?track=vault&v=0.28.9.10'),false);
 assert.equal(authoritativeDeckEnabled028911('?track=skyline&v=0.28.9.11'),false);
 assert.equal(legacy.widthAt(847),14);
 assert.equal(route.widthAt(847),23.2);
 const previous=premiumTrackCoordinates(),fixed=premiumTrackCoordinates(route);
 const {data,coords}=fixed;
 assert.deepEqual(data.indices,previous.data.indices);
 for(let row=0;row<data.rows;row++){
  const s=row*route.TRIAL.length/(data.rows-1);
  const w=route.widthAt(s);
  for(let col=0;col<data.cols;col++){
   const k=row*data.cols+col,l=w*(col/(data.cols-1)-.5);
   const p=route.positionAt(s,l,0);
   assert.ok(Math.abs(coords[2*k]-s)<1e-8);
   assert.ok(Math.abs(coords[2*k+1]-l)<1e-8);
   assert.ok(Math.hypot(data.positions[3*k]-p.x,data.positions[3*k+1]-p.y,data.positions[3*k+2]-p.z)<1e-7);
  }
 }
 const row=Math.round(847*(data.rows-1)/route.TRIAL.length),first=row*data.cols;
 assert.equal(coords[2*(first+data.cols-1)+1]-coords[2*first+1],23.2);
 assert.equal(previous.coords[2*(first+data.cols-1)+1]-previous.coords[2*first+1],14);
 console.log('actual 847m deck: 14m -> 23.2m; all rows match current route');
 `;
 const cmd=spawnSync(process.execPath,["--input-type=module","-e",code],
  {cwd:new URL("../../"+"../",import.meta.url).pathname,encoding:"utf8",timeout:25000});
 assert.equal(cmd.status,0,cmd.stderr?.slice(0,3000));
 assert.match(cmd.stdout,/14m -> 23.2m/);
});

for(const release of ["0.28.9.11","0.29.1","0.29.6","0.29.7","0.29.8","0.29.8.1","0.29.8.2","0.30.1","0.30.2","0.30.3","0.30.4","0.30.4.1","0.30.5","0.30.5.1","0.30.6","0.30.6.1","0.30.7","0.30.7.1","0.30.8"])test("Vault jump chamber and real ballistic flight "+release,()=>{
 const code=`
 globalThis.location={search:'?track=vault&v='+${JSON.stringify(release)}+'&vaultJump=1'};
 const assert=(await import('node:assert/strict')).default;
 const route=await import('./skyshift/tracks/trials/trial-v0165.mjs');
 const {VAULT_MEGA_JUMP:j,VAULT_MEGA_JUMP_ACTIVE,megaJumpRise,megaJumpGrade,chamberProfileAt,vaultMegaJumpEnabled}=await import('./skyshift/tracks/vault/vault-mega-jump.mjs');
 const {createTunnelProfileSampler}=await import('./skyshift/tunnel/profile-sampler.mjs');
 const {premiumTrackCoordinates}=await import('./skyshift/rendering/road/premium-track-v0160.mjs');
 assert.equal(VAULT_MEGA_JUMP_ACTIVE,true);
 const hyper=${['0.29.7','0.29.8','0.29.8.1','0.29.8.2','0.30.1','0.30.2','0.30.3','0.30.4','0.30.4.1','0.30.5','0.30.5.1','0.30.6','0.30.6.1','0.30.7','0.30.7.1','0.30.8'].includes(release)};
 assert.equal(route.TRIAL.startSpeed,hyper?60:44);
 assert.equal(Boolean(route.TRIAL.surfaceRelativeLandingImpact),hyper);
 assert.equal(route.TRIAL.endSpeed,hyper?105:44*1.11**8);
 assert.equal(route.newFlightState().currentSpeed,route.TRIAL.startSpeed);
 for(let stage=0;stage<9;stage++){
  assert.equal(route.speedAt(0,stage),Math.min(route.TRIAL.endSpeed,route.TRIAL.startSpeed*1.11**stage));
 }
 assert.equal(route.velocityPresentationRatio(route.TRIAL.startSpeed),1);
 assert.ok(Math.abs(route.velocityPresentationRatio(route.TRIAL.endSpeed)-1.11**8)<1e-10);
 if(hyper){
  const st=route.newFlightState();
  route.setZoneSpeedStage(st,8);
  assert.equal(st.zoneSpeedStage,8);
  assert.equal(route.speedAt(st.s,8),105);
  const old=route.LEGACY_SPEED_PROFILE;
  assert.equal(route.cruiseSpeedAtStage(0,old),44);
  assert.equal(route.cruiseSpeedAtStage(8,old),old.endSpeed);
 }
 assert.equal(j.rampRise,${release!=="0.28.9.11"?7.5:3});
 assert.equal(megaJumpRise(j.start),j.rampRise);
 assert.equal(vaultMegaJumpEnabled('?track=vault&v=0.28.9.11'),false);
 assert.equal(vaultMegaJumpEnabled('?track=skyline&v=0.28.9.11&vaultJump=1'),false);
 assert.equal(route.GAPS.length,1);
 assert.equal(route.GAPS[0].id,j.id);
 for(let lap=0;lap<3;lap++){
  const s=lap*3400+j.start;
  assert.ok(route.onRoad(s-1,0));assert.ok(!route.onRoad(s+1,0));
  assert.ok(route.onRoad(lap*3400+j.end+1,0));
 }
 assert.equal(megaJumpRise(j.chamberStart),0);
 assert.equal(megaJumpRise(j.chamberEnd),0);
 assert.equal(megaJumpGrade(j.chamberStart),0);
 assert.equal(megaJumpGrade(j.chamberEnd),0);
 assert.deepEqual(chamberProfileAt(j.start,12,.1),[12,.1]);
 assert.ok(chamberProfileAt(j.start,20,20)[0]>24);
 assert.ok(chamberProfileAt(j.start,0,30)[1]>45);
 assert.deepEqual(chamberProfileAt(j.chamberEnd,20,20),[20,20]);
 const source=createTunnelProfileSampler(route.positionAt,chamberProfileAt);
 assert.deepEqual(source(j.start,12,.1),route.positionAt(j.start,12,.1));
 const {data,coords}=premiumTrackCoordinates(route);
 for(let i=0;i<data.indices.length;i+=3){
  const ds=data.indices.slice(i,i+3).map(k=>coords[k*2]);
  assert.ok((Math.min(...ds)+Math.max(...ds))/2<j.start||(Math.min(...ds)+Math.max(...ds))/2>=j.end,'deck triangle inside gap');
 }
 for(const stage of (hyper?[0,1,2,3,4,5,6,7,8]:[0,4,8])){
  const st=route.newFlightState(),s=j.start-24,p=route.positionAt(s);
  Object.assign(st,{s,worldX:p.x,worldZ:p.z,heading:route.headingAt(s),y:route.surfaceHeightAt(s)+route.TRIAL.hoverHeight,zoneSpeedStage:stage,zoneCruiseSpeed:route.speedAt(s,stage),currentSpeed:route.speedAt(s,stage),checkpoint:1020,checkpointsPassed:3});
  let impact=null;
  for(let i=0;i<1200&&!st.cleanLeapLandings&&!st.falls;i++){
   const rolling=!st.grounded&&!st.trickReady;
   const result=route.stepFlight(st,1/120,{grip:rolling,steer:rolling?.65:0});
   if(result.landed)impact=result.landImpact;
  }
  assert.equal(st.autoLaunches,1,'stage '+stage);
  assert.equal(st.falls,0,'stage '+stage);
  assert.equal(st.cleanLeapLandings,1,'stage '+stage);
  assert.equal(st.trickFullRotations,1,'stage '+stage);
  assert.ok(Number.isFinite(impact)&&impact>=0&&impact<=18,'stage '+stage+' normal impact '+impact+' at '+st.s);
  assert.equal(st.landingBoostActivations,1,'stage '+stage+' '+st.lastTrickFailReason);
  assert.ok(st.s<j.chamberEnd,'landing after chamber');
 }
 // Drive the actual guardrail from an outward heading; hold contact long
 // enough for a second bounded damage tick, then compare clean flight.
 const contact=route.newFlightState(),railS=110,edge=route.guardrailLateralLimit(railS),rp=route.positionAt(railS,edge-.01,0);
 Object.assign(contact,{s:railS,lateral:edge-.01,worldX:rp.x,worldZ:rp.z,heading:route.headingAt(railS)+.25,y:route.surfaceHeightAt(railS,edge-.01)+route.TRIAL.hoverHeight});
 for(let i=0;i<100;i++)route.stepFlight(contact,1/120,{});
 assert.ok(contact.railContactStarts>0,'actual edge contact');
 if(${release!=="0.28.9.11"}){assert.ok(contact.shield<=96&&contact.shield>=88,JSON.stringify({shield:contact.shield,seconds:contact.railSeconds}));assert.equal(contact.railShieldLost,100-contact.shield);}
 else assert.equal(contact.shield,100);
 const clean=route.newFlightState();for(let i=0;i<120;i++)route.stepFlight(clean,1/120,{});
 assert.equal(clean.shield,100);
 console.log('actual opt-in route: three speed stages, roll and clean landing');
 `;
 const cmd=spawnSync(process.execPath,["--input-type=module","-e",code],
  {cwd:new URL("../../"+"../",import.meta.url).pathname,encoding:"utf8",timeout:25000});
 assert.equal(cmd.status,0,cmd.stderr?.slice(0,3000));
 assert.match(cmd.stdout,/three speed stages/);
});

for(const release of ["0.30.0","0.30.1","0.30.2","0.30.3","0.30.4","0.30.4.1","0.30.5","0.30.5.1","0.30.6","0.30.6.1","0.30.7","0.30.7.1","0.30.8"])test("NEON RIFT "+release+": independent closed course, twin leaps and late GRIP",()=>{
 const code=`
 globalThis.location={search:"?track=vault&course=rift&v=${release}&vaultJump=1"};
 const assert=(await import("node:assert/strict")).default;
 const route=await import("./skyshift/tracks/trials/trial-v0165.mjs");
 const {ACTIVE_TUNNEL_JUMPS,chamberProfileAt}=await import("./skyshift/tracks/vault/vault-mega-jump.mjs");
 assert.equal(route.TRIAL.id,"neon-rift-0300");assert.equal(route.TRIAL.raceLength,10200);assert.equal(route.CIRCUIT.lapLength,3400);
 assert.equal(route.GAPS.length,2);assert.equal(ACTIVE_TUNNEL_JUMPS.length,2);assert.equal(route.TRACK_3D.jumpCount,2);
 assert.ok(route.LOOP_CLOSURE_ERROR_METERS<.001,route.LOOP_CLOSURE_ERROR_METERS);
 assert.deepEqual(route.validateTrial(),[]);
 assert.equal(route.elevationAudit().rise,50);
 const apex=route.COURSE_SEGMENTS.find(t=>t.id==="rift-grip-apex");
 const k=route.curvatureAt((apex.start+apex.end)/2);
 const fast=route.TRIAL.endSpeed,slow=route.TRIAL.startSpeed;
 const normal=v=>route.TRIAL.maxYawRate*route.normalYawFactorAt(v);
 const grip=v=>route.TRIAL.maxYawRate*route.steeringBalanceAt(v).grip;
 assert.ok(slow*k<normal(slow));assert.ok(fast*k>normal(fast));assert.ok(fast*.935*k<grip(fast*.935));
 assert.ok(fast*.935*k>grip(fast*.935)*.85,"late apex needs nearly full authority");
 assert.ok(Math.abs(route.bankDegreesAt((apex.start+apex.end)/2)-28)<1e-8);
 for(const j of route.GAPS){
  assert.ok(route.onRoad(j.start-1,0));assert.ok(!route.onRoad(j.start+1,0));assert.ok(route.onRoad(j.end+1,0));
  assert.ok(chamberProfileAt(j.start,20,20)[0]>24);
 }
 for(let stage=0;stage<9;stage++){
  const st=route.newFlightState();
  for(const [index,j] of route.GAPS.entries()){
   const s=j.start-24,p=route.positionAt(s);
   Object.assign(st,{s,lateral:0,worldX:p.x,worldZ:p.z,heading:route.headingAt(s),y:route.surfaceHeightAt(s)+route.TRIAL.hoverHeight,vy:0,grounded:true,steering:0,yawRate:0,gripIntensity:0,zoneSpeedStage:stage,zoneCruiseSpeed:route.speedAt(s,stage),currentSpeed:route.speedAt(s,stage),checkpoint:Math.floor(s/340)*340,checkpointsPassed:Math.floor(s/340),landingBoostTimer:0,landingBoostMultiplier:1,boostTimer:0,boostMultiplier:1});
   let impact=null;
   for(let i=0;i<1200&&st.cleanLeapLandings<=index&&!st.falls;i++){
    const rolling=!st.grounded&&!st.trickReady;
    const r=route.stepFlight(st,1/120,{grip:rolling,steer:rolling?.65:0});if(r.landed)impact=r.landImpact;
   }
   assert.equal(st.autoLaunches,index+1,"stage "+stage+" "+j.id);
   assert.equal(st.falls,0,"stage "+stage+" "+j.id);
   assert.equal(st.cleanLeapLandings,index+1,"stage "+stage+" "+j.id);
   assert.equal(st.trickFullRotations,index+1);
   assert.ok(Number.isFinite(impact)&&impact<=18,"impact "+impact);
   assert.equal(st.landingBoostActivations,index+1,st.lastTrickFailReason);
   assert.equal(st.lastJumpId,j.id);assert.ok(st.clearedGaps.includes("1:"+j.id));
  }
 }
 console.log("RIFT_TWIN_LEAPS_OK");
 `;
 const cmd=spawnSync(process.execPath,["--input-type=module","-e",code],{cwd:new URL("../../../",import.meta.url).pathname,encoding:"utf8",timeout:25000});
 assert.equal(cmd.status,0,cmd.stderr?.slice(0,4000));assert.match(cmd.stdout,/RIFT_TWIN_LEAPS_OK/);
});

 // Current production track, real fixed-step solver, not the retired Aurora rail
 // simulation. Log-derived starting conditions are reconstructions: no input replay.
 for(const course of ["vault","rift"])test("current real "+course+" rail escape and jump lip matrix",()=>{
 const code=`
 globalThis.location={search:'?track=vault&v=0.30.8&vaultJump=1'+(${JSON.stringify(course)}==='rift'?'&course=rift':'')};
 const assert=(await import('node:assert/strict')).default;
 const route=await import('./skyshift/tracks/trials/trial-v0165.mjs');
 const dt=1/120,rad=d=>d*Math.PI/180,delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 assert.equal(route.TRIAL.jumpEdgeValidation,true);
 const spawn=(s,lateral,error,stage,speed=route.speedAt(s,stage))=>{
  const st=route.newFlightState(),p=route.positionAt(s,lateral),normal=route.surfaceNormalAt(s);
  Object.assign(st,{s,lateral,worldX:p.x,worldZ:p.z,heading:route.headingAt(s)+rad(error),
   y:route.surfaceHeightAt(s,lateral)+route.TRIAL.hoverHeight*normal.y,
   grounded:true,vy:0,zoneSpeedStage:stage,zoneCruiseSpeed:speed,currentSpeed:speed,
   lap:Math.floor(s/3400)+1,checkpoint:Math.floor(s/340)*340,checkpointsPassed:Math.floor(s/340)});
  return st;
 };
 const rails=${JSON.stringify(course)}==='rift'?[
  {s:4917.7,side:-1,error:-22.2,speed:82.1,stage:3,grip:true},
  {s:8345.5,side:1,error:7.3,speed:94.9,stage:5,grip:true},
  {s:9055.4,side:-1,error:-10,speed:103.4,stage:8,grip:false},
  {s:937.5,side:-1,error:-7.7,speed:60,stage:0,grip:true}
 ]:[
  {s:5412.2,side:-1,error:-14.6,speed:88.4,stage:4,grip:true},
  {s:7352.7,side:1,error:13.4,speed:100.7,stage:7,grip:true},
  {s:3267,side:-1,error:-7.2,speed:82,stage:3,grip:true}
 ];
 for(const c of rails){
  const st=spawn(c.s,c.side*route.guardrailLateralLimit(c.s),c.error,c.stage,c.speed);
  const first=route.stepFlight(st,dt,{steer:0,grip:false});
  assert.equal(first.railContact,true,JSON.stringify(c));
  let escape=null,maxYaw=0;
  for(let i=0;i<144;i++){
   const h=st.heading;
   route.stepFlight(st,dt,{steer:-c.side,grip:c.grip});
   maxYaw=Math.max(maxYaw,Math.abs(delta(st.heading,h)));
   if(!st.railContacting&&c.side*st.lateral<route.guardrailLateralLimit(st.s)-.1){escape=(i+1)*dt;break;}
  }
  const result={...c,escape,advance:st.s-c.s,reverse:st.reverseProjectionTicks,blocked:st.railGripBlockedTicks,maxYawDeg:maxYaw*180/Math.PI,trace:st.railContactDiagnostics};
  console.log('RAIL VALIDATION',JSON.stringify(result));
  assert.ok(escape!==null&&escape<=1.2,JSON.stringify(result));
  assert.ok(st.s>c.s);assert.equal(st.reverseProjectionTicks,0);assert.equal(st.railGripBlockedTicks,0);
  assert.equal(st.falls,0);assert.ok(maxYaw<rad(1.5));
  assert.ok(st.railContactDiagnostics.every(x=>x.peakRailPenaltyPercent<=8.5));
  assert.ok(st.railContactDiagnostics[0].contactAdvanceMeters>0);
 }
 // Test the center, near both sides, and exact inclusive physical edge at
 // each actual authored jump, on lap 1 and 3, at both ends of cruise range.
 for(const j of route.GAPS)for(const lap of [0,2])for(const stage of [0,8])
 for(const edge of [0,-.999, .999,-1,1]){
  const lip=lap*3400+j.start,s=lip-.1;
  const st=spawn(s,edge*route.guardrailLateralLimit(s),0,stage);
  const result=route.stepFlight(st,dt,{steer:0,grip:false});
  const proof=st.jumpEdgeDiagnostics.at(-1);
  assert.equal(result.jumped,true,JSON.stringify({j:j.id,lap,stage,edge,proof}));
  assert.equal(proof.result,'launched');assert.equal(st.autoLaunches,1);
  for(let k=0;k<360&&!st.cleanLeapLandings&&!st.falls;k++)route.stepFlight(st,dt,{steer:0,grip:false});
  assert.equal(st.falls,0,JSON.stringify({j:j.id,lap,stage,edge,proof}));
  assert.equal(st.cleanLeapLandings,1,JSON.stringify({j:j.id,lap,stage,edge,proof,s:st.s}));
 }
 for(const j of route.GAPS)for(const side of [-1,1]){
  const s=j.start-.1,st=spawn(s,side*(route.guardrailLateralLimit(s)-.01),side*20,8);
  const result=route.stepFlight(st,dt,{steer:0,grip:false});
  const proof=st.jumpEdgeDiagnostics.at(-1);
  assert.equal(result.jumped,false,JSON.stringify(proof));
  assert.equal(proof.result,'outside-rail-limit');assert.ok(proof.clearance<-.000001);
 }
 console.log('JUMP EDGE VALIDATION',JSON.stringify({course:${JSON.stringify(course)},accepted:route.GAPS.length*20,rejected:route.GAPS.length*2}));
 `;
 const cmd=spawnSync(process.execPath,["--input-type=module","-e",code],
  {cwd:new URL("../../"+"../",import.meta.url).pathname,encoding:"utf8",timeout:25000});
 console.log(cmd.stdout);assert.equal(cmd.status,0,cmd.stderr?.slice(0,6000));
 });
