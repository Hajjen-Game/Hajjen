import test from "node:test";
import assert from "node:assert/strict";
import {SATIN_0310 as p,SOFT_SATIN_03101 as soft,sourceClarityEnabled03111,satinComfortMode0310,satinComfortEnabled0310,patchSatin0310,installSatinComfort0310} from "../../rendering/cinematic-satin-comfort-v0310.mjs";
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

test("Soft Satin independent opt-in and unchanged Satin/source",()=>{
 assert.equal(satinComfortMode0310(query),"classic");
 assert.equal(satinComfortMode0310(query+"&visualComfort=satin"),"satin");
 assert.equal(satinComfortMode0310(query+"&visualComfort=soft-satin"),"soft-satin");
 assert.equal(satinComfortMode0310("?track=rift&v=0.30.8&visualComfort=soft-satin"),"soft-satin");
 assert.equal(satinComfortMode0310(query+"&visualComfort=soft-satin&emissiveTunnel=neon"),"classic");
 assert.equal(satinComfortMode0310("?track=vault&v=0.30.3&visualComfort=soft-satin"),"classic");
 assert.equal(p.tunnelRoughness,.69);assert.equal(p.tunnelPmrem,.68);
 for(const key of ["tunnelSaturation","roadSaturation","sourceSaturation"])assert.equal(soft[key],p[key]);
 const f="#include <lights_physical_fragment>\nvec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;\nvec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;\noutgoingLight = skyshieldSurface(vTrackCoord, outgoingLight);\n#include <opaque_fragment>";
 const regular=patchSatin0310(f,"tunnel"),next=patchSatin0310(f,"tunnel","soft-satin"),road=patchSatin0310(f,"road","soft-satin");
 assert.match(next,/roughnessFactor=max\(roughnessFactor,0\.800\)/);assert.match(next,/metalnessFactor\*=0\.500/);assert.match(next,/reflectedLight.directSpecular\*=0\.450/);
 assert.match(next,/softSatinPeak/);assert.doesNotMatch(regular,/softSatinPeak/);assert.doesNotMatch(road,/softSatinPeak/);
 assert.match(road,/reflectedLight.directSpecular\*=0\.550/);
 assert.ok(road.indexOf("satinLumatotalDiffuse")<road.indexOf("skyshieldSurface"));
 assert.equal(patchSatin0310(f,"source","soft-satin"),patchSatin0310(f,"source","satin"));
});
test("Soft Satin mount and rollback, tunnel-only PMREM",()=>{
 const mat=()=>({onBeforeCompile(){},customProgramCacheKey(){return "old";}});
 const physical={...mat(),isMeshPhysicalMaterial:true,clearcoatRoughness:.2},road={...mat(),isMeshStandardMaterial:true},source={...mat(),isMeshBasicMaterial:true};
 const tunnel={root:{traverse(fn){fn({isMesh:true,material:physical,name:"SKYSHIFT 0.26.0 P2 / true physical panel"});fn({isMesh:true,material:source,name:"Tunnel / INTEGRATED_LIGHT"});}}};
 let strength=1;const pmrem={active:true,setTunnelComfort(v){strength=v;},stats(){return {tunnelComfort:strength,shipIntensity:1};}},pipeline={bloom:{strength:.5,radius:.2,threshold:1.4}};
 const original={...pipeline.bloom},key=physical.customProgramCacheKey;
 const c=installSatinComfort0310({enabled:true,mode:"soft-satin",tunnel,road,pmrem,pipeline});
 assert.equal(strength,.48);assert.equal(c.stats().mode,"soft-satin");assert.equal(c.stats().version,"0.30.10.1");
 assert.equal(physical.clearcoatRoughness,.78);assert.equal(pipeline.bloom.strength,.5*.72);
 assert.match(physical.customProgramCacheKey(),/03101/);assert.equal(c.stats().pmrem.shipIntensity,1);
 c.dispose();assert.equal(strength,1);assert.equal(physical.clearcoatRoughness,.2);assert.equal(physical.customProgramCacheKey,key);assert.deepEqual(pipeline.bloom,original);
});

test("Satin Light strict opt-in; Zone and Classic remain separate",()=>{
 const q=query+"&visualComfort=soft-satin&sourceClarity=1";
 assert.equal(sourceClarityEnabled03111(q),true);
 assert.equal(sourceClarityEnabled03111(q+"&zoneGeometry=1"),false);
 assert.equal(sourceClarityEnabled03111(q+"&emissiveTunnel=rebuild"),false);
 assert.equal(sourceClarityEnabled03111(query+"&sourceClarity=1"),false);
 assert.equal(sourceClarityEnabled03111(query+"&visualComfort=satin&sourceClarity=1"),false);
});
