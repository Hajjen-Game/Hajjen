// Opt-in adapter. The game and Studio use the same geometry/material builders.
import {installTwinHexConcept,selectWideInlayPlan,selectWideGuidePlan,finishArchitecturePlan0365} from "./art/twin-hex.mjs";
import {installWideVault} from "./art/wide-vault.mjs";
import {installIntegratedHyperGate0365} from "./art/hyper-gate.mjs";
import {installStudioLighting} from "./art/lighting.mjs";
import {installLiveMaterial} from "./art/live-material.mjs";
import {RICH_CHROMATIC_0352} from "./art/emissive-inlay.mjs";
import {installSurfaceRipple0331} from "./surface-ripple.mjs";
import {installWideRoad0350} from "../rendering/road/wide-road-0350.mjs";
import {WIDE_ROAD_0353} from "../tracks/shared/production-catalog.mjs";
import {HYBRID_ROAD} from "./art/design.mjs";
import {SOFT_SATIN_03101} from "../rendering/cinematic-satin-comfort-v0310.mjs";
import {wideRacingDesign,wideInlayPolicy,wideBloomBase,WIDE_RACING_VERSION} from "./wide-racing-profile.mjs";
import {VAULT_ELEVATION_KEYS_0270} from "../tracks/vault/full-tunnel-layout-v0270.mjs";
import {VAULT_MEGA_JUMP,chamberBlend} from "../tracks/vault/vault-mega-jump.mjs";
export function installWideRacing(THREE,{tunnel,positionAt,sourcePositionAt,lap,roadMesh,pmrem,pipeline,grade,roadOptics,initialWave,lowMemory=false,laps=3,widthAt}){
 if(!tunnel?.active||!pmrem?.active||!roadMesh||tunnel.root.children.length!==tunnel.modules.length)throw Error("Wide racing needs the complete mounted Vault source and PMREM");
 const d=wideRacingDesign(),policy=wideInlayPolicy(tunnel.policy.straightRanges,VAULT_ELEVATION_KEYS_0270,VAULT_MEGA_JUMP);
 const plan=selectWideInlayPlan(tunnel.modules,policy);
 const guidePlan=selectWideGuidePlan(tunnel.modules,policy,plan,sourcePositionAt);
 const concepts=[],deformations=[];let lighting=null,material=null,ripple=null,roadLayout=null,hyperGate=null,disposed=false;
 let rich=false;
 function setRichAtmosphere(on){rich=Boolean(on);for(const concept of concepts)concept.setRichAtmosphere(rich);lighting.setRichAtmosphere(rich);material.setTunnelSaturation(rich?RICH_CHROMATIC_0352.tunnelSaturation:d.material.tunnelSaturation);}
 function dispose(){if(disposed)return;disposed=true;ripple?.dispose();hyperGate?.dispose();roadLayout?.dispose();material?.dispose();lighting?.dispose();for(const w of deformations.reverse())w.dispose();for(const c of concepts.reverse())c.dispose();}
 try{
  // Exactly one fixed design per source module: do not allocate lab variants.
  for(const [i,module] of tunnel.modules.entries()){
   const root=tunnel.root.children[i];
   const concept=installTwinHexConcept(THREE,{root,modules:[module]},sourcePositionAt,lap,{...policy,selectedBays:plan.get(module.start),selectedGuide:guidePlan.get(module.start),finishBands:finishArchitecturePlan0365(module,lap)},d);
   concepts.push(concept);
   concept.apply(true,d);concept.updateWave(initialWave);
   if(Math.abs(module.end-lap)<1e-6)hyperGate=installIntegratedHyperGate0365(THREE,root,{module,modules:tunnel.modules,sourcePositionAt,lap,laps,initialWave,widthAt,tunnelRoughness:d.material.tunnelRoughness});
   const wide=installWideVault(root,positionAt,module,{sectionWeight:s=>1-chamberBlend(s),fixed:true,extraRoadHalfWidth:(WIDE_ROAD_0353.widthMeters-WIDE_ROAD_0353.baseWidthMeters)/2});
   deformations.push(wide);wide.apply(true,d.wide);wide.commit();
  }
  // Restrict Studio shader wrappers to the tunnel and actual deck, never
  // traverse the racing ship, HUD, ghost, boosts or external world meshes.
  lighting=installStudioLighting(THREE,{traverse:visit=>{tunnel.root.traverse(mesh=>{if(mesh!==hyperGate?.sign)visit(mesh);});visit(roadMesh);}},d,tunnel.modules);
  Object.assign(pipeline.bloom,wideBloomBase(lowMemory));
  material=installLiveMaterial({tunnel,road:roadMesh.material,pmrem,pipeline});
  material.apply({...SOFT_SATIN_03101,...d.material},false,true);
  pmrem.setComparison(d.lights.pmrem?1:0);
  roadOptics.native?.setComparison?.(d.lights.roadNative?HYBRID_ROAD.native:0);
  roadOptics.arch?.setComparison?.(d.lights.roadArch?HYBRID_ROAD.arch:0);
  roadOptics.cove?.setComparison?.(d.lights.roadCeiling?HYBRID_ROAD.ceiling:0);
  roadOptics.spill?.setComparison?.(d.lights.roadSpill?HYBRID_ROAD.spill:0);
  roadOptics.finish?.setComparison?.({road:d.lights.roadCinematic?HYBRID_ROAD.cinematic:0});
  pipeline.bloom.enabled=d.lights.bloom;
  if(grade?.pass)grade.pass.enabled=d.lights.grade;
  roadLayout=installWideRoad0350(roadMesh.material,{readability:true,finish:true,rebalance:true,roadLanguage:true,cadenceSync:true,edgeRestore:true,THREE});
  roadLayout.updateWave(initialWave);
  if(!hyperGate)throw Error("Wide finish crown missing");hyperGate.bindRoad(roadMesh);
  setRichAtmosphere(true);
  ripple=installSurfaceRipple0331(THREE,{tunnel,positionAt,lap,roadMesh});
  ripple.update(initialWave);
 }catch(error){dispose();throw error;}
 return {active:true,hyperGate,finishVisibility:()=>concepts.flatMap(c=>c.finishVisibility()),updateWave:(wave,playerArc)=>{for(const c of concepts)c.updateWave(wave);roadLayout.updateWave(wave);ripple.update(wave,playerArc);},setRippleComparison:on=>ripple.setComparison(on),setRippleBaseline:on=>ripple.setBaseline(on),setRippleDoubleGain:on=>ripple.setDoubleGain(on),setRoadReadability:on=>roadLayout.setReadability(on),setRoadFinish:on=>roadLayout.setFinish(on),setRoadLanguage:on=>roadLayout.setRoadLanguage(on),setEdgeRestore:on=>roadLayout.setEdgeRestore(on),setRichAtmosphere,dispose,
  stats:()=>({active:!disposed,version:WIDE_RACING_VERSION,design:d,modules:concepts.map((c,i)=>({module:tunnel.modules[i],concept:c.stats(),wide:deformations[i].stats()})),lighting:lighting.stats(),material:material.stats(),ripple:ripple.stats(),roadLayout:roadLayout.stats(),richAtmosphere:{enabled:rich,profile:RICH_CHROMATIC_0352,addedLights:0,addedPasses:0}})};
}
