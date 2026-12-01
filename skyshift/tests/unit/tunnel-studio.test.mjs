import test from "node:test";import assert from "node:assert/strict";
import {defaultDesign,normalizeDesign,materialProfile,readDesign,saveDesign,STORAGE_KEY,LIGHT_ROLES,SOURCE_ROLES,isolatedDesign} from "../../studio/design.mjs";
import {SOFT_SATIN_03101} from "../../rendering/cinematic-satin-comfort-v0310.mjs";
test("Studio profile defaults match approved Soft Satin exactly and bounds untrusted exports",()=>{
 assert.deepEqual(materialProfile(defaultDesign()),SOFT_SATIN_03101);
 const p=normalizeDesign({zone:200,section:"unknown",sourceGain:-2,lights:{roof:false,arch:"off"},material:{tunnelRoughness:8,tunnelPmrem:-1,bloomStrength:NaN}});
 assert.equal(p.section,"entry");assert.equal(p.zone,8);assert.equal(p.sourceGain,0);assert.equal(p.lights.roof,false);assert.equal(p.lights.arch,true);assert.equal(p.material.tunnelRoughness,1);assert.equal(p.material.tunnelPmrem,0);assert.equal(p.material.bloomStrength,SOFT_SATIN_03101.bloomStrength);
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};assert.equal(saveDesign(storage,p),true);assert.deepEqual(readDesign(storage),p);assert.deepEqual([...store.keys()],[STORAGE_KEY]);assert.equal(saveDesign(null,p),false);assert.equal(SOURCE_ROLES.length,8);assert.ok(LIGHT_ROLES.length>20);
});

test("1.1 isolates transiently without rewriting saved designs and migrates arch switches",()=>{
 const d=normalizeDesign({schema:1,lights:{arch:false,roof:false}});assert.equal(d.lights.crown,false);assert.equal(d.lights.roofBounce,true);assert.equal(d.schema,2);assert.equal(d.studio,"1.1");
 const before=JSON.stringify(d),off=isolatedDesign(d,"off"),solo=isolatedDesign(d,"crown");assert.ok(Object.values(off.lights).every(v=>!v));assert.deepEqual(Object.keys(solo.lights).filter(k=>solo.lights[k]),["crown"]);assert.equal(JSON.stringify(d),before);assert.throws(()=>isolatedDesign(d,"unknown"));
});
