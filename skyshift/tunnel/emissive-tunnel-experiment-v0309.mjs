// 0.30.9 opt-in experiment; shared source meshes, no new geometry batches or lights.
// The production release and normal links remain 0.30.8.
export function emissiveTunnelMode(search=""){
 const q=new URLSearchParams(search);
 if(q.get("v")!=="0.30.8"||!["vault","rift"].includes(q.get("track")))return "classic";
 const mode=q.get("emissiveTunnel");
 return ["neon","hybrid","rebuild"].includes(mode)?mode:"classic";
}
const MODEL="SKYSHIFT · Tunnel Megastructure 0.21.1";
const names=Object.freeze({
 arch:"Tunnel / INTEGRATED_LIGHT",halo:"Tunnel / HALO",
 cove:"SKYSHIFT 0.26.0 / stable cyan cove emitters",
 foot:"SKYSHIFT 0.28.1 / original joined amber arch feet"
});
const OUT="#include <opaque_fragment>";
const modes=Object.freeze({
 neon:{saturation:1.42,core:1.38,cap:1.65,halo:.40,unlit:.70},
 hybrid:{saturation:1.22,core:1.18,cap:1.52,halo:.65,unlit:.87}
});
const num=x=>x.toFixed(3);
export function patchEmissiveTunnel0309(fragment,role,mode){
 const p=modes[mode];
 if(!p||!["arch","halo","cove","foot","metal"].includes(role))throw Error("0.30.9 invalid source role/mode");
 if(!fragment.includes(OUT))throw Error("0.30.9 native output anchor missing "+role);
 // Regrade the existing spatially wave-coupled emitter, not the camera or
 // unrelated world surfaces. Preserve hue, alpha coverage and HDR headroom.
 let code;
 if(role==="metal"){
  if(!fragment.includes("vLocalMask0261"))throw Error("0.30.9 native local GGX source mask missing");
  code="float e309Local=clamp(vLocalMask0261.x+vLocalMask0261.y,0.0,1.0);\noutgoingLight*=mix("+num(p.unlit)+",1.0,e309Local);";
 }else{
  code=[
   "float e309Peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));",
   "float e309Luma=dot(outgoingLight,vec3(0.2126,0.7152,0.0722));",
   "vec3 e309Tint=max(vec3(0.0),mix(vec3(e309Luma),outgoingLight,"+num(p.saturation)+"));",
   "float e309Chroma=max(e309Tint.r,max(e309Tint.g,e309Tint.b));",
   "outgoingLight=e309Tint*(min(e309Peak*"+num(role==="halo"?p.halo:p.core)+","+num(p.cap)+")/max(e309Chroma,0.00001));",
   ...(role==="cove"?["diffuseColor.a*=mix("+num(p.halo)+",1.0,smoothstep(0.20,0.83,diffuseColor.a));"]:[])
  ].join("\n");
 }
 return fragment.replace(OUT,code+"\n"+OUT);
}
export function installEmissiveTunnel0309(section,{mode="classic",lowMemory=false}={}){
 if(mode==="classic")return {active:false,stats:()=>({active:false,mode}),dispose(){}};
 const group=section.getObjectByName(MODEL);
 const entries=Object.entries(names).map(([role,name])=>({role,material:(role==="foot"?section:group)?.children.find(x=>x.name===name)?.material}));
 entries.push(...["panel",...(!lowMemory?["rib"]:[])].map(role=>({role:"metal",material:group?.children.find(x=>x.name==="SKYSHIFT 0.26.0 P2 / true physical "+role)?.material})));
 // The native 4GB renderer may omit the separate halo batch.
 if(lowMemory){const i=entries.findIndex(x=>x.role==="halo"&&!x.material);if(i>=0)entries.splice(i,1);}
 if(entries.some(x=>!x.material||typeof x.material.onBeforeCompile!=="function"))throw Error("0.30.9 original emitter/metal missing");
 const restore=[];
 let compiled=0;
 try{
  for(const {role,material:m} of entries){
   const before=m.onBeforeCompile,key=m.customProgramCacheKey;
   m.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer);
    shader.fragmentShader=patchEmissiveTunnel0309(shader.fragmentShader,role,mode);
    compiled++;
   };
   m.customProgramCacheKey=function(){return key.call(this)+"-emissive-tunnel-0309-"+mode+"-"+role;};
   restore.push(()=>{m.onBeforeCompile=before;m.customProgramCacheKey=key;m.needsUpdate=true;});
   m.needsUpdate=true;
  }
 }catch(e){for(const undo of restore.reverse())undo();throw e;}
 let disposed=false;
 return {active:true,stats:()=>({active:true,mode,compiled,roles:entries.map(x=>x.role),addedMeshes:0,addedLights:0,addedPasses:0,originalLocalGGX:true,sourceWavePreserved:true}),dispose(){if(disposed)return;disposed=true;for(const undo of restore.reverse())undo();}};
}
