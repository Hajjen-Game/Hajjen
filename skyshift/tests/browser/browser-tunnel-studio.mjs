import {spawn} from "node:child_process";import {existsSync,mkdirSync,writeFileSync} from "node:fs";import {setTimeout as sleep} from "node:timers/promises";import {chromium} from "playwright-core";import {PNG} from "pngjs";
const exe=[process.env.CHROME_PATH,"/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium"].filter(Boolean).find(existsSync);if(!exe)throw Error("Chrome required");
const server=spawn("python3",["-m","http.server","8883","--bind","127.0.0.1","--directory","skyshift/build/dist"],{stdio:"ignore"});
const dir="skyshift-tunnel-studio-proof";mkdirSync(dir,{recursive:true});let browser;const report=[];
try{await sleep(600);browser=await chromium.launch({executablePath:exe,headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
for(const [quality,section,width,height] of [["high","entry",1280,720],["low","bend",768,345],["low","jump",768,345]]){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:quality==="low"&&section==="bend"?2:1,acceptDownloads:true});const errors=[],requests=[];
 console.log("Studio WebGL",quality,section,width,height);
 page.on("pageerror",e=>errors.push(e.stack??e.message));
 page.on("console",m=>{if(m.type()==="error"){const loc=m.location();errors.push(m.text()+" | "+(loc.url||"unknown URL")+":"+loc.lineNumber);}});
 page.on("request",r=>requests.push(r.url()));
 page.on("response",r=>{if(r.status()>=400)errors.push("HTTP "+r.status()+" "+r.url());});
 page.on("requestfailed",r=>errors.push("Request failed "+r.url()+" "+r.failure()?.errorText));
 await page.goto("http://127.0.0.1:8883/studio/?studioSmoke=1&quality="+quality+"&section="+section);
 await page.waitForFunction(()=>window.__skyshiftStudioProbe||document.querySelector("#status").textContent.includes("kunde inte"),null,{timeout:180000});
 const probe=()=>page.evaluate(()=>window.__skyshiftStudioProbe?.());
 const baseline=await probe();if(!baseline?.satin?.active||!baseline.pmrem.active||baseline.pmrem.shipMaterials!==0||baseline.modules!==1||!baseline.satin.compiled.tunnel||!baseline.satin.compiled.road||!baseline.satin.compiled.source||!baseline.lighting.compiled.fixture||!baseline.lighting.compiled["arch-guide"])throw Error("Studio actual shared rendering failed "+JSON.stringify({baseline,errors,status:await page.locator("#status").textContent()}));
 if(requests.some(r=>/\/bundles\/(?:game-v0210|boot-v0210)/.test(r)))throw Error("Studio requested race boot");
 const screenshot=async name=>{
  const data=await page.evaluate(()=>window.__skyshiftStudioFrame());
  if(!data.startsWith("data:image/png;base64,"))throw Error("WebGL capture not available");
  const bytes=Buffer.from(data.slice("data:image/png;base64,".length),"base64");
  writeFileSync(dir+"/"+quality+"-"+section+"-"+name+".png",bytes);
  const png=PNG.sync.read(bytes);
  if(png.width<1||png.height<1)throw Error("Empty WebGL output");
  return png;
 };
 if(baseline.version!=="1.3.25"||!baseline.lighting.compiled.substrate||!baseline.lighting.compiled.physical||!baseline.lighting.compiled.road||!baseline.lighting.counts.crown)throw Error("missing isolation layers "+JSON.stringify(baseline.lighting));
 const before=await screenshot("soft-satin");
 const pq=baseline.previewQuality;
 if(!pq||pq.antialiasing!=="SMAA"||Math.abs(pq.ratio-pq.internalRatio)>.001||Math.abs(baseline.canvas.width-pq.cssWidth*pq.ratio)>1.1||Math.abs(baseline.canvas.height-pq.cssHeight*pq.ratio)>1.1)throw Error("Studio composer DPI mismatch "+JSON.stringify(pq));
 if(quality==="low"&&section==="bend"&&pq.ratio<=1)throw Error("High DPI low profile remained at CSS resolution");
 const peak=png=>{let max=0;for(let i=0;i<png.data.length;i+=4)max=Math.max(max,png.data[i],png.data[i+1],png.data[i+2]);return max;};
 if(peak(before)<=3)throw Error("Normal WebGL capture is black; cannot use for isolation proof");
 // Confirm actual dark output, not merely checkbox states, then restore.
 await page.locator("#all-off").click();await page.waitForTimeout(300);
 const black=await screenshot("all-off"),max=peak(black),offState=await probe();
 console.log("Studio blackout",quality,section,max,"errors",JSON.stringify(errors));
 if(max>3||offState.isolation!=="off"||Object.entries(offState.lighting.uniforms).some(([k,v])=>k!=="uStudioGain"&&v!==0)||offState.pmrem.strength!==0)throw Error("All Lights Off is not dark "+max+" "+JSON.stringify({offState,errors}));
 await page.locator("[data-solo=crown]").click();await page.waitForTimeout(300);
 const crown=await screenshot("solo-crown");const isolated=await probe();
 const crownMax=peak(crown);
 if(crownMax<=3||isolated.isolation!=="crown"||isolated.lighting.uniforms.uStudioCrown!==1||isolated.lighting.uniforms.uStudioArch!==0||isolated.pmrem.strength!==0)throw Error("crown isolation not verified "+JSON.stringify(isolated.lighting.uniforms));
 await page.locator("#normal-lights").click();await page.waitForTimeout(200);
 const normal=await probe();if(normal.isolation!=="normal"||normal.lighting.uniforms.uStudioArch!==1||normal.pmrem.strength!==1||peak(await screenshot("restored"))<=3)throw Error("normal restoration failed");
 await page.locator("#inspect-toggle").click();
 // Use real pointer events. A fixed lower-center ray can legitimately miss
 // the road at the Vault jump gap. Inspect roof and side-wall rays too.
 const canvasBox=await page.locator("#canvas").boundingBox(),inspections=[];
 if(!(await probe()).inspecting)throw Error("inspection mode not active");
 for(const [x,y] of [[.5,.20],[.25,.4],[.75,.4],[.5,.65],[.5,.35],[.15,.5],[.85,.5]]){
  const beforeClick=await probe();
  await page.mouse.click(canvasBox.x+canvasBox.width*x,canvasBox.y+canvasBox.height*y);
  const state=await probe(),label=await page.locator("#inspect-result").textContent(),hit=state.lastInspection;
  if(state.inspectionAttempts!==beforeClick.inspectionAttempts+1)throw Error("Canvas pointer did not reach inspector "+JSON.stringify({quality,section,x,y,state:state.inspecting}));
  inspections.push({x,y,hit,label});
  if(hit){
   if(!hit.name||!hit.role||!Number.isFinite(hit.distance)||hit.distance<0||!baseline.lighting.inventory.some(m=>m.name===hit.name&&m.type===hit.type)||!label.includes(hit.name)||!label.includes(hit.type))throw Error("Invalid actual geometry inspection "+JSON.stringify(inspections));
  }else if(!label.includes("Ingen tunnelgeometri"))throw Error("Empty ray must report no hit "+label);
 }
 console.log("Studio inspection",quality,section,JSON.stringify(inspections));
 if(!inspections.some(i=>i.hit))throw Error("Inspector did not identify any real geometry "+JSON.stringify({quality,section,inspections}));
 await page.locator("#inspect-close").click();
 if((await probe()).inspecting)throw Error("inspection mode did not close");

 await page.locator("[data-tab=design]").click();
 await page.locator("#open-roof").check();
 const roofLayout=(await probe()).layout;
 if(!roofLayout.openRoof||roofLayout.roofRemoved<=0||roofLayout.hexRemoved!==0||!roofLayout.sharedCoat)throw Error("roof geometry not removed from shared mesh "+JSON.stringify(roofLayout));
 await screenshot("open-roof");
 await page.locator("#hex-wall").check();
 const hexLayout=(await probe()).layout;
 if(hexLayout.hexRemoved<=0||!hexLayout.hexVisible||hexLayout.hexCells<8)throw Error("hex geometry not installed "+JSON.stringify(hexLayout));
 await page.locator("#layout-focus").click();const hexImage=await screenshot("hex-wall");
 await page.locator("#hex-wall").uncheck();const originalWall=await screenshot("hex-wall-off");
 let hexDelta=0;for(let i=0;i<hexImage.data.length;i+=4)hexDelta+=Math.abs(hexImage.data[i]-originalWall.data[i])+Math.abs(hexImage.data[i+1]-originalWall.data[i+1])+Math.abs(hexImage.data[i+2]-originalWall.data[i+2]);
 if(hexDelta===0)throw Error("hex toggle did not change focused WebGL pixels");
 await page.locator("#layout-original").click();
 const restoredLayout=(await probe()).layout;
 if(restoredLayout.roofRemoved||restoredLayout.hexRemoved||restoredLayout.hexVisible||!restoredLayout.originalIndex)throw Error("layout did not restore original geometry");
 await page.locator("#camera-reset").click();
 await page.locator("#concept-six").click();await page.locator("#concept-focus").click();
 const twin=(await probe()).concept;
 if(!twin.active||!twin.originalHidden||twin.fields!==2||twin.cellsPerSide<5||twin.spineSegments<9||twin.meshes!==4)throw Error("Twin Hex geometry unavailable "+JSON.stringify(twin));
 const preset=await probe();
 for(const role of ["guide","roof","wall","practical","roofBounce","wallBounce","portalBounce","coveBounce","coldGGX","warmGGX","pmrem","roadNative","roadCeiling","roadCinematic","other"]){
  const uniform="uStudio"+role[0].toUpperCase()+role.slice(1);
  if(preset.design.lights[role]!==false||preset.lighting.uniforms[uniform]!==0||await page.locator("#light-"+role).isChecked())throw Error("Concept preset did not uncheck/gate "+role);
 }
 if(preset.design.sourceGain!==.76||preset.satin.profile.bloomStrength!==.50)throw Error("Concept brightness preset not applied");
 const twinFrame=await screenshot("concept6");
 const verifySeams=async label=>{const samples=await page.evaluate(()=>window.__skyshiftStudioSeamVisibility());if(samples.length!==6||samples.some(s=>!s.clear)||new Set(samples.map(s=>s.triangle)).size<4)throw Error("Panel occludes integrated seam "+label+" "+JSON.stringify(samples));console.log("Integrated seam clearance",quality,section,label,JSON.stringify(samples));};
 await verifySeams("concept6");
 if(twin.seam.spans<12||Math.abs(twin.seam.longest-11.6)>1e-5)throw Error("Seam strip length lost");
 if(twin.hexRadius!==2.40||!twin.neonHarmonized||!twin.archProfile.active||!twin.archProfile.footUnchanged||twin.archProfile.coreWidth!==.52||twin.archProfile.haloWidth!==3.20||twin.archProfile.glow.hotEnergy!==3.60||twin.recessDepth<.40||!twin.recessedReveal)throw Error("Unified arch/recess unavailable "+JSON.stringify(twin));
 if(!twin.beveledPanels||twin.distanceFiltering!=="coverage-lod"||twin.hexSpans[1][0]<=twin.hexSpans[0][1])throw Error("Concept 5 layout missing");
 await page.locator("#back").click();await page.locator("#back").click();await screenshot("concept5-distance");await page.locator("#concept-focus").click();
 const transfer=(await probe()).concept;if(transfer.shader!=="skyshield-0305-surface-transfer"||transfer.wallMaterial!=="MeshPhysicalMaterial"||!transfer.compiled.slice(0,4).every(n=>n>0)||!transfer.surfaceUV)throw Error("Emissive transfer/satin shaders not compiled "+JSON.stringify(transfer));
 await page.locator("[data-tab=scene]").click();await page.locator("#zone").selectOption("7");
 const prism=await screenshot("concept6-prism");
 const diffPixels=(a,b)=>a.data.reduce((d,x,i)=>d+(i%4===3?0:Math.abs(x-b.data[i])),0);
 if(!diffPixels(twinFrame,prism))throw Error("Concept zone color did not change");
 const zoneConcept=(await probe()).concept;if(zoneConcept.stage!==7||zoneConcept.lightHierarchy!=="local-satin-137")throw Error("Concept wave/hierarchy state did not update");
 await page.locator("[data-tab=lights]").click();
 if(section==="entry"){
  await page.locator("#light-bloom").uncheck();
  const noBloom=await screenshot("concept6-local-glow-no-bloom");
  if(!diffPixels(prism,noBloom))throw Error("Existing bloom has no visible contribution in Concept 6");
  await page.locator("#light-bloom").check();
  if((await probe()).motion.allocated)throw Error("Still Studio allocated blur");
  await page.locator("[data-tab=motion]").click();
  await page.locator("#motion-speed").evaluate(el=>{el.value="800";el.dispatchEvent(new Event("input",{bubbles:true}));});
  // Capture the real frame and its controller stats atomically. Resize and
  // visibility callbacks may reset the live history between browser RPCs.
  const motionCapture=async name=>{
   const frame=await page.evaluate(()=>window.__skyshiftStudioMotionFrame());
   if(!frame.image.startsWith("data:image/png;base64,"))throw Error("Motion capture unavailable");
   const bytes=Buffer.from(frame.image.slice("data:image/png;base64,".length),"base64");
   writeFileSync(dir+"/"+quality+"-"+section+"-"+name+".png",bytes);
   return {...frame,png:PNG.sync.read(bytes)};
  };
  const frozen=await motionCapture("velocity-frozen-800"),blurred=frozen.png,motion=frozen.motion;
  if(motion.mode!=="frozen"||motion.controller?.refinement!=="0.31.8"||!motion.controller?.enabled||!motion.controller.depthBound||motion.controller.actualHistory||!diffPixels(prism,blurred))throw Error("Frozen real depth blur failed "+JSON.stringify(motion));
  await page.locator("#motion-blur").selectOption("off");const stopped=await motionCapture("velocity-frozen-off"),sharp=stopped.png;
  if(stopped.motion.controller.enabled||stopped.station!==frozen.station||!diffPixels(blurred,sharp))throw Error("Blur off failed");
  await page.locator("#motion-blur").selectOption("high");await page.locator("#motion-mode").selectOption("drive");
  await page.waitForFunction(()=>window.__skyshiftStudioProbe().motion.controller?.actualHistory&&window.__skyshiftStudioProbe().motion.controller?.enabled,null,{timeout:30000});
  await page.locator("#motion-stop").click();await page.locator("[data-tab=design]").click();await page.locator("#concept-focus").click();
  await page.locator("[data-tab=lights]").click();
 }
 await page.locator("#light-conceptHex").uncheck();const noHex=await screenshot("concept6-hex-spill-off");
 if((await probe()).concept.spillGates.hex!==0||!diffPixels(prism,noHex))throw Error("Hex source and local spill not isolated");
 await page.locator("#light-conceptHex").check();
 await page.locator("#light-crown").uncheck();if((await probe()).concept.spillGates.crown!==0||(await probe()).concept.spillGates.arch<=0)throw Error("Independent crown spill not isolated");
 await page.locator("#light-crown").check();
 await page.locator("#light-foot").uncheck();const withoutFoot=await screenshot("concept6-foot-off");
 if(!(await probe()).concept.archProfile.active||!diffPixels(prism,withoutFoot))throw Error("Independent native foot isolation failed");
 await page.locator("#light-foot").check();
 await page.locator("#light-arch").uncheck();await page.locator("#light-crown").uncheck();const withoutArch=await screenshot("concept6-arch-off");
 if((await probe()).concept.archProfile.active||(await probe()).lighting.uniforms.uStudioFoot!==1||!diffPixels(prism,withoutArch))throw Error("Unified arch and separate foot controls failed");
 await page.locator("#light-arch").check();await page.locator("#light-crown").check();
 await page.locator("#light-roadSpill").uncheck();const noFloor=await screenshot("concept6-floor-spill-off");
 if(!diffPixels(prism,noFloor))throw Error("Floor spill switch did not change WebGL pixels");
 await page.locator("#light-roadSpill").check();
 await page.locator("[data-tab=materials]").click();await page.locator("#material-tunnelRoughness").evaluate(el=>{el.value=".45";el.dispatchEvent(new Event("change",{bubbles:true}));});
 const satinFrame=await screenshot("concept6-satin-roughness");if((await probe()).concept.wallRoughness!==.45||!diffPixels(prism,satinFrame))throw Error("Concept wall material control not applied");
 await page.locator("[data-tab=lights]").click();await page.locator("#all-off").click();
 if(peak(await screenshot("concept6-blackout"))>3)throw Error("Concept isolation blackout failed");
 await page.locator("#normal-lights").click();
 await page.locator("#light-guide").check();if((await probe()).lighting.uniforms.uStudioGuide!==1)throw Error("Concept lights not editable");
 await page.locator("[data-tab=design]").click();await page.locator("#concept-reset").click();if((await probe()).lighting.uniforms.uStudioGuide!==0)throw Error("Concept preset reset failed");
 if(section==="entry"){
  const beforeHybrid=await screenshot("hybrid-ab-concept"),savedConcept=await probe();
  await page.locator("#concept-hybrid").click();const hybridFrame=await screenshot("hybrid-satin"),hybrid=await probe();
  await verifySeams("hybrid-satin");
  if(!hybrid.concept.hybrid.active||!hybrid.concept.hybrid.originalPmrem||hybrid.concept.hybrid.pmremIntensity<=0||hybrid.concept.hybrid.panelTriangles<=savedConcept.concept.hybrid.panelTriangles||!diffPixels(beforeHybrid,hybridFrame)||hybrid.station!==savedConcept.station||hybrid.zone!==savedConcept.zone||hybrid.motion.mode!==savedConcept.motion.mode)throw Error("Hybrid real A/B failed "+JSON.stringify(hybrid.concept));
  await page.locator("[data-tab=lights]").click();await page.locator("#light-pmrem").uncheck();const noPmrem=await screenshot("hybrid-pmrem-off");
  if((await probe()).concept.hybrid.pmremIntensity!==0||!diffPixels(hybridFrame,noPmrem))throw Error("Hybrid PMREM isolation failed");
  await page.locator("#light-pmrem").check();await page.locator("#all-off").click();if(peak(await screenshot("hybrid-blackout"))>3)throw Error("Hybrid blackout failed");await page.locator("#normal-lights").click();
  await page.locator("[data-tab=design]").click();await page.locator("#concept-six").click();const back=await screenshot("hybrid-ab-restored"),restored=await probe();
  if(restored.concept.hybrid.active||restored.concept.hybrid.originalPmrem||restored.concept.hybrid.panelTriangles!==savedConcept.concept.hybrid.panelTriangles||JSON.stringify(restored.design.material)!==JSON.stringify(savedConcept.design.material)||JSON.stringify(restored.design.lights)!==JSON.stringify(savedConcept.design.lights))throw Error("Concept profile not restored");
  if(diffPixels(beforeHybrid,back)/beforeHybrid.data.length>1.5)throw Error("Restored Concept render changed unexpectedly");
  await page.locator("#concept-hybrid").click();const preWide=await screenshot("wide-reference-hybrid"),reference=await probe();
  await page.locator("#concept-wide").click();const wideFrame=await screenshot("wide-vault"),w=await probe();
  await verifySeams("wide-vault");
  if(!w.concept.smoothVault.enabled||w.concept.smoothVault.archVertices!==3360||w.concept.smoothVault.ribVertices!==3720||!w.concept.smoothVault.ribCoatShared||w.concept.smoothVault.addedDrawBatches!==0)throw Error("Smooth Vault shared geometry unavailable");
  if(!w.concept.guide.vertices||String(w.concept.guide.facets)!=="7,23"||w.concept.guide.spans.length!==3||w.concept.guide.eligibleCount!==5||w.concept.guide.cadence!=="half-lap"||w.concept.guide.spans.some(g=>w.concept.slash.bays.some(b=>g.start<b.span[1]+2&&g.end>b.span[0]-2))||w.concept.guide.policy!=="relaxed-grade-chord-accent-exclusion"||w.concept.wallHex.profile!=="shield-hollow"||!w.concept.wallHex.hollow||w.concept.guide.colorRole!=="highlight"||w.concept.guide.glow!=="shared-hex-stroke"||w.lighting.uniforms.uStudioWideGuide!==1)throw Error("Wide harmonized guide unavailable");
  if(w.concept.cadence.mode!=="half"||w.concept.cadence.drawnArches*2!==w.concept.cadence.sourceArches||!w.concept.slash.active||w.concept.slash.fields!==3||w.concept.fields!==3||w.concept.slash.gain<=0)throw Error("Wide arch/slash defaults missing");
  if(w.concept.cadence.nativeBatches.length!==3||w.concept.cadence.nativeBatches.some(x=>x.drawn*2!==x.full)||w.lighting.uniforms.uStudioHalf!==1||w.concept.cadence.footUnchanged)throw Error("Incomplete half portal cleanup");
  if(w.concept.slash.bays.length!==3||w.concept.slash.bays.some(b=>b.span[0]!==b.portal+9||b.span[1]!==b.portal+33.5)||w.concept.slash.bays.slice(1).some((b,i)=>b.portal-w.concept.slash.bays[i].portal<76))throw Error("Sparse opposite wall inlay layout missing");
  if(w.concept.slash.bays.map(b=>b.hexSide).join(",")!=="-1,1,-1"||!w.concept.inlayGeometrySides.hex.left||!w.concept.inlayGeometrySides.hex.right||!w.concept.inlayGeometrySides.slash.left||!w.concept.inlayGeometrySides.slash.right)throw Error("Wide entry pattern is one-sided");
  await page.locator("#arch-cadence").selectOption("full");const allArches=await screenshot("wide-all-arches"),full=await probe();
  if(full.concept.cadence.indexCount!==w.concept.cadence.indexCount*2||full.lighting.uniforms.uStudioFoot!==w.lighting.uniforms.uStudioFoot||!diffPixels(wideFrame,allArches))throw Error("Real cadence or foot parity failed");
  if(full.concept.cadence.nativeBatches.some(x=>x.drawn!==x.full)||full.lighting.uniforms.uStudioHalf!==0||!full.concept.cadence.footUnchanged)throw Error("Full portal restoration failed");
  await page.locator("#arch-cadence").selectOption("half");
  await page.locator("[data-tab=lights]").click();
  const guideWasOn=w.design.lights.guide;
  await page.locator("#light-guide").uncheck();const guideOff=await screenshot("wide-native-guide-off");
  await page.locator("#light-guide").check();const guideOn=await screenshot("wide-native-guide-in-lower-seam");
  const harmonized=await probe();
  if(!diffPixels(guideOff,guideOn)||!harmonized.concept.guide.active||harmonized.lighting.uniforms.uStudioGuide!==1||!harmonized.lighting.compiled.guide)throw Error("Harmonized guide is occluded or cannot be switched");
  if(!guideWasOn)await page.locator("#light-guide").uncheck();
  await page.locator("#light-conceptSlash").uncheck();const slashOff=await screenshot("wide-slash-off");
  if((await probe()).concept.slash.gain!==0||!diffPixels(wideFrame,slashOff))throw Error("Slash isolation failed");
  await page.locator("#light-conceptSlash").check();await page.locator("#light-conceptHex").uncheck();const slashOnly=await screenshot("wide-slash-only");if((await probe()).concept.spillGates.hex!==0||!(await probe()).concept.slash.gain||!diffPixels(wideFrame,slashOnly))throw Error("Independent hex/slash failed");await page.locator("#light-conceptHex").check();
  await page.locator("[data-tab=design]").click();await page.locator("#slash-panels").uncheck();const oldWall=await screenshot("wide-no-slash-panels");if((await probe()).concept.slash.active||(await probe()).concept.fields!==3||!diffPixels(wideFrame,oldWall))throw Error("Slash geometry comparison failed");await page.locator("#slash-panels").check();
  if(!w.wide.active||w.wide.profile.width!==110||w.wide.maxShift<1||w.wide.vertices<100||w.roadVertices!==reference.roadVertices||w.station!==reference.station||w.zone!==reference.zone||!diffPixels(preWide,wideFrame))throw Error("Wide Vault real geometry failed "+JSON.stringify(w.wide));
  await page.locator("#wide-width").evaluate(el=>{el.value="120";el.dispatchEvent(new Event("change",{bubbles:true}));});
  const wider=await screenshot("wide-vault-120");await verifySeams("wide-vault-120");if((await probe()).wide.profile.width!==120||!diffPixels(wideFrame,wider))throw Error("Wide slider did not alter geometry");
  await page.locator("#wide-reset").click();if((await probe()).wide.profile.width!==110)throw Error("Wide reset failed");
  // Same real scene, stationary camera and fixed zone. No change event: input alone must render.
  // Exercise all endpoints in one existing entry run, not extra historical captures.
  await page.locator("[data-tab=materials]").click();
  const labBaseline=await probe(),labMetrics={};
  const setLive=async(k,v)=>page.locator("#material-"+k).evaluate((el,n)=>{el.value=String(n);el.dispatchEvent(new Event("input",{bubbles:true}));},v);
  const pixelEnergy=(a,b)=>{let sum=0,count=0;for(let i=0;i<a.data.length;i+=4){const d=Math.abs(a.data[i]-b.data[i])+Math.abs(a.data[i+1]-b.data[i+1])+Math.abs(a.data[i+2]-b.data[i+2]);sum+=d;if(d>=9)count++;}return {mean:sum/(a.data.length/4),count};};
  const captureLive=async()=>PNG.sync.read(Buffer.from((await page.evaluate(()=>window.__skyshiftStudioFrame())).split(",")[1],"base64"));
  for(const [k,[lo,hi]] of Object.entries({tunnelRoughness:[.1,1],tunnelMetalness:[0,1],tunnelDirectSpecular:[0,1],tunnelPmrem:[0,1],tunnelSaturation:[.5,1.8],sourceSaturation:[.5,1.8],roadRoughness:[.1,1],roadMetalness:[0,1],roadDirectSpecular:[0,1.5],roadIndirectSpecular:[0,1.5],roadSaturation:[.5,1.8],neonCore:[0,2],neonHalo:[0,2],bloomStrength:[0,1.5],bloomRadius:[.5,2],bloomThreshold:[.5,1.6]})){
   await setLive(k,lo);const a=await captureLive();await setLive(k,hi);const z=await captureLive(),state=await probe(),metric=pixelEnergy(a,z);labMetrics[k]=metric;
   if(state.design.material[k]!==hi||metric.count<20||metric.mean<.001)throw Error("Live material endpoint not visibly responsive "+k+" "+JSON.stringify(metric));
   await setLive(k,labBaseline.design.material[k]);
  }
  console.log("Live Material Lab pixel metrics",JSON.stringify(labMetrics));
  const afterLab=await probe();if(JSON.stringify(afterLab.satin.compiled)!==JSON.stringify(labBaseline.satin.compiled)||JSON.stringify(afterLab.concept.compiled)!==JSON.stringify(labBaseline.concept.compiled))throw Error("Material drag recompiled shaders");
  // Actual isolated broad satin pixels change with the palette even with
  // all emissive sources disabled. Capture a deterministic moving front.
  const priorZone=(await probe()).zone;
  await page.locator("[data-tab=scene]").click();await page.locator("#zone").selectOption("6");
  await page.locator("[data-tab=lights]").click();await page.locator('[data-solo=conceptSurface]').click();
  const inferno=await screenshot("chromatic-inferno-surface"),infernoState=await probe();
  if(!infernoState.concept.chromatic.enabled||infernoState.concept.chromatic.primaryFrom!==0xff583d||infernoState.concept.chromatic.secondaryFrom!==0xffbd35||infernoState.concept.chromatic.highlightFrom!==0x27e9db||peak(inferno)<=3)throw Error("Inferno chromatic surface unavailable");
  await page.locator("[data-tab=scene]").click();await page.locator("#zone").selectOption("5");
  const blue=await screenshot("chromatic-hyper-blue-surface");
  if(pixelEnergy(inferno,blue).count<100)throw Error("Isolated material palette did not change");
  const front=(await probe()).station+25;
  const pulse=await page.evaluate(s=>window.__skyshiftStudioWaveAt(s),front);
  const waveFrame=await screenshot("chromatic-wave-front");
  if(pulse.front!==front||pulse.waveActive!==1||pulse.primaryTo!==0xff583d||pixelEnergy(blue,waveFrame).count<100)throw Error("Chromatic wave surface proof failed");
  await page.evaluate(()=>window.__skyshiftStudioWaveAt(null));
  await page.locator("[data-tab=lights]").click();await page.locator("#all-off").click();
  if(peak(await screenshot("chromatic-wide-blackout"))>3)throw Error("Chromatic Wide isolation blackout failed");
  await page.locator("#normal-lights").click();
  await page.locator("[data-tab=scene]").click();await page.locator("#zone").selectOption(String(priorZone));
  await page.locator("[data-tab=design]").click();
  await page.locator("#concept-hybrid").click();const restoredWide=await screenshot("wide-restored-hybrid");if((await probe()).wide.active||(await probe()).concept.smoothVault.enabled||diffPixels(preWide,restoredWide)/preWide.data.length>1.5)throw Error("Wide restore changed Hybrid");
  await page.locator("#concept-six").click();
 }
 if(section==="jump"){
  await page.locator("[data-tab=design]").click();
  await page.locator("#concept-wide").click();const jumpWide=await probe();
  if(jumpWide.concept.fields!==0||jumpWide.concept.slash.fields!==0)throw Error("Wide inlays leaked into jump chamber");
  await screenshot("wide-jump-no-inlays");
  await page.locator("#concept-six").click();
 }
 // New profile uses the same camera and material pipeline on every section.
 const beforeObsidian=await screenshot("before-obsidian"),obReference=await probe();
 await page.locator("#concept-obsidian").click();const obImage=await screenshot("obsidian-vault"),ob=await probe();
 if(!ob.concept.obsidian.active||!ob.concept.obsidian.nativeHidden||ob.concept.obsidian.fixtures!==64||ob.concept.obsidian.whiteFixtures!==32||ob.concept.obsidian.archVisible||ob.concept.obsidian.hexVisible||ob.station!==obReference.station||ob.zone!==obReference.zone||ob.roadVertices!==obReference.roadVertices||!diffPixels(beforeObsidian,obImage))throw Error("Obsidian mounted architecture failed "+JSON.stringify(ob.concept.obsidian));
 if(section==="entry"){
  await page.locator("[data-tab=lights]").click();await page.locator("#light-conceptSpine").uncheck();const darkSpine=await screenshot("obsidian-seams-off");if(!diffPixels(obImage,darkSpine))throw Error("Obsidian fixture response missing");await page.locator("#light-conceptSpine").check();
  await page.locator("#all-off").click();if(peak(await screenshot("obsidian-blackout"))>3)throw Error("Obsidian blackout failed");await page.locator("#normal-lights").click();
  await page.locator("[data-tab=materials]").click();await page.locator("#material-neonCore").evaluate(el=>{el.value="0";el.dispatchEvent(new Event("input",{bubbles:true}));});if(!diffPixels(obImage,await screenshot("obsidian-core-off")))throw Error("Obsidian core material response missing");
  await page.locator("#material-neonCore").evaluate(el=>{el.value="1";el.dispatchEvent(new Event("input",{bubbles:true}));});
  await page.locator("[data-tab=design]").click();
 }
 await page.locator("#concept-six").click();const obRestored=await screenshot("obsidian-restored-concept");if((await probe()).concept.obsidian.active||diffPixels(beforeObsidian,obRestored)/beforeObsidian.data.length>1.5)throw Error("Obsidian restore changed Concept 6");
 await page.locator("[data-tab=scene]").click();await page.locator("#zone").selectOption("0");
 await page.locator("[data-tab=design]").click();await page.locator("#concept-original").click();
 const restored=await probe();if(restored.design.sourceGain!==baseline.design.sourceGain||JSON.stringify(restored.design.lights)!==JSON.stringify(baseline.design.lights)||JSON.stringify(restored.design.material)!==JSON.stringify(baseline.design.material))throw Error("Original optics changed by concept");
 const classicFrame=await screenshot("concept6-original");
 if(!diffPixels(twinFrame,classicFrame)||(await probe()).concept.active||!(await probe()).concept.originalRestored)throw Error("Concept original restoration failed");
 await page.locator("#camera-reset").click();await page.locator("[data-tab=lights]").click();
 await page.locator("#light-roof").uncheck();await page.locator("#light-wall").uncheck();await page.waitForTimeout(300);
 const off=await screenshot("fixtures-off");let delta=0;for(let i=0;i<before.data.length;i+=4)delta+=Math.abs(before.data[i]-off.data[i])+Math.abs(before.data[i+1]-off.data[i+1])+Math.abs(before.data[i+2]-off.data[i+2]);
 if(delta===0||(await probe()).lighting.uniforms.uStudioRoof!==0)throw Error("Fixture switch did not change real WebGL");
 await page.locator("[data-tab=materials]").click();await page.locator("#material-tunnelRoughness").evaluate(el=>{el.value=".45";el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));});await page.waitForTimeout(300);
 if((await probe()).satin.profile.tunnelRoughness!==.45)throw Error("material setting not applied");
 await screenshot("material");await page.locator("#classic").click();if(!(await probe()).classic)throw Error("Classic unavailable");await page.locator("#classic").click();
 await page.locator("[data-tab=scene]").click();await page.locator("#zone").selectOption("1");await page.waitForTimeout(200);if((await probe()).zone!==1)throw Error("zone not applied");await screenshot("violet");
 await page.locator("#forward").click();if((await probe()).station<=baseline.station)throw Error("camera did not move");
 await page.locator("#save").click();const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("skyshift-tunnel-studio-1-design")));if(saved.zone!==1||saved.lights.roof!==false)throw Error("save failed");
 const dl=page.waitForEvent("download");await page.locator("#export").click();if((await dl).suggestedFilename()!=="skyshift-tunnel-design.json")throw Error("export failed");
 await page.locator("#reset").click();await page.waitForTimeout(200);const reset=await probe();if(reset.zone!==0||reset.satin.profile.tunnelRoughness!==.8||reset.lighting.uniforms.uStudioRoof!==1)throw Error("reset failed");
 report.push({quality,section,baseline,delta,allOffMax:max,crownMax,inspections,reset,errors,requests});writeFileSync(dir+"/proof.json",JSON.stringify(report,null,2));
 if(errors.length)throw Error(errors.join("\n"));
 console.log("Studio WebGL passed",quality,section,"pixel delta",delta);await page.close();
}
}finally{await browser?.close();server.kill("SIGTERM");}
