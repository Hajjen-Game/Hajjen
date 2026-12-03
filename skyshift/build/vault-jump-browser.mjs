// The exact player-facing production build, not a second renderer.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';
const here=dirname(fileURLToPath(import.meta.url)),out=join(here,'evidence');
mkdirSync(out,{recursive:true});
const chrome=[process.env.CHROME_PATH,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].filter(Boolean).find(existsSync);
assert.ok(chrome,'actual Chrome required');
const live=process.argv[2];
const browserProfile=process.env.SKYSHIFT_CURRENT_BROWSER_PROFILE||'all';
assert.ok(['all','vault-desktop','vault-mobile','rift'].includes(browserProfile),'Unknown current browser profile: '+browserProfile);
const vaultMemories=browserProfile==='all'?(live?[8]:[8,4]):browserProfile==='vault-desktop'?[8]:browserProfile==='vault-mobile'?[4]:[];
const release=['0.30.1','0.30.2','0.30.3','0.30.4','0.30.4.1','0.30.5','0.30.5.1','0.30.6','0.30.6.1','0.30.7','0.30.7.1'].includes(process.env.SKYSHIFT_GRIP_RELEASE)?process.env.SKYSHIFT_GRIP_RELEASE:'0.30.8';
const surfaceShield=['0.30.5','0.30.5.1','0.30.6','0.30.6.1','0.30.7','0.30.7.1','0.30.8'].includes(release),refinedShield=['0.30.5.1','0.30.6','0.30.6.1','0.30.7','0.30.7.1','0.30.8'].includes(release),dualShield=['0.30.6','0.30.6.1','0.30.7','0.30.7.1','0.30.8'].includes(release),sharpShield=['0.30.6.1','0.30.7','0.30.7.1','0.30.8'].includes(release),polishedStart=['0.30.7','0.30.7.1','0.30.8'].includes(release);
const shieldExperiment=['0.30.4','0.30.4.1'].includes(release),fixedShield=release==='0.30.4.1';
const server=live?null:spawn('python3',['-m','http.server','8926','--bind','127.0.0.1','--directory',join(here,'site')],{stdio:'ignore'});
let browser;

// Current-release regression coverage for the shared native material chain.
// No extra browser boot, shader pass or comparison toggle required.
function addCurrentTunnelFlags(url){
 for(const flag of ['straightParitySmoke','ceilingFixtureSmoke','roadSpillWaveSmoke','curveContinuitySmoke','pmremSmoke'])
  url.searchParams.set(flag,'1');
}
async function verifyCurrentTunnel(page,course,memory){
 const a=await page.evaluate(()=>({
  startup:window.__skyshiftStartupAudit(),
  straight:window.__skyshiftStraightParityProbe?.(),
  ceiling:window.__skyshiftCeilingFixtureAudit?.(),
  spill:window.__skyshiftRoadSpillWaveAudit?.(),
  curve:window.__skyshiftCurveContinuityAudit?.(),
  pmrem:window.__skyshiftPmremAudit?.()
 }));
 const scene=a.startup.scene;
 assert.equal(a.startup.version,release);
 assert.equal(scene.sharedTunnelModules,10);assert.equal(scene.pmremActive,true);
 assert.equal(scene.riskGateCount,0);assert.equal(scene.mainBoostOnly,true);
 assert.equal(scene.legacyCinematicRoadWash,false);
 assert.equal(scene.curveDeckCleanup,true);
 assert.equal(scene.deckGeometry?.authoritative,true);
 assert.ok(scene.deckGeometry.maxWidthError<.0001,JSON.stringify(scene.deckGeometry));
 assert.ok(scene.deckGeometry.maxPositionError<.002,JSON.stringify(scene.deckGeometry));
 const s=a.straight;
 assert.ok(s?.requested&&s.source?.active&&s.road?.active,JSON.stringify(s));
 assert.ok(s.pmrem&&s.metal?.active&&s.precision?.active&&s.stable?.active&&s.archFoot?.active&&s.wave?.active);
 assert.ok(s.originalShip&&s.originalGrip&&s.originalRoad?.active);
 assert.equal(s.source.sourceModules,10);assert.ok(s.source.litSegments>0);
 assert.ok(s.road.activeVertices>0&&s.road.maskedVertices>0);
 assert.equal(s.road.curveCyanReflectionsDisabled,true);assert.equal(s.road.amberUnchanged,true);
 const c=a.ceiling;
 assert.ok(c?.requested&&c.source?.active&&c.edge?.active&&c.sharedWave?.active,JSON.stringify(c));
 assert.equal(c.source.sourceModules,10);assert.ok(c.source.cyanStrips>0&&c.source.warmStrips>0);
 assert.ok(c.source.source?.sameMeshAndDrawCall&&c.source.zoneFrontShared);
 const w=a.spill;
 assert.ok(w?.requested&&w.spill?.active&&w.cove?.active&&w.edge?.active&&w.ceiling?.active,JSON.stringify(w));
 assert.equal(w.cove.modules,10);assert.equal(w.spill.straightOnly,true);assert.equal(w.spill.extraRoadAttributes,0);
 const d=a.curve;
 assert.ok(d?.requested&&d.road?.active&&d.originalEdge?.active&&d.originalSpill?.active&&d.originalCeiling?.active,JSON.stringify(d));
 assert.equal(d.road.allTurnMasksZero,true);assert.equal(d.road.extraRoadAttributes,0);
 assert.ok(d.road.sourceVertices>12000&&d.road.changedOpticalMaskVertices>10);
 assert.ok(a.pmrem?.requested&&a.pmrem.originalTunnelActive&&a.pmrem.roadSourceActive&&a.pmrem.shipSourceActive);
 assert.equal(a.pmrem.addedRenderPasses,0);
 writeFileSync(join(out,'current-tunnel-'+course+'-'+memory+'GB.json'),JSON.stringify(a,null,2)+'\n');
 console.log('SKYSHIFT_CI3_CURRENT_TUNNEL '+JSON.stringify({course,memory,version:a.startup.version,scene,edge:s.source,curve:d.road}));
 return a;
}

function verifyAdaptiveGrip(proof,label){
 assert.equal(proof.rows.length,2);
 for(const row of proof.rows){
  const r=row.result;
  for(const key of ['beforePng','afterPng'])writeFileSync(join(out,'adaptive-grip-'+label+'-'+row.direction+'-'+key+'.png'),Buffer.from(row[key].split(',')[1],'base64'));
  assert.ok(r.beforeMeters<0,JSON.stringify(r));
  assert.ok(r.afterMeters>=.0449&&!r.unresolved,JSON.stringify(r));
  assert.ok(Math.abs(r.bankCorrectionRadians)>0||r.localAxisFallback,JSON.stringify(r));
  assert.ok(Math.abs(r.bankCorrectionRadians)<=Math.PI,JSON.stringify(r));
  assert.equal(row.rotationOrder,r.localAxisFallback?'YXZ':'XYZ');
  assert.equal(row.translation,0,'classic root position must never move');
  assert.equal(r.rootTranslationMeters,0);
  assert.ok(row.unchangedPitch&&row.unchangedYaw);
  assert.ok(r.meshes>0&&r.shaderPlumes===1);
  assert.notEqual(row.beforePng,row.afterPng,'actual corrected visual frame must change');
  for(const key of ['beforePng','afterPng']){
   delete row[key];
  }
 }
 assert.equal(proof.airborne.active,false);assert.equal(proof.airborne.bankCorrectionRadians,0);
 assert.equal(proof.airRollUnchanged,true);
 return proof;
}

// Use the actual DOM over the live built WebGL game, with visual-only preview
// values. No shield damage, collision, or simulation changes from QA.
async function verifyShieldArcs(page,label){
 const rows=[];
 try{
  for(const level of [100,65,25,0]){
   const proof=await page.evaluate(v=>window.__skyshiftShieldArcProof(v),level);
   assert.equal(proof.visible,true);assert.equal(proof.value,level);assert.equal(proof.fixed,fixedShield);
   if(fixedShield){
    const displaced=await page.evaluate(v=>window.__skyshiftShieldArcProof(v,{x:2,y:-3,z:4}),level);
    const absent=await page.evaluate(v=>window.__skyshiftShieldArcProof(v,null),level);
    for(const sample of [displaced,absent]){assert.equal(sample.visible,true);assert.equal(sample.transform,proof.transform);assert.equal(sample.value,level);}
   }
   const layout=await page.evaluate(()=>{
    const svg=document.querySelector('#shield-arcs'),hud=document.querySelector('#hud');
    const box=svg.getBoundingClientRect(),center=hud.querySelector('.hud-center');
    return {value:Number(svg.getAttribute('aria-valuenow')),fills:[...svg.querySelectorAll('.shield-arc-fill')].map(e=>({dash:e.getAttribute('stroke-dasharray'),visibility:getComputedStyle(e).visibility})),level:svg.dataset.level,
     left:box.left,right:box.right,top:box.top,bottom:box.bottom,width:innerWidth,height:innerHeight,
     brand:getComputedStyle(document.querySelector('.topbar .brand')).visibility,distance:getComputedStyle(hud.querySelector('.hud-distance-line')).display,
     legacy:getComputedStyle(hud.querySelector('.hud-left')).visibility,centerTop:getComputedStyle(center).top};
   });
   assert.equal(layout.value,level);assert.equal(layout.brand,'hidden');assert.equal(layout.distance,'none');assert.equal(layout.legacy,'hidden');
   assert.ok(parseFloat(layout.centerTop)<0);assert.equal(layout.fills.length,2);
   for(const fill of layout.fills){assert.equal(fill.dash,level+' 100');assert.equal(fill.visibility,level===0?'hidden':'visible');}
   assert.ok(layout.left>=0&&layout.right<=layout.width&&layout.top>=0&&layout.bottom<=layout.height,JSON.stringify(layout));
   if(fixedShield){
    const size=Math.min(320,layout.height*.43,layout.width*.46);
    assert.ok(Math.abs((layout.left+layout.right)/2-layout.width*.5)<=1);
    assert.ok(Math.abs((layout.top+layout.bottom)/2-layout.height*.67)<=1);
    assert.ok(Math.abs(layout.right-layout.left-size)<=1);
    assert.ok(size>Math.min(230,layout.height*.29,layout.width*.32));
    if(rows.length)assert.equal(proof.transform,rows[0].proof.transform);
   }
   await page.screenshot({path:join(out,'hud-shield-'+label+'-'+level+'.png'),timeout:60000});
   rows.push({proof,layout});
  }
 }finally{await page.evaluate(()=>window.__skyshiftShieldArcProof(null));}
 return rows;
}

async function verifyShieldSurface(page,label){
 const rows=[];
 try{
  for(const level of [100,75,50,25,0]){
   const proof=await page.evaluate(v=>window.__skyshiftShieldSurfaceProof(v),level);
   assert.ok(proof.compiled>0);assert.equal(proof.visible,true);
   assert.equal(proof.left,level);assert.equal(proof.right,level);
   if(dualShield){assert.equal(proof.dual,true);assert.equal(proof.rightMetric,'speed');assert.equal(proof.speedKmh,proof.authoritativeSpeedKmh);assert.equal(proof.labelBaseline,'inward');}
   if(sharpShield){assert.equal(proof.sharp,true);assert.equal(proof.whiteShieldReadout,true);assert.equal(proof.localShaderBounds,true);}
   if(refinedShield){assert.equal(proof.refined,true);assert.equal(proof.windowMeters,34);assert.ok(proof.accent.every(Number.isFinite));}
   assert.ok(proof.arc>=0&&proof.arc<proof.lap);
   assert.equal(await page.locator('#shield-arcs').count(),0);
   assert.equal(await page.locator('#hud .hud-left').evaluate(e=>getComputedStyle(e).visibility),'hidden');
   await page.screenshot({path:join(out,'road-shield-'+label+'-'+level+'.png'),timeout:60000});
   rows.push(proof);
  }
  if(dualShield)for(const kmh of [0,240,378,540]){
   const proof=await page.evaluate(v=>window.__skyshiftShieldSurfaceProof(76,v/3.6),kmh);
   assert.equal(proof.left,76);assert.equal(proof.speedKmh,kmh);assert.equal(proof.speedScaleKmh,540);
   await page.screenshot({path:join(out,'road-speed-'+label+'-'+kmh+'.png'),timeout:60000});
   rows.push(proof);
  }
 }finally{await page.evaluate(()=>window.__skyshiftShieldSurfaceProof(null,null));}
 return rows;
}

function verifyLateralGrip(proof,label){
 assert.equal(proof.rows.length,2);assert.equal(proof.groundClearance,false);assert.equal(proof.adaptiveGrip,false);
 for(const row of proof.rows){
  assert.equal(row.normalRoll,row.gripRoll);assert.equal(row.normalPitch,row.gripPitch);assert.equal(row.translation,0);assert.equal(row.order,'XYZ');
  assert.ok(Math.abs(row.gripYaw)>Math.abs(row.normalYaw));assert.ok(Math.abs(row.thrustYaw)>0);
  for(const key of ['normalPng','gripPng']){writeFileSync(join(out,'lateral-grip-'+label+'-'+row.direction+'-'+key+'.png'),Buffer.from(row[key].split(',')[1],'base64'));delete row[key];}
 }
 return proof;
}
try{
 if(server)await sleep(600);
 browser=await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const reports=[];
 for(const memory of vaultMemories){
  const context=await browser.newContext(memory===4?{viewport:{width:780,height:360},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1280,height:720}});
  try{
   await context.addInitScript(m=>{
    Object.defineProperty(navigator,'deviceMemory',{configurable:true,get:()=>m});
    // Browser integration tests validate API wiring, not a physical motor.
    Object.defineProperty(navigator,'vibrate',{configurable:true,value:()=>true});
    // Real browser migration of a previously equipped, retired hull.
    try{if(!localStorage.getItem('skyshift-fleet-v010'))localStorage.setItem('skyshift-fleet-v010',JSON.stringify({version:1,clears:7,selected:'stingray'}));}catch{}
   },memory);
   const page=await context.newPage(),errors=[],retiredRequests=[];
   page.on('request',r=>{if(/stingray|ship-hero-loader/i.test(r.url()))retiredRequests.push(r.url());});
   page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>errors.push('renderer crash'));
   page.on('console',m=>{if(m.type()==='error'&&/THREE.WebGLProgram|shader error|INVALID_OPERATION|context lost|startup failed/i.test(m.text()))errors.push(m.text());});
   const url=new URL(live||'http://127.0.0.1:8926/skyshift/');
   url.search=memory===8?'track=vault&v='+release+'&vaultJump=1':'track=vault&v='+release;
   url.searchParams.set('vaultJumpSmoke','1');url.searchParams.set('release','0290-public-proof-'+Date.now());
   addCurrentTunnelFlags(url);
   await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:80000});
   await page.waitForFunction(()=>window.__skyshiftBoot?.menuReadyMs!==undefined,null,{timeout:30000});
   assert.equal(await page.evaluate(()=>window.__skyshiftBoot.phase),'menu');
   assert.equal(await page.evaluate(()=>typeof window.__skyshiftStartupAudit),'undefined');
   assert.equal(await page.evaluate(()=>window.__skyshiftBoot.moduleReady),false);
   assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(x=>/\/(?:game-v0210|three-engine)-[^/]+\.js(?:\?|$)/.test(x.name))),false,'cold menu cannot fetch game or Three.js bundle');
   await page.locator('#menu-settings-btn').click();
   await page.locator('#frame-cap').selectOption('90');
   assert.equal(await page.locator('#haptic-mode').inputValue(),'standard');
   await page.locator('#haptic-mode').selectOption('subtle');
   await page.locator('#settings-back-btn').click();
   await page.locator('#hangar-btn').click();
   assert.equal(await page.locator('#fleet-preview-mode').textContent(),'SHIP SELECTION');
   assert.deepEqual(await page.locator('[data-fleet-card]').evaluateAll(rows=>rows.map(e=>e.dataset.fleetCard)),['manta']);
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('skyshift-fleet-v010'))),{version:1,clears:7,selected:'manta'});
   await page.locator('#hangar-back').click();
   assert.equal(await page.evaluate(()=>window.__skyshiftBoot.phase),'menu');
   await page.screenshot({path:join(out,'instant-menu-'+memory+'GB.png')});
   await page.locator('#start-btn').click();
   await page.locator('#race-loading').waitFor({state:'visible',timeout:15000});
   await page.waitForFunction(()=>['ready','failed'].includes(window.__skyshiftBoot?.phase),null,{timeout:220000});
   assert.equal(await page.evaluate(()=>window.__skyshiftBoot.phase),'ready',JSON.stringify(await page.evaluate(()=>window.__skyshiftBoot)));
   const boot=await page.evaluate(()=>window.__skyshiftBoot);
   assert.deepEqual(boot.loadingStages.map(x=>x.step),[1,2,3,4,5,6]);
   assert.ok(boot.raceLoadMs>0);
   assert.ok(await page.evaluate(()=>window.__skyshiftStartupAudit().stamps.raceWarmFrame!==undefined));
   await page.waitForFunction(()=>window.__skyshiftCountdownProbe?.().mode==='countdown',null,{timeout:10000});
   if(polishedStart)await page.waitForFunction(()=>window.__skyshiftCountdownProbe?.().frameReady&&window.__skyshiftCountdownProbe?.().mode==='countdown');
   const frozen=await page.evaluate(()=>window.__skyshiftCountdownProbe());
   if(polishedStart){
    assert.equal(frozen.surfaceSpeedKmh,0);assert.equal(frozen.loadingVisible,false);assert.ok(frozen.revealMs>0);
    assert.equal(await page.locator('#speed').textContent(),'0 km/h');
    assert.equal(await page.locator('#hud .hud-right').evaluate(e=>getComputedStyle(e).visibility),'hidden');
    assert.ok(await page.evaluate(()=>window.__skyshiftStartupAudit().stamps.countdownSpawnFrame!==undefined));
    await page.screenshot({path:join(out,'race-start-'+memory+'GB.png')});
   }
   assert.equal(frozen.elapsed,0);assert.equal(frozen.distance,5,"unchanged authoritative spawn station");assert.equal(frozen.visible,true);
   assert.equal(await page.locator('#race-loading').isVisible(),false);
   assert.equal(await page.locator('#mobile-controls').isVisible(),false);
   try{await page.waitForFunction(()=>window.__skyshiftCountdownProbe?.().mode==='playing',null,{timeout:30000});}
   catch(error){
    const diagnostics=await page.evaluate(()=>window.__skyshiftCountdownProbe?.());
    throw Error('Countdown did not reach GO: '+JSON.stringify({diagnostics,errors}),{cause:error});
   }
   const launched=await page.evaluate(()=>window.__skyshiftCountdownProbe());
   assert.deepEqual(launched.history,['3','2','1','GO!']);
   assert.deepEqual(launched.frames.map(row=>row.label),['3','2','1','GO!']);
   const spawn=launched.frames[0];
   assert.ok(launched.frames.at(-1).atMs-spawn.atMs>=2950,'three full visible countdown seconds');
   assert.equal(spawn.distance,5);
   for(const row of launched.frames){
    assert.equal(row.elapsed,0,'race clock must not advance before GO');
    assert.equal(row.distance,spawn.distance,'race distance must stay at the original spawn until GO');
    for(const axis of ['worldX','worldZ','y'])assert.equal(row[axis],spawn[axis],'frozen authoritative '+axis+' at '+row.label);
   }
   await page.locator('#pause-btn').click();
   await page.locator('#pause-menu-btn').click();
   if(await page.evaluate(()=>!!document.fullscreenElement))await page.evaluate(()=>document.exitFullscreen());
   const probe=await page.evaluate(()=>window.__skyshiftVaultJumpProbe());
   await verifyCurrentTunnel(page,'vault',memory);
   assert.equal(probe.active,true,JSON.stringify(probe));assert.equal(probe.version,release);assert.equal(new URLSearchParams(probe.query).get('v'),release);
   assert.equal(probe.polish,true);assert.equal(probe.rampRise,7.5);
   assert.equal(probe.speedProfile.id,'hyper-0297');assert.equal(probe.speedProfile.startSpeed,60);assert.equal(probe.speedProfile.endSpeed,105);
   assert.deepEqual(probe.speedProfile.cruiseTargets,Array.from({length:9},(_,i)=>Math.min(105,60*1.11**i)));
   assert.equal(probe.speedProfile.launchPresentationRatio,1);
   assert.equal(probe.mounted,true);assert.equal(probe.pmrem,true);assert.equal(probe.gaps.length,1);assert.equal(probe.gaps[0].id,'vault-mega-jump');
   assert.equal(probe.inside,0);assert.ok(probe.before>0&&probe.after>0);assert.equal(probe.roadBefore,true);assert.equal(probe.roadGap,false);assert.equal(probe.roadAfter,true);
   assert.match(await page.locator('#menu-track-name').textContent(),new RegExp('MEGA JUMP.*'+release.replaceAll('.','\\.')));
   const verifyManta=async(label)=>{
    const p=await page.evaluate(()=>window.__skyshiftMantaVisualProbe());
    for(const k of ['before','after']){
     writeFileSync(join(out,'manta-'+memory+'GB-'+label+'-'+k+'.png'),Buffer.from(p[k].png.split(',')[1],'base64'));delete p[k].png;
    }
    assert.equal(p.before.spec.version,'0.29.5');assert.equal(p.after.spec.version,'0.29.5.1');assert.equal(p.after.spec.visualBeamMeters,5.8);
    assert.deepEqual(p.after.sockets,p.before.sockets);
    assert.equal(p.after.flaps.wingCount,2);assert.equal(p.after.spec.physicsChanged,false);
    assert.equal(p.after.spec.addedLights,0);assert.equal(p.after.spec.addedTextures,0);
    assert.ok(p.after.polish.geometryTriangles<=p.after.spec.maxGeometryTriangles,JSON.stringify(p.after.polish));
    assert.ok(p.after.hullCalls<=p.before.hullCalls,JSON.stringify(p));
    assert.ok(p.after.pmrem>0,'rebirth hull must use actual PMREM');
    assert.ok(p.fractionOver2>.0001,'real rendered hull must change');
    assert.equal(p.after.exhaust.energyPlumes,true);
    assert.equal(p.after.exhaust.plumeDrawCalls,1);assert.equal(p.after.exhaust.plumeTriangles,4);
    if(label==='race'){
     assert.equal(p.exhaustBefore.spec.version,p.after.spec.version);
     assert.equal(p.exhaustBefore.exhaust.energyPlumes,false);
     assert.equal(p.after.exhaust.visible,true);
     assert.ok(p.exhaustChangedPixels>0,'actual rendered exhaust must change');
     writeFileSync(join(out,'manta-'+memory+'GB-exhaust-before.png'),Buffer.from(p.exhaustBefore.png.split(',')[1],'base64'));delete p.exhaustBefore.png;
    }else assert.equal(p.after.exhaust.visible,false);
    return p;
   };
   await page.locator('#hangar-btn').click();
   await page.waitForTimeout(600);
   const mantaHangar=await verifyManta('hangar');
   assert.equal(mantaHangar.mode,'hangar');
   await page.locator('#hangar-back').click();
   await page.locator('#menu-settings-btn').click();
   assert.equal(await page.locator('#haptic-mode').inputValue(),'subtle');
   await page.locator('#haptic-mode').selectOption('standard');
   await page.locator('#frame-cap').selectOption('90');
   await page.locator('#graphics-quality').selectOption('fixed');
   await page.locator('#extended-diagnostics').check();
   await page.locator('#bloom-resolution').selectOption('0.78');
   await page.locator('#exterior-backdrop').uncheck();
   assert.equal(await page.locator('#motion-blur').inputValue(),'high');
   assert.equal(await page.locator('#adaptive-velocity-camera').isChecked(),true);
   await page.locator('#motion-blur').selectOption('ultra');
   assert.equal(await page.locator('#motion-blur').inputValue(),'ultra');
   await page.locator('#motion-blur').selectOption('extreme');
   assert.equal(await page.locator('#motion-blur').inputValue(),'extreme');
   await page.locator('#motion-blur').selectOption('off');
   await page.locator('#adaptive-velocity-camera').uncheck();
   await page.locator('#adaptive-velocity-camera').check();
   // A real user click into fullscreen, exit and then re-enter via START.
   // Native Chrome proof on desktop; the mobile emulation may not expose
   // the same browser chrome as a physical Android device.
   if(memory===8){
    await page.locator('#menu-fullscreen-btn').click();
    await page.waitForFunction(()=>document.fullscreenElement?.id==='app',null,{timeout:15000});
    assert.equal(await page.locator('#menu-fullscreen-btn').getAttribute('aria-pressed'),'true');
    await page.locator('#menu-fullscreen-btn').click();
    await page.waitForFunction(()=>!document.fullscreenElement,null,{timeout:15000});
    assert.equal(await page.locator('#menu-fullscreen-btn').getAttribute('aria-pressed'),'false');
   }
   await page.locator('#settings-back-btn').click();
   await page.locator('#start-btn').click();
   await page.waitForFunction(()=>window.__skyshiftPerfProbe?.().state==='playing',null,{timeout:40000});
   const frames={},comparisons=[];let advanced=null,velocity=null,mantaRace=null,clearanceProof=null,fixedArcPosition=null,telemetryBenchmark=null;
   for(const phase of ['approach','air','landing']){
    const result=await page.evaluate(p=>window.__skyshiftVaultJumpCapture(p),phase);frames[phase]=result;
    await page.waitForTimeout(1000);
    if(fixedShield){const position=await page.evaluate(()=>window.__skyshiftShieldArcProof(null));assert.ok(position.visible);if(fixedArcPosition===null)fixedArcPosition=position.transform;else assert.equal(position.transform,fixedArcPosition,'fixed HUD must stay put during real jump/landing');}
    await page.screenshot({path:join(out,'vault-jump-'+memory+'GB-'+phase+'.png'),timeout:60000});
    const comparison=await page.evaluate(()=>window.__skyshiftSmartPerformanceProbe());comparisons.push({phase,...comparison});
    assert.equal(comparison.settings.fps,90);assert.equal(comparison.settings.quality,'fixed');assert.equal(comparison.physicsHz,120);
    assert.ok(comparison.visibility.sourceMeshes>=2,JSON.stringify(comparison));
    assert.ok(comparison.culled.triangles<comparison.full.triangles,JSON.stringify(comparison));
    assert.equal(comparison.pixelsEqual,true,'rendered pixels changed by section visibility: '+JSON.stringify(comparison));
    // One multi-effect A/B on the existing approach capture per profile.
    // Keep the expensive full-browser proof in the existing job.
    if(phase==='approach'){
     mantaRace=await verifyManta('race');assert.equal(mantaRace.mode,'playing');
      if(shieldExperiment)await verifyShieldArcs(page,'vault-'+memory+'GB');
      if(surfaceShield)await verifyShieldSurface(page,'vault-'+memory+'GB');
     clearanceProof=release==='0.30.1'?verifyAdaptiveGrip(await page.evaluate(()=>window.__skyshiftAdaptiveGripProof()),'vault-'+memory+'GB'):verifyLateralGrip(await page.evaluate(()=>window.__skyshiftLateralGripProof()),'vault-'+memory+'GB');
     const proof=await page.evaluate(()=>window.__skyshiftColorWaveProof());
     const wave=proof.zones;
     assert.equal(wave[0].palette.secondary,0x70c9ff);
     assert.equal(wave.length,9);assert.equal(new Set(wave.map(x=>x.png)).size,9,'real palette frames must differ');
     for(const row of wave){
      assert.ok(row.emitters.some(x=>x.role==='secondary'&&x.vertices>0));
      assert.ok(row.emitters.some(x=>x.role==='highlight'&&x.vertices>0));
      for(const e of row.emitters)assert.equal(e.from,row.palette[e.role]);
      assert.equal(row.road.waveColors[0],row.palette.secondary);
      assert.equal(row.road.accentWaveColors[0],row.palette.highlight);
      writeFileSync(join(out,'color-wave-'+memory+'GB-zone-'+(row.stage+1)+'.png'),Buffer.from(row.png.split(',')[1],'base64'));
     }
     for(const e of proof.transition.emitters){
      assert.equal(e.active,1);assert.equal(e.front,proof.transition.front);
      assert.equal(e.from,wave[0].palette[e.role]);assert.equal(e.to,wave[1].palette[e.role]);
     }
     assert.equal(proof.transition.road.waveColors[1],wave[1].palette.secondary);
     assert.equal(proof.transition.road.accentWaveColors[1],wave[1].palette.highlight);
     writeFileSync(join(out,'color-wave-'+memory+'GB-transition.png'),Buffer.from(proof.transition.png.split(',')[1],'base64'));
     advanced=await page.evaluate(()=>window.__skyshiftAdvancedGpuProbe({capture:true}));
     for(const name of ['baseline','occlusion','exterior','lod','bloom78','bloom65','bloom50']){
      const row=advanced[name];assert.ok(row.work.triangles>0);
      if(row.png){writeFileSync(join(out,'advanced-gpu-'+memory+'GB-'+name+'.png'),Buffer.from(row.png.split(',')[1],'base64'));delete row.png;}
      if(name!=='baseline')assert.ok(Number.isFinite(row.difference.meanMaxChannel));
     }
     assert.equal(advanced.baseline.exterior.stars,3);assert.equal(advanced.exterior.exterior.stars,0);assert.equal(advanced.exterior.exterior.nebulae,0);
     assert.equal(advanced.bloom50.bloom.scale,.5);assert.equal(advanced.bloom65.bloom.fullResolutionBeauty,true);
     assert.ok(advanced.bloom65.bloom.bloomInputWidth<=advanced.baseline.bloom.bloomInputWidth);
     assert.ok(advanced.occlusion.work.triangles<=advanced.baseline.work.triangles);
     assert.ok(advanced.occlusion.difference.fractionOver2<=.0001,'conservative occlusion visible pixel differences: '+JSON.stringify(advanced.occlusion));
     // Capture a later-zone actual flight speed at the same approach.
     // Isolated boost signal is visual-only; no simulation tick between images.
     await page.evaluate(()=>window.__skyshiftVaultJumpCapture('approach',7));
     velocity=await page.evaluate(()=>window.__skyshiftTrueVelocityProbe());
     if(sharpShield){
      assert.equal(velocity.rawExtreme.blur.protectedTelemetry,true);
      assert.equal(velocity.rawExtreme.blur.newSceneRenders,0);
      assert.ok(velocity.telemetryMask?.available,JSON.stringify(velocity.telemetryMask));
      assert.equal(velocity.telemetryMask.changed,0,JSON.stringify(velocity.telemetryMask));assert.equal(velocity.telemetryMask.restored,velocity.telemetryMask.tagged,JSON.stringify(velocity.telemetryMask));
      assert.ok(velocity.telemetryMask.worldChanged>0);
      if(memory===4){telemetryBenchmark=await page.evaluate(()=>window.__skyshiftTelemetryBenchmark());
       assert.deepEqual(telemetryBenchmark.results.map(x=>x.variant),['off','legacy','sharp']);
       for(const row of telemetryBenchmark.results){assert.equal(row.frames,10);assert.ok(row.completionWallMs.p50>=0);assert.equal(row.work.calls,telemetryBenchmark.results[0].work.calls);assert.equal(row.work.triangles,telemetryBenchmark.results[0].work.triangles);}
      }
     }
     for(const name of ['off','high','ultra','extreme','boost','stationary','launch','bloom65','rawExtreme','actual','next']){
      const row=velocity[name];assert.ok(row.work.triangles>0);
      writeFileSync(join(out,'true-velocity-'+memory+'GB-'+name+'.png'),Buffer.from(row.png.split(',')[1],'base64'));delete row.png;
     }
     assert.equal(velocity.settings.motionBlur,'off');assert.equal(velocity.settings.adaptiveCamera,true);
     assert.equal(velocity.off.blur.renderPasses,0);
     assert.equal(velocity.launch.blur.renderPasses,0);
     assert.equal(velocity.launch.difference.fractionOver2,0,'launch-speed blur must be absent');
     assert.ok(velocity.stationary.difference.fractionOver2<=.0001,'stationary camera must not produce blur');
     assert.ok(velocity.cameraTravel>0);
     assert.ok(velocity.actual.blur.actualHistory&&velocity.next.blur.actualHistory,'actual consecutive camera history');
     assert.ok(velocity.actual.blur.depthBound&&velocity.next.blur.depthBound);
     assert.ok(velocity.high.blur.exposureGain>0);
     assert.ok(velocity.ultra.blur.exposureGain>velocity.high.blur.exposureGain);
     assert.ok(velocity.extreme.blur.exposureGain>velocity.ultra.blur.exposureGain);
     assert.ok(velocity.boost.blur.exposureGain>velocity.extreme.blur.exposureGain);
     for(const name of ['high','ultra','extreme','boost']){
      const row=velocity[name];assert.equal(row.blur.renderPasses,1);assert.equal(row.blur.samples,7);assert.equal(row.blur.refinement,'0.31.8');assert.equal(row.blur.shutterPattern,'stable-screen-interleaved-symmetric');
      assert.equal(row.blur.depthBound,true);assert.ok(row.blur.passIndex<row.blur.bloomIndex);
      assert.equal(row.blur.newSceneRenders,0);
      assert.equal(row.work.calls,velocity.off.work.calls+1);
      assert.equal(row.work.triangles,velocity.off.work.triangles+1);
      assert.ok(row.difference.fractionOver2>.0001,'actual motion must alter pixels '+name);
     }
     assert.ok(velocity.rawExtreme.difference.craftCoreFractionOver2<=.001,'pre-bloom protected craft core changed');
     assert.ok(velocity.rawExtreme.difference.darkPixels>0);
     assert.ok(velocity.rawExtreme.difference.darkFractionOver2>.0001,'nonbright geometry must be affected, not just neon');
     assert.equal(velocity.bloom65.bloom.scale,.65);
     assert.equal(velocity.bloom65.blur.exposureGain,velocity.boost.blur.exposureGain);
     assert.ok(velocity.referenceFov.desktop>velocity.referenceFov.mobile);
    }
   }
   assert.equal(frames.air.grounded,false);assert.equal(frames.air.launches,1);assert.ok(frames.air.s>1136&&frames.air.s<1190.4);
   assert.equal(frames.landing.grounded,true);assert.equal(frames.landing.landings,1);assert.equal(frames.landing.rolls,1);assert.equal(frames.landing.boosts,1);assert.equal(frames.landing.falls,0);
   assert.match(await page.locator('#speed').textContent(),/^\d+ km\/h$/);
   if(polishedStart)assert.equal(await page.locator('#hud .hud-right').evaluate(e=>getComputedStyle(e).visibility),'hidden');
   assert.equal(await page.locator('#flight-state').isVisible(),false);
   assert.equal(await page.locator('#toast').isVisible(),false);
   assert.equal(await page.locator('#zone-banner').isVisible(),false);
   const layout=await page.evaluate(()=>{
    const hud=document.querySelector('#hud'),rect=hud.getBoundingClientRect();
    const modules=[...hud.querySelectorAll('.hud-module')].map(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};});
    return {compact:hud.classList.contains('hud-compact-0292'),width:innerWidth,height:innerHeight,bottom:Math.max(...modules.map(m=>m.bottom)),modules,rectHeight:rect.height};
   });
   assert.equal(layout.compact,true);
   assert.ok(layout.bottom<=Math.max(100,layout.height*.27),JSON.stringify(layout));
   assert.ok(layout.modules.every((m,i)=>m.left>=0&&m.right<=layout.width&&(!i||m.left>=layout.modules[i-1].right-1)),JSON.stringify(layout));
   const endurance=await page.evaluate(()=>window.__skyshiftEnduranceProbe());
   assert.equal(endurance.temperatureC,null);assert.ok(endurance.samples.length>0);
   assert.ok(endurance.samples.at(-1).viewportCss.width>0);
   assert.deepEqual(errors,[],'real game errors');
   assert.deepEqual(retiredRequests,[],'retired hull request');
   assert.equal(await page.evaluate(()=>window.__skyshiftFleetProbe().activeShipId),'manta');
   reports.push({memory,boot,countdown:{frozen,launched},probe,frames,layout,endurance,comparisons,advanced,velocity,mantaHangar,mantaRace,clearanceProof,telemetryBenchmark});
  }finally{await context.close();}
 }
 // Separate course: same published entry, same real WebGL renderer and real jump solver.
 if(browserProfile==='all'||browserProfile==='rift'){
 const riftContext=await browser.newContext({viewport:{width:1280,height:720}});
 try{
  const page=await riftContext.newPage(),errors=[],retiredRequests=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/stingray|ship-hero-loader/i.test(r.url()))retiredRequests.push(r.url());});
  page.on('console',m=>{if(m.type()==='error'&&/THREE.WebGLProgram|shader error|INVALID_OPERATION|context lost|startup failed/i.test(m.text()))errors.push(m.text());});
  const url=new URL(live||'http://127.0.0.1:8926/skyshift/');
  url.search='track=rift&v='+release+'&vaultJumpSmoke=1';
  addCurrentTunnelFlags(url);
  await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:80000});
  await page.waitForFunction(()=>window.__skyshiftBoot?.menuReadyMs!==undefined,null,{timeout:30000});
  assert.equal(await page.locator('#track-picker').inputValue(),'rift');
  assert.deepEqual(await page.locator('[data-fleet-card]').evaluateAll(rows=>rows.map(e=>e.dataset.fleetCard)),['manta']);
  await page.locator('#start-btn').click();
  await page.waitForFunction(()=>window.__skyshiftPerfProbe?.().state==='playing',null,{timeout:260000});
  const proof=await page.evaluate(()=>window.__skyshiftRiftProof());
  await verifyCurrentTunnel(page,'rift',8);
  if(polishedStart)assert.equal(await page.locator('#hud .hud-right').evaluate(e=>getComputedStyle(e).visibility),'hidden');
  if(shieldExperiment)proof.shieldArcProof=await verifyShieldArcs(page,'rift-desktop');
  if(surfaceShield)proof.shieldSurfaceProof=await verifyShieldSurface(page,'rift-desktop');
  assert.equal(proof.id,'neon-rift-0300');assert.equal(proof.track,'rift');
  assert.equal(proof.lap,3400);assert.equal(proof.race,10200);assert.equal(proof.gaps.length,2);
  assert.ok(proof.pmrem);assert.equal(proof.recordKey,'skyshift-zone-wave-best-rift-0300');
  assert.equal(proof.groundClearance,false);assert.equal(proof.adaptiveGrip,release==='0.30.1');assert.equal(proof.lateralThrustGrip,release!=='0.30.1');assert.equal(proof.terrainPitchEnabled,['0.30.3','0.30.4','0.30.4.1','0.30.5','0.30.5.1','0.30.6','0.30.6.1','0.30.7','0.30.7.1','0.30.8'].includes(release));
  proof.adaptiveGripProof=release==='0.30.1'?verifyAdaptiveGrip(await page.evaluate(()=>window.__skyshiftAdaptiveGripProof()),'rift-banked'):verifyLateralGrip(await page.evaluate(()=>window.__skyshiftLateralGripProof()),'rift-banked');
  assert.ok(Math.abs(proof.adaptiveGripProof.bankDegrees)>27,'Rift proof must be on the actual banked apex');
  assert.ok(proof.bankDegrees.some(x=>Math.abs(x)>27));assert.equal(proof.elevation.rise,50);
  if(['0.30.3','0.30.4','0.30.4.1','0.30.5','0.30.5.1','0.30.6','0.30.6.1','0.30.7','0.30.7.1','0.30.8'].includes(release)){
   const pitch=await page.evaluate(()=>window.__skyshiftTerrainPitchProof());
   assert.equal(pitch.rows.length,4);assert.ok(pitch.rows.some(r=>r.grade>.08));assert.ok(pitch.rows.some(r=>r.grade<-.08));
   assert.ok(pitch.rows.some(r=>Math.abs(r.oldNose-r.grade)>.1),'old world-X pitch must exhibit the defect');
   for(const row of pitch.rows){
    assert.ok(Math.abs(row.nose-row.grade)<1e-6,JSON.stringify({...row,png:undefined}));
    assert.ok(row.forwardX*Math.sin(row.heading)-row.forwardZ*Math.cos(row.heading)>.9,'nose direction remains forward');
    writeFileSync(join(out,'rift-terrain-pitch-'+row.s+'.png'),Buffer.from(row.png.split(',')[1],'base64'));delete row.png;
   }
   proof.terrainPitchProof=pitch;
  }
  for(const [index,g] of proof.gaps.entries()){
   assert.equal(g.inside,0);assert.ok(g.before>0&&g.after>0);
   for(const phase of ['approach','air','landing']){
    const row=await page.evaluate(({phase,index})=>window.__skyshiftVaultJumpCapture(phase,0,index),{phase,index});
    if(phase==='air'){assert.equal(row.grounded,false);assert.equal(row.launches,1);}
    if(phase==='landing'){assert.equal(row.landings,1);assert.equal(row.rolls,1);assert.equal(row.boosts,1);assert.equal(row.falls,0);}
    await page.screenshot({path:join(out,'rift-'+index+'-'+phase+'.png'),timeout:60000});
   }
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(retiredRequests,[],'retired hull request in Rift');
  assert.equal(await page.evaluate(()=>window.__skyshiftFleetProbe().activeShipId),'manta');
  writeFileSync(join(out,'rift-proof.json'),JSON.stringify(proof,null,2));
 }finally{await riftContext.close();}
 }
 if(vaultMemories.length)writeFileSync(join(out,browserProfile==='all'?'vault-jump-report.json':'vault-jump-'+browserProfile+'-report.json'),JSON.stringify(reports,null,2));
 console.log('SKYSHIFT_VAULT_JUMP_PUBLIC_PROOF '+JSON.stringify(reports));
}finally{await browser?.close();server?.kill('SIGTERM');}
