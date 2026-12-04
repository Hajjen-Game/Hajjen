// Shared reversible cross-section deformation in the actual banked
// road frame. Never mutate the road deck, track sampler or collision data.
import {tunnelProfilePoint0211,TUNNEL_PORTALS_0211,TUNNEL_PROFILE_0211} from "../tunnel-megastructure-v0211.mjs";
// Smooth only the upper vault: the road, arch feet and lower accents keep
// their approved coordinates. Mid-facet joins have matching tangents.
// The quadratic stays inside the old convex shell, so the closed native
// backing and its original floor remain a safe uninterrupted enclosure.
export const SMOOTH_VAULT=Object.freeze({firstCorner:10,lastCorner:20,cornerRadius:.5,panelSubdivisions:2,archSubdivisions:4});
const lerp=(a,b,t)=>a+(b-a)*t;
export function linearVaultProfile(s,u){
 const j=Math.min(29,Math.floor(u)),t=u-j,a=tunnelProfilePoint0211(j,s),b=tunnelProfilePoint0211(j+1,s);
 return [lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
}
export function smoothVaultProfile(s,u){
 const j=Math.round(u);
 if(j<SMOOTH_VAULT.firstCorner||j>SMOOTH_VAULT.lastCorner)return linearVaultProfile(s,u);
 const t=u-j+.5,p=tunnelProfilePoint0211(j-1,s),q=tunnelProfilePoint0211(j,s),r=tunnelProfilePoint0211(j+1,s);
 return [0,1].map(k=>.5*(1-t)*(1-t)*(p[k]+q[k])+2*t*(1-t)*q[k]+.5*t*t*(q[k]+r[k]));
}
export function smoothVaultFacetSteps(j,arch=false){
 return j>=SMOOTH_VAULT.firstCorner-1&&j<=SMOOTH_VAULT.lastCorner?(arch?SMOOTH_VAULT.archSubdivisions:SMOOTH_VAULT.panelSubdivisions):1;
}
// Reuse the native rib's exact positions, station data and all material
// attributes, interpolating just the upper cross-section quads. One new
// geometry replaces the old one in both substrate and shared PBR coat.
export function smoothVaultRibData(g,sample){
 const facets=TUNNEL_PROFILE_0211.length-5,attrs=g.attributes,pos=attrs.position,track=attrs.trackS;
 if(g.index||!pos||!track||pos.count!==TUNNEL_PORTALS_0211.length*facets*6)throw Error("Smooth Vault native rib topology changed");
 const data=Object.fromEntries(Object.keys(attrs).map(k=>[k,[]]));
 for(let i=0;i<pos.count;i+=6){
  const facet=2+Math.floor(i/6)%facets,steps=smoothVaultFacetSteps(facet,true);
  // Original quad order is a,b,c,a,c,d; sides a-b and d-c run across the vault.
  if(Math.abs(track.getX(i)-track.getX(i+1))>1e-5||Math.abs(track.getX(i+2)-track.getX(i+5))>1e-5)throw Error("Smooth Vault rib station layout changed");
  const vertex=(t,far)=>{
   const a=far?i+5:i,b=far?i+2:i+1,s=track.getX(a),u=facet+t;
   const old=linearVaultProfile(s,u),next=smoothVaultProfile(s,u);
   const p=sample(s,next[0]-old[0],next[1]-old[1]),o=sample(s,0,0);
   for(const [k,attr] of Object.entries(attrs)){
    for(let n=0;n<attr.itemSize;n++){
     let value=lerp(attr.array[a*attr.itemSize+n],attr.array[b*attr.itemSize+n],t);
     if(k==="position")value+=n===0?p.x-o.x:n===1?p.y-o.y:p.z-o.z;
     data[k].push(value);
    }
   }
  };
  for(let k=0;k<steps;k++){
   const a=k/steps,b=(k+1)/steps;
   for(const [t,far] of [[a,false],[b,false],[b,true],[a,false],[b,true],[a,true]])vertex(t,far);
  }
 }
 return data;
}
// Lower wall groove directly above the slash row, symmetric on both walls.
export const WIDE_GUIDE_SEAM=Object.freeze({facets:Object.freeze([7,23]),gapHalf:.10,depth:.98,stripHalf:.09,halfLength:9,endFade:.80,portalClearance:4});
export const WIDE_DEFAULT=Object.freeze({width:110,height:87,flat:55});
export const WIDE_FIELDS=Object.freeze({width:[100,120],height:[85,110],flat:[0,100]});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
export function normalizeWide(raw={}){
 return Object.fromEntries(Object.entries(WIDE_FIELDS).map(([k,[a,b]])=>[k,typeof raw?.[k]==="number"&&Number.isFinite(raw[k])?clamp(Math.round(raw[k]),a,b):WIDE_DEFAULT[k]]));
}
// x,y in the road cross-section. The floor at/between road edges remains
// untouched. Widen shoulder smoothly, straighten wall above foot, and
// raise upper shoulders relative to the lowered crown for a flatter vault.
export function widePoint(x,y,p,weight=1){
 const a=Math.abs(x),sign=Math.sign(x),f=p.flat*.01*weight;
 const anchor=12.2,half=26.5;
 const shoulder=Math.max(0,a-anchor)/(half-anchor);
 const widened=a+shoulder*half*(p.width*.01-1)*weight;
 const straight=Math.max(0,half-a)*smooth(anchor,21,a)*smooth(2,8,y)*(1-smooth(18,30,y))*.72*f;
 const roofShoulder=3.6*f*Math.sin(Math.PI*clamp(a/half,0,1))*smooth(14,27,y)*(1-smooth(35,52,y));
 const yy=y+(y-.8)*(p.height*.01-1)*smooth(.8,8,y)*weight+roofShoulder;
 return [sign*(widened+straight),yy];
}
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const dist2=(x,y,z,p)=>(x-p.x)**2+(y-p.y)**2+(z-p.z)**2;
// Exact known authored stations, nearest sampled road plane for decorative
// batches without a station attribute. Retain the longitudinal residual.
export function createWideFrameLookup(positionAt,module){
 const cache=new Map();
 function frame(s){
  s=clamp(s,module.start,module.end);
  if(cache.has(s))return cache.get(s);
  const c=positionAt(s,0,0),r=sub(positionAt(s,1,0),c),u=sub(positionAt(s,0,1),c);
  const rr=dot(r,r),uu=dot(u,u),ru=dot(r,u),det=rr*uu-ru*ru;
  if(det<1e-8)throw Error("Wide Vault degenerate road frame");
  const f={s,c,r,u,rr,uu,ru,det};cache.set(s,f);return f;
 }
 const count=Math.ceil(module.meters/2),coarse=Array.from({length:count+1},(_,i)=>frame(module.start+module.meters*i/count));
 function nearest(x,y,z){
  let j=0,best=Infinity;
  for(let i=0;i<coarse.length;i++){const d=dist2(x,y,z,coarse[i].c);if(d<best){j=i;best=d;}}
  const lo=coarse[Math.max(0,j-1)].s,hi=coarse[Math.min(count,j+1)].s;
  for(let s=lo;s<=hi+.001;s+=.25){const f=frame(s),d=dist2(x,y,z,f.c);if(d<best){best=d;j=f;}}
  return typeof j==="number"?coarse[j]:j;
 }
 function local(f,x,y,z){
  const delta={x:x-f.c.x,y:y-f.c.y,z:z-f.c.z},dr=dot(delta,f.r),du=dot(delta,f.u);
  return [(dr*f.uu-du*f.ru)/f.det,(du*f.rr-dr*f.ru)/f.det];
 }
 return {frame,nearest,local};
}
// Keep the shell's inner shoulder outside the enlarged deck/rail, while
// the upper vault and outer arch feet retain the original wide design.
export function wideRoadShoulderOffset0350(x,y,extraHalfWidth){
 const a=Math.abs(x);
 return Math.sign(x)*extraHalfWidth*smooth(10.5,12.25,a)*(1-smooth(12.25,22,a))*(1-smooth(.5,3,y));
}
export function installWideVault(root,positionAt,module,{sectionWeight=()=>1,fixed=false,extraRoadHalfWidth=0}={}){
 let records=[],key="",active=false,maxShift=0,vertices=0,fallbackVertices=0,committedMeshes=0;
 function restore(){
  for(const rec of records){
   rec.pos.array.set(rec.base);rec.pos.needsUpdate=true;
   if(rec.normal){rec.normal.array.set(rec.baseNormal);rec.normal.needsUpdate=true;}
   rec.g.computeBoundingBox();rec.g.computeBoundingSphere();
  }
  records=[];key="";active=false;maxShift=0;vertices=0;fallbackVertices=0;
 }
 function prepare(){
  const lookup=createWideFrameLookup(positionAt,module),seen=new Set();
  root.updateMatrixWorld(true);
  root.traverse(mesh=>{
   if(!mesh.isMesh||!mesh.geometry||seen.has(mesh.geometry)||(fixed&&!mesh.visible))return;
   // The existing source edge strips stay anchored to the racing deck.
   if(/cyan (edge|rail) inlays|native straight ONLY cyan edge inlays/i.test(mesh.name??""))return;
   const g=mesh.geometry,pos=g.getAttribute("position");
   if(!pos||pos.itemSize!==3||pos.isInterleavedBufferAttribute)return;
   // Shared tunnel meshes are built in world/road coordinates. Do not
   // silently deform transformed local-space objects using world axes.
   const m=mesh.matrixWorld.elements;
   if(m.some((v,i)=>Math.abs(v-([0,5,10,15].includes(i)?1:0))>1e-6))throw Error("Wide Vault unexpected mesh transform: "+mesh.name);
   seen.add(g);
   const base=pos.array.slice(),normal=g.getAttribute("normal"),baseNormal=normal?.array.slice();
   const local=new Float32Array(pos.count*3),basis=new Float32Array(pos.count*6);
   const global=g.getAttribute("twinArc");
   const source=g.getAttribute("trackS")??g.getAttribute("fixtureTrackS02892");
   for(let i=0;i<pos.count;i++){
    const j=i*3,x=base[j],y=base[j+1],z=base[j+2];
    let f;
    if(global)f=lookup.frame(global.getX(i));
    else if(source)f=lookup.frame(module.start+source.getX(i)*module.meters/module.sourceMeters);
    else{f=lookup.nearest(x,y,z);fallbackVertices++;}
    const [a,b]=lookup.local(f,x,y,z);
    local.set([a,b,sectionWeight(f.s)],j);basis.set([f.r.x,f.r.y,f.r.z,f.u.x,f.u.y,f.u.z],i*6);
   }
   records.push({g,pos,base,normal,baseNormal,local,basis});vertices+=pos.count;
  });
 }
 function apply(on,raw){
  if(!on){if(active)restore();return;}
  const p=normalizeWide(raw),next=JSON.stringify(p);
  if(active&&key===next)return;
  if(!active){try{prepare();}catch(e){restore();throw e;}}
  maxShift=0;
  for(const {g,pos,base,normal,local,basis} of records){
   for(let i=0;i<pos.count;i++){
    const j=i*3,k=i*6,x=local[j],y=local[j+1],weight=local[j+2];
    const [nx,ny]=widePoint(x,y,p,weight),dx=nx-x+wideRoadShoulderOffset0350(x,y,extraRoadHalfWidth),dy=ny-y;
    const a=dx*basis[k]+dy*basis[k+3],b=dx*basis[k+1]+dy*basis[k+4],c=dx*basis[k+2]+dy*basis[k+5];
    pos.array[j]=base[j]+a;pos.array[j+1]=base[j+1]+b;pos.array[j+2]=base[j+2]+c;
    maxShift=Math.max(maxShift,Math.hypot(a,b,c));
   }
   pos.needsUpdate=true;if(normal)g.computeVertexNormals();
   g.computeBoundingBox();g.computeBoundingSphere();
  }
  active=true;key=next;
 }
 return {apply,restore,commit(){committedMeshes=records.length;records=[];},dispose:restore,stats:()=>({active,profile:active?JSON.parse(key):null,meshes:committedMeshes||records.length,vertices,fallbackVertices,maxShift})};
}
