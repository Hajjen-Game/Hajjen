// Studio-only reversible cross-section deformation in the actual banked
// road frame. Never mutate the road deck, track sampler or collision data.
import {tunnelProfilePoint0211} from "../tunnel-megastructure-v0211.mjs";
// Native guide belongs to the seam immediately above the lower slash panel.
// Use the original strip's physical width, not the width of the crown marker.
export const WIDE_GUIDE_SEAM=Object.freeze({facets:Object.freeze([7,23]),gapHalf:.10,depth:.98,sourceWidthFraction:.08});
export function wideGuideSeamPoint(s,side,upper){
 const a=tunnelProfilePoint0211(9,s),b=tunnelProfilePoint0211(10,s);
 const halfWidth=.5*WIDE_GUIDE_SEAM.sourceWidthFraction*Math.hypot(b[0]-a[0],b[1]-a[1]);
 const center=tunnelProfilePoint0211(7,s),edge=tunnelProfilePoint0211(upper?8:6,s);
 const t=halfWidth/Math.hypot(edge[0]-center[0],edge[1]-center[1]);
 const x=center[0]+(edge[0]-center[0])*t,y=center[1]+(edge[1]-center[1])*t,n=Math.hypot(x,y-8);
 return [(-side)*(x-WIDE_GUIDE_SEAM.depth*x/n),y-WIDE_GUIDE_SEAM.depth*(y-8)/n];
}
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
export function installWideVault(root,positionAt,module,{sectionWeight=()=>1,fixed=false,sourcePositionAt=positionAt}={}){
 let records=[],key="",active=false,maxShift=0,vertices=0,fallbackVertices=0,committedMeshes=0,guideVertices=0;
 function restore(){
  for(const rec of records){
   rec.pos.array.set(rec.base);rec.pos.needsUpdate=true;
   if(rec.normal){rec.normal.array.set(rec.baseNormal);rec.normal.needsUpdate=true;}
   rec.g.computeBoundingBox();rec.g.computeBoundingSphere();
  }
  records=[];key="";active=false;maxShift=0;vertices=0;fallbackVertices=0;guideVertices=0;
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
   const guideMask=mesh.name==="Tunnel / INTEGRATED_LIGHT"?g.getAttribute("archCoreMask02893"):null;
   const guideOffset=guideMask?new Float32Array(pos.count*3):null;
   let guideIndex=0;
   if(guideMask&&(!source||source.count!==pos.count||guideMask.count!==pos.count))throw Error("Wide guide source station/mask mismatch");
   for(let i=0;i<pos.count;i++){
    const j=i*3,x=base[j],y=base[j+1],z=base[j+2];
    let f;
    if(global)f=lookup.frame(global.getX(i));
    else if(source)f=lookup.frame(module.start+source.getX(i)*module.meters/module.sourceMeters);
    else{f=lookup.nearest(x,y,z);fallbackVertices++;}
    let [a,b]=lookup.local(f,x,y,z);
    if(guideMask&&guideMask.getX(i)<.5){
     // Source appends guide quads as [a,b,c,a,c,d], with b/c on the upper edge.
     // Keep every original vertex/trackS/color and only relocate the guide.
     const upper=[1,2,4].includes(guideIndex%6),side=a<0?-1:1;
     const [gx,gy]=wideGuideSeamPoint(source.getX(i),side,upper);
     const target=sourcePositionAt(f.s,gx,gy);
     guideOffset.set([target.x-x,target.y-y,target.z-z],j);
     [a,b]=lookup.local(f,target.x,target.y,target.z);
     guideIndex++;guideVertices++;
    }
    local.set([a,b,sectionWeight(f.s)],j);basis.set([f.r.x,f.r.y,f.r.z,f.u.x,f.u.y,f.u.z],i*6);
   }
   if(guideMask&&(!guideIndex||guideIndex%6))throw Error("Wide guide quad topology mismatch");
   records.push({g,pos,base,normal,baseNormal,local,basis,guideOffset});vertices+=pos.count;
  });
 }
 function apply(on,raw){
  if(!on){if(active)restore();return;}
  const p=normalizeWide(raw),next=JSON.stringify(p);
  if(active&&key===next)return;
  if(!active){try{prepare();}catch(e){restore();throw e;}}
  maxShift=0;
  for(const {g,pos,base,normal,local,basis,guideOffset} of records){
   for(let i=0;i<pos.count;i++){
    const j=i*3,k=i*6,x=local[j],y=local[j+1],weight=local[j+2];
    const [nx,ny]=widePoint(x,y,p,weight),dx=nx-x,dy=ny-y;
    const a=dx*basis[k]+dy*basis[k+3],b=dx*basis[k+1]+dy*basis[k+4],c=dx*basis[k+2]+dy*basis[k+5];
    pos.array[j]=base[j]+a+(guideOffset?.[j]??0);pos.array[j+1]=base[j+1]+b+(guideOffset?.[j+1]??0);pos.array[j+2]=base[j+2]+c+(guideOffset?.[j+2]??0);
    maxShift=Math.max(maxShift,Math.hypot(a,b,c));
   }
   pos.needsUpdate=true;if(normal)g.computeVertexNormals();
   g.computeBoundingBox();g.computeBoundingSphere();
  }
  active=true;key=next;
 }
 return {apply,restore,commit(){committedMeshes=records.length;records=[];},dispose:restore,stats:()=>({active,profile:active?JSON.parse(key):null,meshes:committedMeshes||records.length,vertices,fallbackVertices,maxShift,guide:{vertices:guideVertices,facets:active?[...WIDE_GUIDE_SEAM.facets]:[],originalBatch:true}})};
}
