import test from 'node:test';
import assert from 'node:assert/strict';
import {MANTA_REBIRTH,MANTA_MATERIAL_CORRECTION,MANTA_SILHOUETTE_POLISH,MANTA_SATIN_FINISH,mantaLeadingInlayPath,mantaWingSurfaces,buildMantaRebirthData,buildMantaVisualRebirth} from '../../ships/manta-visual-rebirth.mjs';
import {ENGINE_SOCKETS} from '../../ships/manta-blade-v0484.mjs';
test('rebirth is finite, mirrored and within original wing beam, with genuinely volumetric facets',()=>{
 const w=mantaWingSurfaces();
 for(const a of [w.top,w.bevel,w.underside]){assert.ok(a.length>0&&a.length%9===0);assert.ok(a.every(Number.isFinite));}
 const xs=w.bevel.filter((_,i)=>i%3===0),ys=w.bevel.filter((_,i)=>i%3===1);
 assert.equal(Math.max(...xs),2.9);assert.equal(Math.min(...xs),-2.9);assert.ok(Math.max(...ys)-Math.min(...ys)>.08);
 const d=buildMantaRebirthData();let triangles=0;
 for(const a of Object.values(d)){assert.ok(a.length>0&&a.length%9===0);assert.ok(a.every(Number.isFinite));triangles+=a.length/9;}
 assert.ok(triangles+124<=MANTA_REBIRTH.maxGeometryTriangles);
 assert.equal(MANTA_REBIRTH.visualBeamMeters,5.8);assert.equal(MANTA_REBIRTH.engineHousings,2);
 assert.equal(MANTA_REBIRTH.physicsChanged,false);assert.equal(MANTA_REBIRTH.addedLights,0);
 assert.deepEqual(ENGINE_SOCKETS.map(s=>[s.x,s.y,s.z]),[[-1.99,.035,2.52],[1.99,.035,2.52]]);
});

import {separateBladeTipMaterial,createTunnelBlackoutController} from '../../tunnel/tunnel-blackout-v0160.mjs';
// Minimal Three API doubles instantiate the actual builder, not a fabricated
// ship fixture. Native WebGL coverage remains in vault-jump-browser.
test('rebirth integrates with the real two-tip blackout contract without dimming the permanent inlays',()=>{
 class Color{clone(){return new Color()}copy(){return this}multiplyScalar(){return this}}
 class Material{constructor(options={}){Object.assign(this,options);this.initialColor=options.color;this.color=new Color();this.opacity=options.opacity??1;}clone(){return new Material(this)}}
 class Geometry{constructor(){this.index={count:168};this.attributes={};}setAttribute(k,v){this.attributes[k]=v;return this}computeVertexNormals(){}computeBoundingSphere(){}}
 class Mesh{constructor(geometry,material){this.geometry=geometry;this.material=material;this.rotation={};this.position={set(){}};this.isMesh=true;}}
 class Group{constructor(){this.children=[]}add(o){this.children.push(o)}traverse(fn){fn(this);for(const o of this.children)fn(o);}}
 const THREE={Group,Mesh,BufferGeometry:Geometry,Float32BufferAttribute:class{constructor(a,n){this.count=a.length/n;this.array=a.slice()}},MeshPhysicalMaterial:Material,MeshBasicMaterial:Material,CylinderGeometry:Geometry,BoxGeometry:Geometry,DoubleSide:2};
 const glow=new Material(),craft=buildMantaVisualRebirth(THREE,glow),previous=buildMantaVisualRebirth(THREE,glow,{corrected:false});
 const polished=buildMantaVisualRebirth(THREE,glow,{silhouettePolish:true});
 assert.equal(polished.spec,MANTA_SILHOUETTE_POLISH);
 assert.equal(polished.spec.version,"0.31.9");
 assert.equal(polished.spec.geometryUnchanged,true);
 assert.equal(polished.triangles,craft.triangles);
 assert.deepEqual(polished.engineSockets,craft.engineSockets);
 assert.equal(polished.polishStats().baseHullDrawCalls,craft.polishStats().baseHullDrawCalls);
 for(let i=0;i<craft.polishSurfaces.length;i++){
  assert.equal(polished.polishSurfaces[i].name,craft.polishSurfaces[i].name);
  assert.deepEqual(polished.polishSurfaces[i].geometry.attributes.position.array,craft.polishSurfaces[i].geometry.attributes.position.array);
 }
 for(const [key,[color,metalness,roughness,clearcoat]] of Object.entries(MANTA_SATIN_FINISH)){
  const m=polished.materials[key],old=craft.materials[key];
  assert.equal(m.initialColor,color);assert.equal(m.metalness,metalness);assert.equal(m.roughness,roughness);assert.equal(m.clearcoat,clearcoat);
  assert.ok(m.roughness>old.roughness&&m.clearcoat<old.clearcoat);
  assert.equal(m.emissiveIntensity,0);
 }
 for(const key of ["glass","cyan"]){
  const m=polished.materials[key],old=craft.materials[key];
  assert.equal(m.initialColor,old.initialColor);assert.equal(m.roughness,old.roughness);assert.equal(m.opacity,old.opacity);
 }
 assert.equal(polished.enginePlumes[0].material,glow);
 assert.equal(buildMantaVisualRebirth(THREE,glow,{corrected:false,silhouettePolish:true}).spec,MANTA_REBIRTH);
 assert.equal(craft.spec.version,"0.29.5.1");assert.equal(previous.spec.version,"0.29.5");
 for(const key of ["titanium","chamfer","graphite","turbine"]){
  assert.ok(craft.materials[key].color);assert.ok(craft.materials[key].roughness>previous.materials[key].roughness);
  assert.ok(craft.materials[key].clearcoat<previous.materials[key].clearcoat);
 }
 assert.equal(craft.polishStats().baseHullDrawCalls,previous.polishStats().baseHullDrawCalls);
 const tips=craft.ship.children.filter(o=>o.name==='Manta blade tip luminescence');
 const inlays=craft.ship.children.find(o=>o.name==='Precision cyan inlays and twin nozzle rims');
 assert.equal(tips.length,2);
 for(const tip of tips){assert.ok(tip.geometry.attributes.position.count>0);assert.equal(tip.material,craft.materials.cyan);}
 assert.notEqual(inlays.material,craft.materials.cyan);
 const tip=separateBladeTipMaterial(craft.ship,craft.materials.cyan);
 assert.equal(tip.count,2);assert.equal(tip.baseOpacity,.63);
 assert.equal(tips[0].material,tips[1].material);assert.notEqual(tips[0].material,craft.materials.cyan);
 assert.equal(tips[0].material.transparent,true);
 const lights={ambient:{intensity:1},key:{intensity:1},fill:{intensity:1}};
 const ctrl=createTunnelBlackoutController({worldLights:lights,camera:{children:[]},bladeTips:tip,levelsAt:()=>({darkness:1,ambient:.1,key:.1,fill:.1,bladeTip:.25,background:0})});
 ctrl.apply(1200);
 assert.equal(tip.material.opacity,.63*.25);assert.equal(inlays.material.opacity,1);
 assert.equal(craft.materials.cyan.opacity,.63);assert.equal(craft.enginePlumes[0].material,glow);
 ctrl.reset();assert.equal(tip.material.opacity,.63);
 assert.equal(craft.polishStats().baseHullDrawCalls,11);
});

test('corrected forward wing inlays are mirrored and have substantially more luminous surface without exceeding budget',()=>{
 const left=mantaLeadingInlayPath(-1),right=mantaLeadingInlayPath(1);
 assert.equal(left.length,5);assert.deepEqual(left,right.map(([x,z])=>[-x,z]));
 const area=data=>{let total=0;for(let i=0;i<data.length;i+=9){const [ax,ay,az,bx,by,bz,cx,cy,cz]=data.slice(i,i+9);const u=[bx-ax,by-ay,bz-az],v=[cx-ax,cy-ay,cz-az];total+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;}return total;};
 const old=buildMantaRebirthData(false),now=buildMantaRebirthData(true);
 assert.ok(area(now.inlay)>area(old.inlay)*1.5);
 for(const k of ['armor','bevel','nozzle','glass','portTip','starboardTip'])assert.deepEqual(now[k],old[k]);
 assert.ok(Object.values(now).reduce((n,a)=>n+a.length/9,124)<=MANTA_MATERIAL_CORRECTION.maxGeometryTriangles);
});

import {ENERGY_PLUME_SPEC,energyPlumeGeometry,energyPlumeProfile,trailMotionState} from '../../ships/engine-trails-v01346.mjs';
test('energy exhaust preserves real twin sockets, bounded single mesh and progressive speed and boost response',()=>{
 const g=energyPlumeGeometry();
 assert.equal(g.position.length/9,4);assert.equal(g.uv.length,24);
 for(let i=0;i<2;i++)for(let j=0;j<6;j++){
  const n=(i*6+j)*3;
  assert.deepEqual(g.position.slice(n,n+3),[ENGINE_SOCKETS[i].x,ENGINE_SOCKETS[i].y,ENGINE_SOCKETS[i].z+.04]);
 }
 const idle=energyPlumeProfile(trailMotionState(44,1)),fast=energyPlumeProfile(trailMotionState(90,1)),boost=energyPlumeProfile(trailMotionState(90,1.4));
 assert.ok(fast.length>idle.length&&fast.strength>idle.strength);
 assert.ok(boost.length>fast.length&&boost.width>fast.width&&boost.strength>fast.strength);
 assert.equal(ENERGY_PLUME_SPEC.drawCalls,1);assert.equal(ENERGY_PLUME_SPEC.extraLights,0);
 assert.equal(ENERGY_PLUME_SPEC.extraParticles,0);assert.equal(ENERGY_PLUME_SPEC.extraPasses,0);
});
