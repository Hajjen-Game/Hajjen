import test from "node:test";
import assert from "node:assert/strict";
import {patchTrueEmissive03091,EMISSIVE_CELL_GLSL,TRUE_EMISSIVE_03091,buildTrueEmissiveCoves03091} from "../../tunnel/true-emissive-tunnel-rebuild-v03091.mjs";
test("0.30.5 two nested antialiased cells and independent output, not previous radiance",()=>{
 assert.match(EMISSIVE_CELL_GLSL,/fwidth/);
 assert.match(EMISSIVE_CELL_GLSL,/energy\*\(\.47\+core\*\.48\)/);
 assert.match(EMISSIVE_CELL_GLSL,/vec3\(\.015,\.035,\.047\)/);
 const v="#include <common>\n#include <begin_vertex>",f="#include <common>\nvarying float vA93Shape;\n#include <opaque_fragment>";
 for(const kind of ["arch","cove"]){const p=patchTrueEmissive03091(v,f,kind);assert.match(p.vertexShader,/attribute vec3 e3091Coord/);assert.match(p.fragmentShader,/outgoingLight=e3091Inlay/);assert.match(p.fragmentShader,/uE3091Front/);}
 assert.throws(()=>patchTrueEmissive03091(v,"#include <common>\n#include <opaque_fragment>","arch"));
 assert.equal(TRUE_EMISSIVE_03091.source,"Skyshield 0.30.5");
});
test("native seam inlay geometry has both wall and roof roles and finite coordinates",()=>{
 class Attr{constructor(array,size){this.array=array;this.itemSize=size;this.count=array.length/size;}}
 class Geo{constructor(){this.attributes={};}setAttribute(n,a){this.attributes[n]=a;}computeBoundingSphere(){}}
 for(const low of [false,true]){
  const r=buildTrueEmissiveCoves03091({BufferGeometry:Geo,Float32BufferAttribute:Attr},(s,x,y)=>({x,y,z:s}),low);
  assert.equal(r.wall,20);assert.equal(r.roof,20);assert.ok(r.triangles>0);
  assert.ok(r.geo.attributes.position.array.every(Number.isFinite));
  assert.equal(r.geo.attributes.position.count,r.geo.attributes.e3091Coord.count);
  assert.ok(r.geo.attributes.e3091Coord.array.filter((_,i)=>i%3===2).every(x=>x===1||x===2));
 }
});
