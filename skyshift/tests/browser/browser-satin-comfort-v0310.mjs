import {spawn} from "node:child_process";
import {existsSync,mkdirSync,writeFileSync} from "node:fs";
import {setTimeout as sleep} from "node:timers/promises";
import {chromium} from "playwright-core";
import {PNG} from "pngjs";
const executable=[process.env.CHROME_PATH,"/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium"].filter(Boolean).find(existsSync);
if(!executable)throw Error("Chrome required");
const server=spawn("python3",["-m","http.server","8879","--bind","127.0.0.1","--directory","skyshift/build/dist"],{stdio:"ignore"});
let browser;const report=[];const reference=new Map();mkdirSync("skyshift-soft-satin-standard-proof",{recursive:true});
try{
 await sleep(600);
 browser=await chromium.launch({executablePath:executable,headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 for(const [track,memory,mode] of [["vault",8,"classic"],["vault",8,"satin"],["vault",8,"soft-satin"],["vault",8,"zone"],["vault",8,"satin-light"],["vault",8,"default"],["vault",4,"classic"],["vault",4,"satin"],["vault",4,"soft-satin"],["vault",4,"zone"],["vault",4,"satin-light"],["vault",4,"default"],["rift",4,"classic"],["rift",4,"satin"],["rift",4,"soft-satin"],["rift",4,"zone"],["rift",4,"satin-light"],["rift",4,"default"]]){
  const page=await browser.newPage({viewport:{width:1536,height:870}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error"&&/shader|WebGLProgram|INVALID_OPERATION/i.test(m.text()))errors.push(m.text());});
  await page.addInitScript(memory=>Object.defineProperty(navigator,"deviceMemory",{configurable:true,get:()=>memory}),memory);
  const audit="satinComfortSmoke=1&trackRepairSmoke=1&sharedTunnelSmoke=1&waveSmoke=1&vaultJumpSmoke=1";
  const ordinary=(track==="rift"?"track=rift&"+audit:audit)+"&raceResultSmoke=1";
  await page.goto(mode==="default"?"http://127.0.0.1:8879/?"+ordinary:"http://127.0.0.1:8879/?track=vault"+(track==="rift"?"&course=rift":"")+"&v=0.30.8&vaultJump=1&satinComfortSmoke=1&trackRepairSmoke=1&sharedTunnelSmoke=1&waveSmoke=1&vaultJumpSmoke=1"+(mode==="classic"?"":mode==="zone"?"&visualComfort=soft-satin&zoneGeometry=1":mode==="satin-light"?"&visualComfort=soft-satin&sourceClarity=1":"&visualComfort="+mode),{waitUntil:"domcontentloaded",timeout:90000});
  console.log("0310 start",track,memory,mode);
  try{
   await page.waitForFunction(()=>window.__skyshiftBoot?.menuReadyMs!==undefined||window.__skyshiftBoot?.phase==="ready"||window.__skyshiftBoot?.phase==="failed",null,{timeout:30000});
   if(await page.evaluate(()=>window.__skyshiftBoot?.phase==="failed"))throw Error("menu boot failed");
   await page.locator("#start-btn").click();
   await page.waitForFunction(()=>["ready","failed"].includes(window.__skyshiftBoot?.phase),null,{timeout:220000});
   const boot=await page.evaluate(()=>window.__skyshiftBoot);
   if(boot.phase!=="ready")throw Error("race boot failed "+JSON.stringify(boot));
   await page.waitForFunction(()=>window.__skyshiftSatinComfortProbe&&window.__skyshiftPerfProbe?.().state==="playing",null,{timeout:40000});
  }catch(e){
   const state=await page.evaluate(()=>({boot:window.__skyshiftBoot,probe:window.__skyshiftSatinComfortProbe?.(),perf:window.__skyshiftPerfProbe?.()?.state,error:document.querySelector("#error")?.textContent,url:location.href})).catch(()=>null);
   writeFileSync("skyshift-soft-satin-standard-proof/failure.json",JSON.stringify({track,memory,mode,state,errors,message:String(e)},null,2));
   await page.screenshot({path:"skyshift-soft-satin-standard-proof/failure.png",timeout:10000}).catch(()=>{});
   throw Error(JSON.stringify({track,memory,mode,state,errors,message:String(e)}));
  }
  const pose=await page.evaluate(()=>window.__skyshiftTrackRepairTeleport(165));
  if(pose.track!==track)throw Error("incorrect course "+JSON.stringify(pose));
  await page.waitForTimeout(800);
  const proof=await page.evaluate(()=>window.__skyshiftSatinComfortProbe());
  if(proof.requested!==(mode!=="classic")||proof.profile.mode!==(mode==="zone"||mode==="satin-light"||mode==="default"?"soft-satin":mode)||!proof.pmrem.active)throw Error(JSON.stringify(proof));
  if(mode!=="classic"){
   const p=proof.profile,soft=mode==="soft-satin"||mode==="zone"||mode==="satin-light"||mode==="default";
   if(!p.active||p.version!==(soft?"0.30.10.1":"0.30.10")||p.compiled.tunnel<1||p.compiled.road<1||p.compiled.source<1||p.pmrem.tunnelComfort!==(soft ? .48 : .68)||p.addedPasses||p.addedMeshes||p.addedLights)throw Error("actual satin shader not verified "+JSON.stringify(proof));
   const badge=page.locator("#satin-comfort-badge");
   if(!await badge.isVisible()||await badge.textContent()!==(mode==="satin-light"?"0.30.11.1 · SATIN LIGHT":mode==="zone"?"0.30.11 · LUMINOUS ZONE":soft?"0.30.10.1 · SOFT SATIN":"0.30.10 · SATIN"))throw Error("preview identity missing");
  }
  if(mode==="zone"){
   const old=report.find(r=>r.track===track&&r.memory===memory&&r.mode==="soft-satin").proof.zoneGeometry;
   const z=proof.zoneGeometry;
   if(!z?.active||!z.modules.length||old?.active||z.modules.length!==old?.modules.length)throw Error("zone profile isolation failed");
   for(let i=0;i<z.modules.length;i++){
    const a=z.modules[i],b=old.modules[i];
    if(!(a.plates<b.plates&&a.triangles<b.triangles&&a.panelVertices<b.panelVertices&&a.craftsmanship==="zone-broad-satin"&&a.fixture.zoneGeometry&&a.fixture.coreMeters>400&&a.fixture.sameMeshAndDrawCall))throw Error("real source / panel geometry not simplified "+JSON.stringify({a,b}));
   }
  }else if(proof.zoneGeometry?.active)throw Error("historical link unexpectedly changed");
  if(mode==="satin-light"){
   const old=report.find(r=>r.track===track&&r.memory===memory&&r.mode==="soft-satin").proof.zoneGeometry;
   const z=proof.zoneGeometry;
   if(z.active||!z.sourceClarity||old.sourceClarity||z.modules.length!==old.modules.length)throw Error("Satin Light isolation failed");
   for(let i=0;i<z.modules.length;i++){
    const a=z.modules[i],b=old.modules[i];
    if(a.plates!==b.plates||a.triangles!==b.triangles||a.panelVertices!==b.panelVertices||a.craftsmanship!==b.craftsmanship||!a.fixture.sourceClarity||!a.fixture.sameMeshAndDrawCall||a.arch.guideGain!==.48)throw Error("accepted panel geometry or fixture hierarchy changed "+JSON.stringify({a,b}));
   }
  }else if(proof.zoneGeometry?.sourceClarity)throw Error("unexpected Satin Light");
  if(mode==="default"){
   const old=report.find(r=>r.track===track&&r.memory===memory&&r.mode==="soft-satin").proof;
   const q=await page.evaluate(()=>location.search);
   const p=new URLSearchParams(q);
   const launch=await page.evaluate(()=>window.__skyshiftCountdownProbe());
   if(p.get("gameplay")!=="0.30.12"||launch.frames.find(f=>f.label==="GO!")?.speedKmh!==0)throw Error("standing GO not verified "+JSON.stringify(launch));
   if(p.get("v")!=="0.30.8"||p.get("visualComfort")!=="soft-satin"||p.get("vaultJump")!=="1"||p.has("sourceClarity")||p.has("zoneGeometry"))throw Error("ordinary entry did not resolve accepted profile "+q);
   if(JSON.stringify(proof.profile.profile)!==JSON.stringify(old.profile.profile)||JSON.stringify(proof.zoneGeometry.modules.map(x=>[x.plates,x.triangles,x.panelVertices,x.craftsmanship]))!==JSON.stringify(old.zoneGeometry.modules.map(x=>[x.plates,x.triangles,x.panelVertices,x.craftsmanship])))throw Error("standard differs from accepted Soft Satin");
  }
  const bytes=await page.screenshot({path:"skyshift-soft-satin-standard-proof/"+track+"-"+memory+"gb-"+mode+".png"});
  const png=PNG.sync.read(bytes),key=track+"-"+memory;
  const previous=reference.get(key+":classic");
  let visual=null;
  function compare(a,b){
   if(!a||a.width!==b.width||a.height!==b.height)throw Error("matched reference missing");
   let changed=0,total=0,sum=0;
   for(let y=Math.floor(b.height*.18);y<Math.floor(b.height*.48);y++)for(let x=0;x<b.width;x++){
    const i=(y*b.width+x)*4;
    const d=Math.max(...[0,1,2].map(c=>Math.abs(b.data[i+c]-a.data[i+c])));
    total++;sum+=d;if(d>=20)changed++;
   }
   return {changedFraction:changed/total,meanMaxChannelDelta:sum/total};
  }
  reference.set(key+":"+mode,png);
  if(mode!=="classic"){
   visual={vsClassic:compare(previous,png)};
   if(visual.vsClassic.changedFraction<.015)throw Error("satin difference too small "+JSON.stringify(visual));
   if(mode==="soft-satin"){
    visual.vsSatin=compare(reference.get(key+":satin"),png);
    if(visual.vsSatin.meanMaxChannelDelta<.25)throw Error("soft satin indistinguishable "+JSON.stringify(visual));
   }
   if(mode==="zone"){
    visual.vsSoftSatin=compare(reference.get(key+":soft-satin"),png);
    if(visual.vsSoftSatin.meanMaxChannelDelta<.25)throw Error("zone geometry visually indistinguishable");
   }
   if(mode==="satin-light"){visual.vsSoftSatin=compare(reference.get(key+":soft-satin"),png);if(visual.vsSoftSatin.meanMaxChannelDelta<.25)throw Error("Satin Light visually indistinguishable");}
   console.log("03111 matched image delta",track,memory,mode,JSON.stringify(visual));
   const baseline=report.find(r=>r.track===track&&r.memory===memory&&r.mode==="classic").proof.pmrem;
   if(Math.abs(proof.pmrem.shipIntensity-baseline.shipIntensity)>1e-8||Math.abs(proof.pmrem.tunnelIntensity/baseline.tunnelIntensity-(mode==="soft-satin"||mode==="zone"||mode==="satin-light"||mode==="default" ? .48 : .68))>1e-6)throw Error("PMREM profile isolation failed");
   const wave=await page.evaluate(()=>window.__skyshiftColorWaveProof?.());
   if(!wave?.zones?.length)throw Error("wave proof unavailable");
   writeFileSync("skyshift-soft-satin-standard-proof/"+key+"-"+mode+"-violet.png",Buffer.from(wave.zones[1].png.split(",")[1],"base64"));

  }
  if(mode==="default"){
   // Run the real endRun UI and persistence path with a declared synthetic finish;
   // do not pretend this is a full driven race or a valid ghost.
   const shield=memory===8?84:track==="rift"?55:8;
   const expected=shield>=80?"GOLD":shield>=50?"SILVER":"FULL CLEAR";
   const state=await page.evaluate(shield=>window.__skyshiftRaceResultFixture03121(shield,true),shield);
   if(state.mode!=="ended")throw Error("result not entered");
   if(await page.locator("#pilot-medal-result").textContent()!==expected||await page.locator("#result-shield").textContent()!==shield+"%")throw Error("incorrect visible pilot result");
   if(shield===8&&!/NO MEDAL/.test(await page.locator("#pilot-medal-detail").textContent()))throw Error("missing no-medal explanation");
   if(!/0\.30\.12\.1/.test(await page.locator("#result-course").textContent()))throw Error("wrong player-facing version");
   if(await page.locator("#flight-time").textContent()!=="02:02.49")throw Error("actual run time not shown");
   for(const [width,height] of [[1536,870],[768,345],[640,280],[568,256]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(150);
    const layout=await page.evaluate(()=>{
     const screen=document.querySelector("#end-screen"),root=screen.querySelector(".race-results");
     const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
     const targets=["#final-title","#flight-time","#personal-best","#pilot-medal-result","#result-shield","#pilot-medal-detail","#result-pilot-best","#retry-btn","#end-menu-btn","#end-hangar-btn","#audit-btn"];
     return {screen:rect(screen),root:rect(root),scrollHeight:root.scrollHeight,clientHeight:root.clientHeight,scrollWidth:root.scrollWidth,clientWidth:root.clientWidth,targets:targets.map(id=>({id,...rect(document.querySelector(id))}))};
    });
    if(layout.scrollHeight>layout.clientHeight+1||layout.scrollWidth>layout.clientWidth+1||layout.root.top<0||layout.root.bottom>height+.5||layout.targets.some(t=>t.width<=0||t.height<=0||t.left<0||t.right>width+.5||t.top<0||t.bottom>height+.5))throw Error("results clip or scroll "+JSON.stringify({width,height,layout}));
    await page.screenshot({path:"skyshift-soft-satin-standard-proof/"+key+"-results-"+width+"x"+height+".png"});
   }
   await page.locator("#end-menu-btn").click();
   await page.waitForFunction(()=>window.__skyshiftPerfProbe?.().state==="menu");
   if(!await page.locator("#menu").isVisible()||await page.locator("#end-screen").isVisible())throw Error("main menu navigation failed");
   const stored=await page.evaluate(rift=>JSON.parse(localStorage.getItem("skyshift-pilot-medal-"+(rift?"rift":"vault")+"-0312")),track==="rift");
   if(stored!==shield||!(await page.locator("#pilot-medal-status").textContent()).includes(shield+"%"))throw Error("pilot record lost returning to menu");
  }
  if(errors.length)throw Error(errors.join("\n"));
  report.push({track,memory,mode,pose,proof,visual});writeFileSync("skyshift-soft-satin-standard-proof/proof.json",JSON.stringify(report,null,2));
  await page.close();
 }
}finally{await browser?.close();server.kill("SIGTERM");}
