import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {installConfiguredSharedTunnel} from "../tunnel/true-shared-tunnel-renderer-v0281.mjs";
import {installPmremReflectionPipeline0284} from "../tunnel/pmrem-reflection-pipeline-v0284.mjs";
import {createTunnelProfileSampler} from "../tunnel/profile-sampler.mjs";
import {chamberProfileAt} from "../tracks/vault/vault-mega-jump.mjs";
import {positionAt,widthAt,gapAt,TRIAL,CIRCUIT} from "../tracks/trials/trial-v0165.mjs";
import {vaultStraightRanges02891} from "../tunnel/shared-straight-edge-parity-v02891.mjs";
import {createPremiumDeckGeometry} from "../rendering/road/premium-track-v0160.mjs";
import {createSmartPremiumTrackMaterial,selectFidelityProfile} from "../core/visual-fidelity-v0160.mjs";
import {createSharedOpticalContext,installSharedRoadOptics} from "../tunnel/shared-optical-assembly.mjs";
import {createNeonPipeline} from "../rendering/neon-v0111.mjs";
import {installUnifiedCinematicGrade} from "../rendering/unified-cinematic-grade-v0220p4.mjs";
import {installSatinComfort0310} from "../rendering/cinematic-satin-comfort-v0310.mjs";
import {LUMINANCE} from "../rendering/luminance-v0331.mjs";
import {newZoneWaveState,ZONE_PALETTES} from "../core/zone-wave-v060.mjs";
import {defaultDesign,normalizeDesign,materialProfile,readDesign,saveDesign,SECTIONS,LIGHT_ROLES,MATERIAL_FIELDS} from "./design.mjs";
import {installStudioLighting} from "./lighting.mjs";
const $=id=>document.getElementById(id);
const vec=p=>new THREE.Vector3(p.x,p.y,p.z);
const labels={arch:"Bågbelysning",guide:"Längsgående ljuslinjer",roof:"Takbelysning",wall:"Väggarmaturer",edge:"Kantbelysning",foot:"Bågarnas golvljus"};
const fields={tunnelRoughness:"Roughness",tunnelMetalness:"Metalness",tunnelDirectSpecular:"Direkt specular",tunnelPmrem:"PMREM-reflektion",tunnelSaturation:"Materialmättnad",sourceSaturation:"Neonmättnad",bloomStrength:"Bloomstyrka",bloomRadius:"Bloomradie",bloomThreshold:"Bloomtröskel"};
export async function startStudio(){
 let storage;try{storage=localStorage;}catch{}
 const q=new URLSearchParams(location.search);
 const d=readDesign(storage);
 if(SECTIONS.some(s=>s.id===q.get("section")))d.section=q.get("section");
 const section=SECTIONS.find(s=>s.id===d.section),lowMemory=q.get("quality")==="low"||(q.get("quality")!=="high"&&Number(navigator.deviceMemory??4)<=4);
 const canvas=$("canvas"),view=$("viewport");
 const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:"default"});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,lowMemory?1:1.5));
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=LUMINANCE.exposure;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x02060d);
 const world=new THREE.Group();scene.add(world);
 const camera=new THREE.PerspectiveCamera(65,1,.15,420);
 const controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.enablePan=true;controls.minDistance=.5;controls.maxDistance=180;
 let station=section.start+100,classic=false,comfort=null,lightControl=null,frame=0,dirty=true,disposed=false,waveEnabled=false,waveStart=0;
 const sourcePositionAt=createTunnelProfileSampler(positionAt,chamberProfileAt);
 const tunnel=installConfiguredSharedTunnel(THREE,world,{track:"vault",positionAt:sourcePositionAt,trackLength:CIRCUIT.lapLength,sections:[{start:section.start,end:section.end}],lowMemory,omitLegacyRoadResponse:true,policy:{
 spatialWave:true,stableStrips:true,archFeet:true,precisionNeon:true,cinematicMetal:true,upperWallStability:true,straightOnly:true,ceilingFixtures:true,premiumArch:true,waveCove:true,fastFrames:!lowMemory,straightRanges:vaultStraightRanges02891()
 }});
 if(!tunnel.active)throw Error(tunnel.stats().reason);
 // Same indexed deck builder & shader; sample only the selected real interval.
 const span=section.end-section.start;
 const roadGeo=createPremiumDeckGeometry(THREE,{TRIAL:{...TRIAL,length:span},positionAt:(s,x,y)=>positionAt(s+section.start,x,y),widthAt:s=>widthAt(s+section.start),gapAt:s=>gapAt(s+section.start)});
 const attr=roadGeo.getAttribute("aTrackCoord");for(let i=0;i<attr.count;i++)attr.setX(i,attr.getX(i)+section.start);
 const surface=createSmartPremiumTrackMaterial(THREE,selectFidelityProfile({lowMemory}));
 surface.setDetailMode(lowMemory?"low":"high");
 const road=new THREE.Mesh(roadGeo,surface.material);road.name="Zone Ribbon · integrated PBR racing deck";world.add(road);
 const optics=createSharedOpticalContext({positionAt,sourcePositionAt,trackLength:CIRCUIT.lapLength,lowMemory,tunnel,enabled:true,unifiedSources:true});
 const wave=newZoneWaveState();
 const roadOptics=installSharedRoadOptics(THREE,world,optics,{road:true,cinematic:true,straight:true,arch:true,unifiedSources:true,ceiling:true,ceilingFixtures:true,spill:true,edgeOnly:true},{initialWave:wave});
 const pipeline=createNeonPipeline(THREE,renderer,scene,camera,{lowMemory});
 const grade=installUnifiedCinematicGrade(THREE,pipeline,{enabled:true,lowMemory});
 // Same approved final bloom calibration, without the game's old station-only
 // fixture names. No fake lamp or synthetic reflection map.
 Object.assign(pipeline.bloom,lowMemory?{strength:.44,radius:.21,threshold:1.38}:{strength:.52,radius:.25,threshold:1.28});
 const pmrem=installPmremReflectionPipeline0284(THREE,renderer,scene,world,{enabled:true,track:"vault",lowMemory,trackLength:CIRCUIT.lapLength,positionAt,ship:null,tunnel,requireShip:false});
 if(!pmrem.active)throw Error(pmrem.stats().reason);
 tunnel.setCinematicMetalComparison({contrast:1,strips:1});roadOptics.finish?.setComparison?.({road:1});
 // Apply light wrapper before Satin so changing material profiles doesn't
 // discard or duplicate the independent per-fixture uniform controls.
 lightControl=installStudioLighting(tunnel.root,d);
 function invalidate(){dirty=true;}
 function applyMaterial(){
  comfort?.dispose();comfort=null;
  if(!classic)comfort=installSatinComfort0310({enabled:true,mode:"soft-satin",tunnel,road:surface.material,pmrem,pipeline,profileOverride:materialProfile(d)});
  pipeline.bloom.enabled=true;
  invalidate();
 }
 function applyWave(front=null){
  wave.shaderBaseStage=d.zone;wave.playerStage=d.zone;wave.activeCount=front===null?0:1;wave.fronts[0]=front??-10000;
  tunnel.updateWave(wave);surface.setWaveState(wave);
  for(const x of [roadOptics.arch,roadOptics.cove,roadOptics.spill])x?.updateWave?.(wave);
  invalidate();
 }
 function place(s,reset=false){
  const next=THREE.MathUtils.clamp(s,section.start+12,section.end-28);
  if(reset){camera.position.copy(vec(positionAt(next,0,3.8)));controls.target.copy(vec(positionAt(next+32,0,4.7)));}
  else{const delta=vec(positionAt(next,0,0)).sub(vec(positionAt(station,0,0)));camera.position.add(delta);controls.target.add(delta);}
  station=next;$("station").value=String(Math.round(station));$("station-value").textContent=Math.round(station)+" m";controls.update();invalidate();
 }
 function resize(){const w=Math.max(1,view.clientWidth),h=Math.max(1,view.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();pipeline.resize(w,h);grade.resize?.(w,h,pipeline.internalPixelRatio);invalidate();}
 const observer=new ResizeObserver(resize);observer.observe(view);controls.addEventListener("change",invalidate);
 for(const tab of document.querySelectorAll("[data-tab]"))tab.onclick=()=>{for(const t of document.querySelectorAll("[data-tab]"))t.setAttribute("aria-pressed",String(t===tab));for(const p of document.querySelectorAll("[data-panel]"))p.hidden=p.dataset.panel!==tab.dataset.tab;};
 const uiLights={};for(const role of LIGHT_ROLES){const label=document.createElement("label");label.className="toggle";label.textContent=labels[role];const input=document.createElement("input");input.type="checkbox";input.id="light-"+role;input.checked=d.lights[role];input.disabled=!lightControl.counts[role]||(role==="edge"&&!tunnel.policy.straightRanges.some(r=>r.to>section.start&&r.from<section.end));if(input.disabled)label.title="Ingen sådan armatur i valt avsnitt";label.append(input);$("lights").append(label);uiLights[role]=input;input.onchange=()=>{d.lights[role]=input.checked;lightControl.apply(d);invalidate();};}
 const materialInputs={};for(const [k,[min,max]] of Object.entries(MATERIAL_FIELDS)){const label=document.createElement("label");label.className="range";label.textContent=fields[k];const out=document.createElement("output"),input=document.createElement("input");input.id="material-"+k;input.type="range";input.min=min;input.max=max;input.step=".01";input.value=d.material[k];out.textContent=d.material[k].toFixed(2);label.append(out,input);$("materials").append(label);materialInputs[k]={input,out};input.oninput=()=>out.textContent=Number(input.value).toFixed(2);input.onchange=()=>{d.material[k]=Number(input.value);classic=false;$("classic").setAttribute("aria-pressed","false");applyMaterial();};}
 $("gain").value=d.sourceGain;$("gain-value").textContent=d.sourceGain.toFixed(2);
 $("gain").oninput=()=>{d.sourceGain=Number($("gain").value);$("gain-value").textContent=d.sourceGain.toFixed(2);lightControl.apply(d);invalidate();};
 for(const x of SECTIONS)$("section").add(new Option(x.label,x.id));$("section").value=d.section;
 for(let i=0;i<ZONE_PALETTES.length;i++)$("zone").add(new Option("Z"+String(i+1).padStart(2,"0")+" · "+ZONE_PALETTES[i].name,i));$("zone").value=d.zone;
 $("zone").onchange=()=>{d.zone=Number($("zone").value);waveStart=performance.now();applyWave();};
 $("section").onchange=()=>{d.section=$("section").value;saveDesign(storage,d);const next=new URL(location.href);next.searchParams.set("section",d.section);location.assign(next.href);};
 $("quality").checked=lowMemory;$("quality").onchange=()=>{saveDesign(storage,d);const next=new URL(location.href);next.searchParams.set("quality",$("quality").checked?"low":"high");location.assign(next.href);};
 $("station").min=section.start+12;$("station").max=section.end-28;$("station").oninput=()=>place(Number($("station").value));
 $("back").onclick=()=>place(station-10);$("forward").onclick=()=>place(station+10);$("camera-reset").onclick=()=>place(section.start+100,true);
 $("wave").onchange=()=>{waveEnabled=$("wave").checked;waveStart=performance.now();if(!waveEnabled)applyWave();};
 $("classic").onclick=()=>{classic=!classic;$("classic").setAttribute("aria-pressed",String(classic));$("classic").textContent=classic?"Återgå till design":"Jämför Classic";applyMaterial();};
 $("save").onclick=()=>$("feedback").textContent=saveDesign(storage,d)?"Sparad lokalt i webbläsaren.":"Kunde inte spara lokalt.";
 $("export").onclick=()=>{const blob=new Blob([JSON.stringify(normalizeDesign(d),null,2)+"\n"],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="skyshift-tunnel-design.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$("feedback").textContent="Designprofil exporterad.";};
 $("reset").onclick=()=>{Object.assign(d,defaultDesign(),{section:section.id});for(const [k,input] of Object.entries(uiLights))input.checked=d.lights[k];for(const [k,{input,out}] of Object.entries(materialInputs)){input.value=d.material[k];out.textContent=d.material[k].toFixed(2);}$("gain").value=1;$("gain-value").textContent="1.00";$("zone").value=0;$("wave").checked=false;waveEnabled=false;classic=false;$("classic").textContent="Jämför Classic";$("classic").setAttribute("aria-pressed","false");lightControl.apply(d);applyMaterial();applyWave();place(section.start+100,true);$("feedback").textContent="Soft Satin återställd."};
 const keydown=e=>{if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLButtonElement)return;if(["w","ArrowUp","s","ArrowDown","a","ArrowLeft","d","ArrowRight"].includes(e.key)){e.preventDefault();if(["w","ArrowUp","s","ArrowDown"].includes(e.key))place(station+(["w","ArrowUp"].includes(e.key)?5:-5));else{const shift=vec(positionAt(station,["a","ArrowLeft"].includes(e.key)?-1:1,0)).sub(vec(positionAt(station,0,0)));camera.position.add(shift);controls.target.add(shift);controls.update();invalidate();}}};
 window.addEventListener("keydown",keydown);
 applyMaterial();applyWave();place(section.start+100,true);resize();
 // Demand rendering when inspecting a still tunnel; animate only during wave.
 function tick(now){if(disposed)return;frame=requestAnimationFrame(tick);if(document.hidden)return;if(waveEnabled){const t=((now-waveStart)/1000)%5;applyWave(section.start-80+t*(span+160)/5);}if(dirty){dirty=false;pipeline.render(0);}}
 // Verify actual first rendered shader chain before revealing the canvas.
 pipeline.render(0);$("status").hidden=true;frame=requestAnimationFrame(tick);
 if(q.get("studioSmoke")==="1")window.__skyshiftStudioProbe=()=>({version:"1.0",section:{...section},modules:tunnel.modules.length,tunnel:tunnel.stats(),satin:comfort?.stats(),lighting:lightControl.stats(),pmrem:pmrem.stats(),design:normalizeDesign(d),classic,station,zone:wave.shaderBaseStage,roadVertices:roadGeo.getAttribute("position").count,canvas:{width:canvas.width,height:canvas.height}});
 window.addEventListener("pagehide",e=>{if(e.persisted)return;disposed=true;cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener("keydown",keydown);controls.dispose();comfort?.dispose();lightControl.dispose();pmrem.dispose();grade.dispose?.();pipeline.dispose();for(const x of Object.values(roadOptics).reverse())x?.dispose?.();roadGeo.dispose();surface.material.dispose();tunnel.dispose();renderer.dispose();},{once:true});
}
