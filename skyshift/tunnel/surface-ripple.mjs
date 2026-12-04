// Render-only longitudinal deformation. No changes to collision or flight.
import {createWideFrameLookup} from "./art/wide-vault.mjs";
export const SURFACE_RIPPLE_0331=Object.freeze({
 version:"0.33.1",rise:.45,compression:.055,crestHalf:20,
 troughCenter:25,troughHalf:17,troughGain:.32,backGain:.42,support:42,packedRange:8
});
// Preserve the 0.33.1 profile as an A/B calibration, not a second renderer.
export const SURFACE_RIPPLE_0340=Object.freeze({
 version:"0.34.0",rise:1.08,compression:.132,crestBack:28,crestAhead:12,
 troughCenter:20,troughHalf:8,troughGain:.48,
 backCenter:40,backHalf:14,backGain:.43,echoCenter:62,echoHalf:13,echoGain:.20,
 support:75,packedRange:16,oldScale:1/2.4,clearInner:9,clearOuter:26
});
// Double the same displacement field, including both troughs and echo.
// Keep the original packed vertex data and its precision; amplify only
// the render-time offset, never the physical course or the white crest.
export const SURFACE_RIPPLE_0341=Object.freeze({
 ...SURFACE_RIPPLE_0340,version:"0.34.1",gain:2,
 rise:SURFACE_RIPPLE_0340.rise*2,compression:SURFACE_RIPPLE_0340.compression*2
});
const P=SURFACE_RIPPLE_0340,AMPLIFIED=SURFACE_RIPPLE_0341,ATTR="surfaceRipple0331";
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
const lobe=(d,w)=>1-smooth(Math.abs(d)/w);
export function rippleProfile0331(d,enabled=true){
 const q=SURFACE_RIPPLE_0331;
 if(!enabled||Math.abs(d)>=q.support)return 0;
 return lobe(d,q.crestHalf)-q.troughGain*lobe(d-q.troughCenter,q.troughHalf)-q.backGain*lobe(d+q.troughCenter,q.troughHalf);
}
export function rippleDistance0331(s,front,lap){return ((s-front+.5*lap)%lap+lap)%lap-.5*lap;}
export function rippleOffset0331(frame,lateral,height){
 return rippleOffset0340(frame,lateral,height,SURFACE_RIPPLE_0331);
}
export function rippleProfile0340(d,enabled=true){
 if(!enabled||d<=-P.support||d>=P.troughCenter+P.troughHalf)return 0;
 return lobe(d,d<0?P.crestBack:P.crestAhead)-P.troughGain*lobe(d-P.troughCenter,P.troughHalf)
  -P.backGain*lobe(d+P.backCenter,P.backHalf)+P.echoGain*lobe(d+P.echoCenter,P.echoHalf);
}
export function rippleClearance0340(distance){
 return smooth((Math.abs(distance)-P.clearInner)/(P.clearOuter-P.clearInner));
}
export function rippleOffset0340(frame,lateral,height,q=P){
 const a=-q.compression*lateral,b=q.rise-q.compression*height;
 return [frame.r.x*a+frame.u.x*b,frame.r.y*a+frame.u.y*b,frame.r.z*a+frame.u.z*b];
}
const g=k=>P[k].toFixed(3);
// One shader with QA baseline/gain controls; normal rendering uses 0.34.1.
export const RIPPLE_VERTEX_GLSL_0340=[
 "attribute vec4 surfaceRipple0331;",
 "uniform float uRipple0331Front,uRipple0331Active,uRipple0331Lap,uRipple0340Player,uRipple0340Mode,uRipple0341Gain;",
 "float ripple0331Lobe(float d,float w){return 1.0-smoothstep(0.0,w,abs(d));}",
 "float ripple0340Distance(float a,float b){return mod(a-b+.5*uRipple0331Lap,uRipple0331Lap)-.5*uRipple0331Lap;}",
 "vec3 ripple0331Offset(){",
 " if(uRipple0331Active<.5)return vec3(0.0);",
 " float s=surfaceRipple0331.x*uRipple0331Lap;",
 " float d=ripple0340Distance(s,uRipple0331Front);",
 " if(abs(d)>="+g("support")+")return vec3(0.0);",
 " float wave;",
 " if(uRipple0340Mode<.5){",
 "  wave=(ripple0331Lobe(d,20.0)-.32*ripple0331Lobe(d-25.0,17.0)-.42*ripple0331Lobe(d+25.0,17.0))*"+P.oldScale.toFixed(9)+";",
 " }else{",
 "  wave=ripple0331Lobe(d,d<0.0?"+g("crestBack")+":"+g("crestAhead")+")-"+g("troughGain")+"*ripple0331Lobe(d-"+g("troughCenter")+","+g("troughHalf")+")",
 "   -"+g("backGain")+"*ripple0331Lobe(d+"+g("backCenter")+","+g("backHalf")+")+"+g("echoGain")+"*ripple0331Lobe(d+"+g("echoCenter")+","+g("echoHalf")+");",
 "  wave*=smoothstep("+g("clearInner")+","+g("clearOuter")+",abs(ripple0340Distance(s,uRipple0340Player)))*uRipple0341Gain;",
 " }",
 " return surfaceRipple0331.yzw*"+g("packedRange")+"*wave;",
 "}"
].join("\n");
// Correct smooth shading by rotating the authored normal by the angle
// between the undeformed and deformed geometric tangent planes. This
// preserves the rounded authored normals rather than replacing them
// with faceted triangle normals. Derivatives are evaluated coherently.
const NORMAL_GLSL=[
 "varying vec3 vRipple0340Delta;",
 "uniform float uRipple0331Active,uRipple0340Mode;",
 "vec3 ripple0340Normal(vec3 n,vec3 p,vec3 delta){",
 " vec3 dx=dFdx(p),dy=dFdy(p),ox=dx-dFdx(delta),oy=dy-dFdy(delta);",
 " if(dot(dx-ox,dx-ox)+dot(dy-oy,dy-oy)<1e-16)return n;",
 " vec3 a=cross(ox,oy),b=cross(dx,dy);",
 " float aa=dot(a,a),bb=dot(b,b);",
 " if(aa<1e-16||bb<1e-16)return n;",
 " a*=inversesqrt(aa);b*=inversesqrt(bb);",
 " vec3 k=cross(a,b);float cosA=clamp(dot(a,b),-1.0,1.0);",
 " if(cosA<-.95)return n;",
 " return normalize(n+cross(k,n)+cross(k,cross(k,n))/max(.05,1.0+cosA));",
 "}"
].join("\n");
export function patchRippleVertex0331(vertex,dynamicNormals=false){
 const common="#include <common>",begin="#include <begin_vertex>";
 if(!vertex.includes(common)||!vertex.includes(begin))throw Error("Ripple vertex anchors missing");
 const decl=dynamicNormals?"\nvarying vec3 vRipple0340Delta;":"";
 const shift=dynamicNormals?"\nvec3 ripple0340Delta=ripple0331Offset();\ntransformed+=ripple0340Delta;\nvRipple0340Delta=mat3(modelViewMatrix)*ripple0340Delta;":"\ntransformed+=ripple0331Offset();";
 return vertex.replace(common,common+"\n"+RIPPLE_VERTEX_GLSL_0340+decl).replace(begin,begin+shift);
}
export function patchRippleNormals0340(fragment){
 const common="#include <common>",anchor="#include <normal_fragment_begin>";
 if(!fragment.includes(common)||!fragment.includes(anchor))throw Error("Ripple normal anchors missing");
 // Before normal mapping, preserve subsequent material detail/clearcoat.
 // The branch depends only on uniforms, so derivative evaluation is valid.
 return fragment.replace(common,common+"\n"+NORMAL_GLSL).replace(anchor,anchor+"\nif(uRipple0331Active>.5&&uRipple0340Mode>.5){normal=ripple0340Normal(normal,-vViewPosition,vRipple0340Delta);nonPerturbedNormal=normal;}\n");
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
 const U={uRipple0331Front:{value:0},uRipple0331Active:{value:0},uRipple0331Lap:{value:lap},uRipple0340Player:{value:0},uRipple0340Mode:{value:1},uRipple0341Gain:{value:AMPLIFIED.gain}};
 const geometries=new Map(),materials=new Map(),compiled=new Set(),normalCompiled=new Set(),roles={},fallbackMeshes=[];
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
    const [a,b]=lookup.local(frame,x,y,z),delta=rippleOffset0340(frame,a,b);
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
   // Bounds cover the maximum production gain, including the jump chamber.
   geometry.boundingBox.expandByScalar(bound*AMPLIFIED.gain+.02);geometry.boundingSphere.radius+=bound*AMPLIFIED.gain+.02;
   maxShift=Math.max(maxShift,bound);bytes+=values.byteLength;vertices+=pos.count;
  }
  for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
   if(!material||materials.has(material))continue;
   const before=material.onBeforeCompile,key=material.customProgramCacheKey,baseKey=key.call(material);
   materials.set(material,{before,key});
   material.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer);
    const normals=!!(material.isMeshStandardMaterial||material.isMeshPhysicalMaterial);
    shader.vertexShader=patchRippleVertex0331(shader.vertexShader,normals);
    if(normals){shader.fragmentShader=patchRippleNormals0340(shader.fragmentShader);normalCompiled.add(material);}
    Object.assign(shader.uniforms,U);compiled.add(material);
   };
   material.customProgramCacheKey=()=>baseKey+"-true-waveform-0341";material.needsUpdate=true;
  }
  roles[role]=(roles[role]??0)+1;
 }
 function dispose(){
  if(disposed)return;disposed=true;
  for(const [m,{before,key}] of materials){m.onBeforeCompile=before;m.customProgramCacheKey=key;m.needsUpdate=true;}
  for(const [g,{oldBox,oldSphere}] of geometries){g.deleteAttribute(ATTR);g.boundingBox=oldBox;g.boundingSphere=oldSphere;}
  materials.clear();geometries.clear();compiled.clear();normalCompiled.clear();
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
 return {update(wave,playerArc=0){U.uRipple0340Player.value=((playerArc%lap)+lap)%lap;active=!!(wave?.activeCount>0&&Number.isFinite(wave.fronts?.[0]));
  U.uRipple0331Front.value=active?((wave.fronts[0]%lap)+lap)%lap:0;apply();},
  setComparison(on){enabled=Boolean(on);apply();},setBaseline(on){U.uRipple0340Mode.value=on?0:1;},setDoubleGain(on){U.uRipple0341Gain.value=on?AMPLIFIED.gain:1;},dispose,
  stats:()=>({version:AMPLIFIED.version,profile:AMPLIFIED,gain:U.uRipple0341Gain.value,baseline:U.uRipple0340Mode.value===0,playerArc:U.uRipple0340Player.value,dynamicNormalMaterials:normalCompiled.size,enabled,active:U.uRipple0331Active.value,front:U.uRipple0331Front.value,
   roles:{...roles},fallbackMeshes:[...new Set(fallbackMeshes)],geometries:geometries.size,materials:materials.size,compiled:compiled.size,
   vertices,attributeBytes:bytes,baseMaxShift:maxShift,maxShift:maxShift*AMPLIFIED.gain,addedTriangles:0,addedPasses:0,physicsChanged:false,positionsUnchanged:true})};
}
