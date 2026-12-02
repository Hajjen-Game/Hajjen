// Studio camera preview; the actual production blur controller/shader is shared.
import {installTrueVelocityMotionBlur,TRUE_VELOCITY} from "../rendering/true-velocity-motion-blur.mjs";
export const MAX_PREVIEW_KMH=1200;
export const clampSpeed=v=>Math.max(0,Math.min(MAX_PREVIEW_KMH,Number.isFinite(v)?v:0));
export const previewMeters=(kmh,dt)=>clampSpeed(kmh)/3.6*Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0));
// Bound effective simulation step below the production camera cut distance (24 m).
export const previewDelta=(kmh,dt)=>Math.min(.1,18/Math.max(1,clampSpeed(kmh)/3.6),Math.max(.001,Number.isFinite(dt)?dt:1/60));
export function advancePreview(station,kmh,dt,start,end){
 const next=station+previewMeters(kmh,dt);
 return next>=end?{station:start,wrapped:true}:{station:next,wrapped:false};
}
export function installVelocityLab(THREE,pipeline,camera,positionAt,{lowMemory=false}={}){
 let controller=null,mode="still",speed=600,blur="high";
 const prior=new THREE.Matrix4(),point=p=>new THREE.Vector3(p.x,p.y,p.z);
 function configure(nextMode,nextSpeed,nextBlur){
  mode=["still","frozen","drive"].includes(nextMode)?nextMode:"still";
  speed=clampSpeed(nextSpeed);blur=Object.hasOwn(TRUE_VELOCITY.modes,nextBlur)?nextBlur:"off";
  if(mode!=="still"&&blur!=="off"&&!controller){
   controller=installTrueVelocityMotionBlur(THREE,pipeline,camera,{mode:blur});
   controller.setQualityLevel(lowMemory?1:0);
  }
  controller?.setMode(blur);controller?.reset();
 }
 function update(station,dt){
  if(!controller)return;
  if(mode==="still"||blur==="off"||speed===0){controller.update({playing:false});return;}
  const frame={playing:true,speedMultiplier:speed/3.6/44,boostMultiplier:1,dt:mode==="frozen"?1/60:dt,snap:true};
  if(mode==="frozen"){
   // Preserve the inspected orientation; synthesize one 60Hz translation
   // along the actual track, not a screen-space radial approximation.
   camera.updateMatrixWorld(true);
   const shift=point(positionAt(station-previewMeters(speed,1/60),0,0)).sub(point(positionAt(station,0,0)));
   prior.copy(camera.matrixWorld);prior.elements[12]+=shift.x;prior.elements[13]+=shift.y;prior.elements[14]+=shift.z;
   frame.probePreviousWorld=prior;
  }
  controller.update(frame);
  // No ship exists in Studio: relocate the existing craft guard offscreen.
  controller.pass.uniforms.uCraft.value.set(-10,-10);
 }
 return {configure,update,reset:()=>controller?.reset(),dispose:()=>controller?.dispose(),
  stats:()=>({mode,speed,blur,allocated:!!controller,controller:controller?.stats()??null})};
}
