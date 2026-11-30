import {spawn} from "node:child_process";
import {existsSync,mkdirSync,writeFileSync} from "node:fs";
import {setTimeout as sleep} from "node:timers/promises";
import {chromium} from "playwright-core";
const executable=[process.env.CHROME_PATH,"/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium"].filter(Boolean).find(existsSync);
if(!executable)throw Error("Chrome required");
const server=spawn("python3",["-m","http.server","8879","--bind","127.0.0.1"],{stdio:"ignore"});
let browser;const report=[];mkdirSync("skyshift-0309-proof",{recursive:true});
try{
 await sleep(600);
 browser=await chromium.launch({executablePath:executable,headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 for(const [track,memory,mode] of [["vault",8,"classic"],["vault",8,"neon"],["vault",8,"hybrid"],["rift",4,"classic"],["rift",4,"neon"],["rift",4,"hybrid"]]){
  const page=await browser.newPage({viewport:{width:1536,height:870}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error"&&/shader|WebGLProgram|INVALID_OPERATION/i.test(m.text()))errors.push(m.text());});
  await page.addInitScript(memory=>Object.defineProperty(navigator,"deviceMemory",{configurable:true,get:()=>memory}),memory);
  await page.goto("http://127.0.0.1:8879/skyshift/?track=vault"+(track==="rift"?"&course=rift":"")+"&v=0.30.8&vaultJump=1&emissiveTunnelSmoke=1&trackRepairSmoke=1&sharedTunnelSmoke=1&waveSmoke=1"+(mode==="classic"?"":"&emissiveTunnel="+mode),{waitUntil:"domcontentloaded",timeout:90000});
  console.log("0309 start",track,memory,mode);
  try{
   await page.waitForFunction(()=>window.__skyshiftBoot?.menuReadyMs!==undefined||window.__skyshiftBoot?.phase==="ready"||window.__skyshiftBoot?.phase==="failed",null,{timeout:30000});
   if(await page.evaluate(()=>window.__skyshiftBoot?.phase==="failed"))throw Error("menu boot failed");
   await page.locator("#start-btn").click();
   await page.waitForFunction(()=>["ready","failed"].includes(window.__skyshiftBoot?.phase),null,{timeout:220000});
   const boot=await page.evaluate(()=>window.__skyshiftBoot);
   if(boot.phase!=="ready")throw Error("race boot failed "+JSON.stringify(boot));
   await page.waitForFunction(()=>window.__skyshiftEmissiveTunnelProbe&&window.__skyshiftPerfProbe?.().state==="playing",null,{timeout:40000});
  }catch(e){
   const state=await page.evaluate(()=>({boot:window.__skyshiftBoot,probe:window.__skyshiftEmissiveTunnelProbe?.(),perf:window.__skyshiftPerfProbe?.()?.state,error:document.querySelector("#error")?.textContent,url:location.href})).catch(()=>null);
   writeFileSync("skyshift-0309-proof/failure.json",JSON.stringify({track,memory,mode,state,errors,message:String(e)},null,2));
   await page.screenshot({path:"skyshift-0309-proof/failure.png",timeout:10000}).catch(()=>{});
   throw Error(JSON.stringify({track,memory,mode,state,errors,message:String(e)}));
  }
  await page.evaluate(()=>window.__skyshiftTrackRepairTeleport?.(165));
  await page.waitForTimeout(800);
  const proof=await page.evaluate(()=>window.__skyshiftEmissiveTunnelProbe());
  if(!proof.active||proof.requested!==mode||proof.experiment?.mode!==mode||!proof.experiment?.modules?.length)throw Error(JSON.stringify(proof));
  if(mode==="classic"?proof.experiment.modules.some(x=>x.active):proof.experiment.modules.some(x=>!x.active||x.addedMeshes||x.addedLights||x.addedPasses)||!proof.experiment.modules.some(x=>x.compiled>0))throw Error("native source experiment not verified "+JSON.stringify(proof));
  await page.screenshot({path:"skyshift-0309-proof/"+track+"-"+memory+"gb-"+mode+".png"});
  if(errors.length)throw Error(errors.join("\n"));
  report.push({track,memory,mode,proof});writeFileSync("skyshift-0309-proof/proof.json",JSON.stringify(report,null,2));
  await page.close();
 }
}finally{await browser?.close();server.kill("SIGTERM");}
