// 0.30.9.1: procedural luminous inlays, not a regrade of old outgoing light.
// Original 0.30.5 reference: 69d6a33d777a226af503259416d76bc35bb0da92
// skyshift/rendering/road/skyshield-surface.mjs: derivative AA, cell/core
// masks, dark surround, energy*(.47+core*.48), independent surface color.
import {TUNNEL_PORTALS_0211} from "./tunnel-megastructure-v0211.mjs";
import {sharedPanelSeamPoint02894} from "./unified-tunnel-light-sources-v02894.mjs";
import {zoneRolePair} from "../core/zone-wave.mjs";
const MODEL="SKYSHIFT · Tunnel Megastructure 0.21.1";
const COMMON="#include <common>",BEGIN="#include <begin_vertex>",OUT="#include <opaque_fragment>";
const COVE="SKYSHIFT 0.26.0 / stable cyan cove emitters";
const ARCH="Tunnel / INTEGRATED_LIGHT",HALO="Tunnel / HALO";
export const TRUE_EMISSIVE_03091=Object.freeze({
 version:"0.30.9.1",source:"Skyshield 0.30.5",mode:"rebuild",
 upperHalfWidth:.49,wallHalfWidth:.58,roofPitch:3.4,wallPitch:2.6,
 energyGain:1.55,originalMask:[.47,.48],nativeSourceCenters:true
});
export const EMISSIVE_CELL_GLSL=`
varying vec3 vE3091Coord;
uniform vec3 uE3091PrimaryOld,uE3091PrimaryNext,uE3091SecondaryOld,uE3091SecondaryNext,uE3091AccentOld,uE3091AccentNext;
uniform float uE3091Start,uE3091Scale,uE3091Lap,uE3091Front,uE3091Active;
float e3091Box(vec2 p,vec2 size,float aa){
 vec2 d=abs(p)-size;
 return 1.0-smoothstep(-aa,aa,max(d.x,d.y));
}
vec3 e3091Energy(float localS,float role){
 float ds=mod(uE3091Start+localS*uE3091Scale-uE3091Front+.5*uE3091Lap,uE3091Lap)-.5*uE3091Lap;
 float f=uE3091Active*(1.0-smoothstep(-66.0,66.0,ds));
 vec3 a=mix(uE3091PrimaryOld,uE3091PrimaryNext,f);
 vec3 b=mix(uE3091SecondaryOld,uE3091SecondaryNext,f);
 vec3 c=mix(uE3091AccentOld,uE3091AccentNext,f);
 vec3 e=role<.5?a:role<1.5?b:c;
 // Match Skyshield's saturated independent energy, not reflected lighting.
 float peak=max(e.r,max(e.g,e.b));
 return .025+ .815*pow(max(e,vec3(0.0))/max(peak,.001),vec3(1.45));
}
vec3 e3091Inlay(vec3 coord,bool arch){
 float pitch=coord.z>1.5?2.6:3.4;
 vec2 p=vec2(coord.y-.5,arch?0.0:fract(coord.x/pitch)-.5);
 float aa=clamp(max(fwidth(coord.y),arch?0.0:fwidth(coord.x/pitch))*.65,.015,.25);
 // Same two nested signed-distance masks and energy equation as 0.30.5.
 float cell=e3091Box(p,vec2(.445,arch?.6:.445),aa);
 float core=e3091Box(p,vec2(.36,arch?.6:.36),aa);
 vec3 energy=e3091Energy(coord.x,coord.z);
 vec3 cells=energy*(.47+core*.48)*1.55;
 return mix(vec3(.015,.035,.047),cells,cell);
}
`;
export function patchTrueEmissive03091(vertex,fragment,kind){
 if(!["arch","cove"].includes(kind)||!vertex.includes(COMMON)||!vertex.includes(BEGIN)||!fragment.includes(COMMON)||!fragment.includes(OUT))throw Error("0.30.9.1 native shader anchors missing");
 if(kind==="arch"&&!fragment.includes("vA93Shape"))throw Error("0.30.9.1 native arch mask missing");
 const v=vertex.replace(COMMON,COMMON+"\nattribute vec3 e3091Coord; varying vec3 vE3091Coord;").replace(BEGIN,BEGIN+"\nvE3091Coord=e3091Coord;");
 const output=kind==="arch"?"if(vA93Shape>.5){outgoingLight=e3091Inlay(vE3091Coord,true);diffuseColor.a=1.0;}":"outgoingLight=e3091Inlay(vE3091Coord,false);diffuseColor.a=1.0;";
 return {vertexShader:v,fragmentShader:fragment.replace(COMMON,COMMON+"\n"+EMISSIVE_CELL_GLSL).replace(OUT,output+"\n"+OUT)};
}
// Mount the new emitter housing on the SAME banked panel joint and fixture
// cadence as the canonical GGX source registry; wider wall/roof inlays.
export function buildTrueEmissiveCoves03091(THREE,positionAt,lowMemory=false){
 const positions=[],coords=[];let wall=0,roof=0;
 function add(s,u,role,side,kind,width){
  const p=sharedPanelSeamPoint02894(positionAt,s,side,kind,(u-.5)*width*2);
  positions.push(p.x,p.y,p.z);coords.push(s,u,role);
 }
 for(const portal of TUNNEL_PORTALS_0211){
  if(portal+2.8>367.2)continue;
  for(const side of [-1,1])for(const kind of ["upper","wall"]){
   const upper=kind==="upper",role=upper?1:2,width=upper?TRUE_EMISSIVE_03091.upperHalfWidth:TRUE_EMISSIVE_03091.wallHalfWidth;
   const start=portal+(upper?2.0:.9),end=Math.min(portal+(upper?16.0:6.6),367.1);
   if(end-start<.8)continue;
   if(upper)roof++;else wall++;
   const steps=Math.max(2,Math.ceil((end-start)/(lowMemory?3:2)));
   for(let i=0;i<steps;i++){
    const a=start+(end-start)*i/steps,b=start+(end-start)*(i+1)/steps;
    for(const [s,u] of [[a,0],[a,1],[b,1],[a,0],[b,1],[b,0]])add(s,u,role,side,kind,width);
   }
  }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
 geo.setAttribute("e3091Coord",new THREE.Float32BufferAttribute(coords,3));
 geo.computeBoundingSphere();
 return {geo,wall,roof,triangles:positions.length/9};
}
function waveUniforms(THREE,module,lap){
 const u={uE3091Start:{value:module.start},uE3091Scale:{value:module.scale},uE3091Lap:{value:lap},uE3091Front:{value:-10000},uE3091Active:{value:0}};
 for(const role of ["Primary","Secondary","Accent"]){u["uE3091"+role+"Old"]={value:new THREE.Color()};u["uE3091"+role+"Next"]={value:new THREE.Color()};}
 function update(wave){
  for(const [name,role] of [["Primary","primary"],["Secondary","secondary"],["Accent","highlight"]]){
   const p=zoneRolePair(wave,role);u["uE3091"+name+"Old"].value.setHex(p.from);u["uE3091"+name+"Next"].value.setHex(p.to);
   u.uE3091Front.value=p.front;u.uE3091Active.value=p.active;
  }
 }
 update(null);return {u,update};
}
export function installTrueEmissiveRebuild03091(THREE,section,positionAt,module,{trackLength,lowMemory=false}={}){
 const group=section.getObjectByName(MODEL),get=name=>group?.children.find(x=>x.name===name);
 const cove=get(COVE),arch=get(ARCH),halo=get(HALO);
 const mask=arch?.geometry?.getAttribute("archCoreMask02893"),arc=arch?.geometry?.getAttribute("trackS");
 if(!cove?.geometry||!arch?.material?.isMeshBasicMaterial||!mask||!arc||mask.count!==arc.count||arc.count%6!==0)throw Error("0.30.9.1 native fixture prerequisites missing");
 const wave=waveUniforms(THREE,module,trackLength),undo=[];
 let compiled=0,archCompiled=0,coveCompiled=0,disposed=false;
 const generated=buildTrueEmissiveCoves03091(THREE,positionAt,lowMemory);
 const oldGeo=cove.geometry,oldMat=cove.material;
 const coveMat=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,toneMapped:false});
 const attr=new Float32Array(arc.count*3),across=[0,0,1,0,1,1];
 for(let i=0;i<arc.count;i++)attr.set([arc.getX(i),across[i%6],0],i*3);
 function wrap(mat,kind){
  const before=mat.onBeforeCompile,key=mat.customProgramCacheKey;
  mat.onBeforeCompile=function(shader,renderer){
   before.call(this,shader,renderer);
   const p=patchTrueEmissive03091(shader.vertexShader,shader.fragmentShader,kind);
   shader.vertexShader=p.vertexShader;shader.fragmentShader=p.fragmentShader;Object.assign(shader.uniforms,wave.u);
   compiled++;if(kind==="arch")archCompiled++;else coveCompiled++;
  };
  mat.customProgramCacheKey=function(){return key.call(this)+"|true-emissive-03091-"+kind;};
  mat.needsUpdate=true;
  undo.push(()=>{mat.onBeforeCompile=before;mat.customProgramCacheKey=key;mat.needsUpdate=true;});
 }
 try{
  arch.geometry.setAttribute("e3091Coord",new THREE.Float32BufferAttribute(attr,3));
  undo.push(()=>arch.geometry.deleteAttribute("e3091Coord"));
  wrap(arch.material,"arch");
  wrap(coveMat,"cove");
  cove.geometry=generated.geo;cove.material=coveMat;
  undo.push(()=>{cove.geometry=oldGeo;cove.material=oldMat;});
  if(halo){const visible=halo.visible;halo.visible=false;undo.push(()=>{halo.visible=visible;});}
  // Keep the native local GGX / PMREM chain; only attenuate non-source fill.
  for(const role of ["panel",...(!lowMemory?["rib"]:[])]){
   const m=get("SKYSHIFT 0.26.0 P2 / true physical "+role)?.material;
   if(!m)throw Error("0.30.9.1 original GGX "+role+" missing");
   const before=m.onBeforeCompile,key=m.customProgramCacheKey;
   m.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer);
    if(!shader.fragmentShader.includes("vLocalMask0261")||!shader.fragmentShader.includes(OUT))throw Error("0.30.9.1 local metal anchor missing");
    shader.fragmentShader=shader.fragmentShader.replace(OUT,"float e3091Near=clamp(vLocalMask0261.x+vLocalMask0261.y,0.0,1.0);\noutgoingLight*=mix(.48,1.0,e3091Near);\n"+OUT);
   };
   m.customProgramCacheKey=function(){return key.call(this)+"|true-emissive-03091-metal";};
   m.needsUpdate=true;undo.push(()=>{m.onBeforeCompile=before;m.customProgramCacheKey=key;m.needsUpdate=true;});
  }
 }catch(e){for(const f of undo.reverse())f();generated.geo.dispose();coveMat.dispose();throw e;}
 return {active:true,updateWave:wave.update,stats:()=>({active:true,mode:"rebuild",version:"0.30.9.1",source:TRUE_EMISSIVE_03091.source,compiled,archCompiled,coveCompiled,wall:generated.wall,roof:generated.roof,triangles:generated.triangles,originalLocalGGX:true,sourceWavePreserved:true,addedMeshes:0,addedLights:0,addedPasses:0,oldHaloHidden:!!halo,front:wave.u.uE3091Front.value,palette:[wave.u.uE3091PrimaryOld.value.getHex(),wave.u.uE3091SecondaryOld.value.getHex(),wave.u.uE3091AccentOld.value.getHex()]}),dispose(){if(disposed)return;disposed=true;for(const f of undo.reverse())f();generated.geo.dispose();coveMat.dispose();}};
}
