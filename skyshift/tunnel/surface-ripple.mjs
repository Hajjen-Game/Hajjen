// Render-only longitudinal deformation. No changes to collision or flight.
import {createWideFrameLookup} from "./art/wide-vault.mjs";
export const SURFACE_RIPPLE_0331=Object.freeze({
 version:"0.33.1",rise:.45,compression:.055,crestHalf:20,
 troughCenter:25,troughHalf:17,troughGain:.32,backGain:.42,support:42,packedRange:4
});
const P=SURFACE_RIPPLE_0331,ATTR="surfaceRipple0331";
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
const lobe=(d,w)=>1-smooth(Math.abs(d)/w);
export function rippleProfile0331(d,enabled=true){
 if(!enabled||Math.abs(d)>=P.support)return 0;
 return lobe(d,P.crestHalf)-P.troughGain*lobe(d-P.troughCenter,P.troughHalf)-P.backGain*lobe(d+P.troughCenter,P.troughHalf);
}
export function rippleDistance0331(s,front,lap){return ((s-front+.5*lap)%lap+lap)%lap-.5*lap;}
export function rippleOffset0331(frame,lateral,height){
 const a=-P.compression*lateral,b=P.rise-P.compression*height;
 return [frame.r.x*a+frame.u.x*b,frame.r.y*a+frame.u.y*b,frame.r.z*a+frame.u.z*b];
}
const g=k=>P[k].toFixed(3);
export const RIPPLE_VERTEX_GLSL_0331=[
 "attribute vec4 surfaceRipple0331;",
 "uniform float uRipple0331Front,uRipple0331Active,uRipple0331Lap;",
 "float ripple0331Lobe(float d,float w){return 1.0-smoothstep(0.0,w,abs(d));}",
 "vec3 ripple0331Offset(){",
 " if(uRipple0331Active<.5)return vec3(0.0);",
 " float d=mod(surfaceRipple0331.x*uRipple0331Lap-uRipple0331Front+.5*uRipple0331Lap,uRipple0331Lap)-.5*uRipple0331Lap;",
 " if(abs(d)>="+g("support")+")return vec3(0.0);",
 " float wave=ripple0331Lobe(d,"+g("crestHalf")+")-"+g("troughGain")+"*ripple0331Lobe(d-"+g("troughCenter")+","+g("troughHalf")+")-"+g("backGain")+"*ripple0331Lobe(d+"+g("troughCenter")+","+g("troughHalf")+");",
 " return surfaceRipple0331.yzw*"+g("packedRange")+"*wave;",
 "}"
].join("\n");
export function patchRippleVertex0331(vertex){
 const common="#include <common>",begin="#include <begin_vertex>";
 if(!vertex.includes(common)||!vertex.includes(begin))throw Error("Ripple vertex anchors missing");
 return vertex.replace(common,common+"\n"+RIPPLE_VERTEX_GLSL_0331).replace(begin,begin+"\ntransformed+=ripple0331Offset();");
}
const GLOBAL=["twinArc","aTrackCoord","aBarrierArc","aRailCoord"];
const SOURCE=["trackS","fixtureTrackS02892","colorWaveArc"];
export function rippleArcAttribute0331(geometry,module){
 for(const key of GLOBAL){const a=geometry.getAttribute(key);if(a)return {attribute:a,key,scale:1,start:0};}
 if(module)for(const key of SOURCE){const a=geometry.getAttribute(key);if(a)return {attribute:a,key,scale:module.meters/module.sourceMeters,start:module.start};}
 return null;
}
const RAILS=new Set(["Angular integrated aero-barrier body","Recessed graphite cap channels and modular panel seams","Thin inset zone accents and curve chevrons"]);
// One signed normalized Int16 vec4 (8 bytes/vertex). No CPU vertex
// traversal during the race. Original positions/indices/normals remain.
export function installSurfaceRipple0331(THREE,{tunnel,positionAt,lap,roadMesh}){
 const U={uRipple0331Front:{value:0},uRipple0331Active:{value:0},uRipple0331Lap:{value:lap}};
 const geometries=new Map(),materials=new Map(),compiled=new Set(),roles={},fallbackMeshes=[];
 let enabled=true,active=false,disposed=false,maxShift=0,bytes=0,vertices=0;
 const lookupByModule=tunnel.modules.map(m=>createWideFrameLookup(positionAt,m));
 const fullLookup=createWideFrameLookup(positionAt,{start:0,end:lap,meters:lap});
 const pack=x=>Math.round(clamp(x,-1,1)*32767);
 function installMesh(mesh,module,lookup,role){
  const geometry=mesh.geometry,pos=geometry?.getAttribute("position");
  if(!pos||!pos.count)return;
  const matrix=mesh.matrixWorld.elements;
  if(matrix.some((v,i)=>Math.abs(v-([0,5,10,15].includes(i)?1:0))>1e-6))throw Error("Ripple needs world-space mesh: "+mesh.name);
  if(!geometries.has(geometry)){
   const arc=rippleArcAttribute0331(geometry,module),values=new Int16Array(pos.count*4);
   const foot=arc?.key==="colorWaveArc"&&mesh.name.includes("amber arch feet");
   if(!arc||foot)fallbackMeshes.push(mesh.name);
   let bound=0;
   for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const frame=arc&&!foot?lookup.frame(arc.start+arc.attribute.getX(i)*arc.scale):lookup.nearest(x,y,z);
    const [a,b]=lookup.local(frame,x,y,z),delta=rippleOffset0331(frame,a,b);
    const magnitude=Math.hypot(...delta);
    if(delta.some(v=>!Number.isFinite(v)||Math.abs(v)>P.packedRange))throw Error("Ripple packed displacement exceeds range: "+mesh.name);
    bound=Math.max(bound,magnitude);
    values[i*4]=pack(frame.s/lap);
    for(let k=0;k<3;k++)values[i*4+1+k]=pack(delta[k]/P.packedRange);
   }
   const oldBox=geometry.boundingBox?.clone()??null,oldSphere=geometry.boundingSphere?.clone()??null;
   geometry.setAttribute(ATTR,new THREE.BufferAttribute(values,4,true));
   geometries.set(geometry,{oldBox,oldSphere});
   if(!geometry.boundingBox)geometry.computeBoundingBox();
   if(!geometry.boundingSphere)geometry.computeBoundingSphere();
   geometry.boundingBox.expandByScalar(bound+.02);geometry.boundingSphere.radius+=bound+.02;
   maxShift=Math.max(maxShift,bound);bytes+=values.byteLength;vertices+=pos.count;
  }
  for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
   if(!material||materials.has(material))continue;
   const before=material.onBeforeCompile,key=material.customProgramCacheKey,baseKey=key.call(material);
   materials.set(material,{before,key});
   material.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer);
    shader.vertexShader=patchRippleVertex0331(shader.vertexShader);
    Object.assign(shader.uniforms,U);compiled.add(material);
   };
   material.customProgramCacheKey=()=>baseKey+"-true-surface-ripple-0331";material.needsUpdate=true;
  }
  roles[role]=(roles[role]??0)+1;
 }
 function dispose(){
  if(disposed)return;disposed=true;
  for(const [m,{before,key}] of materials){m.onBeforeCompile=before;m.customProgramCacheKey=key;m.needsUpdate=true;}
  for(const [g,{oldBox,oldSphere}] of geometries){g.deleteAttribute(ATTR);g.boundingBox=oldBox;g.boundingSphere=oldSphere;}
  materials.clear();geometries.clear();compiled.clear();
 }
 try{
  tunnel.root.updateMatrixWorld(true);roadMesh.parent.updateMatrixWorld(true);
  for(const [i,module] of tunnel.modules.entries()){
   tunnel.root.children[i].traverse(mesh=>{
    if(!mesh.isMesh||!mesh.visible||!mesh.geometry)return;
    const name=mesh.name??"";
    const role=name==="Studio 1.3 / Broad satin panels"?"panels":name==="Tunnel / CLOSED_SHELL"?"shell":
     name==="Studio 1.3.5 / Unified arch neon"?"arches":name.startsWith("Studio ")?"inlays":"native";
    installMesh(mesh,module,lookupByModule[i],role);
   });
  }
  installMesh(roadMesh,null,fullLookup,"deck");
  for(const mesh of roadMesh.parent.children)if(mesh.isMesh&&RAILS.has(mesh.name))installMesh(mesh,null,fullLookup,"rail");
  if(!roles.deck||!roles.panels||!roles.shell||!roles.arches||!roles.inlays||!roles.rail)throw Error("Ripple target coverage incomplete: "+JSON.stringify(roles));
 }catch(e){dispose();throw e;}
 function apply(){U.uRipple0331Active.value=enabled&&active?1:0;}
 return {update(wave){active=!!(wave?.activeCount>0&&Number.isFinite(wave.fronts?.[0]));
  U.uRipple0331Front.value=active?((wave.fronts[0]%lap)+lap)%lap:0;apply();},
  setComparison(on){enabled=Boolean(on);apply();},dispose,
  stats:()=>({version:P.version,profile:P,enabled,active:U.uRipple0331Active.value,front:U.uRipple0331Front.value,
   roles:{...roles},fallbackMeshes:[...new Set(fallbackMeshes)],geometries:geometries.size,materials:materials.size,compiled:compiled.size,
   vertices,attributeBytes:bytes,maxShift,addedTriangles:0,addedPasses:0,physicsChanged:false,positionsUnchanged:true})};
}
