import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {installConfiguredSharedTunnel,planTrueSharedTunnel0281} from "../tunnel/true-shared-tunnel-renderer-v0281.mjs";
import {installPmremReflectionPipeline0284} from "../tunnel/pmrem-reflection-pipeline-v0284.mjs";
import {createTunnelProfileSampler} from "../tunnel/profile-sampler.mjs";
import {chamberProfileAt,chamberBlend,VAULT_MEGA_JUMP} from "../tracks/vault/vault-mega-jump.mjs";
import {VAULT_ELEVATION_KEYS_0270} from "../tracks/vault/full-tunnel-layout-v0270.mjs";
import {positionAt,widthAt,gapAt,TRIAL,CIRCUIT} from "../tracks/trials/trial-v0165.mjs";
import {vaultStraightRanges02891} from "../tunnel/shared-straight-edge-parity-v02891.mjs";
import {createPremiumDeckGeometry} from "../rendering/road/premium-track-v0160.mjs";
import {createSmartPremiumTrackMaterial,selectFidelityProfile} from "../core/visual-fidelity-v0160.mjs";
import {createSharedOpticalContext,installSharedRoadOptics} from "../tunnel/shared-optical-assembly.mjs";
import {createNeonPipeline} from "../rendering/neon-v0111.mjs";
import {installUnifiedCinematicGrade} from "../rendering/unified-cinematic-grade-v0220p4.mjs";
import {installLiveMaterial} from "./live-material.mjs";
import {LUMINANCE} from "../rendering/luminance-v0331.mjs";
import {newZoneWaveState,ZONE_PALETTES} from "../core/zone-wave-v060.mjs";
import {defaultDesign,normalizeDesign,materialProfile,readDesign,saveDesign,SECTIONS,LIGHT_ROLES,SOURCE_ROLES,SUBSTRATE_ROLES,REFLECTION_ROLES,ROAD_ROLES,MATERIAL_FIELDS,CONCEPT_ROLES,isolatedDesign,selectConcept,isConcept,isHybrid,isObsidian,OBSIDIAN_UNAVAILABLE,HYBRID_ROAD,applyWideReference,STUDIO_VERSION} from "./design.mjs";
import {installStudioLighting,hitLayer} from "./lighting.mjs";
import {installStudioLayout} from "./layout.mjs";
import {wideRacingDesign,wideInlayPolicy,wideBloomBase} from "../tunnel/wide-racing-profile.mjs";
import {installTwinHexConcept,selectWideInlayPlan,selectWideGuidePlan} from "./twin-hex.mjs";
import {previewPixelRatio} from "./preview-quality.mjs";
import {installWideVault,WIDE_DEFAULT,WIDE_FIELDS,normalizeWide} from "./wide-vault.mjs";
import {installVelocityLab,advancePreview,previewDelta} from "./velocity-lab.mjs";
const $=id=>document.getElementById(id);
const vec=p=>new THREE.Vector3(p.x,p.y,p.z);
const labels={arch:"Bågar · sidor",crown:"Bågar · högst upp i taket",guide:"Längsgående ljuslinjer",roof:"Takarmaturer mellan paneler",wall:"Väggarmaturer mellan paneler",practical:"Äldre portalarmaturer",edge:"Kantbelysning",foot:"Bågarnas golvljus",
 base:"Grafitbas / materialfinish",roofBounce:"Takpanelernas shaderljus",wallBounce:"Väggpanelernas shaderljus",portalBounce:"Portalernas shaderljus",coveBounce:"Övre cove / shaderljus",
 coldGGX:"Metall · kall lokal GGX",warmGGX:"Metall · varm lokal GGX",pmrem:"Miljöreflektion (PMREM)",roadNative:"Väg · lokal metallrespons",roadArch:"Väg · bågreflektion",roadCeiling:"Väg · tak-/väggreflektion",roadSpill:"Väg · kantspill",roadCinematic:"Väg · cinematic glints",
 conceptSurface:"Koncept 6 · breda paneler",conceptSpine:"Koncept 6 · takkanal / ljus i panelskåror",conceptHex:"Koncept 6 · hexagonljus",conceptSlash:"Wide Vault · diagonala väggljus",
 roadBase:"Väg · diffus bas",roadEmission:"Väg · guide/boost/våg-emission",other:"Övriga meshlager",bloom:"Bloom",grade:"Cinematic grade"};
const groups=[["Synliga ljuskällor",SOURCE_ROLES],["Inbyggt shaderljus / material",SUBSTRATE_ROLES],["Reflektioner och lokal respons",REFLECTION_ROLES],["Koncept 6",CONCEPT_ROLES],["Väg och efterbehandling",[...ROAD_ROLES,"other","bloom","grade"]]];
const fields={tunnelRoughness:"Roughness",tunnelMetalness:"Metalness",tunnelDirectSpecular:"Direkt specular",tunnelPmrem:"PMREM-reflektion",tunnelSaturation:"Materialmättnad",sourceSaturation:"Neonmättnad",bloomStrength:"Bloomstyrka",bloomRadius:"Bloomradie",bloomThreshold:"Bloomtröskel",roadRoughness:"Golv · roughness",roadMetalness:"Golv · metalness",roadDirectSpecular:"Golv · direkt reflektion",roadIndirectSpecular:"Golv · bred reflektion (kantspill)",roadSaturation:"Golv · färgmättnad",neonCore:"Neon · kärnintensitet",neonHalo:"Neon · lokal halo"};
export async function startStudio(){
 let storage;try{storage=localStorage;}catch{}
 const q=new URLSearchParams(location.search);
 const d=readDesign(storage);
 if(q.get("profile")==="wide-racing"){selectConcept(d,"wide-vault");Object.assign(d,wideRacingDesign(),{zone:6});}
 if(SECTIONS.some(s=>s.id===q.get("section")))d.section=q.get("section");
 const section=SECTIONS.find(s=>s.id===d.section),lowMemory=q.get("quality")==="low"||(q.get("quality")!=="high"&&Number(navigator.deviceMemory??4)<=4);
 const canvas=$("canvas"),view=$("viewport");
 const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:"default"});
 renderer.setPixelRatio(previewPixelRatio(devicePixelRatio||1,view.clientWidth,view.clientHeight,lowMemory));
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=LUMINANCE.exposure;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x02060d);
 const world=new THREE.Group();scene.add(world);
 const camera=new THREE.PerspectiveCamera(65,1,.35,420);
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
 const velocity=installVelocityLab(THREE,pipeline,camera,positionAt,{lowMemory});
 let motionMode="still",motionSpeed=600,motionBlur="high",lastTick=0;
 function setMotion(mode=motionMode){
  motionMode=mode;motionSpeed=Number($("motion-speed").value);motionBlur=$("motion-blur").value;
  $("motion-mode").value=mode;$("motion-speed-value").textContent=motionSpeed+" km/h";
  $("motion-status").textContent=mode==="drive"?"Kameran kör automatiskt · återgår vid slutet av partiet":mode==="frozen"?"Fryst kamera · simulerad rörelse längs banan":"Stillbild · blur av";
  velocity.configure(mode,motionSpeed,motionBlur);lastTick=0;
  if(mode==="drive")place(station,true);
  invalidate();
 }
 // Same approved final bloom calibration, without the game's old station-only
 // fixture names. No fake lamp or synthetic reflection map.
 Object.assign(pipeline.bloom,wideBloomBase(lowMemory));
 const pmrem=installPmremReflectionPipeline0284(THREE,renderer,scene,world,{enabled:true,track:"vault",lowMemory,trackLength:CIRCUIT.lapLength,positionAt,ship:null,tunnel,requireShip:false});
 if(!pmrem.active)throw Error(pmrem.stats().reason);
 tunnel.setCinematicMetalComparison({contrast:1,strips:1});roadOptics.finish?.setComparison?.({road:1});
 // Apply light wrapper before Satin so changing material profiles doesn't
 // discard or duplicate the independent per-fixture uniform controls.
 const layout=installStudioLayout(THREE,tunnel,sourcePositionAt,{lowMemory});
 // The authored elevation interpolator is constant exactly on equal-height
 // intervals. Only use those intervals, with the entire jump approach and
 // chamber excluded even when the ordinary elevation is level.
 const inlayPolicy=wideInlayPolicy(tunnel.policy.straightRanges,VAULT_ELEVATION_KEYS_0270,VAULT_MEGA_JUMP);
 const fullModules=planTrueSharedTunnel0281(CIRCUIT.lapLength);
 const fullPlan=selectWideInlayPlan(fullModules,inlayPolicy);
 const guidePlan=selectWideGuidePlan(fullModules,inlayPolicy,fullPlan,sourcePositionAt);
 const concept=installTwinHexConcept(THREE,tunnel,sourcePositionAt,CIRCUIT.lapLength,{...inlayPolicy,selectedBays:fullPlan.get(section.start),selectedGuide:guidePlan.get(section.start)});
 lightControl=installStudioLighting(THREE,world,d,tunnel.modules[0]);
 comfort=installLiveMaterial({tunnel,road:surface.material,pmrem,pipeline});
 // Fade form changes out inside the existing jump chamber: its designed
 // extra clearance remains intact. No changes to the production sampler.
 const wide=installWideVault(tunnel.root,positionAt,tunnel.modules[0],{sectionWeight:s=>1-chamberBlend(s)});
 let isolation="normal",inspecting=false,lastInspection=null,inspectionAttempts=0;
 function invalidate(){dirty=true;}
 function applyIsolation(){
  const active=isolatedDesign(d,isolation);
  if(isObsidian(d.concept))for(const k of OBSIDIAN_UNAVAILABLE)active.lights[k]=false;
  if(d.concept!=="wide-vault"||!d.slashPanels)active.lights.conceptSlash=false;
  lightControl.apply(active);
  const twin=isConcept(d.concept),hybrid=isHybrid(d.concept);
  if(d.concept!=="wide-vault")wide.apply(false,d.wide);
  if(!isObsidian(d.concept))concept.restoreObsidian();
  layout.apply(twin?{openRoof:false,hexWall:false}:d.layout,active.lights.other);
  concept.apply(twin,active);
  wide.apply(d.concept==="wide-vault",d.wide);
  pmrem.setComparison(active.lights.pmrem?1:0);
  roadOptics.native?.setComparison?.(active.lights.roadNative?(hybrid?HYBRID_ROAD.native:1):0);
  roadOptics.arch?.setComparison?.(active.lights.roadArch?1:0);
  roadOptics.cove?.setComparison?.(active.lights.roadCeiling?(hybrid?HYBRID_ROAD.ceiling:1):0);
  roadOptics.spill?.setComparison?.(active.lights.roadSpill?1:0);
  roadOptics.finish?.setComparison?.({road:active.lights.roadCinematic?(hybrid?HYBRID_ROAD.cinematic:1):0});
  pipeline.bloom.enabled=active.lights.bloom;
  if(grade.pass)grade.pass.enabled=active.lights.grade;
  scene.background.setHex(isolation==="normal"?0x02060d:0x000000);
  $("isolation-status").textContent=isolation==="normal"?"Normal design":isolation==="off"?"ALL LIGHTS OFF":"SOLO · "+labels[isolation];
  $("all-off").setAttribute("aria-pressed",String(isolation==="off"));
  $("normal-lights").setAttribute("aria-pressed",String(isolation==="normal"));
  for(const btn of document.querySelectorAll("[data-solo]"))btn.setAttribute("aria-pressed",String(btn.dataset.solo===isolation));
  invalidate();
 }
 function applyMaterial(){
  comfort.apply(materialProfile(d),classic,isHybrid(d.concept));
  applyIsolation();
 }
 function applyWave(front=null){
  wave.shaderBaseStage=d.zone;wave.playerStage=d.zone;wave.activeCount=front===null?0:1;wave.fronts[0]=front??-10000;
  tunnel.updateWave(wave);surface.setWaveState(wave);concept.updateWave(wave);
  for(const x of [roadOptics.arch,roadOptics.cove,roadOptics.spill])x?.updateWave?.(wave);
  invalidate();
 }
 function place(s,reset=false){
  const next=THREE.MathUtils.clamp(s,section.start+12,section.end-28);
  if(reset){camera.position.copy(vec(positionAt(next,0,3.8)));controls.target.copy(vec(positionAt(next+32,0,4.7)));}
  else{const delta=vec(positionAt(next,0,0)).sub(vec(positionAt(station,0,0)));camera.position.add(delta);controls.target.add(delta);}
  station=next;$("station").value=String(Math.round(station));$("station-value").textContent=Math.round(station)+" m";controls.update();invalidate();
 }
 function syncLayout(){
  $("open-roof").checked=d.layout.openRoof;$("hex-wall").checked=d.layout.hexWall;
  const twin=isConcept(d.concept),hybrid=d.concept==="hybrid-satin",isWide=d.concept==="wide-vault",isOb=isObsidian(d.concept);
  $("concept-obsidian").setAttribute("aria-pressed",String(isOb));$("obsidian-info").hidden=!isOb;
  for(const [role,input] of Object.entries(uiLights)){input.disabled=input.dataset.baseDisabled==="1"||(isOb&&OBSIDIAN_UNAVAILABLE.includes(role));input.parentElement.title=isOb&&OBSIDIAN_UNAVAILABLE.includes(role)?"Ingår inte i Obsidian Vault":input.disabled?"Inget sådant aktivt lager i valt avsnitt":"";input.parentElement.parentElement.querySelector("[data-solo]").disabled=input.disabled;}
  $("concept-wide").setAttribute("aria-pressed",String(isWide));$("wide-controls").hidden=!isWide;
  $("arch-cadence").value=d.archCadence;$("slash-panels").checked=d.slashPanels;
  const slashInput=uiLights.conceptSlash;slashInput.disabled=!isWide||!d.slashPanels;slashInput.parentElement.parentElement.querySelector("[data-solo]").disabled=slashInput.disabled;slashInput.parentElement.title=slashInput.disabled?"Aktivera slash-paneler i Wide Vault":"";
  for(const k of Object.keys(WIDE_FIELDS)){$("wide-"+k).value=d.wide[k];$("wide-"+k+"-value").textContent=d.wide[k]+"%";}
  $("concept-six").setAttribute("aria-pressed",String(d.concept==="twin-hex"));$("concept-hybrid").setAttribute("aria-pressed",String(hybrid));$("concept-original").setAttribute("aria-pressed",String(!twin));
  $("view-label").textContent=isOb?"OBSIDIAN VAULT · ANGULAR ARCHITECTURE":isWide?"WIDE VAULT · GEOMETRY LAB":hybrid?"HYBRID SATIN · ARCHITECTURAL DEPTH":twin?"CONCEPT 6 · TWIN HEX SPINE":"SOFT SATIN · LIVE WEBGL";
  for(const id of ["open-roof","hex-wall","layout-preview","layout-original","layout-focus"])$(id).disabled=twin;
  $("layout-status").textContent=isOb?"Obsidian Vault · plant tak och integrerade ljuslister":isWide?"Wide Vault · justerbara proportioner":hybrid?"Hybrid Satin · profilerad metall och selektiva reflektioner":twin?"Koncept 6 · dämpad ljusprofil aktiv":d.layout.openRoof||d.layout.hexWall?"Experiment aktivt":"Originalpaneler";
  applyIsolation();
 }
 function switchConcept(id,reset=false){
  if(d.concept!==id||reset)wide.restore();
  selectConcept(d,id,{reset});isolation="normal";classic=false;
  $("classic").setAttribute("aria-pressed","false");$("classic").textContent="Jämför Classic";
  for(const [k,input] of Object.entries(uiLights))input.checked=d.lights[k];
  for(const [k,{input,out}] of Object.entries(materialInputs)){input.value=d.material[k];out.textContent=d.material[k].toFixed(2);}
  $("gain").value=d.sourceGain;$("gain-value").textContent=d.sourceGain.toFixed(2);
  syncLayout();applyMaterial();
 }
 $("concept-six").onclick=()=>switchConcept("twin-hex");
 $("concept-hybrid").onclick=()=>switchConcept("hybrid-satin");
 $("concept-wide").onclick=()=>switchConcept("wide-vault");
 $("concept-obsidian").onclick=()=>switchConcept("obsidian-vault");
 $("wide-reference").onclick=()=>{wide.restore();applyWideReference(d);switchConcept("wide-vault");$("zone").value=d.zone;applyWave();$("feedback").textContent="Din Wide Vault-referens återställd. Kamera och tunnelparti bevarade.";};
 for(const k of Object.keys(WIDE_FIELDS)){
  const input=$("wide-"+k),out=$("wide-"+k+"-value");
  input.oninput=()=>out.textContent=input.value+"%";
  input.onchange=()=>{d.wide=normalizeWide({...d.wide,[k]:Number(input.value)});velocity.reset();applyIsolation();};
 }
 $("arch-cadence").onchange=()=>{wide.restore();d.archCadence=$("arch-cadence").value==="half"?"half":"full";velocity.reset();applyIsolation();};
 $("slash-panels").onchange=()=>{wide.restore();d.slashPanels=$("slash-panels").checked;d.lights.conceptSlash=d.slashPanels;uiLights.conceptSlash.checked=d.slashPanels;isolation="normal";velocity.reset();syncLayout();};
 $("wide-reset").onclick=()=>{d.wide={...WIDE_DEFAULT};velocity.reset();syncLayout();};
 $("concept-original").onclick=()=>switchConcept("original");
 $("concept-focus").onclick=()=>{if(!isConcept(d.concept))switchConcept("twin-hex");place(concept.focusStation,true);};
 $("concept-reset").onclick=()=>switchConcept(isConcept(d.concept)?d.concept:"twin-hex",true);
 $("open-roof").onchange=()=>{d.layout.openRoof=$("open-roof").checked;syncLayout();};
 $("hex-wall").onchange=()=>{d.layout.hexWall=$("hex-wall").checked;syncLayout();};
 $("layout-preview").onclick=()=>{d.layout={openRoof:true,hexWall:true};isolation="normal";syncLayout();};
 $("layout-original").onclick=()=>{d.layout={openRoof:false,hexWall:false};syncLayout();};
 $("layout-focus").onclick=()=>{d.layout.hexWall=true;isolation="normal";syncLayout();const f=layout.focus;station=f.station;camera.position.copy(vec(positionAt(station,-4,6)));controls.target.copy(vec(sourcePositionAt(f.targetArc,f.x,f.y)));$("station").value=String(Math.round(station));$("station-value").textContent=Math.round(station)+" m";controls.update();invalidate();};
 function resize(){
  const w=Math.max(1,view.clientWidth),h=Math.max(1,view.clientHeight);
  const ratio=previewPixelRatio(devicePixelRatio||1,w,h,lowMemory);
  if(Math.abs(renderer.getPixelRatio()-ratio)>.001){
   renderer.setPixelRatio(ratio);
   // Composer and all existing pass uniforms must use the SAME resolution.
   pipeline.composer.setPixelRatio(ratio);pipeline.internalPixelRatio=ratio;
  }
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();pipeline.resize(w,h);grade.resize?.(w,h,pipeline.internalPixelRatio);velocity.reset();lastTick=0;
  $("preview-resolution").textContent=canvas.width+" × "+canvas.height+" · "+ratio.toFixed(2)+"× · SMAA";
  invalidate();
 }
 const observer=new ResizeObserver(resize);observer.observe(view);controls.addEventListener("change",invalidate);
 controls.addEventListener("start",()=>{if(motionMode==="drive")setMotion("frozen");});
 $("motion-mode").onchange=()=>setMotion($("motion-mode").value);
 $("motion-speed").oninput=()=>setMotion(motionMode==="still"?"frozen":motionMode);
 $("motion-blur").onchange=()=>setMotion(motionMode==="still"&&$("motion-blur").value!=="off"?"frozen":motionMode);
 $("motion-stop").onclick=()=>setMotion("still");
 for(const tab of document.querySelectorAll("[data-tab]"))tab.onclick=()=>{for(const t of document.querySelectorAll("[data-tab]"))t.setAttribute("aria-pressed",String(t===tab));for(const p of document.querySelectorAll("[data-panel]"))p.hidden=p.dataset.panel!==tab.dataset.tab;};
 const uiLights={};
 for(const [heading,roles] of groups){
  const title=document.createElement("h3");title.textContent=heading;$("lights").append(title);
  for(const role of roles){
   const row=document.createElement("div");row.className="layer-row";
   const label=document.createElement("label");label.className="toggle";label.textContent=labels[role];
   const input=document.createElement("input");input.type="checkbox";input.id="light-"+role;input.checked=d.lights[role];
   input.disabled=!lightControl.counts[role]||(role==="edge"&&!tunnel.policy.straightRanges.some(r=>r.to>section.start&&r.from<section.end))||(role==="grade"&&!grade.pass);
   input.dataset.baseDisabled=input.disabled?"1":"0";
   if(input.disabled)label.title="Inget sådant aktivt lager i valt avsnitt";
   label.append(input);row.append(label);
   const solo=document.createElement("button");solo.type="button";solo.textContent="Solo";solo.dataset.solo=role;solo.setAttribute("aria-pressed","false");solo.disabled=input.disabled;row.append(solo);
   $("lights").append(row);uiLights[role]=input;
   input.onchange=()=>{d.lights[role]=input.checked;isolation="normal";applyIsolation();};
   solo.onclick=()=>{isolation=isolation===role?"normal":role;applyIsolation();};
  }
 }
 $("normal-lights").onclick=()=>{isolation="normal";applyIsolation();};
 $("all-off").onclick=()=>{isolation=isolation==="off"?"normal":"off";applyIsolation();};
 $("all-on").onclick=()=>{isolation="normal";for(const role of LIGHT_ROLES){const available=!(isObsidian(d.concept)&&OBSIDIAN_UNAVAILABLE.includes(role))&&(role!=="conceptSlash"||(d.concept==="wide-vault"&&d.slashPanels));d.lights[role]=available;uiLights[role].checked=available;}applyIsolation();};
 const raycaster=new THREE.Raycaster(),ndc=new THREE.Vector2();
 const visible=o=>{for(let node=o;node;node=node.parent)if(!node.visible)return false;return true;};
 function inspect(x,y){
  inspectionAttempts++;
  const rect=canvas.getBoundingClientRect();ndc.set((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1);
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);raycaster.setFromCamera(ndc,camera);
  const hits=raycaster.intersectObject(world,true).filter(h=>h.object.isMesh&&visible(h.object));
  const distinct=new Map();
  for(const hit of hits){
   const role=hitLayer(hit),name=hit.object.name||"(namnlös mesh)",key=name+"|"+role;
   if(!distinct.has(key))distinct.set(key,{name,role,type:hit.object.material.type,distance:Math.round(hit.distance*10)/10});
   if(distinct.size>=6)break;
  }
  const candidates=[...distinct.values()];lastInspection=candidates[0]??null;
  $("inspect-result").textContent=candidates.length?candidates.map((h,i)=>(i+1)+". "+(labels[h.role]??({substrate:"Material / shaderljus",physical:"Metall / GGX",road:"Vägmaterial"}[h.role]??h.role))+" · "+h.name+" · "+h.type+" · "+h.distance+" m").join("\n"):"Ingen tunnelgeometri träffad.";
  $("inspect-panel").hidden=false;
 }
 $("inspect-toggle").onclick=()=>{inspecting=!inspecting;controls.enabled=!inspecting;$("inspect-toggle").setAttribute("aria-pressed",String(inspecting));$("inspect-panel").hidden=!inspecting;canvas.style.cursor=inspecting?"crosshair":"";if(inspecting){$("inspect-result").textContent="Tryck på en lampa eller panel. Ett tomt område, till exempel hoppgapet, kan sakna geometri.";lastInspection=null;$("inspect-panel").closest("aside").scrollTop=0;}};
 $("inspect-close").onclick=()=>{if(inspecting)$("inspect-toggle").click();};
 canvas.addEventListener("pointerup",e=>{if(inspecting)inspect(e.clientX,e.clientY);});
 const materialInputs={};for(const group of [["Väggar",["tunnelRoughness","tunnelMetalness","tunnelDirectSpecular","tunnelPmrem","tunnelSaturation"]],["Golv",["roadRoughness","roadMetalness","roadDirectSpecular","roadIndirectSpecular","roadSaturation"]],["Neon",["sourceSaturation","neonCore","neonHalo"]],["Bloom",["bloomStrength","bloomRadius","bloomThreshold"]]]){const heading=document.createElement("h3");heading.textContent=group[0];$("materials").append(heading);for(const k of group[1]){const [min,max]=MATERIAL_FIELDS[k];const label=document.createElement("label");label.className="range";label.textContent=fields[k];const out=document.createElement("output"),input=document.createElement("input");input.id="material-"+k;input.type="range";input.min=min;input.max=max;input.step=".01";input.value=d.material[k];out.textContent=d.material[k].toFixed(2);label.append(out,input);$("materials").append(label);materialInputs[k]={input,out};const update=()=>{out.textContent=Number(input.value).toFixed(2);d.material[k]=Number(input.value);classic=false;$("classic").setAttribute("aria-pressed","false");$("classic").textContent="Jämför Classic";applyMaterial();};input.oninput=update;input.onchange=update;}}
 $("gain").value=d.sourceGain;$("gain-value").textContent=d.sourceGain.toFixed(2);
 $("gain").oninput=()=>{d.sourceGain=Number($("gain").value);$("gain-value").textContent=d.sourceGain.toFixed(2);applyIsolation();};
 for(const x of SECTIONS)$("section").add(new Option(x.label,x.id));$("section").value=d.section;
 for(let i=0;i<ZONE_PALETTES.length;i++)$("zone").add(new Option("Z"+String(i+1).padStart(2,"0")+" · "+ZONE_PALETTES[i].name,i));$("zone").value=d.zone;
 $("zone").onchange=()=>{d.zone=Number($("zone").value);waveStart=performance.now();applyWave();};
 $("section").onchange=()=>{d.section=$("section").value;saveDesign(storage,d);const next=new URL(location.href);next.searchParams.set("section",d.section);location.assign(next.href);};
 $("quality").checked=lowMemory;$("quality").onchange=()=>{saveDesign(storage,d);const next=new URL(location.href);next.searchParams.set("quality",$("quality").checked?"low":"high");location.assign(next.href);};
 $("station").min=section.start+12;$("station").max=section.end-28;$("station").oninput=()=>{if(motionMode==="drive")setMotion("frozen");velocity.reset();place(Number($("station").value));};
 $("back").onclick=()=>{if(motionMode==="drive")setMotion("frozen");velocity.reset();place(station-10);};$("forward").onclick=()=>{if(motionMode==="drive")setMotion("frozen");velocity.reset();place(station+10);};$("camera-reset").onclick=()=>{if(motionMode==="drive")setMotion("frozen");velocity.reset();place(section.start+100,true);};
 $("wave").onchange=()=>{waveEnabled=$("wave").checked;waveStart=performance.now();if(!waveEnabled)applyWave();};
 $("classic").onclick=()=>{classic=!classic;$("classic").setAttribute("aria-pressed",String(classic));$("classic").textContent=classic?"Återgå till design":"Jämför Classic";applyMaterial();};
 $("save").onclick=()=>$("feedback").textContent=saveDesign(storage,d)?"Sparad lokalt i webbläsaren.":"Kunde inte spara lokalt.";
 $("export").onclick=()=>{const blob=new Blob([JSON.stringify(normalizeDesign(d),null,2)+"\n"],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="skyshift-tunnel-design.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$("feedback").textContent="Designprofil exporterad.";};
 $("reset").onclick=()=>{$("motion-speed").value="600";$("motion-blur").value="high";setMotion("still");isolation="normal";Object.assign(d,defaultDesign(),{section:section.id});for(const [k,input] of Object.entries(uiLights))input.checked=d.lights[k];for(const [k,{input,out}] of Object.entries(materialInputs)){input.value=d.material[k];out.textContent=d.material[k].toFixed(2);}$("gain").value=1;$("gain-value").textContent="1.00";$("zone").value=0;$("wave").checked=false;waveEnabled=false;classic=false;$("classic").textContent="Jämför Classic";$("classic").setAttribute("aria-pressed","false");syncLayout();applyMaterial();applyWave();place(section.start+100,true);$("feedback").textContent="Soft Satin återställd."};
 const keydown=e=>{if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLButtonElement)return;if(["w","ArrowUp","s","ArrowDown","a","ArrowLeft","d","ArrowRight"].includes(e.key)){e.preventDefault();if(["w","ArrowUp","s","ArrowDown"].includes(e.key))place(station+(["w","ArrowUp"].includes(e.key)?5:-5));else{const shift=vec(positionAt(station,["a","ArrowLeft"].includes(e.key)?-1:1,0)).sub(vec(positionAt(station,0,0)));camera.position.add(shift);controls.target.add(shift);controls.update();invalidate();}}};
 window.addEventListener("keydown",keydown);
 syncLayout();applyMaterial();applyWave();place(section.start+100,true);resize();
 // Demand rendering when inspecting a still tunnel; animate only during wave.
 function tick(now){
  if(disposed)return;frame=requestAnimationFrame(tick);
  if(document.hidden){lastTick=0;return;}
  // Simulation deliberately slows under GPU stalls, keeping the actual
  // camera step and blur exposure on the same bounded time interval.
  const dt=previewDelta(motionSpeed,lastTick?(now-lastTick)/1000:1/60);
  lastTick=now;
  if(motionMode==="drive"&&motionSpeed>0){
   const next=advancePreview(station,motionSpeed,dt,section.start+12,section.end-28);
   if(next.wrapped)velocity.reset();place(next.station,true);
  }
  if(waveEnabled){const t=((now-waveStart)/1000)%5;applyWave(section.start-80+t*(span+160)/5);}
  if(dirty){dirty=false;velocity.update(station,dt);pipeline.render(dt);}
 }
 const resetMotionClock=()=>{lastTick=0;velocity.reset();invalidate();};
 document.addEventListener("visibilitychange",resetMotionClock);
 // Verify actual first rendered shader chain before revealing the canvas.
 pipeline.render(0);$("status").hidden=true;frame=requestAnimationFrame(tick);
 // QA captures the actual WebGL output synchronously after a real composer render.
 // DOM overlays (camera buttons, status, labels) cannot contaminate pixel metrics.
 if(q.get("studioSmoke")==="1"){
  const capture=()=>{
   if(motionMode!=="drive")velocity.update(station,1/60);
   pipeline.render(0);
   return {image:canvas.toDataURL("image/png"),motion:velocity.stats(),station};
  };
  window.__skyshiftStudioFrame=()=>capture().image;
  window.__skyshiftStudioMotionFrame=capture;
  window.__skyshiftStudioSeamVisibility=()=>concept.seamVisibility();
 }
 if(q.get("studioSmoke")==="1")window.__skyshiftStudioWaveAt=front=>{if(front!==null&&!Number.isFinite(front))throw Error("Invalid Studio proof front");applyWave(front);return concept.stats().chromatic;};
 if(q.get("studioSmoke")==="1")window.__skyshiftStudioProbe=()=>({version:STUDIO_VERSION,motion:velocity.stats(),isolation,inspecting,inspectionAttempts,lastInspection,section:{...section},modules:tunnel.modules.length,tunnel:tunnel.stats(),satin:comfort?.stats(),lighting:lightControl.stats(),layout:layout.stats(),concept:concept.stats(),wide:wide.stats(),pmrem:pmrem.stats(),design:normalizeDesign(d),classic,station,zone:wave.shaderBaseStage,roadVertices:roadGeo.getAttribute("position").count,canvas:{width:canvas.width,height:canvas.height},previewQuality:{ratio:renderer.getPixelRatio(),internalRatio:pipeline.internalPixelRatio,cssWidth:view.clientWidth,cssHeight:view.clientHeight,antialiasing:pipeline.antialiasing,near:camera.near}});
 window.addEventListener("pagehide",e=>{if(e.persisted)return;disposed=true;cancelAnimationFrame(frame);observer.disconnect();document.removeEventListener("visibilitychange",resetMotionClock);window.removeEventListener("keydown",keydown);controls.dispose();velocity.dispose();comfort?.dispose();lightControl.dispose();wide.dispose();concept.dispose();layout.dispose();pmrem.dispose();grade.dispose?.();pipeline.dispose();for(const x of Object.values(roadOptics).reverse())x?.dispose?.();roadGeo.dispose();surface.material.dispose();tunnel.dispose();renderer.dispose();},{once:true});
}
