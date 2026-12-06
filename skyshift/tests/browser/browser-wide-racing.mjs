import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {existsSync,mkdirSync,writeFileSync} from "node:fs";
import {setTimeout as sleep} from "node:timers/promises";
import {chromium} from "playwright-core";
import {PNG} from "pngjs";
const exe=[process.env.CHROME_PATH,"/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium"].filter(Boolean).find(existsSync);
if(!exe)throw Error("Chrome required");
const dir="skyshift-wide-racing-proof";mkdirSync(dir,{recursive:true});
const server=spawn("python3",["-m","http.server","8886","--bind","127.0.0.1","--directory","skyshift/build/dist"],{stdio:"ignore"});
let browser;
try{
 await sleep(600);browser=await chromium.launch({executablePath:exe,headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 for(const [memory,width,height] of [[8,1280,720],[4,780,360]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error"&&/shader|WebGLProgram|INVALID_OPERATION/i.test(m.text()))errors.push(m.text());});
  await page.addInitScript(m=>Object.defineProperty(navigator,"deviceMemory",{configurable:true,get:()=>m}),memory);
  const target="http://127.0.0.1:8886/?track=vault&v=0.30.8&vaultJump=1&gameplay=0.30.12&visualComfort=soft-satin&tunnelStyle=wide&wideSmoke=1&trackRepairSmoke=1&waveSmoke=1&vaultJumpSmoke=1";
  console.log("Wide racing WebGL",memory);
  try{
   await page.goto(target,{waitUntil:"domcontentloaded",timeout:90000});
   await page.waitForFunction(()=>window.__skyshiftBoot?.menuReadyMs!==undefined||window.__skyshiftBoot?.phase==="ready"||window.__skyshiftBoot?.phase==="failed",null,{timeout:40000});
   assert.match(await page.locator("#menu-track-name").textContent(),/WIDE EDITION.*0\.36\.5/);
   await page.locator("#start-btn").click();
   await page.waitForFunction(()=>["ready","failed"].includes(window.__skyshiftBoot?.phase),null,{timeout:300000});
   assert.equal(await page.evaluate(()=>window.__skyshiftBoot.phase),"ready");
   await page.waitForFunction(()=>window.__skyshiftWideRacingProbe&&window.__skyshiftPerfProbe?.().state==="playing",null,{timeout:60000});
   const read=()=>page.evaluate(()=>window.__skyshiftWideRacingProbe());
   const p=await read();assert.equal(p.version,"0.36.5");assert.equal(p.modules.length,10);
   const gate=p.hyperGate;assert.equal(gate.version,"0.36.5");assert.equal(gate.architecture,"native-satin-independent-neon");assert.ok(gate.independentRibbons);assert.equal(gate.channelSeparation,2.1);assert.ok(gate.crownContinuity&&gate.matchingExit);assert.equal(gate.channels,2);assert.deepEqual(gate.rings.map(r=>r.sourcePortal),[324,0]);assert.equal(gate.nativeRingsReused,2);assert.equal(gate.standaloneRings,0);assert.ok(gate.rings[0].station>3350&&gate.rings[0].station<3370);assert.ok(gate.rings[1].station<2);
   assert.equal(gate.line.station,0);assert.equal(gate.line.litCells,24);assert.equal(gate.line.depth,6.6);assert.equal(gate.line.integrated,true);assert.ok(gate.line.compiled>0);assert.ok(p.modules[0].concept.finishArchitecture.vertices>0&&p.modules.at(-1).concept.finishArchitecture.vertices>0);assert.ok(p.modules.slice(1,-1).every(m=>m.concept.finishArchitecture.vertices===0));assert.ok(p.modules.every(m=>m.concept.finishArchitecture.sharedPanelBatch&&m.concept.finishArchitecture.sharedNativeNeon));assert.equal(p.modules.filter(m=>m.concept.finishArchitecture.dualChannel).length,2);assert.ok(p.modules.at(-1).concept.finishArchitecture.detailed&&p.modules.at(-1).concept.finishArchitecture.crownContinuity&&p.modules.at(-1).concept.finishArchitecture.washGain===.15);assert.ok(p.modules[0].concept.finishArchitecture.matchingExit&&p.modules[0].concept.finishArchitecture.detailed);
   assert.ok(gate.sign.bottom>12&&gate.sign.visible&&gate.sign.brand===false&&gate.sign.font===152&&gate.sign.width===20.4&&gate.sign.darkGlass&&gate.sign.inset&&gate.sign.ripple&&gate.triangles===2);assert.equal(gate.addedLights,0);assert.equal(gate.addedPasses,0);assert.equal(gate.addedColliders,0);
   assert.equal(gate.bodyRoughness,p.design.material.tunnelRoughness);assert.equal(gate.meshes,1);
   const finishVisibility=await page.evaluate(()=>window.__skyshiftFinishVisibility());
   writeFileSync(dir+"/"+memory+"gb-finish-visibility.json",JSON.stringify(finishVisibility,null,2));
   assert.equal(finishVisibility.length,60);assert.equal(finishVisibility.filter(s=>s.lead===0).length,20);
   assert.ok(finishVisibility.filter(s=>s.lead===0).every(s=>s.clear),JSON.stringify(finishVisibility.filter(s=>s.lead===0&&!s.clear)));
   // Approach rays are recorded for visual triage; they are not a claim
   // of full GPU ripple or arbitrary camera angle coverage.
   console.log("Hyper Gate approach visibility",finishVisibility.filter(s=>s.lead>0&&s.clear).length,"/40");
   assert.equal(p.cinematicWave.version,"0.32.0");assert.equal(p.cinematicWave.addedPasses,0);assert.equal(p.cinematicWave.addedLights,0);
   assert.ok(p.cinematicWave.compiledMaterials>0);
   assert.equal(p.cinematicWave.propagationVersion,"0.33.0");assert.equal(p.cinematicWave.propagation,1);assert.equal(p.cinematicWave.comfortVersion,"0.35.7");assert.equal(p.cinematicWave.comfort,1);assert.equal(p.cinematicWave.whiteScale,.18);
   for(const role of ["wall","road","shoulder","inlay","emitter"])assert.ok(p.cinematicWave.propagationRoles[role]>0,JSON.stringify(p.cinematicWave));
   assert.ok(p.cinematicWave.roughnessMaterials>=2,JSON.stringify(p.cinematicWave));
   assert.equal(p.physicalWidth,31.32);assert.equal(p.roadLayout.version,"0.35.7");
   assert.equal(p.roadLayout.width,31.32);assert.equal(p.roadLayout.chevronPitch,27.2);assert.equal(p.roadLayout.chevronWidth,2.8);assert.equal(p.roadLayout.chevronEmission,1.24);assert.equal(p.roadLayout.roadLanguage,1);
   assert.equal(p.roadLayout.readability,1);assert.equal(p.roadLayout.centerWidth,15.6);
   assert.equal(p.roadLayout.innerGuide,7.8);assert.equal(p.roadLayout.outerGuide,13.8);
   assert.equal(p.roadLayout.arrowColorRole,"highlight");
   assert.ok(p.modules.every(m=>m.concept.cadence.trimmedFloorMount&&m.concept.cadence.nativeBatches.some(b=>b.name.includes("graphite L mount")&&b.drawn*4===b.full)));
   assert.ok(p.modules.every(m=>m.concept.cadence.alignedFoot&&m.concept.cadence.trimmedRibFoot));
   assert.ok(p.modules.every(m=>m.concept.cadence.trimmedFootSpill&&m.concept.cadence.nativeBatches.some(b=>b.name.includes("original joined amber arch feet")&&b.drawn<b.full/2)));
   assert.ok(Math.abs(p.roadLayout.edgeSpillCenter-14.46)<1e-8);assert.equal(p.roadLayout.edgeSpillRadius,3.05);assert.equal(p.roadLayout.edgeSpillRestored,1);assert.equal(p.roadLayout.boostFrameRole,"highlight");assert.equal(p.roadLayout.boostFrameHex,p.roadLayout.hexFrom);
   assert.equal(p.roadLayout.finish,1);assert.equal(p.richAtmosphere.enabled,true);
   assert.equal(p.richAtmosphere.profile.wallTint,.036);assert.equal(p.richAtmosphere.profile.roofTint,.030);
   assert.equal(p.richAtmosphere.profile.floorTint,.014);assert.equal(p.material.uniforms.uLabTunnelSaturation,1.4);
   assert.equal(p.lighting.uniforms.uStudioRich0352,1);assert.ok(p.modules.every(m=>m.concept.chromatic.richAtmosphere===1));
   assert.ok(p.roadLayout.compiled>0);assert.equal(p.roadLayout.addedTriangles,0);assert.equal(p.roadLayout.addedPasses,0);
   assert.ok(p.deckAudit.authoritative&&p.deckAudit.maxWidthError<.005&&p.deckAudit.maxPositionError<.05,JSON.stringify(p.deckAudit));
   assert.ok(p.deckAudit.samples.every(s=>Math.abs(s.actualWidth-31.32)<.005));
   assert.equal(p.ripple.version,"0.34.1");assert.equal(p.ripple.enabled,true);
   assert.equal(p.ripple.addedTriangles,0);assert.equal(p.ripple.addedPasses,0);assert.equal(p.ripple.physicsChanged,false);
   for(const role of ["panels","shell","arches","inlays","deck","rail","native"])assert.ok(p.ripple.roles[role]>0,JSON.stringify(p.ripple));
   assert.equal(p.ripple.attributeBytes,p.ripple.vertices*8);assert.ok(p.ripple.compiled>0);
   assert.ok(p.ripple.baseMaxShift>2.4&&p.ripple.baseMaxShift<12,JSON.stringify(p.ripple));assert.equal(p.ripple.maxShift,2*p.ripple.baseMaxShift);
   assert.equal(p.ripple.profile.rise,2.16);assert.equal(p.ripple.profile.compression,.264);assert.equal(p.ripple.gain,2);
   assert.ok(p.ripple.dynamicNormalMaterials>=2);assert.equal(p.ripple.baseline,false);
   for(const role of ["twin","road","emitter"])assert.ok(p.cinematicWave.roles[role]>0,JSON.stringify(p.cinematicWave));
   assert.equal(p.manta.version,"0.31.9");assert.equal(p.manta.physicsChanged,false);
   assert.equal(p.manta.baseHullDrawCalls,11);assert.ok(p.manta.geometryTriangles<=1800);
   assert.deepEqual(p.manta.sockets,[[-1.99,.035,2.52],[1.99,.035,2.52]]);
   assert.equal(p.manta.additionalLights,0);assert.equal(p.manta.additionalTextures,0);
   assert.equal(p.manta.finish.titanium.roughness,.52);assert.equal(p.manta.finish.chamfer.roughness,.46);
   assert.equal(p.manta.finish.chamfer.clearcoat,.03);
   assert.deepEqual(p.design.wide,{width:120,height:85,flat:30});assert.equal(p.design.material.roadRoughness,.84);assert.equal(p.material.uniforms.uLabRoadRoughness,.84);assert.equal(p.material.uniforms.uLabRoadMetalness,.78);assert.equal(p.material.uniforms.uLabRoadDirectSpecular,.64);assert.equal(p.material.uniforms.uLabRoadIndirectSpecular,.7);
   assert.ok(p.modules.every(m=>m.wide.active&&m.wide.vertices>0&&m.concept.cadence.mode==="half"&&m.concept.cadence.drawnArches*2===m.concept.cadence.sourceArches));
   assert.ok(p.modules.every(m=>{const s=m.concept.smoothVault,f=m.concept.finishArchitecture;
    const total=f.archRanges.reduce((n,a)=>n+a.count,0),drawn=f.archRanges.filter((a,i)=>i%2===0).reduce((n,a)=>n+a.count,0);
    return s.enabled&&s.archVertices===total&&s.ribVertices===3720&&s.ribCoatShared&&s.addedDrawBatches===0&&m.concept.cadence.indexCount===drawn&&m.concept.hybrid.panelTriangles<75000&&(f.corrected?f.separateRibbons.length===2&&f.lensClearance===.10&&total>3360&&drawn>1680:total===3360&&drawn===1680);
   }));
   assert.equal(p.modules[3].concept.slash.fields,0);
   assert.ok(p.modules.every(m=>{const g=m.concept.guide;return String(g.facets)==="7,23"&&g.policy==="relaxed-grade-chord-accent-exclusion"&&g.cadence==="half-lap"&&g.glow==="shared-hex-stroke"&&g.colorRole==="highlight"&&g.active===(g.spans.length>0)&&g.newDrawBatches===Number(g.active)&&(g.vertices>0)===g.active&&m.concept.wallHex.profile==="shield-hollow"&&m.concept.wallHex.hollow;}));
   assert.deepEqual(p.modules.map(m=>m.concept.guide.eligibleCount),[5,6,6,1,7,5,6,6,5,7]);
   assert.deepEqual(p.modules.map(m=>m.concept.guide.spans.length),[3,3,3,0,4,2,3,3,3,3]);
   assert.equal(p.modules.reduce((n,m)=>n+m.concept.guide.spans.length,0),27);
   assert.ok(p.modules.every(m=>m.concept.guide.vertices===288*m.concept.guide.spans.length));
   for(const m of p.modules)for(const g of m.concept.guide.spans){
    assert.ok(!m.concept.slash.bays.some(b=>g.start<b.span[1]+2&&g.end>b.span[0]-2));
    const a=m.module.start+g.start*m.module.scale-2,z=m.module.start+g.end*m.module.scale+2;
    assert.ok(a>=1360||z<=1085);
   }
   assert.equal(p.lighting.uniforms.uStudioWideGuide,1);
   assert.ok(p.modules.every(m=>m.concept.chromatic.enabled&&m.concept.chromatic.addedLights===0&&m.concept.chromatic.addedPasses===0));
   assert.equal(p.design.lights.guide,true); // owner-approved harmonized guide
   assert.equal(p.lighting.uniforms.uStudioGuide,1);
   assert.ok(p.lighting.counts.guide>=10);
   assert.equal(p.modules.reduce((n,m)=>n+m.concept.slash.fields,0),14);
   const bays=p.modules.flatMap(m=>m.concept.slash.bays);
   assert.deepEqual(bays.map(b=>b.hexSide),Array.from({length:14},(_,i)=>i%2===0?-1:1));
   for(const m of p.modules){const sides=m.concept.inlayGeometrySides;
    for(const side of [-1,1]){const k=side<0?"left":"right";assert.equal(sides.hex[k]>0,m.concept.slash.bays.some(b=>b.hexSide===side));assert.equal(sides.slash[k]>0,m.concept.slash.bays.some(b=>b.hexSide===-side));}
   }
   const poses=[];
   for(const station of [30,338,342,410,718,1120,1215,1698,2900,3335,3350,3360,3390]){
    const pose=await page.evaluate(s=>window.__skyshiftTrackRepairTeleport(s),station);
    assert.equal(pose.track,"vault");assert.equal(pose.finishS,3400);assert.ok(pose.withinPhysicalRoll);
    await page.waitForTimeout(300);
    const bytes=await page.screenshot({path:dir+"/"+memory+"gb-"+station+".png",timeout:60000});const png=PNG.sync.read(bytes);
    let peak=0;for(let i=0;i<png.data.length;i+=4)peak=Math.max(peak,png.data[i],png.data[i+1],png.data[i+2]);assert.ok(peak>12,"black frame");
    poses.push(pose);
   }
   if(memory===8){
    await page.evaluate(()=>window.__skyshiftTrackRepairTeleport(30));
    const proof=await page.evaluate(()=>{const p=window.__skyshiftColorWaveProof();return {zones:p.zones.map(z=>({stage:z.stage,wideStages:z.wideStages,wideChromatic:z.wideChromatic,wideRoadLayout:z.wideRoadLayout,palette:z.palette,png:z.png})),transition:p.transition};});
    const wave=proof.zones;assert.equal(wave.length,9);assert.ok(wave.every(z=>z.wideStages?.length===10&&z.wideStages.every(s=>s===z.stage)));
    for(const z of wave)assert.ok(z.wideChromatic.length===10&&z.wideChromatic.every(c=>c.enabled&&c.waveActive===0&&c.primaryFrom===z.palette.primary&&c.secondaryFrom===z.palette.secondary&&c.highlightFrom===z.palette.highlight));
    for(const z of wave){assert.equal(z.wideRoadLayout.boostFrameRole,"highlight");assert.equal(z.wideRoadLayout.boostFrameHex,z.palette.highlight);assert.equal(z.wideRoadLayout.hexFrom,z.palette.highlight);assert.equal(z.wideRoadLayout.hexActive,0);}
    assert.equal(proof.transition.wideRoadLayout.hexActive,1);
    assert.equal(proof.transition.wideRoadLayout.hexFront,proof.transition.front);
    assert.ok(proof.transition.wideChromatic.every(c=>c.highlightFrom===proof.transition.wideRoadLayout.hexFrom));
    assert.deepEqual([wave[6].palette.primary,wave[6].palette.secondary,wave[6].palette.highlight],[0xff583d,0xffbd35,0x27e9db]);
    assert.ok(proof.transition.wideChromatic.every(c=>c.waveActive===1&&c.front===proof.transition.front));
    const cinematic=proof.transition.cinematicComparison;
     const edge=proof.transition.edgeComparison;
     assert.equal(edge.previousLayout.edgeSpillRestored,0);assert.equal(edge.previousLayout.edgeSpillRadius,1.75);
     assert.equal(edge.beforeWork.calls,edge.afterWork.calls);assert.equal(edge.beforeWork.triangles,edge.afterWork.triangles);
     writeFileSync(dir+"/8gb-edge-0356-before.png",Buffer.from(edge.before.split(",")[1],"base64"));
     writeFileSync(dir+"/8gb-edge-0357-after.png",Buffer.from(edge.after.split(",")[1],"base64"));
     assert.equal(cinematic.previousWaveComfortProfile.whiteScale,.44);
     assert.equal(cinematic.previousWaveComfortProfile.whiteWidthScale,1);
     assert.equal(cinematic.previousWaveComfortProfile.comfort,0);
     assert.equal(cinematic.previousWaveComfortWork.calls,cinematic.rippleWork.calls);
     assert.equal(cinematic.previousWaveComfortWork.triangles,cinematic.rippleWork.triangles);
     assert.notEqual(cinematic.previousWaveComfortPng,cinematic.ripplePng,"Comfort wave must change the matched moving front");
     writeFileSync(dir+"/8gb-wave-0356-before.png",Buffer.from(cinematic.previousWaveComfortPng.split(",")[1],"base64"));
     writeFileSync(dir+"/8gb-wave-0357-after.png",Buffer.from(cinematic.ripplePng.split(",")[1],"base64"));
    assert.equal(cinematic.previousLanguageLayout.roadLanguage,0);
    assert.equal(cinematic.previousLanguageLayout.chevronPitch,20);
    assert.equal(cinematic.previousLanguageLayout.chevronWidth,1.9);
    assert.equal(cinematic.previousLanguageLayout.hexFrom,proof.transition.wideRoadLayout.hexFrom);
    assert.equal(cinematic.previousLanguageLayout.hexTo,proof.transition.wideRoadLayout.hexTo);
    assert.equal(cinematic.previousLanguageWork.calls,cinematic.rippleWork.calls);
    assert.equal(cinematic.previousLanguageWork.triangles,cinematic.rippleWork.triangles);
    const oldLanguage=PNG.sync.read(Buffer.from(cinematic.previousLanguagePng.split(",")[1],"base64"));
    const newLanguage=PNG.sync.read(Buffer.from(cinematic.ripplePng.split(",")[1],"base64"));
    assert.equal(oldLanguage.width,newLanguage.width);assert.equal(oldLanguage.height,newLanguage.height);
    let languagePixels=0;
    for(let i=0;i<oldLanguage.data.length;i+=4){
     const x=(i/4%oldLanguage.width)/oldLanguage.width,y=Math.floor(i/4/oldLanguage.width)/oldLanguage.height;
     if(y<.48||x<.30||x>.70)continue;
     if(Math.max(Math.abs(oldLanguage.data[i]-newLanguage.data[i]),Math.abs(oldLanguage.data[i+1]-newLanguage.data[i+1]),Math.abs(oldLanguage.data[i+2]-newLanguage.data[i+2]))>4)languagePixels++;
    }
    assert.ok(languagePixels>20,"Road language must visibly change central lower frame: "+languagePixels);
    writeFileSync(dir+"/8gb-road-0354-before.png",Buffer.from(cinematic.previousLanguagePng.split(",")[1],"base64"));
    writeFileSync(dir+"/8gb-road-0355-after.png",Buffer.from(cinematic.ripplePng.split(",")[1],"base64"));
    assert.equal(cinematic.rippleWork.calls,cinematic.previousRoadWork.calls);
    assert.equal(cinematic.rippleWork.triangles,cinematic.previousRoadWork.triangles);
    const oldRoad=PNG.sync.read(Buffer.from(cinematic.previousRoadPng.split(",")[1],"base64"));
    const newRoad=PNG.sync.read(Buffer.from(cinematic.ripplePng.split(",")[1],"base64"));
    assert.equal(oldRoad.width,newRoad.width);assert.equal(oldRoad.height,newRoad.height);
    let roadChanged=0;
    for(let i=0;i<oldRoad.data.length;i+=4){
     if(Math.floor(i/4/oldRoad.width)<oldRoad.height*.55)continue;
     const d=Math.max(Math.abs(oldRoad.data[i]-newRoad.data[i]),Math.abs(oldRoad.data[i+1]-newRoad.data[i+1]),Math.abs(oldRoad.data[i+2]-newRoad.data[i+2]));
     if(d>4)roadChanged++;
    }
    assert.ok(roadChanged>100,"Road readability must change visible lower frame: "+roadChanged);
    const oldFinish=PNG.sync.read(Buffer.from(cinematic.previousFinishPng.split(",")[1],"base64"));
    const oldAtmosphere=PNG.sync.read(Buffer.from(cinematic.previousAtmospherePng.split(",")[1],"base64"));
    for(const [old,work,region,label] of [[oldFinish,cinematic.previousFinishWork,"lower","road"],[oldAtmosphere,cinematic.previousAtmosphereWork,"upper","atmosphere"]]){
     assert.equal(work.calls,cinematic.rippleWork.calls);assert.equal(work.triangles,cinematic.rippleWork.triangles);
     assert.equal(old.width,newRoad.width);assert.equal(old.height,newRoad.height);
     let changed=0;
     for(let i=0;i<old.data.length;i+=4){
      const y=Math.floor(i/4/old.width)/old.height;
      if(region==="upper"?y>.48:y<.55)continue;
      if(Math.max(Math.abs(old.data[i]-newRoad.data[i]),Math.abs(old.data[i+1]-newRoad.data[i+1]),Math.abs(old.data[i+2]-newRoad.data[i+2]))>4)changed++;
     }
     assert.ok(changed>100,"0.35.2 "+label+" must visibly differ: "+changed);
    }
    writeFileSync(dir+"/8gb-road-0353-before.png",Buffer.from(cinematic.previousFinishPng.split(",")[1],"base64"));
    writeFileSync(dir+"/8gb-atmosphere-0352-before.png",Buffer.from(cinematic.previousAtmospherePng.split(",")[1],"base64"));
    writeFileSync(dir+"/8gb-finish-0353-after.png",Buffer.from(cinematic.ripplePng.split(",")[1],"base64"));
    writeFileSync(dir+"/8gb-road-0351-before.png",Buffer.from(cinematic.previousRoadPng.split(",")[1],"base64"));
    writeFileSync(dir+"/8gb-road-0351-after.png",Buffer.from(cinematic.ripplePng.split(",")[1],"base64"));
    assert.equal(cinematic.rippleProfile.version,"0.34.1");
    assert.equal(cinematic.rippleProfile.active,1);
    assert.ok(Math.abs(cinematic.rippleProfile.front-((proof.transition.front%3400)+3400)%3400)<1e-6);
    assert.equal(cinematic.rippleWork.calls,cinematic.materialWork.calls);
    assert.equal(cinematic.rippleWork.triangles,cinematic.materialWork.triangles);
    const still=PNG.sync.read(Buffer.from(cinematic.materialPng.split(",")[1],"base64"));
    const ripple=PNG.sync.read(Buffer.from(cinematic.ripplePng.split(",")[1],"base64"));
    assert.equal(still.width,ripple.width);assert.equal(still.height,ripple.height);
    const ripplePixels=[0,0];
    for(let i=0;i<still.data.length;i+=4){
     const d=Math.max(Math.abs(still.data[i]-ripple.data[i]),Math.abs(still.data[i+1]-ripple.data[i+1]),Math.abs(still.data[i+2]-ripple.data[i+2]));
     if(d>4)ripplePixels[Math.floor(i/4/still.width)<still.height*.5?0:1]++;
    }
    assert.ok(ripplePixels.every(n=>n>20),"Geometry-only ripple must affect tunnel and road: "+ripplePixels);
    assert.equal(cinematic.rippleWork.calls,cinematic.baselineRippleWork.calls);
    assert.equal(cinematic.rippleWork.triangles,cinematic.baselineRippleWork.triangles);
    assert.equal(cinematic.rippleProfile.baseline,false);assert.ok(cinematic.rippleProfile.dynamicNormalMaterials>=2);
    const baseline=PNG.sync.read(Buffer.from(cinematic.baselineRipplePng.split(",")[1],"base64"));
    assert.equal(baseline.width,ripple.width);assert.equal(baseline.height,ripple.height);
    const amplifiedPixels=[0,0];
    for(let i=0;i<baseline.data.length;i+=4){
     const d=Math.max(Math.abs(baseline.data[i]-ripple.data[i]),Math.abs(baseline.data[i+1]-ripple.data[i+1]),Math.abs(baseline.data[i+2]-ripple.data[i+2]));
     if(d>4)amplifiedPixels[Math.floor(i/4/baseline.width)<baseline.height*.5?0:1]++;
    }
    assert.ok(amplifiedPixels.every(n=>n>20),"Amplified waveform must visibly differ from 0.33.1: "+amplifiedPixels);
    assert.equal(cinematic.rippleProfile.gain,2);
    assert.equal(cinematic.rippleWork.calls,cinematic.singleGainWork.calls);
    assert.equal(cinematic.rippleWork.triangles,cinematic.singleGainWork.triangles);
    const single=PNG.sync.read(Buffer.from(cinematic.singleGainPng.split(",")[1],"base64"));
    assert.equal(single.width,ripple.width);assert.equal(single.height,ripple.height);
    const doublePixels=[0,0];
    for(let i=0;i<single.data.length;i+=4){
     const d=Math.max(Math.abs(single.data[i]-ripple.data[i]),Math.abs(single.data[i+1]-ripple.data[i+1]),Math.abs(single.data[i+2]-ripple.data[i+2]));
     if(d>4)doublePixels[Math.floor(i/4/single.width)<single.height*.5?0:1]++;
    }
    assert.ok(doublePixels.every(n=>n>20),"Double gain must visibly differ from 0.34.0: "+doublePixels);
    writeFileSync(dir+"/8gb-wave-0341-single-gain.png",Buffer.from(cinematic.singleGainPng.split(",")[1],"base64"));
    writeFileSync(dir+"/8gb-wave-0341-double-gain.png",Buffer.from(cinematic.ripplePng.split(",")[1],"base64"));
    writeFileSync(dir+"/8gb-wave-0341-before.png",Buffer.from(cinematic.baselineRipplePng.split(",")[1],"base64"));
    writeFileSync(dir+"/8gb-wave-0341-after.png",Buffer.from(cinematic.ripplePng.split(",")[1],"base64"));
    writeFileSync(dir+"/8gb-wave-0341-material-only.png",Buffer.from(cinematic.materialPng.split(",")[1],"base64"));
    writeFileSync(dir+"/8gb-wave-0341-ripple.png",Buffer.from(cinematic.ripplePng.split(",")[1],"base64"));
    assert.equal(cinematic.profile.version,"0.32.0");
    assert.equal(cinematic.profile.lead,90);assert.ok(cinematic.profile.trail>=102&&cinematic.profile.trail<=144);
    assert.equal(cinematic.profile.whiteScale,.18);assert.equal(cinematic.profile.whiteWidthScale,1.5);
    assert.notEqual(cinematic.refinedPng,cinematic.classicPng,"Cinematic wave must visibly alter the matched transition frame");
    assert.equal(cinematic.refinedWork.calls,cinematic.classicWork.calls);assert.equal(cinematic.refinedWork.triangles,cinematic.classicWork.triangles);
    assert.equal(cinematic.profile.propagationVersion,"0.33.0");
    assert.equal(cinematic.refinedWork.calls,cinematic.previousWork.calls);assert.equal(cinematic.refinedWork.triangles,cinematic.previousWork.triangles);
    const prev=PNG.sync.read(Buffer.from(cinematic.previousPng.split(",")[1],"base64")),next=PNG.sync.read(Buffer.from(cinematic.refinedPng.split(",")[1],"base64"));
    assert.equal(prev.width,next.width);assert.equal(prev.height,next.height);
    const changed=[0,0];
    for(let i=0;i<prev.data.length;i+=4){
     const d=Math.max(Math.abs(prev.data[i]-next.data[i]),Math.abs(prev.data[i+1]-next.data[i+1]),Math.abs(prev.data[i+2]-next.data[i+2]));
     if(d>4)changed[Math.floor(i/4/prev.width)<prev.height*.5?0:1]++;
    }
    assert.ok(changed.every(n=>n>20),"Material wave must visibly affect upper tunnel and lower deck: "+changed);
    writeFileSync(dir+"/8gb-wave-0330-before.png",Buffer.from(cinematic.previousPng.split(",")[1],"base64"));
    writeFileSync(dir+"/8gb-wave-0330-after.png",Buffer.from(cinematic.refinedPng.split(",")[1],"base64"));
    writeFileSync(dir+"/8gb-wave-0320-classic.png",Buffer.from(cinematic.classicPng.split(",")[1],"base64"));
    writeFileSync(dir+"/8gb-wave-0320-refined.png",Buffer.from(cinematic.refinedPng.split(",")[1],"base64"));
    for(const z of wave)writeFileSync(dir+"/8gb-chromatic-zone-"+(z.stage+1)+".png",Buffer.from(z.png.split(",")[1],"base64"));
    writeFileSync(dir+"/8gb-chromatic-wave.png",Buffer.from(proof.transition.png.split(",")[1],"base64"));
   }
   const final=await read();assert.equal(final.roadLayout.edgeSpillRestored,1);assert.equal(final.cinematicWave.comfort,1);assert.equal(final.roadLayout.roadLanguage,1);assert.equal(final.roadLayout.finish,1);assert.equal(final.richAtmosphere.enabled,true);assert.ok(final.material.compiled.road>0&&final.lighting.compiled["concept-arch"]>0&&final.lighting.compiled.conceptSurface>0&&final.lighting.compiled.chromaticFloor>0);
   assert.ok(final.lighting.compiled.guide>0&&final.modules.some(m=>m.concept.compiled[4]>0),"Approved seam guide did not compile in the rendered race");
   assert.ok(!errors.length,errors.join("\n"));writeFileSync(dir+"/"+memory+"gb-proof.json",JSON.stringify({poses,profile:final},null,2));
  }catch(e){const state=await page.evaluate(()=>({boot:window.__skyshiftBoot,error:document.querySelector("#error")?.textContent,url:location.href})).catch(()=>null);writeFileSync(dir+"/"+memory+"gb-failure.json",JSON.stringify({state,errors,message:String(e)},null,2));await page.screenshot({path:dir+"/"+memory+"gb-failure.png",timeout:10000}).catch(()=>{});throw e;}
  finally{await page.close();}
 }
}finally{await browser?.close();server.kill();}
