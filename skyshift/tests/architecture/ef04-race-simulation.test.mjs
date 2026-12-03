import test from 'node:test';
import assert from 'node:assert/strict';

import {createRaceSimulation,resetRaceSimulation,advanceRaceSimulation,snapRacePose,raceRenderPose,readRaceInput,raceOutcome} from '../../core/race-simulation.mjs';
import {PACING,createFrameClock,advanceFrame,capturePose,interpolatePose,shouldSnapPose} from '../../core/frame-pacing-v0112.mjs';

test('EF04 race simulation preserves exact original frame clock, snapshots and interpolation',()=>{
 const make=()=>({worldX:0,worldZ:0,y:1,heading:3.13,s:0,lateral:0,steering:0,vy:0,yawRate:0,sideVelocity:0,grounded:true,trickVisualAngle:0,trickActive:false});
 const a=make(),b=make(),state=createRaceSimulation();
 resetRaceSimulation(state,a);
 const clock=createFrameClock(),view={};
 let current=capturePose(b),previous=current,alpha=0;
 let steps=0,referenceSteps=0;
 const move=(f,step,n)=>{
  assert.equal(step,PACING.fixedStep);
  f.s+=step*44;f.worldX+=step*44;f.heading=-3.13;
  f.trickVisualAngle=n===8?6.2:n===9?0:f.trickVisualAngle;
  if(n===14)f.worldX+=30;
 };
 for(const dt of [0,.003,.006,.017,.035,.095,2,.016,.004,.02]){
  const actual=advanceRaceSimulation(state,dt,a,step=>move(a,step,++steps));
  const expected=advanceFrame(clock,dt,step=>{
   if(!current)current=capturePose(b);
   if(!previous||previous===current)previous=capturePose(current);
   capturePose(current,previous);move(b,step,++referenceSteps);capturePose(b,current);
   if(shouldSnapPose(previous,current))capturePose(current,previous);
  });
  alpha=expected.alpha;
  assert.deepEqual(actual,expected);assert.deepEqual(state.clock,clock);
  assert.deepEqual(state.current,current);assert.deepEqual(state.previous,previous);
  assert.deepEqual(raceRenderPose(state,a,true),interpolatePose(previous,current,alpha,view));
  assert.equal(raceRenderPose(state,a,false),a);
 }
 assert.equal(steps,referenceSteps);assert.ok(state.clock.droppedSeconds>0);
 const oldAlpha=state.alpha;
 snapRacePose(state,a,false);assert.equal(state.alpha,oldAlpha);assert.equal(state.current,state.previous);
 snapRacePose(state,a);assert.equal(state.alpha,0);assert.equal(state.current,state.previous);
 resetRaceSimulation(state,a);assert.deepEqual(state.clock,createFrameClock());
});

test('EF04 race input and finish decisions match original keyboard, touch and challenge behavior',()=>{
 for(const keys of [[],['ArrowLeft'],['KeyA','KeyD'],['ArrowRight','ShiftLeft'],['KeyD','ShiftRight']]){
  for(const inputX of [-1,-.5,0,.5,1])for(const gripHeld of [false,true]){
   const input={keys:new Set(keys),inputX,gripHeld};
   const keyboard=(input.keys.has('ArrowRight')||input.keys.has('KeyD')?1:0)-(input.keys.has('ArrowLeft')||input.keys.has('KeyA')?1:0);
   assert.deepEqual(readRaceInput(input),{steer:Math.max(-1,Math.min(1,keyboard*.74+inputX)),grip:gripHeld||input.keys.has('ShiftLeft')||input.keys.has('ShiftRight')});
  }
 }
 for(const s of [9,10,11])for(const failed of [false,true])for(const finished of [false,true]){
  const flight={s,failed},result={finished};
  assert.equal(raceOutcome(flight,result,null),finished?true:failed?false:null);
  const reached=s>=10&&!failed;
  assert.equal(raceOutcome(flight,result,{endS:10}),reached||failed?reached:null);
 }
});

import {readFileSync} from 'node:fs';
import {createFlightPhysics} from '../../flight/flight-physics.mjs';
import {createGroupedBoostAPI} from '../../flight/boost/grouped-boost.mjs';
import {readHistoricalTrialMigrationSource} from './ef02-closure-trial-overlay.mjs';

// Every historical body remains exact except these individually audited feature additions.
function applyApprovedDelta(source,before,after){
 assert.equal(source.split(before).length-1,1,'approved delta must match exactly once: '+before);
 return source.replace(before,after);
}
test('EF04 flight body retains original formulas plus explicitly approved deltas through 0.31.5.1',()=>{
 const original=readHistoricalTrialMigrationSource();
 const engine=readFileSync(new URL('../../flight/flight-physics.mjs',import.meta.url),'utf8');
 const start=original.indexOf('export function newFlightState(){');
 const end=original.indexOf('export function validateTrial(){');
 assert.ok(start>=0&&end>start);
 let expected=original.slice(start,end).replace('export function newFlightState','function newFlightState').replace('export function stepFlight','function stepFlight');
 expected=applyApprovedDelta(expected,
  '  falls:0,failedJumps:0,clearedGaps:[],shield:100,\n',
  '  falls:0,failedJumps:0,clearedGaps:[],shield:100,\n  ...(TRIAL.railShieldDamage?{railDamageCooldown:0,railShieldLost:0}:{}),\n');
 expected=applyApprovedDelta(expected,' st.railContacting=contacted;',` // Optional configured damage uses the same physical contact as scrub/FX.
 // A shared cooldown prevents 120Hz contact jitter from multiplying damage.
 if(TRIAL.railShieldDamage){
  st.railDamageCooldown=Math.max(0,(st.railDamageCooldown??0)-dt);
  if(contacted&&st.railDamageCooldown<=1e-8){
   const lost=Math.min(st.shield,TRIAL.railShieldDamage.points);
   st.shield-=lost;st.railShieldLost=(st.railShieldLost??0)+lost;
   st.railDamageCooldown=TRIAL.railShieldDamage.intervalSeconds;
   if(st.shield===0)st.failed=true;
  }
 }
 st.railContacting=contacted;`);
 expected=applyApprovedDelta(expected,"   landImpact=-st.vy;",`   landImpact=-st.vy;
   // Optional surface-relative impact: the contact plane, not world Y,
   // determines normal closing speed on a descending or ascending deck.
   // Preserve the same 18 m/s trick criterion and all ballistic integration.
   if(TRIAL.surfaceRelativeLandingImpact){
    const previousGround=surfaceHeightAt(beforeS,beforeLateral);
    const groundRate=(ground-previousGround)/dt;
    landImpact=Math.max(0,(groundRate-st.vy)*groundNormalY);
   }`);
 expected=applyApprovedDelta(expected," const preArming=control.grip===true&&st.grounded&&\n  Boolean(nextGap(st.s))&&\n  lapS>=SKYLINE_LEAP.approachStart-40&&lapS<SKYLINE_LEAP.start&&\n  st.lastJumpLap!==st.lap;"," const approaching=TRIAL.multipleJumps?nextGap(st.s):SKYLINE_LEAP;\n const preArming=control.grip===true&&st.grounded&&\n  Boolean(nextGap(st.s))&&Boolean(approaching)&&\n  lapS>=approaching.approachStart-40&&lapS<approaching.start&&\n  (TRIAL.multipleJumps?(st.lastJumpLap!==st.lap||st.lastJumpId!==approaching.id):st.lastJumpLap!==st.lap);");
 expected=applyApprovedDelta(expected," const lipS=(lipLap-1)*CIRCUIT.lapLength+SKYLINE_LEAP.start;\n const takeoff=wasGrounded&&beforeS<lipS&&st.s>=lipS&&\n   st.s-beforeS<5&&st.currentSpeed>=SKYLINE_LEAP.minTakeoffSpeed&&\n   Math.abs(st.lateral)<guardrailLateralLimit(st.s);\n if(takeoff){\n  st.grounded=false;st.vy=SKYLINE_LEAP.launchVelocity+\n   clamp((st.currentSpeed-TRIAL.startSpeed)*.013,0,.95);\n  st.autoLaunches++;st.jumps++;st.lastJumpLap=lipLap;"," const takeoffJump=TRIAL.multipleJumps?gapAt(st.s):SKYLINE_LEAP;\n const lipS=(lipLap-1)*CIRCUIT.lapLength+(takeoffJump?.start??Infinity);\n const takeoff=wasGrounded&&beforeS<lipS&&st.s>=lipS&&\n   st.s-beforeS<5&&st.currentSpeed>=takeoffJump.minTakeoffSpeed&&\n   Math.abs(st.lateral)<guardrailLateralLimit(st.s);\n if(takeoff){\n  st.grounded=false;st.vy=takeoffJump.launchVelocity+\n   clamp((st.currentSpeed-TRIAL.startSpeed)*.013,0,.95);\n  st.autoLaunches++;st.jumps++;st.lastJumpLap=lipLap;\n  if(TRIAL.multipleJumps)st.lastJumpId=takeoffJump.id;");
 expected=applyApprovedDelta(expected,"   if(st.lastJumpLap===Math.floor(st.s/CIRCUIT.lapLength)+1)\n    st.cleanLeapLandings++;","   if(st.lastJumpLap===Math.floor(st.s/CIRCUIT.lapLength)+1){\n    if(TRIAL.multipleJumps){\n     const key=st.lastJumpLap+\":\"+st.lastJumpId;\n     if(st.lastJumpId&&!st.clearedGaps.includes(key)){st.clearedGaps.push(key);st.cleanLeapLandings++;}\n    }else st.cleanLeapLandings++;\n   }");
 expected=applyApprovedDelta(expected,"   st.lastJumpLap=0;\n   st.vy=0;","   st.lastJumpLap=0;\n   if(TRIAL.multipleJumps)st.lastJumpId=null;\n   st.vy=0;");
 expected=applyApprovedDelta(expected," st.yawRate=lerp(st.yawRate,desired,k);"," st.yawRate=lerp(st.yawRate,desired,k);\n // Separate the existing thruster yaw contribution without changing physical yaw.\n const ordinaryDesired=input*TRIAL.maxYawRate*normalFactor*\n  (tricking?AIR_TRICKS.yawAuthorityWhileTricking:1);\n st.gripYawRate=lerp(st.gripYawRate??0,desired-ordinaryDesired,k);");
 expected=applyApprovedDelta(expected,"   st.heading=headingAt(recover);st.steering=0;st.yawRate=0;","   st.heading=headingAt(recover);st.steering=0;st.yawRate=0;\n   st.gripYawRate=0;");
 // 0.30.7 owner-approved diagnostic-only changes. All physical formulas remain exact.
 expected=applyApprovedDelta(expected,"  railGripBlockedTicks:0,railContactDiagnostics:[],","  railGripBlockedTicks:0,railContactDiagnostics:[],railSpeedTrace:null,railDiagnosticsDiscarded:0,");
 expected=applyApprovedDelta(expected," const headingBeforeContact=st.heading;"," const headingBeforeContact=st.heading,speedBeforeStep=st.currentSpeed;");
 expected=applyApprovedDelta(expected,"   if(st.railContactDiagnostics.length>=16)\n    st.railContactDiagnostics.shift();","   if(st.railContactDiagnostics.length>=64){st.railContactDiagnostics.shift();st.railDiagnosticsDiscarded++;}");
 expected=applyApprovedDelta(expected," st.railScrubPeak=Math.max(st.railScrubPeak,st.railScrubIntensity);"," st.railScrubPeak=Math.max(st.railScrubPeak,st.railScrubIntensity);\n if(railContactStarted||st.railSpeedTrace)recordRailSpeedTrace(st,{contacted,started:railContactStarted,dt,before:speedBeforeStep,\n  actual:st.currentSpeed,reference:ungrippedSpeed*grip.speedScale});");
 expected=applyApprovedDelta(expected," return {kind:st.failed?\"failed\":finished?"," if((st.finished||st.failed||crashed)&&st.railSpeedTrace){\n  st.railSpeedTrace.recoveryStatus=crashed?\"crash\":st.failed?\"failed\":\"race-ended\";\n  st.railSpeedTrace=null;\n }\n return {kind:st.failed?\"failed\":finished?");
 // 0.30.7.1: precise inclusive lip boundary and bounded diagnostic observations only.
 expected=applyApprovedDelta(expected,"  gripPreArmTicks:0,gripYawSuppressedTicks:0,","  gripPreArmTicks:0,gripYawSuppressedTicks:0,\n  ...(TRIAL.jumpEdgeValidation?{jumpEdgeDiagnostics:[]}:{}),");
 expected=applyApprovedDelta(expected,"  actual:st.currentSpeed,reference:ungrippedSpeed*grip.speedScale});","  actual:st.currentSpeed,reference:ungrippedSpeed*grip.speedScale,\n  ...(TRIAL.jumpEdgeValidation?{arcDelta:st.s-beforeS,steer,preArming,headingError:Math.atan2(Math.sin(st.heading-headingAt(st.s)),Math.cos(st.heading-headingAt(st.s)))}:{})});");
 expected=applyApprovedDelta(expected,"   Math.abs(st.lateral)<guardrailLateralLimit(st.s);\n if(takeoff){","   (TRIAL.jumpEdgeValidation?Math.abs(st.lateral)<=guardrailLateralLimit(st.s)+1e-6:\n    Math.abs(st.lateral)<guardrailLateralLimit(st.s));\n // The rail clamp accepts equality; the lip used to reject that same\n // valid position. Tolerance only covers numerical projection roundoff.\n // Log every actual crossing, including denied launches and pre-arm state.\n if(TRIAL.jumpEdgeValidation&&wasGrounded&&beforeS<lipS&&st.s>=lipS){\n  const limit=guardrailLateralLimit(st.s);\n  const reason=takeoff?\"launched\":st.s-beforeS>=5?\"invalid-step\":\n   st.currentSpeed<takeoffJump.minTakeoffSpeed?\"below-minimum-speed\":\"outside-rail-limit\";\n  if(st.jumpEdgeDiagnostics.length>=32)st.jumpEdgeDiagnostics.shift();\n  st.jumpEdgeDiagnostics.push({id:takeoffJump.id,lap:lipLap,t:+st.elapsed.toFixed(3),\n   lipS,s:st.s,beforeS,lateralBefore:beforeLateral,lateralAtLip:st.lateral,limit,\n   clearance:limit-Math.abs(st.lateral),speedKmh:st.currentSpeed*3.6,\n   requiredSpeedKmh:takeoffJump.minTakeoffSpeed*3.6,steer,gripHeld:control.grip===true,\n   preArming,railContact:contacted,headingErrorDegrees:Math.atan2(Math.sin(st.heading-headingAt(st.s)),Math.cos(st.heading-headingAt(st.s)))*180/Math.PI,\n   result:reason});\n }\n if(takeoff){");
 // 0.30.12 owner-approved standing launch and safe Vault jump retry only.
 // Keep exact historical formulas when the respective configured rule is off.
 expected=applyApprovedDelta(expected,"zoneSpeedStage:0,zoneCruiseSpeed:TRIAL.startSpeed,zoneSpeedEvents:[]\n }),TRIAL.startSpeed));","zoneSpeedStage:0,zoneCruiseSpeed:TRIAL.standingRaceLaunch?0:TRIAL.startSpeed,zoneSpeedEvents:[]\n }),TRIAL.standingRaceLaunch?0:TRIAL.startSpeed));");
 expected=applyApprovedDelta(expected,"   const recover=Math.min(TRIAL.raceLength-.5,st.checkpoint+8),\n      p=positionAt(recover,0,0);","   const recover=TRIAL.safeVaultJumpRecovery?safeVaultRecovery0312({crashS:st.s,checkpoint:st.checkpoint,lapLength:CIRCUIT.lapLength,raceLength:TRIAL.raceLength,jump:SKYLINE_LEAP,cruiseSpeed:st.zoneCruiseSpeed,maxCruiseSpeed:TRIAL.endSpeed,onRoad}):Math.min(TRIAL.raceLength-.5,st.checkpoint+8),\n      p=positionAt(recover,0,0);");
 // 0.31.5.1: owner-requested grounded GRIP repair. Only configured current
 // rules retain full steering during prearm; historical and airborne yaw stay exact.
 expected=applyApprovedDelta(expected,
  "  ((!st.grounded&&st.trickLaunchLap>0)||preArming);",
  "  ((!st.grounded&&st.trickLaunchLap>0)||(preArming&&!TRIAL.groundedGripSteering));\n // Current race rules retain full pilot yaw on solid road, even while\n // preparing a trick. Only actual airborne trick steering is attenuated.");
 assert.ok(engine.includes(expected),'Unapproved change to original physics body');
 const adapter=readFileSync(new URL('../../tracks/trials/trial-v0165.mjs',import.meta.url),'utf8');
 assert.match(adapter,/export const \{newFlightState,stepFlight\}=createFlightPhysics\(/);
 assert.doesNotMatch(engine,/from ["'][^"']*track-selection/);
 // Ignore full-line comments, including the original "trick window" explanation.
 const executable=engine.split('\n').filter(line=>!/^\s*\/\//.test(line)).join('\n');
 assert.doesNotMatch(executable,/\b(?:window|document|location|localStorage)\b/);
});

function syntheticTrack({jump=false,wall=false,screw=false,railContact=false,railShieldDamage}={}){
 const rules={startSpeed:44,raceLength:300,hoverHeight:1.05,gravity:22,
  fallDepth:8.5,shieldPenalty:20,maxYawRate:1.24,turnResponse:24,turnRelease:36,
  zoneAccelerationSeconds:.85,...(railShieldDamage?{railShieldDamage}:{})};
 const circuit={lapLength:100,laps:3};
 const leap={start:jump?10:1000,approachStart:0,minTakeoffSpeed:35,launchVelocity:9};
 const gapAt=s=>jump&&s>=10&&s<25?{start:10,end:25}:null;
 const inWall=s=>wall&&s>=12&&s<22;
 const inScrew=s=>screw&&s>=12&&s<22;
 const bankAt=s=>inWall(s)?Math.PI/3:inScrew(s)?Math.PI:0;
 const positionAt=(s,lateral=0,height=0)=>({x:lateral,y:height,z:-s});
 const track={rules,circuit,jump:leap,positionAt,headingAt:()=>0,
  surfaceHeightAt:()=>0,lapPosition:s=>s%100,nextGap:s=>jump&&s<10?{start:10}:null,
  speedAt:()=>44,corkscrewAt:inScrew,bankAt,poseAt:()=>({rightX:1,rightZ:0}),
  projectWorldToTrack:(x,z)=>({s:-z,lateral:x}),constrainToGuardrail:()=>railContact,
  gripApexAt:()=>false,bankDegreesAt:s=>bankAt(s)*180/Math.PI,
  onRoad:s=>!gapAt(s),surfaceNormalAt:s=>({y:Math.cos(bankAt(s))}),gapAt,
  guardrailLateralLimit:()=>10,magneticWallAt:inWall,corkscrewBankAt:s=>inScrew(s)?Math.PI:0,
  shapeSteer:x=>x};
 const boost=createGroupedBoostAPI({multiplier:1.4,durationSeconds:.92,attackSeconds:.15,releaseSeconds:.23},()=>null);
 return createFlightPhysics(track,boost);
}
test('EF04 synthetic no-gap, jump/trick/landing and magnetic features do not require a playable legacy track',()=>{
 const plain=syntheticTrack(),p=plain.newFlightState();
 for(let i=0;i<80;i++)plain.stepFlight(p,1/120,{steer:0,grip:true});
 assert.equal(p.autoLaunches,0);assert.equal(p.gripPreArmTicks,0);assert.equal(p.gripYawSuppressedTicks,0);
 const leap=syntheticTrack({jump:true}),f=leap.newFlightState();
 let launched=false,landed=false,awarded=false;
 for(let i=0;i<240&&!landed;i++){
  const result=leap.stepFlight(f,1/120,{steer:f.grounded?0:1,grip:!f.grounded});
  launched||=result.jumped;landed||=result.landed;awarded||=result.landingBoostAwarded;
 }
 assert.ok(launched,'Synthetic lip launches');assert.ok(landed,'Synthetic gap lands');
 assert.equal(f.trickFullRotations,1);assert.ok(awarded,'Clean aligned synthetic roll earns landing boost');
 for(const kind of ['wall','screw']){
  const engine=syntheticTrack({[kind]:true}),state=engine.newFlightState();
  for(let i=0;i<80;i++)engine.stepFlight(state,1/120,{steer:0,grip:false});
  if(kind==='wall'){assert.equal(state.magneticEntries,1);assert.equal(state.magneticExits,1);}
  else {assert.equal(state.corkscrewEntries,1);assert.equal(state.corkscrewExits,1);assert.ok(state.corkscrewCeilingSeconds>0);}
 }
});

test('0.29.1 rail damage is opt-in, cooldown-limited, and can exhaust shield',()=>{
 const config={points:4,intervalSeconds:.5},dt=1/120;
 const legacy=syntheticTrack({railContact:true}),l=legacy.newFlightState();
 const clean=syntheticTrack({railShieldDamage:config}),c=clean.newFlightState();
 const hit=syntheticTrack({railContact:true,railShieldDamage:config}),h=hit.newFlightState();
 hit.stepFlight(h,dt,{});assert.equal(h.shield,96);
 for(let i=0;i<59;i++)hit.stepFlight(h,dt,{});assert.equal(h.shield,96);
 hit.stepFlight(h,dt,{});assert.equal(h.shield,92);assert.equal(h.railShieldLost,8);
 for(let i=0;i<120;i++){legacy.stepFlight(l,dt,{});clean.stepFlight(c,dt,{});}
 assert.equal(l.shield,100);assert.equal(c.shield,100);
 h.shield=4;h.railDamageCooldown=0;assert.equal(hit.stepFlight(h,dt,{}).kind,'failed');assert.equal(h.shield,0);assert.equal(h.failed,true);
});

import {createRaceSession,readLegacyRaceBest,updateLegacyRaceBest} from '../../core/race-session.mjs';
import {createTimeTrialAPI} from '../../core/time-trial.mjs';

test('EF04 race session owns real pose, time trial lifecycle and persistent preference',()=>{
 const config={version:'fixture',trackId:'synthetic',trackRevision:'1',raceMeters:300,laps:3,
 sampleIntervalSeconds:.1,maxSamples:3600,maxStorageChars:340000,storageKey:'fixture-pb',ghostMaxDrawCalls:2};
 const api=createTimeTrialAPI(config),data=new Map();
 const store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))};
 const session=createRaceSession({api,sampleIntervalSeconds:.1,storage:()=>store,bankAt:()=>.2,pitchAt:()=>.1});
 const flight={elapsed:0,s:0,worldX:3,worldZ:-2,y:1,heading:.3,steering:1,trickVisualAngle:.4,lapTimes:[12,12,12],falls:0};
 session.selectMode(null);session.start('manta');session.record(flight,true);
 assert.deepEqual(session.trial.active.samples[0],[0,0,3,1,-2,.3,-.66,.1]);
 flight.elapsed=.05;session.record(flight);assert.equal(session.trial.samplesWritten,1);
 for(let i=1;i<=360;i++){flight.elapsed=i/10;flight.s=300*i/360;session.record(flight,i===360);}
 assert.equal(session.finish(true,flight).saved,true);
 const saved=data.get(config.storageKey);assert.ok(saved);
 assert.equal(session.toggleGhost(),false);assert.equal(data.get(api.GHOST_TOGGLE_KEY),'off');
 session.start('manta');assert.equal(session.trial.previousBest.duration,36);
 session.playbackFrame(true,37);assert.equal(session.trial.ghostVisibleFrames,1);assert.equal(session.trial.playbackEnded,true);
 session.selectMode({endS:20});session.start('manta');session.record(flight,true);
 assert.equal(session.trial.samplesWritten,0);assert.equal(session.finish(true,flight),null);
 assert.equal(data.get(config.storageKey),saved);
 session.selectMode(null);session.start('manta');session.start('manta');
 assert.equal(data.get(config.storageKey),saved);
 assert.equal(session.ghostEnabled,false);
 assert.equal(readLegacyRaceBest(store),0);assert.equal(updateLegacyRaceBest(store,true,40),40);
 assert.equal(updateLegacyRaceBest(store,true,45),40);assert.equal(updateLegacyRaceBest(store,false,20),40);
 assert.equal(updateLegacyRaceBest(store,true,35),35);
 assert.equal(updateLegacyRaceBest(null,true,30),30);
});

import {readHistoricalGameMigrationSource} from './ef02-closure-ui-overlay.mjs';
test('EF04 camera and ship presentation preserve original transform formulas and live wiring',()=>{
 const original=readHistoricalGameMigrationSource();
 const start=original.indexOf('function placeShip(time,dt,view=flight,motion=motionState,cinematic=cinematicState){');
 const cut=original.indexOf(' // Low/close chase camera with bounded future curvature preview.',start);
 const end=original.indexOf('\n}\nfunction loop(now){',cut);
 assert.ok(start>=0&&cut>start&&end>cut);
 const hull=original.slice(original.indexOf('\n',start)+1,cut);
 const chase=original.slice(cut,end).replace('uiState.mode==="playing"?dt:0','playing?dt:0');
 const ship=readFileSync(new URL('../../ships/ship-presentation.mjs',import.meta.url),'utf8');
 const camera=readFileSync(new URL('../../flight/chase-camera-controller.mjs',import.meta.url),'utf8');
 const approvedHull=applyApprovedDelta(hull,"   Math.sign(flight.gripDirection)*flight.gripIntensity*.058+\n   signatureFlight.roll+velocityPresence.hullRoll+\n   racingExperience.hullCarve*","   (lateralThrustGrip?0:Math.sign(flight.gripDirection)*flight.gripIntensity*.058)+\n   signatureFlight.roll+velocityPresence.hullRoll+\n   (lateralThrustGrip?0:racingExperience.hullCarve)*");
 const terrainHull=applyApprovedDelta(approvedHull," ship.rotation.x=motion.pitch+velocityState.pitchRadians+pitchAt(view.s)+\n   signatureFlight.pitch+velocityPresence.hullPitch;"," ship.rotation.x=motion.pitch+velocityState.pitchRadians+pitchAt(view.s)+\n   signatureFlight.pitch+velocityPresence.hullPitch;\n // Only the terrain term changes axis. Classic steering, roll, hover and\n // all jump/landing/boost springs retain the original Euler convention.\n if(terrainAxis){\n  const gradePitch=pitchAt(view.s);\n  if(gradePitch!==0){\n   ship.rotation.x=motion.pitch+velocityState.pitchRadians+\n    signatureFlight.pitch+velocityPresence.hullPitch;\n   const noseHeading=view.heading-cinematic.noseYaw;\n   const along=terrainPitchAlongHeading(gradePitch,noseHeading,headingAt(view.s));\n   terrainAxis.set(Math.cos(noseHeading),0,Math.sin(noseHeading));\n   ship.rotateOnWorldAxis(terrainAxis,along);\n  }\n }");
 assert.ok(ship.includes(terrainHull),'Hull, engine and shadow formulas must remain exact except approved GRIP and terrain pitch deltas');
 assert.ok(camera.includes(chase),'Chase, boost and protected track camera formulas must remain exact');
 const live=readFileSync(new URL('../../game-v0210.mjs',import.meta.url),'utf8');
 assert.match(live,/shipPresentation\.frame\(time,view,flight/);
 assert.match(live,/chaseCameraController\.apply\(camera,dt,view,flight/);
 assert.match(live,/chaseCameraController\.spawn\(camera,flight,motionState,cinematicState\)/);
 const probes=readFileSync(new URL('../../qa/race-probes.mjs',import.meta.url),'utf8');
 assert.match(live,/import \{installFlightTuningPanel,installRaceQa\} from "\.\/qa\/race-probes\.mjs";/);
 assert.match(live,/installRaceQa\(\{window,document,location,performance,ctx:\{get flight\(\)\{return flight\}/);
 assert.match(live,/snapRacePose,raceSimulation,chaseCameraController,inShadowTunnel/);
 assert.match(probes,/window\.__skyshiftTrackRepairTeleport=\(s=3180\)=>\{[\s\S]*?if\(isVault\(\)\)\{\s*chaseCameraController\.snap\(ctx\.flight,ctx\.motionState,ctx\.cinematicState,true\);/);
 assert.doesNotMatch(live,/\b(?:CAMERA_INFO|CAMERA_VIEW|CAMERA_BASE_POSITION|CAMERA_TARGET_POSITION|CAMERA_TARGET_LOOK|SHADOW_NORMAL|SHADOW_PLANE_NORMAL)\b/);
});

import {clearRaceInput,installRaceInput} from '../../ui/race-input.mjs';
import {createRaceTelemetry} from '../../core/race-diagnostics.mjs';

test('EF04 keyboard and touch input ownership preserves simultaneous GRIP and steering, cancellation and pause',()=>{
 const element=()=>{
  const handlers=new Map(),classes=new Set(),attrs=new Map();
  return {handlers,classes,attrs,style:{setProperty(){}},classList:{add:(...a)=>a.forEach(x=>classes.add(x)),remove:(...a)=>a.forEach(x=>classes.delete(x))},
   addEventListener:(k,fn)=>handlers.set(k,fn),setAttribute:(k,v)=>attrs.set(k,v),setPointerCapture(){},
   getBoundingClientRect:()=>({left:0,width:118})};
 };
 const UI=Object.fromEntries(['gripCue','grip','hud','knob','jump','controls','stick'].map(k=>[k,element()]));
 const uiState={mode:'playing',inputX:0,keys:new Set()};
 const globalHandlers=new Map(),document=element();
 const pause=()=>{uiState.mode='paused';clearRaceInput(UI,uiState);};
 installRaceInput({UI,uiState,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),
  addEventListener:(k,fn)=>globalHandlers.set(k,fn),document,pause,resume:()=>uiState.mode='playing',
  closeSettings:()=>uiState.mode='menu',enterPlaying:()=>uiState.mode='playing'});
 const e=(pointerId,clientX=59)=>({pointerId,clientX,preventDefault(){}});
 UI.stick.handlers.get('pointerdown')(e(1,118));
 UI.grip.handlers.get('pointerdown')(e(2));
 assert.equal(uiState.inputX,1);assert.equal(uiState.gripHeld,true);
 UI.grip.handlers.get('pointercancel')(e(3));assert.equal(uiState.gripHeld,true);
 UI.grip.handlers.get('lostpointercapture')(e(2));assert.equal(uiState.gripHeld,false);
 assert.equal(uiState.inputX,1);
 UI.stick.handlers.get('pointerup')(e(1));assert.equal(uiState.inputX,0);
 globalHandlers.get('keydown')({code:'KeyD',preventDefault(){}});
 assert.equal(readRaceInput(uiState).steer,.74);
 globalHandlers.get('blur')();assert.equal(uiState.mode,'paused');
 assert.equal(uiState.keys.size,0);assert.equal(uiState.gripPointer,null);
 assert.equal(UI.knob.style.transform,'translateX(0px)');
});
test('EF04 diagnostics preserve telemetry rounding, order, property precedence and reset',()=>{
 const t=createRaceTelemetry(),f={s:5.4,elapsed:1.23456};
 t.record(f,'launch',{pad:'test'});t.record(f,'other',{s:99});
 assert.deepEqual(t.events,[{type:'launch',s:5,t:1.235,pad:'test'},{type:'other',s:99,t:1.235}]);
 t.reset();assert.deepEqual(t.events,[]);
});
test('EF04 HUD, input and exported run report retain original computation bodies',()=>{
 const old=readHistoricalGameMigrationSource();
 const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
 const slice=(a,b)=>{const start=old.indexOf(a);const end=old.indexOf(b,start+1);assert.ok(start>=0&&end>start);return old.slice(start+a.length,end);};
 const input=read('ui/race-input.mjs'),hud=read('ui/race-hud.mjs'),audit=read('core/race-diagnostics.mjs'),live=read('game-v0210.mjs');
 assert.ok(input.includes(slice('function clearInput(){\n','\n}\nfunction resetFlight(){')));
 // EF06 replaces only listener registration; keep original handler bodies exact.
 const originalInput=slice(' UI.export.addEventListener("click",exportAudit);\n','\n}\ntry{\n // Wire the buttons');
 const ownedInput=originalInput.replace(/(UI\.(?:jump|grip|stick)|document)\.addEventListener\(/g,'listen($1,');
 assert.equal([...originalInput.matchAll(/(UI\.(?:jump|grip|stick)|document)\.addEventListener\(/g)].length,14);
 assert.ok(input.includes(ownedInput));
 let expectedHud=slice('function refreshHud(){\n','\n}\nfunction maybeShowCue(){');
 expectedHud=applyApprovedDelta(expectedHud,' domWrites.text(UI.speed,(flight.currentSpeed/22).toFixed(2)+"×");',
  ' domWrites.text(UI.speed,cleanRaceHud?Math.round(flight.currentSpeed*3.6)+" km/h":(flight.currentSpeed/22).toFixed(2)+"×");');
 expectedHud=applyApprovedDelta(expectedHud,' const curve=curvatureAt(flight.s),section=sectorAt(flight.s);',` // Keep shield and contact feedback, but skip all instructional text work.
 if(cleanRaceHud){
  UI.hud.classList.toggle("hud-rail-contact",railFeedback.pulse>.025);
  domWrites.property(UI.hud,"--rail-contact",String(Math.min(.92,railFeedback.pulse*.92).toFixed(3)));
  return;
 }
 const curve=curvatureAt(flight.s),section=sectorAt(flight.s);`);
 // 0.30.7 display-only zero speed while simulation is frozen.
 expectedHud=applyApprovedDelta(expectedHud," domWrites.text(UI.speed,cleanRaceHud?Math.round(flight.currentSpeed*3.6)+\" km/h\":(flight.currentSpeed/22).toFixed(2)+\"×\");"," const displayedSpeed=stationaryCountdown&&uiState.mode===\"countdown\"?0:flight.currentSpeed;\n domWrites.text(UI.speed,cleanRaceHud?Math.round(displayedSpeed*3.6)+\" km/h\":(displayedSpeed/22).toFixed(2)+\"×\");");
 assert.ok(hud.includes(expectedHud),'Unapproved change to original HUD calculations');
 const expectedCue=applyApprovedDelta(slice('function maybeShowCue(){\n','\n}\nfunction integrate(dt){'),
  ' if(uiState.mode!=="playing")return;',' if(cleanRaceHud||uiState.mode!=="playing")return;');
 assert.ok(hud.includes(expectedCue),'Unapproved change to original cue logic');
 assert.match(hud,/cleanRaceHud=false/);
 assert.match(live,/cleanRaceHud:VAULT_JUMP_POLISH_ACTIVE/);
 let prior=slice('   run:{','\n   },events:telemetry').replaceAll('frameClock.','raceSimulation.clock.');
 prior=applyApprovedDelta(prior,"     railContactDiagnostics:flight.railContactDiagnostics.slice(),","     railContactDiagnostics:flight.railContactDiagnostics.map(row=>({...row})),\n     railDiagnosticsDiscarded:flight.railDiagnosticsDiscarded??0,\n     railRecoveryDefinition:\"99% of contemporaneous rail-free speed, including GRIP and boost\",");
 prior=applyApprovedDelta(prior,"     railRecoveryDefinition:\"99% of contemporaneous rail-free speed, including GRIP and boost\",","     railRecoveryDefinition:\"99% of contemporaneous rail-free speed, including GRIP and boost\",\n     ...(flight.jumpEdgeDiagnostics?{jumpEdgeDiagnostics:flight.jumpEdgeDiagnostics.map(row=>({...row}))}:{}),");
 assert.ok(audit.includes(prior),'Original run report fields and calculations');
 assert.match(live,/installRaceInput\(\{UI,uiState/);
 assert.match(live,/raceHud\.refreshHud\(flight,zoneWave/);
 assert.match(live,/run:createRunAudit\(\{/);
});

import {createTrackSampler} from '../../tracks/shared/track-sampler.mjs';
import {createCameraFraming,CINEMATIC_DEFAULTS,createCinematicState} from '../../flight/cinematic-camera.mjs';

test('EF04 generic curved, elevated and banked loop samples independently of any authored playable course',()=>{
 const lapLength=80,lapPosition=s=>((s%lapLength)+lapLength)%lapLength;
 const sections=Array.from({length:4},(_,i)=>({id:'arc'+i,type:'turn',start:i*20,end:(i+1)*20,entry:2,hold:16,exit:2,curvature:Math.PI/36}));
 const elevationAt=s=>2*(1-Math.cos(lapPosition(s)*Math.PI/40));
 const gradeAt=s=>Math.PI/20*Math.sin(lapPosition(s)*Math.PI/40);
 const groundNormalAt=(s,heading)=>{
  const g=gradeAt(s),n=Math.hypot(1,g);
  return {x:-g*Math.sin(heading)/n,y:1/n,z:g*Math.cos(heading)/n};
 };
 const magneticBankAt=s=>.4*Math.sin(lapPosition(s)*Math.PI/40);
 const corkscrewBankAt=s=>lapPosition(s)>=40&&lapPosition(s)<60?-2*Math.PI*(lapPosition(s)-40)/20:0;
 const track=createTrackSampler({lapLength,sections,lapPosition,elevationAt,groundNormalAt,magneticBankAt,corkscrewBankAt});
 const near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b);
 const p=track.poseAt(0),q=track.poseAt(80);
 near(p.x,q.x);near(p.z,q.z);near(p.y,q.y);near(q.heading-p.heading,2*Math.PI);
 assert.ok(track.LOOP_CLOSURE_ERROR_METERS<.01);
 assert.ok(track.curvatureAt(10)>0);assert.ok(track.heightAt(40)>3.9);
 for(const s of [0,5,10,20,42,50,58,79.9,90,130]){
  const n=track.surfaceNormalAt(s),center=track.positionAt(s),right=track.positionAt(s,2),up=track.positionAt(s,0,1.05);
  near(Math.hypot(n.x,n.y,n.z),1);
  near(Math.hypot(right.x-center.x,right.y-center.y,right.z-center.z),2);
  near((right.x-center.x)*n.x+(right.y-center.y)*n.y+(right.z-center.z)*n.z,0);
  near(up.x-center.x,n.x*1.05);near(up.y-center.y,n.y*1.05);near(up.z-center.z,n.z*1.05);
  near(track.surfaceHeightAt(s,2),right.y);
 }
 const camera=createCameraFraming({heightAt:track.heightAt,bankAt:track.bankAt,CORKSCREW:{start:40,end:60},lapLength});
 near(camera.cameraBankAt(20),track.bankAt(20)*.46);
 near(camera.cameraBankAt(50),track.bankAt(50));near(camera.cameraBankAt(130),track.bankAt(130));
 const point=track.positionAt(130,0,1.05);
 const view={s:130,worldX:point.x,worldZ:point.z,y:point.y,heading:track.headingAt(130),steering:.3};
 const copy=structuredClone(view),motion={cameraHeading:view.heading,hover:0},state=createCinematicState();
 const pose=camera.chasePose(view,motion,state,CINEMATIC_DEFAULTS);
 assert.ok(Object.values(pose).every(Number.isFinite));assert.deepEqual(view,copy);
 assert.ok(pose.y<view.y,'Inverted camera follows the actual road frame');
 const second=camera.chasePose({...view,s:50},motion,state,CINEMATIC_DEFAULTS);
 assert.deepEqual(second,pose,'Feature detection repeats at the injected lap length');
});
test('EF04 live track uses shared geometry without changing original sampler formulae',()=>{
 const original=readHistoricalTrialMigrationSource();
 const actual=readFileSync(new URL('../../tracks/shared/track-sampler.mjs',import.meta.url),'utf8');
 const unexport=s=>s.replace(/^export (function|const) /gm,'$1 ');
 for(const [a,b] of [['export function easedCurvature(u){','// Precision GRIP APEX:'],['const positionCount=Math.round(CIRCUIT.lapLength/STEP);','// 0.8.3 FAST LOCAL PROJECTION.']]){
  const start=original.indexOf(a),end=original.indexOf(b,start);
  assert.ok(start>=0&&end>start);assert.ok(actual.includes(unexport(original.slice(start,end))));
 }
 assert.doesNotMatch(actual,/\b(?:isVault|isAurora|ACTIVE_TRACK_0160|globalThis|document)\b/);
 const adapter=readFileSync(new URL('../../tracks/trials/trial-v0165.mjs',import.meta.url),'utf8');
 assert.match(adapter,/createTrackSampler\(\{\s*lapLength:CIRCUIT\.lapLength/);
 assert.match(adapter,/rules:TRIAL,circuit:CIRCUIT,jump:SKYLINE_LEAP/);
});

import {createRaceLifecycle} from '../../core/race-lifecycle.mjs';
import {installRaceQa} from '../../qa/race-probes.mjs';
import {inventory} from './dependency-inventory-v2.mjs';
import {existsSync} from 'node:fs';
test('EF04 race lifecycle preserves pause, resume and safe abandonment',()=>{
 const node=()=>({classList:{add(){},remove(){},toggle(){}},textContent:''});
 const UI=new Proxy({}, {get:()=>node()}),uiState={mode:'menu'},calls=[],world={visible:false},clock={last:0,accum:9};
 let challenge=null;
 const ctx={sceneReady:true,world,get currentChallenge(){return challenge},setChallenge(c){challenge=c;calls.push('challenge')},app:node,hideGhost(){calls.push('hide')}};
 const life=createRaceLifecycle({UI,uiState,ctx,raceSession:{selectMode:c=>calls.push(c?'challenge-mode':'trial-mode'),ghostEnabled:true},timeTrialState:{mode:'time-trial'},resetFlight:()=>calls.push('reset'),refreshHud:()=>calls.push('hud'),hudBudget:{shouldUpdate(){}},clearInput:()=>calls.push('clear'),refreshTrialMenu:()=>calls.push('menu'),worldClock:clock,event:k=>calls.push(k),now:()=>99,clearTimeout(){}});
 life.returnToMainMenu();assert.deepEqual(calls,[]);
 life.enterPlaying();assert.equal(uiState.mode,'playing');assert.equal(world.visible,true);assert.deepEqual(calls.slice(0,4),['challenge','trial-mode','reset','time_trial_start']);
 life.pause();assert.equal(uiState.mode,'paused');assert.ok(calls.includes('clear'));
 life.resume();assert.equal(uiState.mode,'playing');assert.deepEqual(clock,{last:99,accum:0});
 life.pause();life.returnToMainMenu();assert.equal(uiState.mode,'menu');assert.equal(challenge,null);
});
test('EF04 smoke mutation hooks remain opt-in and read-only compatibility probes remain available',()=>{
 const window={},ctx={};
 installRaceQa({window,location:{search:''},ctx});
 for(const k of ['__skyshiftWaveSmoke','__skyshiftTunnelSmoke','__skyshiftWakeSmoke','__skyshiftFlapSet','__skyshiftSparkSmoke','__skyshiftTrackRepairTeleport','__skyshiftFleetSmokeUnlock','__skyshiftChallengeSmokeFinish','__skyshiftRiskPhysicsSmoke'])assert.equal(window[k],undefined,k);
 for(const k of ['__skyshiftFleetProbe','__skyshiftScreenBeamProbe','__skyshiftHandlingParityProbe','__skyshiftPerfProbe'])assert.equal(typeof window[k],'function',k);
});
test('EF04 root owner entries reconciled with current graph and surviving known consumers',()=>{
 const ledger=JSON.parse(readFileSync(new URL('../../docs/architecture/ef04-owner-reconciliation.json',import.meta.url),'utf8'));
 const prior=JSON.parse(readFileSync(new URL('../../docs/architecture/ef02-final-owner-ledger.json',import.meta.url),'utf8'));
 assert.deepEqual(ledger.entries.map(e=>e.path),prior.entries.filter(e=>e.ownerStage==='EF04').map(e=>e.currentPath));
 const graph=new Set(inventory().literalBrowserGraph.paths);
 const rows=ledger.entries.map(e=>{
  const path=currentOwnerPath(e.path);
  if(path!==e.path){
   assert.ok(!existsSync(new URL('../../../'+e.path,import.meta.url)),e.path+' stale relocated owner');
   assert.ok(!graph.has(e.path.slice('skyshift/'.length)),e.path+' stale graph owner');
  }
  return {path,previousPath:e.path,live:graph.has(path.slice('skyshift/'.length)),exists:existsSync(new URL('../../../'+path,import.meta.url)),survivingKnownConsumers:e.knownConsumers.map(currentOwnerPath).filter(p=>existsSync(new URL('../../../'+p,import.meta.url)))};
 });
 const retired=ledger.entries.filter(e=>e.disposition.startsWith('retired:'));
 const laterCohort=JSON.parse(readFileSync(new URL('../../docs/architecture/ef08-obsolete-cohort.json',import.meta.url),'utf8'));
 const laterRetired=new Set([...laterCohort.roots,...(laterCohort.sourceFiles||[])].map(e=>e.path));
 assert.deepEqual(retired.map(e=>e.path),retirementEF04.files.map(e=>e.path));
 for(const r of rows){
  const removed=retired.some(e=>e.path===r.previousPath)||laterRetired.has(r.previousPath)||laterRetired.has(r.path);
  assert.equal(r.exists,!removed,r.path+' unexpected retirement or restored obsolete source');
  if(removed)assert.equal(r.live,false,r.path+' retired path is live');
 }
 for(const r of rows)assert.equal(r.live,ledger.entries.find(e=>e.path===r.previousPath).verifiedLiveLiteral,r.path+' graph role changed');
 for(const p of ['core/race-lifecycle.mjs','qa/race-probes.mjs','tracks/shared/track-sampler.mjs','flight/flight-physics.mjs'])assert.ok(graph.has(p),p);
 console.log('SKYSHIFT_EF04_OWNER_RECONCILIATION '+JSON.stringify(rows));
});

import {createPowerCarveAPI} from '../../flight/power-carve.mjs';
test('EF04 current Power Carve replaces old racecraft behavior on an independent route with injected rhythm and lap count',()=>{
 const config={version:'synthetic',lapLength:80,laps:5,releaseSeconds:1.65,
  precisionWindows:[{id:'a',name:'A',start:10,end:20,minGripSeconds:.18},{id:'b',name:'B',start:35,end:45,minGripSeconds:.22}],
  rhythmAt:s=>s>=10&&s<20?'APEX':s>=35&&s<45?'LINK':'FLOW',
  maxFovAdditionDegrees:3.25,maxCameraLeanRadians:.038,maxCameraShiftMeters:.62,maxCameraPullbackMeters:.45,maxHullCarveRadians:.099,extraDrawCalls:0};
 const api=createPowerCarveAPI(config,()=>{throw Error('Generic route must not consult historical track selector');});
 assert.equal(api.raceRhythmAt(92),'APEX');assert.equal(api.raceRhythmAt(-40),'LINK');
 assert.equal(api.raceWindowAt(90),0);assert.equal(api.raceWindowAt(100),-1);
 const dt=1/120,st=api.createRacingExperience();
 const flight={s:0,grounded:true,gripIntensity:.95,steering:.8,yawRate:.7,railContacts:0,elapsed:0};
 const drive=(state,lap,window,variant={})=>{
  const f={...flight,...variant};const start=(lap-1)*80+window.start;
  for(let i=0;i<80;i++){
   f.s=start+.1+(window.end-window.start-.2)*i/80;f.elapsed+=dt;
   const copy={...f};api.observeRacingStep(state,f,dt);assert.deepEqual(f,copy);
  }
  f.s=(lap-1)*80+window.end+.01;
  return api.observeRacingStep(state,f,dt);
 };
 assert.equal(drive(st,1,config.precisionWindows[0]).chain,1);
 assert.equal(drive(st,1,config.precisionWindows[1]).chain,2);
 assert.equal(drive(st,1,config.precisionWindows[0]),null);
 assert.equal(drive(st,4,config.precisionWindows[0]).lap,4);
 assert.equal(drive(st,5,config.precisionWindows[0]).lap,5);
 assert.equal(st.cleanCarves,4);assert.equal(st.maxFlowChain,2);
 for(const variant of [{gripIntensity:0},{yawRate:0},{steering:0}]){
  const bad=api.createRacingExperience();assert.equal(drive(bad,1,config.precisionWindows[0],variant),null);
  assert.equal(bad.cleanCarves,0);assert.equal(bad.missedCarves,1);
 }
 const frame={s:12,steering:.93,yawRate:.78,gripIntensity:1,speed:95,grounded:true,playing:true};
 const a=api.createRacingExperience(),b=api.createRacingExperience(),idle=api.createRacingExperience();
 for(let i=0;i<120;i++)api.stepRacingExperience(a,dt,frame);
 for(let i=0;i<60;i++)api.stepRacingExperience(b,1/60,frame);
 for(let i=0;i<120;i++)api.stepRacingExperience(idle,dt,{...frame,gripIntensity:0});
 assert.ok(a.gripEnergy>.64&&Math.abs(a.hullCarve)>.04&&a.fovAddition>1.75);
 assert.equal(idle.gripEnergy,0);assert.equal(idle.hullCarve,0);
 for(const k of ['fovAddition','cameraLean','cameraShiftMeters','cameraPullbackMeters','hullCarve','engineLift'])assert.ok(Math.abs(a[k]-b[k])<1e-4,k);
 const pause=structuredClone(a);api.stepRacingExperience(a,dt,{...frame,playing:false});assert.deepEqual(a,pause);
 for(const protectedView of [{grounded:false},{wall:true},{corkscrew:true}]){
  const p=api.createRacingExperience();
  for(let i=0;i<120;i++)api.stepRacingExperience(p,dt,frame);
  for(let i=0;i<180;i++)api.stepRacingExperience(p,dt,{...frame,...protectedView});
  assert.ok(Math.abs(p.hullCarve)<1e-5&&Math.abs(p.cameraLean)<1e-5&&p.fovAddition<.003);
  assert.equal(api.racingExperienceAudit(p).physicalFlightUnchanged,true);
 }
 api.resetRacingExperience(st);assert.equal(st.completedWindowKeys.size,0);assert.equal(st.cleanCarves,0);
});

import {retirementEF04,readHistorical} from './legacy-retirement-l1a.mjs';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {resolve,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {expectedRootFiles,currentOwnerPath} from './root-count-contract.mjs';
import {readdirSync} from 'node:fs';
test('EF04 retired racecraft source is recoverable, absent and has no executable consumers',()=>{
 const repo=fileURLToPath(new URL('../../../',import.meta.url));
 const graph=inventory().literalBrowserGraph.paths;
 assert.equal(readdirSync(resolve(repo,'skyshift'),{withFileTypes:true}).filter(e=>e.isFile()).length,expectedRootFiles);
 for(const f of retirementEF04.files){
  assert.ok(!existsSync(resolve(repo,f.path)),f.path);
  assert.ok(!graph.includes(f.path.slice('skyshift/'.length)),f.path);
  const source=readHistorical(resolve(repo,f.path));
  const b=Buffer.from(source);assert.equal(b.length,f.bytes);
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),f.sha);
  const checked=spawnSync(process.execPath,['--check','--input-type=module'],{input:source,encoding:'utf8'});assert.equal(checked.status,0,checked.stderr);
  const migrated=readFileSync(resolve(repo,f.originalReader),'utf8');
  assert.match(migrated,/from "\.\.\/\.\.\/core\/racing-experience-v0121\.mjs"/);
  assert.match(migrated,/createSectorLandmarkData\(positionAt,widthAt\)/);
  assert.match(migrated,/assert\.equal\(data\.minLateralClearance,3\.9\)/);
  for(const p of execFileSync('git',['ls-files','-z'],{cwd:repo,encoding:'utf8',maxBuffer:16*1024*1024}).split('\0').filter(Boolean)){
   if(!/\.(?:mjs|js|cjs|ts|html|css|json|ya?ml|sh|py|txt|gltf)$/.test(p)||p.startsWith('skyshift/tests/architecture/')||p.startsWith('skyshift/docs/architecture/')||/migration-manifest|baseline|consumer-inventory|consumer-queue/.test(p))continue;
   assert.ok(!readFileSync(resolve(repo,p),'utf8').includes(basename(f.path)),p+' stale retired source reference');
  }
 }
});

test('EF07 static render frame is byte-exact to original curved/graded/banked/corkscrew positions, bounded and disabled after build',()=>{
 const lapLength=80,lapPosition=s=>((s%lapLength)+lapLength)%lapLength;
 const sections=Array.from({length:4},(_,i)=>({id:'arc'+i,type:'turn',start:i*20,end:(i+1)*20,entry:2,hold:16,exit:2,curvature:Math.PI/36}));
 let normals=0,banks=0;
 const track=createTrackSampler({lapLength,sections,lapPosition,
  elevationAt:s=>2*(1-Math.cos(lapPosition(s)*Math.PI/40)),
  groundNormalAt:(s,heading)=>{normals++;const g=Math.PI/20*Math.sin(lapPosition(s)*Math.PI/40),n=Math.hypot(1,g);return {x:-g*Math.sin(heading)/n,y:1/n,z:g*Math.cos(heading)/n};},
  magneticBankAt:s=>{banks++;return .4*Math.sin(lapPosition(s)*Math.PI/40);},
  corkscrewBankAt:s=>lapPosition(s)>=40&&lapPosition(s)<60?-2*Math.PI*(lapPosition(s)-40)/20:0
 });
 const points=[0,-0,5,10,20,42,50,58,79.9,80,90,130,-.25];
 const queries=points.flatMap(s=>[-26,-11,0,1,11,26].flatMap(x=>[-1.018,0,1,12,26.8].map(y=>[s,x,y])));
 const expected=queries.map(args=>track.positionAt(...args));
 const oldNormals=normals,oldBanks=banks;normals=banks=0;
 const sample=track.createStaticPositionSampler();
 assert.deepEqual(queries.map(args=>sample(...args)),expected);
 assert.equal(normals,points.length);assert.equal(banks,points.length);
 assert.ok(oldNormals>normals*10&&oldBanks>banks*10);
 assert.deepEqual(sample.stats(),{calls:queries.length,frames:points.length,hits:queries.length-points.length,resident:1,active:true});
 sample.finish();assert.equal(sample.stats().resident,0);assert.equal(sample.stats().active,false);
 assert.deepEqual(sample(58,11,12),track.positionAt(58,11,12));
 assert.equal(sample.stats().calls,queries.length);
});

import {createRaceCountdown} from '../../core/race-countdown.mjs';
test('0.29.8.1 countdown holds the authoritative race gate, never skips digits and pauses in hidden tabs',()=>{
 const c=createRaceCountdown();c.start();assert.equal(c.label,'3');
 for(let i=0;i<60;i++)c.advance(1/60,false);assert.equal(c.label,'3');
 c.advance(20,true);assert.equal(c.label,'2','slow frame advances exactly one digit');
 c.advance(2,true);assert.equal(c.label,'1','low FPS still makes real-time progress');
 c.advance(1,true);
 assert.deepEqual(c.history(),['3','2','1','GO!']);assert.equal(c.label,'GO!');
 for(let i=0;i<60;i++)c.advance(1/60,true);assert.equal(c.label,'');
 c.start();assert.deepEqual(c.history(),['3']);c.cancel();assert.equal(c.label,'');
});
test('0.29.8.1 countdown defers launch event and resets the clock exactly once on GO',()=>{
 const node=()=>({classList:{add(){},remove(){},toggle(){}},textContent:''});
 const UI=new Proxy({}, {get:()=>node()}),uiState={mode:'menu'},calls=[],clock={last:0,accum:9};
 const ctx={sceneReady:true,world:{visible:false},currentChallenge:null,setChallenge(){},app:node,hideGhost(){}};
 const life=createRaceLifecycle({UI,uiState,ctx,raceSession:{selectMode(){},ghostEnabled:true},timeTrialState:{mode:'time-trial'},resetFlight:()=>calls.push('reset'),refreshHud(){},hudBudget:{shouldUpdate(){}},clearInput:()=>calls.push('clear'),refreshTrialMenu(){},worldClock:clock,event:k=>calls.push(k),now:()=>99,clearTimeout(){}});
 life.enterPlaying(null,{countdown:true});assert.equal(uiState.mode,'countdown');assert.deepEqual(calls,['reset']);
 assert.equal(life.finishCountdown(),true);assert.equal(uiState.mode,'playing');assert.deepEqual(clock,{last:99,accum:0});
 assert.deepEqual(calls,['reset','clear','time_trial_start']);assert.equal(life.finishCountdown(),false);
});

test('0.29.8.1 countdown uses visible wall time at 1 FPS and normal frame rates',()=>{
 for(const fps of [1,2,10,30,60,120]){
  const c=createRaceCountdown();c.start();
  for(let i=0;i<fps*3;i++)c.advance(1/fps,true);
  assert.equal(c.label,'GO!',String(fps));assert.deepEqual(c.history(),['3','2','1','GO!']);
 }
 const source=readFileSync(new URL('../../game-v0210.mjs',import.meta.url),'utf8');
 assert.match(source,/if\(countdownFrameReady\)\{\s*tickRaceCountdown\(rawDt\);\s*if\(uiState.mode==="countdown"\)return;/);
 assert.match(source,/if\(uiState.mode==="countdown"&&!countdownFrameReady\)\{\s*countdownFrameReady=true;/);
});

import {createRaceHaptics,readHapticMode,saveHapticMode,HAPTIC_PATTERNS} from '../../core/race-haptics.mjs';
test('haptics maps authoritative physics results to distinct prioritized patterns, with bounded wall pulses',()=>{
 let time=0;const calls=[];const h=createRaceHaptics({mode:'standard',now:()=>time,vibrate:p=>{calls.push(p);return true;}});
 h.observe({railContactStarted:true,railContact:true});
 assert.deepEqual(calls,[HAPTIC_PATTERNS.wall]);
 for(let i=0;i<48;i++){time+=1000/120;h.observe({railContact:true});}
 assert.equal(calls.length,1);
 time=451;h.observe({railContact:true});assert.deepEqual(calls.at(-1),HAPTIC_PATTERNS.wall);
 time=460;h.observe({boostActivated:'main'});assert.deepEqual(calls.at(-1),HAPTIC_PATTERNS.pad);
 time=470;h.observe({railContact:true});assert.equal(calls.length,3);
 time=500;h.observe({landed:true,landingBoostAwarded:true});assert.deepEqual(calls.at(-1),HAPTIC_PATTERNS.trick);
 time=510;h.observe({crashed:true,landed:true,landingBoostAwarded:true,boostActivated:'main'});assert.deepEqual(calls.at(-1),HAPTIC_PATTERNS.fall);
 time=520;h.observe({boostActivated:'main'});assert.equal(calls.length,5,'fall has priority');
 time=1000;h.observe({landed:true});assert.deepEqual(calls.at(-1),HAPTIC_PATTERNS.landing);
 h.stop();assert.equal(calls.at(-1),0);
 const count=calls.length;h.observe({crashed:true},false);assert.equal(calls.length,count);
 h.setMode('off');h.observe({crashed:true});assert.equal(calls.length,count);
 assert.equal(h.stats().accepted.fall,1);
});
test('haptics settings persist, patterns scale duration not hardware amplitude, unsupported or blocked vibration is safe',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 assert.equal(readHapticMode(storage),'standard');assert.equal(saveHapticMode(storage,'subtle'),'subtle');assert.equal(readHapticMode(storage),'subtle');
 assert.equal(saveHapticMode(storage,'invalid'),'standard');
 for(const [mode,factor] of [['subtle',.6],['intense',1.4]]){
  const calls=[];const h=createRaceHaptics({mode,now:()=>0,vibrate:p=>{calls.push(p);return true;}});
  h.observe({crashed:true});assert.deepEqual(calls[0],HAPTIC_PATTERNS.fall.map((v,i)=>i%2?v:Math.round(v*factor)));
 }
 const unsupported=createRaceHaptics({now:()=>0});assert.equal(unsupported.supported,false);assert.equal(unsupported.observe({crashed:true}),false);
 const blocked=createRaceHaptics({now:()=>0,vibrate:()=>{throw Error('blocked');}});assert.equal(blocked.observe({crashed:true}),false);blocked.stop();
 const source=readFileSync(new URL('../../game-v0210.mjs',import.meta.url),'utf8');
 assert.match(source,/const result=stepFlight\(flight,dt,input\);\s*haptics\?\.observe\(result,!document.hidden\)/);
});

import {IMPACT_HAPTIC_PATTERNS} from '../../core/race-haptics.mjs';
import {boxPlaneMinimum,plumePlaneMinimum,createGroundClearance} from '../../ships/ground-clearance.mjs';
test('0.29.8.2 impact-only haptics are quiet for rewards, death overrides terminal fall exactly once',()=>{
 let t=0;const calls=[];const h=createRaceHaptics({refined:true,now:()=>t,vibrate:p=>{calls.push(p);return true;}});
 for(const r of [{boostActivated:'main'},{landed:true},{landed:true,landingBoostAwarded:true}])assert.equal(h.observe(r),false);
 assert.deepEqual(calls,[]);
 h.observe({railContactStarted:true,railContact:true});assert.deepEqual(calls,[IMPACT_HAPTIC_PATTERNS.wall]);
 t=100;h.observe({crashed:true});assert.deepEqual(calls.at(-1),IMPACT_HAPTIC_PATTERNS.fall);
 t=110;h.observe({kind:'failed',crashed:true,railContact:true});assert.deepEqual(calls.at(-1),IMPACT_HAPTIC_PATTERNS.death);
 t=1500;h.observe({kind:'failed'});h.observe({railContact:true});assert.equal(calls.length,3);
 assert.deepEqual(h.stats().accepted,{wall:1,fall:1,death:1});
 h.reset();h.observe({kind:'failed',railContact:true});assert.deepEqual(calls.at(-1),IMPACT_HAPTIC_PATTERNS.death);
});
test('0.29.8.2 plane support includes the actual transformed hull box and shader-expanded exhaust',()=>{
 const road={x:0,y:0,z:0},n={x:0,y:1,z:0};
 const box={min:{x:-2.9,y:-.082,z:-2.1},max:{x:2.9,y:.3,z:2.62}};
 for(const a of [-.60,0,.60]){
  const c=Math.cos(a),q=Math.sin(a),matrix=[c,q,0,0,-q,c,0,0,0,0,1,0,0,1.05,0,1];
  const expected=Math.min(...[-2.9,2.9].flatMap(x=>[-.082,.3].map(y=>x*q+y*c+1.05)));
  assert.ok(Math.abs(boxPlaneMinimum(box,matrix,road,n)-expected)<1e-10);
  const plume=plumePlaneMinimum(matrix,road,n,{length:8,width:.5,bias:.03});assert.ok(Number.isFinite(plume));
 }
 const pitch=-.16,c=Math.cos(pitch),q=Math.sin(pitch),matrix=[1,0,0,0,0,c,q,0,0,-q,c,0,0,1.05,0,1];
 assert.ok(plumePlaneMinimum(matrix,road,n,{length:12,width:.5,bias:0})>plumePlaneMinimum(matrix,road,n,{length:2,width:.5,bias:0})-1e-8);
});
test('0.29.8.2 lift is visual only, immediate safe rise and smooth release, no airborne correction',()=>{
 const p={x:0,y:1,z:0},n={x:0,y:1,z:0};
 const root={position:p,visible:true,children:[],updateMatrixWorld(){for(const mesh of this.children){mesh.matrixWorld.elements[12]=p.x;mesh.matrixWorld.elements[13]=p.y;mesh.matrixWorld.elements[14]=p.z;}},traverse(fn){fn(this);for(const mesh of this.children)fn(mesh);}};
 const mesh={isMesh:true,visible:true,parent:root,geometry:{boundingBox:{min:{x:-1,y:-1.6,z:-1},max:{x:1,y:1,z:1}}},matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,1,0,1]}};root.children.push(mesh);
 const guard=createGroundClearance({onRoad:()=>true,positionAt:()=>({x:0,y:0,z:0}),surfaceNormalAt:()=>n});guard.bind(root);
 const flight=Object.freeze({s:10,lateral:0,grounded:true,y:1});
 const first=guard.apply(root,flight,1/60,true);assert.ok(Math.abs(first.liftMeters-.72)<1e-9);assert.ok(first.afterMeters>=.119999);
 p.y=3;const recovery=guard.apply(root,flight,1/60,true);assert.ok(recovery.liftMeters>0&&recovery.liftMeters<first.liftMeters);
 p.y=1;assert.equal(guard.apply(root,{...flight,grounded:false},1/60,true).liftMeters,0);assert.equal(p.y,1);assert.equal(flight.y,1);
});

import {chooseSafeRoll,inverseRollNormal,GRIP_HULL_MARGIN,createAdaptiveGripBanking,installPlumeDeckGuard} from '../../ships/adaptive-grip-banking.mjs';
test('0.30.1 minimal visual bank correction uses local plane, not a global angle or a lift',()=>{
 const box={min:{x:-2.9,y:-.082,z:-2.1},max:{x:2.9,y:.3,z:2.62}};
 for(const roadBank of [-28,0,28])for(const direction of [-1,1]){
  const bank=roadBank*Math.PI/180,n={x:-Math.sin(bank),y:Math.cos(bank),z:0},axis={x:0,y:0,z:1},pivot={x:n.x*.96,y:n.y*.96,z:0};
  const angle=bank+direction*.60,c=Math.cos(angle),q=Math.sin(angle);
  const m=[c,q,0,0,-q,c,0,0,0,0,1,0,pivot.x,pivot.y,pivot.z,1];
  const clearance=d=>.96+boxPlaneMinimum(box,m,pivot,inverseRollNormal(n,axis,d));
  const result=chooseSafeRoll(clearance,-direction*.60,0,1/60);
  assert.ok(result.before<0);assert.ok(result.after>=GRIP_HULL_MARGIN-1e-8);
  assert.ok(Math.abs(result.delta)<.60&&Math.sign(result.delta)===-direction);
  assert.ok(clearance(result.delta+direction*.001)<GRIP_HULL_MARGIN);
  const safe=chooseSafeRoll(()=>1,-direction*.60,0,1/60);assert.equal(safe.delta,0);
 }
 const recovery=chooseSafeRoll(()=>1,-.60,-.3,1/60);
 assert.ok(recovery.delta<0&&recovery.delta>-.3);
 const reversed=chooseSafeRoll(()=>1,.60,-.3,1/60);assert.equal(reversed.delta,0);
 const impossible=chooseSafeRoll(d=>-.2+Math.abs(d)*.1,.60);assert.equal(impossible.unresolved,true);
});
test('0.30.1 real presentation owner preserves root position, pitch, yaw, and airborne roll',()=>{
 const p={x:0,y:.96,z:0},rot={x:0,y:0,z:.60},matrix={elements:[]};
 const root={position:p,rotation:rot,matrixWorld:matrix,visible:true,children:[],
  updateMatrixWorld(){const c=Math.cos(rot.z),q=Math.sin(rot.z);matrix.elements=[c,q,0,0,-q,c,0,0,0,0,1,0,p.x,p.y,p.z,1];},
  traverse(fn){fn(this);this.children.forEach(fn);}};
 const mesh={isMesh:true,visible:true,parent:root,name:'solid hull',geometry:{boundingBox:{min:{x:-2.9,y:-.082,z:-2},max:{x:2.9,y:.3,z:2.5}}},matrixWorld:matrix};root.children.push(mesh);
 const guard=createAdaptiveGripBanking({onRoad:()=>true,positionAt:()=>({x:0,y:0,z:0}),surfaceNormalAt:()=>({x:0,y:1,z:0})});
 guard.bind(root);
 const flight=Object.freeze({s:10,lateral:0,grounded:true,y:.96});
 const result=guard.apply(root,flight,1/60,true);
 assert.ok(result.afterMeters>=.044999&&!result.unresolved);assert.ok(rot.z>0&&rot.z<.60);
 assert.deepEqual(p,{x:0,y:.96,z:0});assert.equal(rot.x,0);assert.equal(rot.y,0);
 rot.z=2.4;const air=guard.apply(root,{...flight,grounded:false},1/60,true);
 assert.equal(air.active,false);assert.equal(rot.z,2.4);assert.equal(flight.y,.96);
 guard.reset();rot.z=0;assert.equal(guard.apply(root,flight,1/60,true).bankCorrectionRadians,0);
});
test('0.30.1 exhaust guard extends the existing shader once, independent of solid hull',()=>{
 class V{constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}}
 const material={uniforms:{uLength:{value:12},uWidth:{value:.5},uBias:{value:0}},vertexShader:'void main(){ vec3 p=vec3(0.);\n  gl_Position=projectionMatrix*vec4(p,1.);\n}'};
 const u=installPlumeDeckGuard(material,V),shader=material.vertexShader;
 assert.equal(u.uGripDeckActive.value,0);assert.equal(u.uLength.value,12);
 assert.match(shader,/p\+=deckN\*max\(0\.,\.025-dot\(p-deckP,deckN\)\)/);
 assert.equal(installPlumeDeckGuard(material,V),u);assert.equal(material.vertexShader,shader);
});

test('0.30.1 grade fallback: yaw-local pitch corrects a longitudinal collision without changing classic angles or root',()=>{
 const pitch=.20,yaw=Math.PI,roll=.60,c=Math.cos(pitch),q=Math.sin(pitch);
 const n={x:0,y:c,z:-q},p={x:0,y:.96*c,z:-.96*q};
 const rot={x:pitch,y:yaw,z:roll,order:'XYZ'},matrix={elements:[]};
 const root={position:p,rotation:rot,matrixWorld:matrix,visible:true,children:[],
  updateMatrixWorld(){
   const a=Math.cos(rot.z),b=Math.sin(rot.z);
   // Yaw PI, pitch .20. XYZ has pitch about world X; YXZ about craft X.
   matrix.elements=rot.order==='XYZ'
    ?[-a,c*b,q*b,0,b,c*a,q*a,0,0,q,-c,0,p.x,p.y,p.z,1]
    :[-a,c*b,-q*b,0,b,c*a,-q*a,0,0,-q,-c,0,p.x,p.y,p.z,1];
  },
  traverse(fn){fn(this);this.children.forEach(fn);}};
 const mesh={isMesh:true,visible:true,parent:root,name:'solid hull',geometry:{boundingBox:{min:{x:-2.9,y:-.082,z:-3},max:{x:2.9,y:.3,z:3}}},matrixWorld:matrix};root.children.push(mesh);
 const guard=createAdaptiveGripBanking({onRoad:()=>true,positionAt:()=>({x:0,y:0,z:0}),surfaceNormalAt:()=>n});
 guard.bind(root);const before={...p};
 const result=guard.apply(root,{s:1112,lateral:0,grounded:true},1/60);
 assert.ok(result.localAxisFallback,JSON.stringify(result));assert.ok(result.afterMeters>=.044999&&!result.unresolved,JSON.stringify(result));
 assert.equal(rot.order,'YXZ');assert.equal(rot.x,pitch);assert.equal(rot.y,yaw);assert.deepEqual(p,before);
 assert.equal(guard.stats().localAxisFrames,1);
});

import {createSignatureFlightState,stepSignatureFlight} from '../../flight/signature-flight-v091.mjs';
import {createUnifiedFlightRig,createUnifiedFlightAdvance} from '../../flight/unified-flight.mjs';
import {createFlightMotionState,MOTION_DEFAULTS} from '../../flight/flight-motion-v0112.mjs';
test('0.30.2 physical GRIP turns harder, classic attitude stays equal, jets gain energy',()=>{
 for(const direction of [-1,1]){
  const engine=syntheticTrack(),normal=engine.newFlightState(),grip=engine.newFlightState();
  for(let i=0;i<30;i++){engine.stepFlight(normal,1/120,{steer:direction*.35,grip:false});engine.stepFlight(grip,1/120,{steer:direction*.35,grip:true});}
  assert.ok(Math.abs(grip.yawRate)>Math.abs(normal.yawRate));assert.ok(Math.abs(grip.gripYawRate)>0);assert.equal(normal.gripYawRate,0);
  const a=createSignatureFlightState(),b=createSignatureFlightState();
  const input={steering:direction*.8,yawRate:direction*.4,speed:105,grounded:true,boostMultiplier:1,lateralThrustGrip:true};
  for(let i=0;i<60;i++){stepSignatureFlight(a,1/60,{...input,gripIntensity:0});stepSignatureFlight(b,1/60,{...input,gripIntensity:1});}
  for(const key of ['roll','pitch','lift'])assert.equal(a[key],b[key],key);
  assert.ok(b.engineEnergy>a.engineEnergy);assert.ok(Math.abs(b.engineSplit)>Math.abs(a.engineSplit));
  for(let i=0;i<30;i++)engine.stepFlight(grip,1/120,{steer:0,grip:false});
  assert.ok(Math.abs(grip.gripYawRate)<1e-4);
 }
});
test('0.30.2 shared rig separates normal pose from actual yaw and GRIP engine drive',()=>{
 const make=()=>createUnifiedFlightRig({flightTuning:MOTION_DEFAULTS,cinematicTuning:{previewMeters:40},headingAt:()=>0,surfaceHeightAt:()=>0,hoverHeight:1,cameraGain:0,lapLength:100,magneticWall:{start:200,end:201},corkscrew:{start:200,end:201},lateralThrustGrip:true});
 const advance=createUnifiedFlightAdvance({turnPreview:()=>0,stepCinematic:()=>{}});
 const a=make(),b=make(),ma=createFlightMotionState(),mb=createFlightMotionState(),sa=createSignatureFlightState(),sb=createSignatureFlightState();
 const v={s:5,lateral:0,y:1,steering:.7,sideVelocity:0,yawRate:.25,gripYawRate:0,heading:0,vy:0,grounded:true};
 const flight={gripIntensity:0,currentSpeed:105,boostMultiplier:1,landingBoostMultiplier:1,trickActive:false};
 for(let i=0;i<60;i++){advance(a,v,flight,1/60,i/60,true,ma,sa,{}, {previewMeters:40});advance(b,{...v,yawRate:.75,gripYawRate:.5},{...flight,gripIntensity:1},1/60,i/60,true,mb,sb,{}, {previewMeters:40});}
 for(const k of ['roll','pitch','hover'])assert.equal(ma[k],mb[k]);for(const k of ['roll','pitch','lift'])assert.equal(sa[k],sb[k]);assert.ok(sb.engineEnergy>sa.engineEnergy);
});

import {terrainPitchAlongHeading} from '../../ships/ship-presentation.mjs';
test('0.30.3 terrain grade follows nose heading, not fixed world X',()=>{
 for(const grade of [-.22,-.1,0,.1,.22])for(const heading of [0,Math.PI/2,Math.PI,Math.PI*1.5,Math.PI*2]){
  assert.ok(Math.abs(terrainPitchAlongHeading(grade,heading,heading)-grade)<1e-12);
  assert.ok(Math.abs(terrainPitchAlongHeading(grade,heading+Math.PI/2,heading))<1e-12);
  assert.ok(Math.abs(terrainPitchAlongHeading(grade,heading+Math.PI,heading)+grade)<1e-12);
  assert.ok(Math.abs(terrainPitchAlongHeading(grade,heading+.3,heading))<=Math.abs(grade)+1e-12);
 }
});

test("0.30.12.1 completed race can return to menu without saving or erasing a record",()=>{
 const node=()=>({classList:{add(){},remove(){},toggle(){}},textContent:""});
 const UI=new Proxy({}, {get:()=>node()}),uiState={mode:"ended"},calls=[],clock={last:0,accum:0};
 const ctx={sceneReady:true,world:{visible:false},currentChallenge:null,setChallenge(){calls.push("clear-challenge");},app:node,hideGhost(){calls.push("hide-ghost");}};
 const lifecycle=createRaceLifecycle({UI,uiState,ctx,raceSession:{},timeTrialState:{},resetFlight:()=>calls.push("reset"),refreshHud(){},hudBudget:{},clearInput(){},refreshTrialMenu(){calls.push("refresh-records");},worldClock:clock,event(){},now:()=>1,clearTimeout(){}});
 lifecycle.returnToMainMenu();
 assert.equal(uiState.mode,"menu");
 assert.deepEqual(calls,["clear-challenge","hide-ghost","reset","refresh-records"]);
 lifecycle.returnToMainMenu();assert.equal(calls.length,4);
});
