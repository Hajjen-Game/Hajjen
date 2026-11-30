import test from "node:test";
import assert from "node:assert/strict";
import {emissiveTunnelMode,patchEmissiveTunnel0309,installEmissiveTunnel0309} from "../../tunnel/emissive-tunnel-experiment-v0309.mjs";
test("normal shared links and historical releases do not activate the experiment",()=>{
 for(const q of ["","?track=vault&v=0.30.8","?track=rift&v=0.30.8","?track=vault&v=0.30.5&emissiveTunnel=neon","?track=skyline&v=0.30.8&emissiveTunnel=neon","?track=vault&v=0.30.8&emissiveTunnel=unknown"])assert.equal(emissiveTunnelMode(q),"classic");
 for(const track of ["vault","rift"])for(const mode of ["neon","hybrid","rebuild"])assert.equal(emissiveTunnelMode("?track="+track+"&v=0.30.8&emissiveTunnel="+mode),mode);
 assert.equal(installEmissiveTunnel0309(null).active,false);
});
test("source output regrade is bounded and retains native fragment output",()=>{
 const frag="vec3 outgoingLight=vec3(1.0);\n#include <opaque_fragment>";
 for(const mode of ["neon","hybrid"])for(const role of ["arch","halo","cove","foot"]){
  const out=patchEmissiveTunnel0309(frag,role,mode);
  assert.match(out,/e309Tint/);assert.match(out,/min\(e309Peak/);assert.ok(out.endsWith("#include <opaque_fragment>"));
 }
 assert.notEqual(patchEmissiveTunnel0309(frag,"arch","neon"),patchEmissiveTunnel0309(frag,"arch","hybrid"));
 assert.throws(()=>patchEmissiveTunnel0309("no native anchor","arch","neon"));
 assert.throws(()=>patchEmissiveTunnel0309(frag,"metal","neon"));
 assert.match(patchEmissiveTunnel0309("varying vec4 vLocalMask0261;\n"+frag,"metal","neon"),/e309Local/);
});
test("reuse native material hooks and restore exact identity on disposal",()=>{
 const mk=()=>({onBeforeCompile(){},customProgramCacheKey(){return "old"}});
 const names=["Tunnel / INTEGRATED_LIGHT","Tunnel / HALO","SKYSHIFT 0.26.0 / stable cyan cove emitters","SKYSHIFT 0.26.0 P2 / true physical panel"];
 const group={children:names.map(name=>({name,material:mk()}))};
 const foot={name:"SKYSHIFT 0.28.1 / original joined amber arch feet",material:mk()};
 const section={children:[foot],getObjectByName:()=>group};
 const before=foot.material.onBeforeCompile;
 const x=installEmissiveTunnel0309(section,{mode:"neon",lowMemory:true});
 assert.equal(x.stats().roles.length,5);assert.equal(x.stats().addedMeshes,0);
 const shader={fragmentShader:"#include <opaque_fragment>"};
 foot.material.onBeforeCompile(shader);assert.match(shader.fragmentShader,/e309Tint/);
 assert.equal(x.stats().compiled,1);x.dispose();x.dispose();assert.equal(foot.material.onBeforeCompile,before);
});
