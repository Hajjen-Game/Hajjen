import test from "node:test";
import assert from "node:assert/strict";
import {SATIN_0310 as p,satinComfortEnabled0310,patchSatin0310,installSatinComfort0310} from "../../rendering/cinematic-satin-comfort-v0310.mjs";
const query="?track=vault&v=0.30.8";
test("strict opt-in: classic and all earlier experiments are unchanged",()=>{
 assert.equal(satinComfortEnabled0310(query),false);
 assert.equal(satinComfortEnabled0310(query+"&visualComfort=satin"),true);
 assert.equal(satinComfortEnabled0310(query+"&visualComfort=satin&emissiveTunnel=rebuild"),false);
 assert.equal(satinComfortEnabled0310("?track=rift&v=0.30.8&visualComfort=satin"),true);
 assert.equal(satinComfortEnabled0310("?track=vault&v=0.30.3&visualComfort=satin"),false);
});
test("native BRDF roughness and reflection, before existing telemetry output",()=>{
 const f="#include <lights_physical_fragment>\nvec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;\nvec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;\noutgoingLight = skyshieldSurface(vTrackCoord, outgoingLight);\n#include <opaque_fragment>";
 for(const [role,rough,direct] of [["tunnel","0.690","0.650"],["road","0.510","0.720"]]){
  const s=patchSatin0310(f,role);assert.ok(s.includes("roughnessFactor=max(roughnessFactor,"+rough+")"));assert.ok(s.includes("reflectedLight.directSpecular*="+direct));assert.ok(s.indexOf("satinLumatotalDiffuse")<s.indexOf("skyshieldSurface"));
 }
 assert.match(patchSatin0310(f,"source"),/satinLumaoutgoingLight/);
 assert.throws(()=>patchSatin0310("missing","road"));
});
test("mount and rollback existing materials, PMREM tunnel only and bloom",()=>{
 const mat=()=>({onBeforeCompile(){},customProgramCacheKey(){return "old";}});
 const physical={...mat(),isMeshPhysicalMaterial:true,clearcoatRoughness:.2},road={...mat(),isMeshStandardMaterial:true},source={...mat(),isMeshBasicMaterial:true};
 const tunnel={root:{traverse(fn){fn({isMesh:true,material:physical,name:"SKYSHIFT 0.26.0 P2 / true physical panel"});fn({isMesh:true,material:source,name:"Tunnel / INTEGRATED_LIGHT"});}}};
 let strength=1;const pmrem={active:true,setTunnelComfort(v){strength=v;},stats(){return {tunnelComfort:strength,shipIntensity:1};}},pipeline={bloom:{strength:.5,radius:.2,threshold:1.4}};
 const original={...pipeline.bloom},key=physical.customProgramCacheKey;
 const c=installSatinComfort0310({enabled:true,tunnel,road,pmrem,pipeline});
 assert.equal(strength,p.tunnelPmrem);assert.equal(c.stats().counts.tunnel,1);assert.equal(physical.clearcoatRoughness,.65);assert.ok(pipeline.bloom.strength<original.strength);assert.equal(c.stats().pmrem.shipIntensity,1);
 c.dispose();assert.equal(strength,1);assert.equal(physical.clearcoatRoughness,.2);assert.equal(physical.customProgramCacheKey,key);assert.deepEqual(pipeline.bloom,original);
});
