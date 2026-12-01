import test from "node:test";import assert from "node:assert/strict";
import {defaultDesign,normalizeDesign,materialProfile,readDesign,saveDesign,STORAGE_KEY,LIGHT_ROLES} from "../../studio/design.mjs";
import {SOFT_SATIN_03101} from "../../rendering/cinematic-satin-comfort-v0310.mjs";
test("Studio profile defaults match approved Soft Satin exactly and bounds untrusted exports",()=>{
 assert.deepEqual(materialProfile(defaultDesign()),SOFT_SATIN_03101);
 const p=normalizeDesign({zone:200,section:"unknown",sourceGain:-2,lights:{roof:false,arch:"off"},material:{tunnelRoughness:8,tunnelPmrem:-1,bloomStrength:NaN}});
 assert.equal(p.section,"entry");assert.equal(p.zone,8);assert.equal(p.sourceGain,0);assert.equal(p.lights.roof,false);assert.equal(p.lights.arch,true);assert.equal(p.material.tunnelRoughness,1);assert.equal(p.material.tunnelPmrem,0);assert.equal(p.material.bloomStrength,SOFT_SATIN_03101.bloomStrength);
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};assert.equal(saveDesign(storage,p),true);assert.deepEqual(readDesign(storage),p);assert.deepEqual([...store.keys()],[STORAGE_KEY]);assert.equal(saveDesign(null,p),false);assert.equal(LIGHT_ROLES.length,6);
});
