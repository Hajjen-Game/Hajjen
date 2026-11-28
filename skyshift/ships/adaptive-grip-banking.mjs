// 0.30.1: restore the classic pose, preserve the pilot/camera/hover and
// constrain only the unsafe component of cosmetic bank. Exhaust is independent.
import {boxPlaneMinimum} from "./ground-clearance.mjs";
export const GRIP_HULL_MARGIN=.045;
export const GRIP_EXHAUST_MARGIN=.025;
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const between=(v,a,b)=>clamp(v,Math.min(a,b),Math.max(a,b));
// Inverse-rotate the plane normal instead of mutating the entire scene graph
// for each candidate roll. The physical pivot stays exactly fixed.
export function inverseRollNormal(n,axis,delta,out={}){
 const c=Math.cos(delta),s=-Math.sin(delta),t=dot(axis,n)*(1-c);
 out.x=n.x*c+(axis.y*n.z-axis.z*n.y)*s+axis.x*t;
 out.y=n.y*c+(axis.z*n.x-axis.x*n.z)*s+axis.y*t;
 out.z=n.z*c+(axis.x*n.y-axis.y*n.x)*s+axis.z*t;return out;
}
// Search from the requested classic attitude toward the road-aligned one.
// If the margin is impossible without changing position, report it and
// choose the best sampled attitude; never silently lift or alter physics.
export function chooseSafeRoll(clearance,neutralDelta,previousDelta=0,dt=1/60,margin=GRIP_HULL_MARGIN){
 const before=clearance(0);
 let required=0,best=before,bestDelta=0;
 if(before<margin){
  let low=0,high=null;
  for(let i=1;i<=8;i++){
   const f=i/8,d=neutralDelta*f,v=clearance(d);
   if(v>best){best=v;bestDelta=d;}
   if(v>=margin){high=f;low=(i-1)/8;break;}
  }
  if(high!==null){
   for(let i=0;i<10;i++){const f=(low+high)*.5;if(clearance(neutralDelta*f)>=margin)high=f;else low=f;}
   required=neutralDelta*high;
  }else required=bestDelta;
 }
 const residual=between(previousDelta*Math.exp(-14*clamp(Number.isFinite(dt)?dt:0,0,.1)),0,neutralDelta);
 let delta=Math.abs(residual)>Math.abs(required)&&clearance(residual)>=margin?residual:required;
 if(Math.abs(delta)<.00001&&before>=margin)delta=0;
 const after=clearance(delta);
 return {delta,before,after,unresolved:after<margin-1e-6};
}
const ribbonName="Two graduated chromatic + white-core wing-engine streaks";
const effectKind=mesh=>mesh.material?.uniforms?.uLength&&mesh.material?.uniforms?.uWidth&&mesh.material?.uniforms?.uBias?"plume":mesh.name===ribbonName?"ribbon":/^Grip (?:port|starboard) (?:chromatic jet|white core)$/.test(mesh.name)?"jet":null;
function visible(mesh,root){for(let node=mesh;node;node=node.parent){if(node.visible===false)return false;if(node===root)return true;}return false;}
export function installPlumeDeckGuard(material,Vector3){
 const u=material.uniforms;
 if(u.uGripDeckActive)return u;
 const anchor="  gl_Position=projectionMatrix*vec4(p,1.);";
 if(!material.vertexShader.includes(anchor))throw Error("Adaptive GRIP: unexpected plume shader");
 u.uGripDeckActive={value:0};u.uGripDeckPoint={value:new Vector3()};u.uGripDeckNormal={value:new Vector3(0,1,0)};
 // The exact same camera-facing plume vertices are projected independently
 // onto the safe side of the road plane. No change to hull, emitter length,
 // color, opacity, material count or render pass.
 material.vertexShader="uniform float uGripDeckActive;\nuniform vec3 uGripDeckPoint,uGripDeckNormal;\n"+material.vertexShader.replace(anchor,
 "  if(uGripDeckActive>.5){\n   vec3 deckN=normalize((viewMatrix*vec4(uGripDeckNormal,0.)).xyz);\n   vec3 deckP=(viewMatrix*vec4(uGripDeckPoint,1.)).xyz;\n   p+=deckN*max(0.,.025-dot(p-deckP,deckN));\n  }\n"+anchor);
 material.needsUpdate=true;return u;
}
function restoreJet(entry){
 if(entry.kind!=="jet"||!entry.modified)return;
 const a=entry.mesh.geometry.getAttribute("position");a.array.set(entry.base);a.needsUpdate=true;entry.modified=false;
}
function guardVertices(entry,road,n){
 const {mesh}=entry,a=mesh.geometry.getAttribute("position"),m=mesh.matrixWorld.elements;
 const inv=entry.inverse.copy(mesh.matrixWorld).invert().elements;
 const dx=inv[0]*n.x+inv[4]*n.y+inv[8]*n.z,dy=inv[1]*n.x+inv[5]*n.y+inv[9]*n.z,dz=inv[2]*n.x+inv[6]*n.y+inv[10]*n.z;
 let changed=false,peak=0;
 for(let i=0;i<a.count;i++){
  const x=entry.base?entry.base[i*3]:a.getX(i),y=entry.base?entry.base[i*3+1]:a.getY(i),z=entry.base?entry.base[i*3+2]:a.getZ(i);
  const d=(m[0]*x+m[4]*y+m[8]*z+m[12]-road.x)*n.x+(m[1]*x+m[5]*y+m[9]*z+m[13]-road.y)*n.y+(m[2]*x+m[6]*y+m[10]*z+m[14]-road.z)*n.z;
  const lift=Math.max(0,GRIP_EXHAUST_MARGIN-d);
  if(lift||entry.modified){a.setXYZ(i,x+dx*lift,y+dy*lift,z+dz*lift);changed=true;}
  peak=Math.max(peak,lift);
 }
 if(changed)a.needsUpdate=true;
 entry.modified=entry.kind==="jet"&&peak>0;return peak;
}
export function createAdaptiveGripBanking({onRoad,positionAt,surfaceNormalAt,Vector3}){
 let root=null,hull=[],effects=[],previousDelta=0,correctedFrames=0,unresolvedFrames=0,peakBankCorrection=0,peakJetCorrection=0,localAxisFrames=0;
 const pivot={x:0,y:0,z:0},axis={x:0,y:0,z:1},rotated={x:0,y:1,z:0},shownHull=[];
 const blank=()=>({active:false,beforeMeters:null,afterMeters:null,bankCorrectionRadians:0,rootTranslationMeters:0,unresolved:false,localAxisFallback:false,meshes:0,shaderPlumes:0});
 let last=blank();
 function disableEffects(){for(const e of effects){if(e.kind==="plume")e.u.uGripDeckActive.value=0;else restoreJet(e);}}
 function reset(){disableEffects();previousDelta=0;correctedFrames=0;unresolvedFrames=0;peakBankCorrection=0;peakJetCorrection=0;localAxisFrames=0;last=blank();}
 function bind(ship){
  reset();root=ship;hull=[];effects=[];if(!root)return;
  root.traverse(mesh=>{
   if(!mesh.isMesh||!mesh.geometry)return;
   const kind=effectKind(mesh);
   if(kind==="plume"){effects.push({kind,mesh,u:installPlumeDeckGuard(mesh.material,Vector3)});return;}
   if(kind){effects.push({kind,mesh,inverse:mesh.matrixWorld.clone(),base:kind==="jet"?mesh.geometry.getAttribute("position").array.slice():null,modified:false});return;}
   if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
   const box=mesh.geometry.boundingBox;
   if(box&&Number.isFinite(box.min.x)&&Number.isFinite(box.max.x))hull.push({mesh,box});
  });
 }
 function apply(ship,view,dt,active=true){
  if(!active||!ship||ship!==root||!view?.grounded||!onRoad(view.s,view.lateral)){
   previousDelta=0;disableEffects();last=blank();return last;
  }
  const road=positionAt(view.s,view.lateral,0),n=surfaceNormalAt(view.s);
  ship.updateMatrixWorld(true);
  shownHull.length=0;for(const e of hull)if(visible(e.mesh,root))shownHull.push(e);
  if(!shownHull.length){previousDelta=0;disableEffects();last=blank();return last;}
  function solve(){
   const m=ship.matrixWorld.elements,sz=Math.hypot(m[8],m[9],m[10]),sx=Math.hypot(m[0],m[1],m[2]),sy=Math.hypot(m[4],m[5],m[6]);
   if(!sx||!sy||!sz)return null;
   pivot.x=m[12];pivot.y=m[13];pivot.z=m[14];axis.x=m[8]/sz;axis.y=m[9]/sz;axis.z=m[10]/sz;
   // Both XYZ and YXZ put the local Z rotation last. Project the road
   // normal into that roll plane to find the road-aligned attitude.
   const neutralDelta=Math.atan2(-(m[0]*n.x+m[1]*n.y+m[2]*n.z)/sx,(m[4]*n.x+m[5]*n.y+m[6]*n.z)/sy);
   const base=(pivot.x-road.x)*n.x+(pivot.y-road.y)*n.y+(pivot.z-road.z)*n.z;
   const clearance=delta=>{
    const rn=delta?inverseRollNormal(n,axis,delta,rotated):n;
    let min=Infinity;for(const e of shownHull)min=Math.min(min,base+boxPlaneMinimum(e.box,e.mesh.matrixWorld.elements,pivot,rn));return min;
   };
   return chooseSafeRoll(clearance,neutralDelta,previousDelta,dt);
  }
  let solved=solve();
  if(!solved){previousDelta=0;disableEffects();last=blank();return last;}
  const classicBefore=solved.before;
  let localAxisFallback=false;
  // Classic XYZ treats the slope pitch as a world-X rotation. On a
  // turning, graded deck that can tilt the longitudinal axis across
  // the surface, and no Z roll can restore clearance. Only then try
  // the same requested yaw/pitch/roll angles in yaw-local (YXZ) order.
  // Never change the position or angle inputs; preserve the classic
  // transform whenever its roll-only solution is safe.
  if(solved.unresolved&&ship.rotation.order==="XYZ"){
   ship.rotation.order="YXZ";ship.updateMatrixWorld(true);
   const candidate=solve();
   if(candidate&&candidate.after>solved.after){
    solved=candidate;localAxisFallback=true;localAxisFrames++;
   }else{ship.rotation.order="XYZ";ship.updateMatrixWorld(true);}
  }
  previousDelta=solved.delta;
  if(solved.delta||localAxisFallback){
   ship.rotation.z+=solved.delta;ship.updateMatrixWorld(true);correctedFrames++;
  }
  let after=Infinity;for(const e of shownHull)after=Math.min(after,boxPlaneMinimum(e.box,e.mesh.matrixWorld.elements,road,n));
  const unresolved=after<GRIP_HULL_MARGIN-1e-6;if(unresolved)unresolvedFrames++;
  let shaderPlumes=0;
  for(const e of effects){
   if(e.kind==="plume"){
    e.u.uGripDeckActive.value=visible(e.mesh,root)?1:0;
    e.u.uGripDeckPoint.value.set(road.x,road.y,road.z);e.u.uGripDeckNormal.value.set(n.x,n.y,n.z);
    shaderPlumes+=e.u.uGripDeckActive.value;
   }else if(visible(e.mesh,root))peakJetCorrection=Math.max(peakJetCorrection,guardVertices(e,road,n));else restoreJet(e);
  }
  peakBankCorrection=Math.max(peakBankCorrection,Math.abs(solved.delta));
  last={active:true,beforeMeters:classicBefore,afterMeters:after,bankCorrectionRadians:solved.delta,rootTranslationMeters:0,unresolved,localAxisFallback,meshes:shownHull.length,shaderPlumes};
  return last;
 }
 return Object.freeze({bind,reset,apply,stats:()=>({version:"0.30.1",marginMeters:GRIP_HULL_MARGIN,exhaustMarginMeters:GRIP_EXHAUST_MARGIN,correctedFrames,unresolvedFrames,localAxisFrames,peakBankCorrectionDegrees:peakBankCorrection*180/Math.PI,peakJetCorrectionMeters:peakJetCorrection,...last})});
}
